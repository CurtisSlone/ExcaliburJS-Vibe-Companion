# AI Feature — {{FEATURE_NAME}}

A local-model feature via Ollama. This doc records what it does, what it's *supposed* to return, and — most
importantly — **how often it doesn't.**

## What it does

{{One sentence: e.g. "Classifies a journal entry into one of: work, health, relationships, other."}}

## The prompt

```
{{the actual prompt sent to the model}}
```

- **Model:** {{e.g. llama3.2:3b via Ollama}}
- **Expected output:** {{e.g. a single JSON object: { "category": "<one of the closed set>" }}}

## Observed reliability *(fill from a real test run)*

| Test runs | Valid output | Malformed / wrong | Failure rate |
|---|---|---|---|
| {{N}} | {{N}} | {{N}} | **{{X}}%** |

Examples of failures seen:

- {{e.g. returned prose instead of JSON}}
- {{e.g. invented a category outside the closed set}}
- {{e.g. valid JSON, wrong classification}}

## ⚠ This is the Free-tier ceiling

That failure rate isn't a bug to prompt your way out of — it's the structural limit of prompt-only AI.
Getting it to "reliable enough to build on" needs constraining and validating what the model emits
(closed-set transitions, schema-validated output, retries with guards). That's **Premium's action chain
pattern** — see `../lessons/ai-infra-basics/` for where this wall is and why prompts alone don't clear it.

> Don't delete this doc when you upgrade — it's the before. It's proof you felt the limit yourself.
