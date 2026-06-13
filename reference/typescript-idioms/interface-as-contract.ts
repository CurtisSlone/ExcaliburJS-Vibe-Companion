// TypeScript idiom: an interface as a *contract*.
// Harvested from The Algorithms / TypeScript — MIT, Copyright (c) 2022 The Algorithms
// Sources:
//   https://github.com/TheAlgorithms/TypeScript/blob/master/data_structures/queue/queue.ts
//   https://github.com/TheAlgorithms/TypeScript/blob/master/data_structures/list/linked_list.ts
// Combined into one reference file; otherwise unmodified.
// ┌─ Why this matters more than the data structures ────────────────────────────────────────────┐
// │ An `interface` names the SHAPE something must have without saying how. Multiple classes can   │
// │ implement the same interface different ways, and code that depends on the interface doesn't    │
// │ care which. This is the single most useful TS idiom for keeping a growing app sane — you'll    │
// │ see it everywhere in good AI-generated code (and its absence in bad). `<T>` makes it generic   │
// │ over the element type, so one contract covers Queue<string>, Queue<Task>, etc.                 │
// └──────────────────────────────────────────────────────────────────────────────────────────────┘

export interface Queue<T> {
  enqueue(item: T): void;
  dequeue(): T | undefined;
  peek(): T | undefined | null;
  isEmpty(): boolean;
  length(): number;
}

export interface LinkedList<T> {
  isEmpty(): boolean;
  get(index: number): T | null | undefined;
  push(data: T): void;
  pop(): T | undefined;
  append(data: T): void;
  removeTail(): T | undefined;
  insertAt(index: number, data: T): void;
  removeAt(index: number): T | undefined;
  clear(): void;
  toArray(): (T | undefined)[];
  getLength(): number;
}

// Usage: `class ArrayQueue<T> implements Queue<T> { ... }` — the compiler now forces ArrayQueue
// to provide every method, with the right types. That's the contract doing its job.
