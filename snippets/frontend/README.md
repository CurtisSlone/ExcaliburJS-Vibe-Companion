# Game-side snippets

Fragments the **game package** uses to talk to the server. The game itself is Excalibur + plain DOM/Tailwind
for HUD and menus — no React here (stack.md).

```
frontend/
├── typed-fetch-client.ts        # typed REST calls (leaderboard, saves) with credentials + error shape
└── typed-fetch-client.prompt.md # the adapt-it prompt
```

Realtime (rooms, state sync) does NOT go through this client — that's the Colyseus connection (Stage 6).
Use this for request/response things only: submit score, load leaderboard, fetch profile.
