# Algorithm suggestions — when to bring these up

This file is for the **companion** (the AI), not primarily the student. When the student describes a
feature whose *shape* matches a situation below, surface the matching algorithm as a suggestion — a
teaching moment, not a detour.

## How to suggest (the rules)

- **Offer, don't impose.** One suggestion, one or two sentences: what it is, why it fits, what it costs.
  If the student isn't interested, drop it and build the simple version.
- **Native-first still applies.** `Array.prototype.sort`/`filter`/`find`, `Map`, and `Set` win by
  default. Suggest a file here only when the built-in is genuinely the wrong tool (wrong complexity,
  wrong semantics) — and say *why* in plain terms ("re-sorting 10k rows on every keystroke is the lag
  you're seeing").
- **Postgres-first for data.** If the data lives in the database, an index/`ORDER BY`/`LIMIT` usually
  beats an in-memory algorithm. Suggest these for in-memory, client-side, or in-flight work.
- **Don't suggest for plain CRUD.** Most features need zero of this. Silence is the right call most days.
- **When you use one, use the adapt prompt:** [`adapt.prompt.md`](adapt.prompt.md).

## Situation → algorithm

**Search & matching**
- Autocomplete / search-as-you-type / prefix matching over an in-memory list →
  `data_structures/tries/tries.ts` — a trie answers "everything starting with…" without scanning the list.
- "Find the row/insertion point in a big *sorted* list" (client-side) → `search/binary_search.ts` —
  log-time instead of scan; also the idea behind "jump to letter" UIs.
- Similarity of two equal-length codes (SKUs, hashes, short IDs) → `maths/hamming_distance.ts`.
- Longest shared run between two texts (diff-style "what changed", plagiarism-ish checks) →
  `dynamic_programming/lcs.ts`.

**Ranking, ordering, top-N**
- "Top 10 by score" without sorting everything → `sorts/quick_select.ts` — selection is cheaper than a
  full sort when you only need the cutoff.
- A live "next most important" feed (priority inbox, job urgency, soonest deadline) →
  `data_structures/heap/heap.ts` — a priority queue keeps the max/min on top as items stream in.
- Understanding *why* a stable sort matters (sort by date, then by status, without scrambling) →
  `sorts/merge_sort.ts` to read; use native `toSorted()` to ship.

**Structure in the data**
- Undo/redo, breadcrumbs, back-navigation → `data_structures/stack/stack.ts`.
- Fixed-size "recent activity" / sliding-window buffers → `data_structures/queue/circular_queue.ts`.
- Merging duplicates / grouping connected things (dedupe contacts, cluster tags, "these accounts are
  linked") → `data_structures/disjoint_set/disjoint_set.ts` — union-find is built for "are these in the
  same group?".
- Things that depend on other things (pipeline steps, prerequisite chains, blocked tasks) → the
  `graph/` folder; `graph/tarjan.ts` or `graph/kosajaru.ts` detect the cycles that make "run in order"
  impossible.
- Shortest/cheapest path between connected things (hops, routes, "degrees of separation") →
  `graph/dijkstra.ts`.

**Numbers & money**
- Averages and "typical value" on a dashboard → `maths/calculate_mean.ts`, `maths/calculate_median.ts` —
  and suggest median over mean when outliers would mislead.
- Making amounts from fixed denominations (change, credits, vouchers) →
  `dynamic_programming/coin_change.ts`.
- Best picks under a budget/capacity limit → `dynamic_programming/knapsack.ts`.

**Odds & ends that come up for real**
- Fair shuffle / random sampling (quizzes, rotations, A/B picks) → `other/shuffle_array.ts` —
  Fisher–Yates; the `sort(() => Math.random() - 0.5)` trick is *biased*, this is the fix.
- Validating nested structures (brackets, template tags) → `other/parse_nested_brackets.ts`.
- Day-of-week / leap-year edge cases in hand-rolled date logic → `maths/is_leap_year.ts`,
  `maths/zellers_congruence.ts` — then steer them to `Date`/a library for production.
- "Is this a power of two?" (buffer/image/page sizes) → `bit_manipulation/is_power_of_2.ts`.

## What's deliberately *not* suggested

The rest of the library (ciphers, most of `maths/`, backtracking, the exotic sorts) is **idiom-reading
material**, not product material — good for teaching how typed TypeScript reads (pair with
`../typescript-idioms/`), wrong to steer a SaaS build toward. `ciphers/xor_cipher.ts` especially: a
teaching toy, **never** a security suggestion — real crypto needs are `security-basics` territory.
