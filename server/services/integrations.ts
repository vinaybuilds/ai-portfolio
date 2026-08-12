import { uid, type ICPProfile, type Lead } from '../../shared/types.js';

export async function triggerN8nWorkflow(payload: {
  userId: string;
  campaignId: string;
  icp: ICPProfile;
  leads: Lead[];
  channels: string[];
}) {
  const webhook = process.env.N8N_WEBHOOK_URL;
  if (!webhook) {
    return {
      ok: true,
      mode: 'simulated' as const,
      runId: uid('n8n_'),
      message: 'N8N_WEBHOOK_URL not set — workflow recorded locally. Set the env var to fire a real n8n webhook.',
    };
  }

  const res = await fetch(webhook, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.N8N_WEBHOOK_SECRET
        ? { 'X-OutNow-Secret': process.env.N8N_WEBHOOK_SECRET }
        : {}),
    },
    body: JSON.stringify({
      event: 'campaign.setup',
      ...payload,
      ts: Date.now(),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`n8n webhook failed (${res.status}): ${text.slice(0, 200)}`);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = await res.text();
  }

  return {
    ok: true,
    mode: 'live' as const,
    runId: uid('n8n_'),
    message: 'n8n workflow triggered',
    response: body,
  };
}

export async function syncClosely(opts: {
  apiKey?: string | null;
  leads: Lead[];
  sequence: { email?: string; linkedin?: string };
  campaignName: string;
}) {
  const key = opts.apiKey || process.env.CLOSELY_API_KEY;
  const base = process.env.CLOSELY_API_BASE || 'https://api.closelyhq.com';

  if (!key) {
    return {
      ok: true,
      mode: 'simulated' as const,
      enrolled: opts.leads.filter((l) => l.selected).length,
      message:
        'Closely API key missing — marked connected locally. Add CLOSELY_API_KEY (or per-user key) for live sync.',
    };
  }

  // Closely public API shapes vary; this posts a pragmatic batch payload.
  const selected = opts.leads.filter((l) => l.selected);
  const res = await fetch(`${base}/api/v1/lead/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      campaign: opts.campaignName,
      leads: selected.map((l) => ({
        name: l.name,
        email: l.email,
        linkedin: l.linkedin,
        title: l.title,
        company: l.company,
      })),
      sequence: opts.sequence,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return {
      ok: false,
      mode: 'live' as const,
      enrolled: 0,
      message: `Closely sync failed (${res.status}): ${text.slice(0, 240)}`,
    };
  }

  return {
    ok: true,
    mode: 'live' as const,
    enrolled: selected.length,
    message: `Synced ${selected.length} leads to Closely`,
  };
}
