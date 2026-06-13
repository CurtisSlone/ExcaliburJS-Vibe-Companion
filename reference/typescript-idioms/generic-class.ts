// TypeScript idiom: a generic class with private state, guard clauses, and JSDoc.
// Harvested from The Algorithms / TypeScript — MIT, Copyright (c) 2022 The Algorithms
// Source: https://github.com/TheAlgorithms/TypeScript/blob/master/data_structures/stack/stack.ts
// Unmodified except this header.
// ┌─ Read this for the PATTERN, not the data structure ─────────────────────────────────────────┐
// │ You almost never need a hand-written Stack — a native array does it: arr.push(x), arr.pop(). │
// │ What's worth learning here is the SHAPE of well-typed TS you'll see in AI-generated code:    │
// │   • `class Stack<T>` — a generic: one class that works for any element type, type-safely      │
// │   • `private stack: T[]` — encapsulated state the outside can't touch                          │
// │   • guard clauses that `throw` on misuse (overflow / underflow)                                │
// │   • `top(): T | null` — an honest return type that admits "maybe nothing"                      │
// │ When you read AI code, these are the tells of code that's actually typed vs. `any` soup.       │
// └──────────────────────────────────────────────────────────────────────────────────────────────┘

export class Stack<T> {
  private stack: T[] = [];
  private limit: number;

  constructor(limit: number = Number.MAX_VALUE) {
    this.limit = limit;
  }

  /** Add a new element to the top. Throws if the limit is exceeded. */
  push(value: T) {
    if (this.length() + 1 > this.limit) {
      throw new Error("Stack Overflow");
    }
    this.stack.push(value);
  }

  /** Remove and return the top element. Throws if empty. */
  pop(): T {
    if (this.length() !== 0) {
      return this.stack.pop() as T;
    }
    throw new Error("Stack Underflow");
  }

  /** Number of elements. */
  length(): number {
    return this.stack.length;
  }

  /** True when there are no elements. */
  isEmpty(): boolean {
    return this.length() === 0;
  }

  /** The top element without removing it, or null when empty. */
  top(): T | null {
    if (this.length() !== 0) {
      return this.stack[this.length() - 1];
    }
    return null;
  }
}
