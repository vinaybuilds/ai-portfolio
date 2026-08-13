export const corsHeaders: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers":
    "content-type, authorization, x-fingerprint, paddle-signature",
  "access-control-allow-methods": "GET,POST,OPTIONS",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders },
  });
}

export function text(message: string, status = 200): Response {
  return new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", ...corsHeaders },
  });
}

export function sseHeaders(): HeadersInit {
  return {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    connection: "keep-alive",
    "x-accel-buffering": "no",
    ...corsHeaders,
  };
}

export function sseChunk(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export function looksNonEnglish(text: string): boolean {
  const letters = text.replace(/[^A-Za-z\u00C0-\u024F\u0400-\u04FF\u4E00-\u9FFF\u0600-\u06FF\u3040-\u30FF\uAC00-\uD7AF]/g, "");
  if (letters.length < 12) return false;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return latin / letters.length < 0.45;
}
