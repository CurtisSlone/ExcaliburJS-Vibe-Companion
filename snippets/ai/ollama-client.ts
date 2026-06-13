// A tiny typed client for a local model via Ollama. No dependencies.
// Common practice, authored for the stack. Run a model first: `ollama run llama3.2:3b`.
// Env: OLLAMA_URL (default http://localhost:11434).

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model: string;
  messages: ChatMessage[];
  /** "json" forces JSON-ish output; or pass a JSON schema object for stricter shaping. */
  format?: "json" | Record<string, unknown>;
  /** 0 = deterministic; good for classification/extraction. */
  temperature?: number;
}

export async function chat(opts: ChatOptions): Promise<string> {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      stream: false,
      format: opts.format,
      options: opts.temperature !== undefined ? { temperature: opts.temperature } : undefined,
    }),
  });
  if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { message: { content: string } };
  return data.message.content;
}

// Usage:
//   const out = await chat({ model: "llama3.2:3b", format: "json", temperature: 0,
//     messages: [{ role: "user", content: "Return JSON {\"ok\":true}" }] });
