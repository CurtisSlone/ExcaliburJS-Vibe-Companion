// A "difficulty director" — picks which content a re-rolled room becomes, based on how the run
// is going. This is the Left 4 Dead "AI Director" idea, and it is NOT an AI: it's weighted rules.
// Deterministic, unit-testable, zero-latency, and it CANNOT return an option that doesn't exist —
// it returns an INDEX into a fixed list (companion rule 3: a judgment-shaped choice plain code
// handles better than a model). Pure given an `rng`.
//
// Content indices match a fixed, closed list defined elsewhere (here: room archetypes):
//   0 EMPTY_HALL · 1 MONSTER_DEN · 2 TRAP_CORRIDOR · 3 TREASURE_NOOK · 4 SHRINE

const EMPTY = 0;
const DEN = 1;
const TRAP = 2;
const NOOK = 3;
const SHRINE = 4;

export interface DirectorState {
  hearts: number; // current shared hearts
  maxHearts: number;
  score: number; // proxy for progress / how well they're doing
}

// Relative weight for each option given run state. Healthy + deep → lean dangerous (dens/traps);
// hurting → lean merciful (loot/shrines). EMPTY is always a possible breather. The "rules" are
// just these arithmetic biases — read them, tune them, test them.
export function archetypeWeights(s: DirectorState): number[] {
  const hpFrac = s.maxHearts > 0 ? Math.max(0, Math.min(1, s.hearts / s.maxHearts)) : 1;
  const ramp = Math.min(1, Math.max(0, s.score) / 20); // difficulty climbs over ~20 score
  const danger = 0.4 + 0.6 * ramp; // grows as you get deeper
  const mercyNeed = 1 - hpFrac; // 0 at full health, 1 at death's door

  const w = [0, 0, 0, 0, 0];
  w[EMPTY] = 1.0; // always some calm rooms
  w[DEN] = 1.5 * danger * (0.4 + hpFrac); // dangerous when you're healthy and deep
  w[TRAP] = 1.2 * danger * (0.4 + hpFrac);
  w[NOOK] = 0.8 + 1.2 * mercyNeed; // more loot when you're hurting
  w[SHRINE] = 0.4 + 2.0 * mercyNeed * mercyNeed; // strong heal bias near death
  return w;
}

// Sample an index from the weights. Walk the cumulative weight until r goes negative. By
// construction the return is always a valid index in [0, weights.length) — there is no "invalid
// option" failure mode the way there is when an LLM emits a category name.
function weightedIndex(weights: number[], rng: () => number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return EMPTY;
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

// Pick an option index. `avoid` (e.g. the room's current archetype) is excluded so a re-roll is
// always a visible change.
export function pickArchetype(state: DirectorState, rng: () => number, avoid?: number): number {
  const w = archetypeWeights(state);
  if (avoid !== undefined && avoid >= 0 && avoid < w.length) w[avoid] = 0;
  return weightedIndex(w, rng);
}
