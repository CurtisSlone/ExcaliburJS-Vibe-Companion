// Measure how often the prompt-only classifier fails. This number IS the Free-tier ceiling.
// Run it over real-ish entries and watch the failure rate. Record it in docs/ai-feature.md.
//   npx tsx patterns/ai/local-ai-classify/measure.ts   (after `ollama run llama3.2:3b`)

import { classify } from "./classify";

// Swap in 50 of your own entries for a real number. A handful here to show the shape.
const SAMPLES = [
  "Shipped the deploy today, finally green.",
  "Knee's been aching after the run, might rest tomorrow.",
  "Called mum, we talked for an hour.",
  "ugh standup ran long again and i missed lunch",
  "feeling off, can't tell if it's work stress or i'm coming down with something", // ambiguous → watch this one
];

let ok = 0;
const failures: string[] = [];

for (const text of SAMPLES) {
  try {
    const category = await classify(text);
    ok++;
    console.log(`✓ ${category.padEnd(14)} ${text.slice(0, 50)}`);
  } catch (err) {
    failures.push(`${(err as Error).message}  ←  "${text.slice(0, 40)}"`);
    console.log(`✗ FAIL            ${text.slice(0, 50)}`);
  }
}

const total = SAMPLES.length;
const rate = Math.round((failures.length / total) * 100);
console.log(`\n${failures.length}/${total} failed (${rate}%)`);
if (failures.length) console.log("\nFailures:\n" + failures.map((f) => "  " + f).join("\n"));
console.log(
  `\nThat ${rate}% is the ceiling. Read patterns/ai/local-ai-classify/README.md for what comes next.`,
);
