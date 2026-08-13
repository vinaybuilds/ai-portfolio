const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

export type ClaudeModel = "claude-haiku-4-5" | "claude-sonnet-5";

export function modelForTier(paid: boolean): ClaudeModel {
  return paid ? "claude-sonnet-5" : "claude-haiku-4-5";
}

export async function completeJson(opts: {
  system: string;
  user: string;
  model: ClaudeModel;
  onDelta?: (text: string) => void;
}): Promise<string> {
  const first = await streamPrefixedJson(opts);
  const parsed = tryParseJson(first);
  if (parsed) return first;
  const retry = await streamPrefixedJson({
    ...opts,
    user:
      opts.user +
      "\n\nYour previous reply was not valid JSON. Reply with JSON only, starting from the first key after the opening brace.",
  });
  const retryParsed = tryParseJson(retry);
  if (retryParsed) return retry;
  throw new Error("malformed_json");
}

async function streamPrefixedJson(opts: {
  system: string;
  user: string;
  model: ClaudeModel;
  onDelta?: (text: string) => void;
}): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("missing_anthropic_key");
  }

  const response = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: opts.model,
      max_tokens: 2000,
      stream: true,
      system: [
        {
          type: "text",
          text: opts.system,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        { role: "user", content: opts.user },
        { role: "assistant", content: "{" },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 429) throw new Error("upstream_rate_limit");
    throw new Error(`anthropic_http_${response.status}:${body.slice(0, 200)}`);
  }

  if (!response.body) throw new Error("anthropic_empty_stream");

  let rest = "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      let event: { type?: string; delta?: { text?: string } };
      try {
        event = JSON.parse(data) as { type?: string; delta?: { text?: string } };
      } catch {
        continue;
      }
      if (event.type === "content_block_delta" && event.delta?.text) {
        rest += event.delta.text;
        opts.onDelta?.(event.delta.text);
      }
    }
  }

  return `{${rest}`;
}

export function tryParseJson(text: string): unknown | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  const slice = text.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    return repairJson(slice);
  }
}

function repairJson(slice: string): unknown | null {
  let candidate = slice
    .replace(/,\s*}/g, "}")
    .replace(/,\s*]/g, "]");
  try {
    return JSON.parse(candidate);
  } catch {
    const lastBrace = candidate.lastIndexOf("}");
    if (lastBrace > 0) {
      try {
        return JSON.parse(candidate.slice(0, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}
