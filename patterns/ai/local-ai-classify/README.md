# Pattern — Local AI feature, prompt-only (Stage 8 · the ceiling)

Add a feature where a **local model** does something — here, classify a journal entry into a closed set of
categories. This is the *prompt-only* way: ask for JSON, parse it, validate it. It mostly works. The point of
this pattern is to make the student **feel exactly where "mostly" stops being good enough** — in their own
product.

## Files

- `classify.ts` — the optimistic classifier: `format:"json"`, `temperature:0`, Zod validation.
- `measure.ts` — runs it over sample entries and **prints the failure rate**. Swap in 50 of your own.
- Uses `../../../snippets/ai/ollama-client.ts`.

## Run it

```bash
ollama pull llama3.2:3b         # download a small local model (ollama serve must be running)
npx tsx patterns/ai/local-ai-classify/measure.ts
```

You'll see a failure rate — typically **~10–20%** even with `format:"json"` and `temperature:0`. Two failure
modes, both logged by `measure.ts`:
1. **Not JSON** — the model wraps it in prose or ```json fences.
2. **Invalid category** — valid JSON, but a category outside the closed set (it invents one).

## ⚠ This is the Free-tier ceiling — handle it honestly

That failure rate is not a prompt you can tweak your way out of. It's the **structural limit of prompt-only
AI**: you're *asking* the model to stay in bounds and *hoping* it does. For a real product, ~15% wrong is
ship-blocking.

The honest sketch of the fix (do **not** implement it here — this is where Free ends):
- **constrain generation** so invalid tokens are impossible, not just discouraged (grammar / closed-set decoding)
- **validate every output against a schema** and treat a miss as a control-flow event, not an exception
- **bound the loop** so a bad output retries/escalates instead of leaking downstream

That discipline is **Premium's action chain pattern**. Record your measured failure rate in
`docs/ai-feature.md` (the template has a table) — that number, in your own repo, is the most honest reason to
upgrade.

## Related

- Lesson: the `ai-infra-basics` classroom on Skool (running a model, prompting, where the basic harness breaks).
- Doc: `docs-templates/ai-feature.md`. CLAUDE.md **rule 5** (the ceiling) governs how to talk about this.
