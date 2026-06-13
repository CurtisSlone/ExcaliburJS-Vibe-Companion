# Adapt-it prompt — Difficulty director

---

**Prompt:**

> Using `vibe-companion/patterns/game/difficulty-director/director.ts` as the template, build a difficulty
> director for my game that picks `<WHAT IT PICKS>` (e.g. the next room type / enemy wave / loot tier) from
> my run state.
> - Replace the archetype constants with **my** closed list of options, in the exact order of my real
>   array (so the indices line up). If I don't have a fixed list yet, tell me — the director must index into
>   one, not emit names.
> - Replace `DirectorState` with a **small summary** of my real game state (the few signals the difficulty
>   should react to — health, progress, time, combo…), and write the `archetypeWeights` rules as plain
>   arithmetic biases over those signals. Explain each weight line in one comment so I can tune it.
> - Keep `weightedIndex` and the `avoid` parameter intact — the return must always be a valid index, and a
>   re-roll should be able to exclude the current value.
> - Wire it where my content gets chosen (the server room / spawn loop), building the state summary there.
> - Do **not** add a model call. This is deterministic on purpose. If I ask for an LLM picker, tell me to
>   read the README's "contrast" section first.

**What to verify after:**

- **It can only return a real option.** Run a tight loop calling the picker a few hundred times and assert
  every result is a valid index into your list. (Port the `director.test.ts` case.)
- **The rubber-band actually bends.** With a seeded RNG, sample a few thousand picks at low health and at
  full health; assert mercy options dominate when hurt and danger options dominate when healthy. If the
  distributions don't separate, your coefficients are too flat — tune and re-test.
- **No negative weights** for any reachable state (loop over your state ranges).
- **It's deterministic** — same seed, same sequence of picks. If not, you've let real randomness or wall-
  clock time into the state; pull it out.
- **`avoid` works** — passing the current value never returns that value (re-rolls are always a change).
- **No model call snuck in.** Search the file: no `fetch`, no Ollama client, no `await`. The whole point is
  that it's pure arithmetic.
