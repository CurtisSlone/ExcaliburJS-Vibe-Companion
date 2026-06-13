// Pattern — classify text with a LOCAL model, the prompt-only way (Stage 8).
// This is the optimistic version: ask for JSON, parse it, validate it. It works... most of the time.
// The point of this pattern is to FEEL where "most of the time" isn't good enough. Run measure.ts.

import { z } from "zod";
import { chat } from "../../../snippets/ai/ollama-client";

// A closed set of categories — exactly the kind of thing you'd want guaranteed.
export const CATEGORIES = ["work", "health", "relationships", "other"] as const;

const ResultSchema = z.object({ category: z.enum(CATEGORIES) });
export type Category = (typeof CATEGORIES)[number];

export async function classify(text: string): Promise<Category> {
  const content = await chat({
    model: "llama3.2:3b",
    format: "json", // ask Ollama to bias toward JSON
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          `Classify the journal entry into EXACTLY ONE category: ${CATEGORIES.join(", ")}. ` +
          `Respond with only JSON: {"category":"<one of the categories>"}.`,
      },
      { role: "user", content: text },
    ],
  });

  // The two places prompt-only AI breaks, even with format:"json" and temperature:0 —
  //   1. content isn't valid JSON (the model added prose, or fenced it in ```json)
  //   2. it's valid JSON but the category is invented / outside the closed set
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    throw new Error(`not JSON: ${content.slice(0, 120)}`);
  }
  const parsed = ResultSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`invalid category: ${content.slice(0, 120)}`);
  }
  return parsed.data.category;
}
