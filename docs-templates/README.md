# docs-templates

Skeletons the companion copies into the **student's own `docs/` folder** and fills in from their real code,
one per build stage of [`../recipes/00-ship-a-game.md`](../recipes/00-ship-a-game.md).

These are *templates* — they are not the companion's own docs. The `{{placeholders}}` get replaced with the
student's actual app details; the Mermaid diagrams get generated from the student's actual schema, routes,
and config.

| Template | Lands in student repo as | Produced at |
|---|---|---|
| `data-model.md` | `docs/data-model.md` | Stage 2, regenerated Stage 4 |
| `architecture.md` | `docs/architecture.md` | Stage 3, appended Stage 7 |
| `auth.md` | `docs/auth.md` | Stage 5 |
| `api.md` | `docs/api.md` | Stage 6 |
| `ai-feature.md` | `docs/ai-feature.md` | Stage 8 (optional) |
| `deployment.md` | `docs/deployment.md` | Stage 9 |
| `CHANGELOG.md` | `docs/CHANGELOG.md` | Stage 4 onward |

**Rule:** generate from the real artifact, never hand-narrate. If the code and the diagram disagree, the
diagram is wrong — regenerate it. See `../CLAUDE.md` rule 6.
