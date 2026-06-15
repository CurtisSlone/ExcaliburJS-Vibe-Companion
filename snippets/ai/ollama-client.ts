// A tiny typed client for a local model via Ollama. No dependencies. Server-side ONLY — the browser must
// never hold the endpoint (route model calls through your authoritative server / a gateway).
// Common practice, authored for the stack. Run a model first: `ollama run llama3.2:3b`.
// Env: OLLAMA_URL (default http://localhost:11434), OLLAMA_MODEL.
//
// Hardened from the Warlord build with the three things a game server actually needs from a model call:
// a TIMEOUT (the tick can never hang on the model), a HEALTH check (so a feature can gate on the model being
// reachable and fall back when it isn't), and a WSL note (see resolveBaseUrl).

import { readFileSync } from "node:fs";

// WSL note: inside WSL2, `localhost` does NOT reach an Ollama running on the Windows HOST. When we detect WSL
// and no explicit OLLAMA_URL is set, resolve the default-gateway IP (the host) from /proc/net/route — and do
// it at startup, because that IP changes across WSL reboots. (No-op off WSL.)
function resolveBaseUrl(): string {
  if (process.env.OLLAMA_URL) return process.env.OLLAMA_URL;
  try {
    if (/microsoft|wsl/i.test(readFileSync("/proc/version", "utf8"))) {
      for (const line of readFileSync("/proc/net/route", "utf8").split("\n").slice(1)) {
        const f = line.trim().split(/\s+/);
        if (f[1] === "00000000" && f[2] && f[2] !== "00000000") {
          const h = f[2]; // little-endian hex gateway
          const ip = [h.slice(6, 8), h.slice(4, 6), h.slice(2, 4), h.slice(0, 2)].map((b) => parseInt(b, 16)).join(".");
          return `http://${ip}:11434`;
        }
      }
    }
  } catch {
    /* fall through to localhost */
  }
  return "http://localhost:11434";
}

export const OLLAMA_URL = resolveBaseUrl();
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3.2:3b";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model?: string;
  messages: ChatMessage[];
  /** "json" forces JSON-ish output; or pass a JSON schema object for stricter shaping. */
  format?: "json" | Record<string, unknown>;
  /** 0 = deterministic; good for classification / picking. */
  temperature?: number;
  /** Abort after this long — a game server must NEVER hang on the model. */
  timeoutMs?: number;
}

/** One non-streaming chat completion. Throws on transport error / non-2xx / timeout (callers decide fallback). */
export async function chat(opts: ChatOptions): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 15000);
  try {
    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: opts.model ?? OLLAMA_MODEL,
        messages: opts.messages,
        stream: false,
        format: opts.format,
        options: opts.temperature !== undefined ? { temperature: opts.temperature } : undefined,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { message?: { content?: string } };
    return data.message?.content?.trim() ?? "";
  } finally {
    clearTimeout(timer);
  }
}

/** Is the gateway reachable? Returns the installed model names (for a startup log), or null. */
export async function health(timeoutMs = 3000): Promise<string[] | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: { name: string }[] };
    return (data.models ?? []).map((m) => m.name);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Usage (in your room / server feature — never the browser):
//   if (await health()) { /* gate the model feature ON; fall back to procedural otherwise */ }
//   const out = await chat({ format: "json", temperature: 0, timeoutMs: 9000,
//     messages: [{ role: "user", content: 'Return JSON {"ok":true}' }] });
// For a per-tick decision, fire-and-forget it (don't await in the tick) and apply the result when it lands —
// see patterns/ai/closed-set-commander/ (always-legal baseline + async override).
