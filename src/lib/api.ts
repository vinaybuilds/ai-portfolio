import type { SseEvent, UsageState } from "../types";
import { getFingerprint } from "./fingerprint";
import { currentSession } from "./supabase";

async function headers(): Promise<HeadersInit> {
  const fp = await getFingerprint();
  const session = await currentSession();
  const h: Record<string, string> = {
    "content-type": "application/json",
    "x-fingerprint": fp,
  };
  if (session?.access_token) h.authorization = `Bearer ${session.access_token}`;
  return h;
}

export async function getUsage(): Promise<UsageState> {
  const res = await fetch("/.netlify/functions/usage", { headers: await headers() });
  return (await res.json()) as UsageState;
}

export async function getResult(id: string) {
  const res = await fetch(`/.netlify/functions/result?id=${encodeURIComponent(id)}`);
  if (!res.ok) {
    const body = (await res.json()) as { message?: string };
    throw new Error(body.message ?? "this share link does not exist.");
  }
  return res.json();
}

export async function streamSimulate(
  payload: Record<string, unknown>,
  onEvent: (event: SseEvent) => void,
): Promise<void> {
  const res = await fetch("/.netlify/functions/simulate", {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify(payload),
  });
  if (!res.body) {
    onEvent({ type: "error", message: "the simulator returned an empty stream." });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const line = part
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("");
      if (!line) continue;
      try {
        onEvent(JSON.parse(line) as SseEvent);
      } catch {
        onEvent({
          type: "error",
          message: "the stream broke while the verdict was still coming in.",
        });
      }
    }
  }
}

export async function rewriteEmail(payload: Record<string, unknown>) {
  const res = await fetch("/.netlify/functions/rewrite", {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) throw new Error((body.message as string) ?? "rewrite failed.");
  return body as {
    note?: string | null;
    rewritten_email: string;
    changes: Array<{ removed: string; added: string; why: string }>;
    predicted_new_score: number;
  };
}
