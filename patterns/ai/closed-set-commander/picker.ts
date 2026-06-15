// The commander's brain: read the situation → choose ONE action from a CLOSED set. Pure and deterministic
// (given an rng). This is the procedural baseline — the version that ships first and that the model later
// falls back to. Modelled on the difficulty-director: it returns a choice FROM A FIXED LIST, so it is
// structurally incapable of inventing an action.
//
// Worked example: an enemy commander picking a tactic to counter the player's posture. Swap ACTIONS + the
// rule biases for your domain (a boss phase, an NPC negotiation move, a quest beat).

export type Action =
  | "advance"
  | "flank"
  | "encircle"
  | "hold"
  | "feint"
  | "retreat";

export const ACTIONS: Action[] = ["advance", "flank", "encircle", "hold", "feint", "retreat"];

// A SMALL summary of the situation — keep it a few scalars/booleans, not the whole world. The procedural
// rules read this, and (later) it's what you serialize into the model's prompt.
export interface Read {
  playerPosture: "clustered" | "spread" | "fortified"; // the dominant signal
  outnumbered: boolean;
  lowHealth: boolean;
  flankSide: number; // -1 / 0 / +1
}

// Sample an action ∝ weight². Squaring SHARPENS the choice so the best counter clearly dominates (the
// causation reads — "it encircled BECAUSE I clustered"), while weaker options still surface occasionally.
function weightedPick(w: Record<Action, number>, rng: () => number): Action {
  const sharp = (x: number) => {
    const c = Math.max(0, x);
    return c * c;
  };
  let total = 0;
  for (const a of ACTIONS) total += sharp(w[a]);
  if (total <= 0) return ACTIONS[0];
  let r = rng() * total;
  for (const a of ACTIONS) {
    r -= sharp(w[a]);
    if (r <= 0) return a;
  }
  return ACTIONS[ACTIONS.length - 1];
}

/**
 * Choose the commander's action. A handful of weighted biases over the read; survival overrides the
 * opportunistic counter. Tune the coefficients, watch the tests. NO AI — this is the deterministic baseline.
 */
export function pickAction(read: Read, rng: () => number): Action {
  const w: Record<Action, number> = {
    advance: 1,
    flank: 0.4,
    encircle: 0.35,
    hold: 0.3,
    feint: 0.4,
    retreat: 0.15,
  };

  // counter the posture (the headline causation)
  if (read.playerPosture === "clustered") w.encircle += 2.6; // a tight clump invites an encirclement
  if (read.playerPosture === "spread") {
    if (read.flankSide < 0) w.flank += 2.2;
    else if (read.flankSide > 0) w.flank += 2.2;
    else w.flank += 1.1;
  }
  if (read.playerPosture === "fortified") w.feint += 2.0; // bait a dug-in foe out

  // survival OVERRIDES the opportunistic counter
  if (read.outnumbered) {
    w.hold += 2.4;
    w.encircle -= 1.5;
    w.flank -= 1.0;
  }
  if (read.lowHealth) {
    w.retreat += 2.6;
    w.encircle -= 1.5;
    w.flank -= 1.0;
  }

  return weightedPick(w, rng);
}

/* ----------------------------------------------------------------------------------------------------
 * THE MODEL SWAP (sketch — the Free-tier "generative action, not generative text"; see the README).
 *
 * Same signature, async. The procedural pickAction() above is ALWAYS run first (instant, always legal); the
 * model runs over the top and OVERRIDES only when it returns a valid, on-list action:
 *
 *   async modelPick(read): Promise<Action | null> {
 *     const out = await ollama.chat({                       // snippets/ai/ollama-client.ts
 *       format: "json", temperature: 0, timeoutMs: 9000,
 *       messages: [
 *         { role: "system", content: `Choose ONE of: ${ACTIONS.join(", ")}. Reply JSON {"action":"..."}.` },
 *         { role: "user",   content: describe(read) },      // serialize the SAME small read
 *       ],
 *     })
 *     const parsed = ActionSchema.safeParse(JSON.parse(out)) // z.object({ action: z.enum(ACTIONS) })
 *     if (!parsed.success) { invalid++; return null }        // off-list / unparseable → MEASURED, not trusted
 *     return parsed.data.action                              // valid + on-list → override the baseline
 *   }
 *
 * calls++ each attempt; invalid++ on any failure (off-list, unparseable JSON, timeout). The invalid-action
 * rate = invalid/calls is the honest Free-tier ceiling (patterns/ai/local-ai-classify/). The game never
 * stalls on the model and never emits an illegal action — "fall back to procedural" is structural.
 * -------------------------------------------------------------------------------------------------- */
