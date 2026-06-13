// Typed fetch client — a tiny, dependency-free wrapper for talking to your Hono API from React.
// Why this exists: raw `fetch` scatters JSON parsing, error handling, and the credentials flag across every
// call site. This centralises them. Non-2xx responses throw `ApiError` so callers can `try/catch` instead of
// checking `res.ok` everywhere.
// Adapt it to your app with snippets/frontend/typed-fetch-client.prompt.md

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API request failed: ${status}`);
    this.name = "ApiError";
  }
}

// Vite exposes env vars prefixed with VITE_. Falls back to a same-origin "/api" path.
const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include", // send the session cookie (matches the session-auth in the worked example)
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : await res.text();

  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(data ?? {}) }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(data ?? {}) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

// Usage:
//   import { api, ApiError } from "./typed-fetch-client";
//   const tasks = await api.get<Task[]>("/tasks");
//   try { await api.post("/tasks", { title }); }
//   catch (e) { if (e instanceof ApiError && e.status === 401) redirectToLogin(); }
