# Adapt-it prompt — pull an algorithm into the project

Run this with your assistant when a file from this library (picked via [`SUGGESTIONS.md`](SUGGESTIONS.md))
is genuinely the right tool — so it lands in your repo typed, tested, and understood, not pasted blind.

---

**Prompt:**

> Bring `vibe-companion/reference/typescript-examples/<file>` into my project for <the feature>.
> - First, sanity-check the choice: confirm a native built-in (`Array`/`Map`/`Set` methods) or a Postgres
>   query wouldn't do this job better. If one would, tell me and use it instead — that's a pass, not a fail.
> - Copy only the piece I need into my own code (`server/src/lib/` or `web/src/lib/` — wherever this
>   project keeps utilities). Don't import from `vibe-companion/` — that folder is reference, not a
>   dependency, and it may not ship with the app.
> - Keep the attribution: a one-line header comment `// Adapted from TheAlgorithms/TypeScript (MIT)`.
> - Rename and re-type it for my domain (e.g. `Trie` over my `Customer[]` names, not abstract `T` if a
>   concrete type reads clearer here). Match my naming and formatting conventions.
> - Strip what I don't use — alternate variants, unused methods, the parts only there for completeness.
> - Write a small test with my real data shape: the happy path, an empty input, and the edge that made us
>   pick this algorithm in the first place.
> - Then explain it to me in a few sentences: what it does, why it beats the naive version here, and the
>   complexity in plain words ("doubling the list adds one step, not double the work").

**What to verify after:**

- `workflows/build.md` and `workflows/test.md` pass — the new tests actually run.
- The attribution comment is in the copied file.
- You can say, in one sentence each, what the algorithm does and when it would be the *wrong* choice. If
  you can't, have the assistant walk you through it line by line — that's the point of the library.
