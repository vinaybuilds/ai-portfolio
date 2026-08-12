export type LlmMessage = { role: 'system' | 'user' | 'assistant'; content: string };

function hasOpenAI() {
  return !!process.env.OPENAI_API_KEY;
}
function hasAnthropic() {
  return !!process.env.ANTHROPIC_API_KEY;
}

export function llmStatus() {
  return {
    openai: hasOpenAI(),
    anthropic: hasAnthropic(),
    active: hasOpenAI() ? 'openai' : hasAnthropic() ? 'anthropic' : 'local',
  };
}

export async function complete(
  messages: LlmMessage[],
  opts: { temperature?: number; maxTokens?: number } = {},
): Promise<string> {
  if (hasOpenAI()) return completeOpenAI(messages, opts);
  if (hasAnthropic()) return completeAnthropic(messages, opts);
  return completeLocal(messages);
}

async function completeOpenAI(
  messages: LlmMessage[],
  opts: { temperature?: number; maxTokens?: number },
) {
  const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: opts.temperature ?? 0.5,
      max_tokens: opts.maxTokens ?? 1200,
      messages,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content?.trim() || '';
}

async function completeAnthropic(
  messages: LlmMessage[],
  opts: { temperature?: number; maxTokens?: number },
) {
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n');
  const conversation = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role, content: m.content }));

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 1200,
      temperature: opts.temperature ?? 0.5,
      system: system || undefined,
      messages: conversation,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    content: { type: string; text?: string }[];
  };
  return data.content
    .filter((c) => c.type === 'text')
    .map((c) => c.text || '')
    .join('\n')
    .trim();
}

function completeLocal(messages: LlmMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const lower = lastUser.toLowerCase();

  if (lower.includes('humanize') || lower.includes('rewrite')) {
    return lastUser
      .replace(/^humanize:\s*/i, '')
      .replace(/^rewrite:\s*/i, '')
      .replace(/\bI hope this email finds you well\.?/gi, '')
      .replace(/\bWould you be open to a quick chat this week\?/gi, 'Open to a 15-min chat if timing’s decent?')
      .replace(/\bWe help teams like yours\b/gi, 'Teams in your space use this to')
      .trim();
  }

  if (lower.includes('research') || lower.includes('icp')) {
    return JSON.stringify({
      summary:
        'Market signals point to teams still running manual outbound with low reply rates. Decision-makers respond to concise, peer-level notes that reference a concrete operational pain.',
      angles: [
        'Reduce time spent researching prospects',
        'Unify email + LinkedIn sequences',
        'Improve reply rates with humanized copy',
      ],
    });
  }

  return `Got it. I’ll use that to keep building your outbound campaign. (Running in local mode — set OPENAI_API_KEY or ANTHROPIC_API_KEY for full model replies.)`;
}
