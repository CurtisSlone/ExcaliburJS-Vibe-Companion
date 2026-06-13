// A tiny, engine-agnostic finite state machine. No dependencies, no framework APIs.
//
// Why this exists: game behaviour starts as `if (prey) chase() else wander()` and grows a
// second condition, then a third, until nobody can say what state a thing is actually in.
// A state machine makes the states EXPLICIT, DEBUGGABLE, and TESTABLE: at any instant the
// machine is in exactly one named state, and the ONLY way it changes is `transition()`.
//
// Authored for the games companion, informed by the Driftdelve build, 2026-06-13.

// A single state: optional hooks for entering, updating each tick, and leaving.
// `onUpdate` returns the name of the state to switch to, or void/undefined to stay put.
export interface State<S extends string, Ctx> {
  onEnter?(ctx: Ctx): void;
  onUpdate?(ctx: Ctx, dt: number): S | void;
  onExit?(ctx: Ctx): void;
}

export class StateMachine<S extends string, Ctx> {
  current: S;
  private states: Record<S, State<S, Ctx>>;

  constructor(states: Record<S, State<S, Ctx>>, initial: S, ctx?: Ctx) {
    this.states = states;
    this.current = initial;
    // Fire the initial state's onEnter so spawn-time setup (play a sound, pick a target) runs.
    if (ctx !== undefined) this.states[initial].onEnter?.(ctx);
  }

  // The ONLY way state changes. Runs the old state's onExit, then the new state's onEnter.
  // A self-transition (to === current) still fires both hooks — that's usually what you want
  // (re-arm a timer, replay an effect); guard the call site if you don't.
  transition(to: S, ctx: Ctx): void {
    this.states[this.current].onExit?.(ctx);
    this.current = to;
    this.states[to].onEnter?.(ctx);
  }

  // Run the current state for one tick. If it asks to switch, apply the transition.
  update(ctx: Ctx, dt: number): void {
    const next = this.states[this.current].onUpdate?.(ctx, dt);
    if (next && next !== this.current) this.transition(next, ctx);
  }

  is(state: S): boolean {
    return this.current === state;
  }
}

// --- Usage (6 lines) -----------------------------------------------------------------------
// type Light = "RED" | "GREEN";
// const fsm = new StateMachine<Light, { t: number }>({
//   RED:   { onEnter: c => (c.t = 0), onUpdate: (c, dt) => ((c.t += dt) > 5 ? "GREEN" : undefined) },
//   GREEN: { onEnter: c => (c.t = 0), onUpdate: (c, dt) => ((c.t += dt) > 5 ? "RED" : undefined) },
// }, "RED", { t: 0 });
// fsm.update({ t: 0 }, 1 / 60); // call every tick; pass your real ctx (the entity, the room…)
