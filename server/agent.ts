import { db, publicUser, type DbUser } from './db.js';
import { spendCredits } from './auth.js';
import { complete, llmStatus } from './llm.js';
import { draftOutreach, findLeads, runMarketResearch } from './services/research.js';
import { syncClosely, triggerN8nWorkflow } from './services/integrations.js';
import {
  getPlan,
  uid,
  type ChatMessageDTO,
  type ICPProfile,
  type Lead,
  type WorkflowNode,
} from '../shared/types.js';

function saveMessage(
  threadId: string,
  msg: Omit<ChatMessageDTO, 'id' | 'timestamp'> & { id?: string; timestamp?: number },
) {
  const id = msg.id || uid('m_');
  const timestamp = msg.timestamp || Date.now();
  const { role, kind, content, ...rest } = msg;
  const payload = {
    icp: rest.icp,
    nodes: rest.nodes,
    leads: rest.leads,
    researchSteps: rest.researchSteps,
    humanizedPreview: rest.humanizedPreview,
  };
  db.prepare(
    `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, threadId, role, kind, content, JSON.stringify(payload), timestamp);
  db.prepare('UPDATE threads SET updated_at = ? WHERE id = ?').run(timestamp, threadId);
  return { id, role, kind, content, timestamp, ...payload } as ChatMessageDTO;
}

export function listMessages(threadId: string): ChatMessageDTO[] {
  const rows = db
    .prepare('SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC')
    .all(threadId) as {
    id: string;
    role: ChatMessageDTO['role'];
    kind: ChatMessageDTO['kind'];
    content: string;
    payload: string | null;
    created_at: number;
  }[];

  return rows.map((r) => {
    const payload = r.payload ? JSON.parse(r.payload) : {};
    return {
      id: r.id,
      role: r.role,
      kind: r.kind,
      content: r.content,
      timestamp: r.created_at,
      ...payload,
    };
  });
}

export function ensureWelcomeThread(userId: string) {
  const existing = db
    .prepare('SELECT id FROM threads WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
    .get(userId) as { id: string } | undefined;
  if (existing) return existing.id;

  const id = uid('t_');
  const now = Date.now();
  db.prepare(
    `INSERT INTO threads (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(id, userId, 'New campaign setup', now, now);

  saveMessage(id, {
    role: 'assistant',
    kind: 'ready_prompt',
    content:
      "I'm OutNow — your outbound campaign agent. I research markets, find leads, wire n8n workflows, sync Closely, and humanize outreach copy.\n\nReady to set up your campaign?",
  });
  return id;
}

export function createThread(userId: string, title = 'New campaign setup') {
  const id = uid('t_');
  const now = Date.now();
  db.prepare(
    `INSERT INTO threads (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(id, userId, title, now, now);
  saveMessage(id, {
    role: 'assistant',
    kind: 'ready_prompt',
    content:
      "I'm OutNow — your outbound campaign agent. I research markets, find leads, wire n8n workflows, sync Closely, and humanize outreach copy.\n\nReady to set up your campaign?",
  });
  return id;
}

function buildWorkflowNodes(planId: string, closelyConnected: boolean): WorkflowNode[] {
  const plan = getPlan(planId);
  return [
    { id: 'n1', label: 'Trigger: Campaign setup', status: 'pending', detail: 'OutNow agent webhook' },
    { id: 'n2', label: 'ICP → Research', status: 'pending', detail: 'Live web browse + synthesis' },
    {
      id: 'n3',
      label: 'AI model API',
      status: 'pending',
      detail: llmStatus().active === 'local' ? 'Local synthesizer' : `${llmStatus().active} model`,
    },
    { id: 'n4', label: 'Lead discovery', status: 'pending', detail: process.env.APOLLO_API_KEY ? 'Apollo' : 'ICP matcher' },
    {
      id: 'n5',
      label: 'Closely sync',
      status: 'pending',
      detail: plan.closely && closelyConnected ? 'API sync' : 'Requires Pro + connect',
    },
    { id: 'n6', label: 'Email sequence', status: 'pending', detail: 'Automate outbound email' },
    {
      id: 'n7',
      label: 'LinkedIn sequence',
      status: 'pending',
      detail: plan.channels.includes('both') ? 'Connection + InMail' : 'Pro+ only',
    },
    {
      id: 'n8',
      label: 'Humanize copy',
      status: 'pending',
      detail: plan.quillbot ? 'LLM humanizer' : 'Pro+ only',
    },
    {
      id: 'n9',
      label: 'n8n launch',
      status: 'pending',
      detail: process.env.N8N_WEBHOOK_URL ? 'Live webhook' : 'Local record',
    },
  ];
}

export async function runCampaignPipeline(opts: {
  user: DbUser;
  threadId: string;
  icp: ICPProfile;
  getLeads: boolean;
}) {
  const { user, threadId, icp, getLeads } = opts;
  const plan = getPlan(user.plan);
  const replies: ChatMessageDTO[] = [];

  db.prepare('UPDATE threads SET title = ?, updated_at = ? WHERE id = ?').run(
    icp.industry ? `${icp.industry} campaign` : 'Campaign setup',
    Date.now(),
    threadId,
  );

  // Research (costs 5 credits)
  if (!spendCredits(user.id, 5, 'market_research')) {
    replies.push(
      saveMessage(threadId, {
        role: 'assistant',
        kind: 'credits',
        content: 'Research needs 5 credits. Buy more credits or upgrade your plan to continue.',
      }),
    );
    return { messages: replies, user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as DbUser) };
  }

  const researchMsg = saveMessage(threadId, {
    role: 'assistant',
    kind: 'research',
    content: 'Browsing the web and running market research…',
    researchSteps: [
      `Scanning market reports for ${icp.industry || 'your industry'}…`,
      `Mapping companies sized ${icp.companySize || 'target size'} in ${icp.geography || 'target regions'}…`,
      `Identifying decision-makers: ${icp.titles || 'target titles'}…`,
      `Pulling intent signals related to: ${icp.painPoints || 'stated pain points'}…`,
      `Calling ${llmStatus().active === 'local' ? 'local synthesizer' : llmStatus().active}…`,
    ],
  });
  replies.push(researchMsg);

  const research = await runMarketResearch(icp);
  replies.push(
    saveMessage(threadId, {
      role: 'assistant',
      kind: 'text',
      content: `**Research brief**\n${research.summary}\n\n**Angles**\n${research.angles.map((a) => `• ${a}`).join('\n')}${
        research.sources.length
          ? `\n\n**Sources**\n${research.sources
              .slice(0, 4)
              .map((s) => `• ${s.title}${s.url ? ` — ${s.url}` : ''}`)
              .join('\n')}`
          : ''
      }`,
    }),
  );

  // Workflow nodes
  let nodes = buildWorkflowNodes(user.plan, !!user.closely_connected).map((n, i) =>
    i < 3 ? { ...n, status: 'done' as const } : n,
  );
  const wf = saveMessage(threadId, {
    role: 'assistant',
    kind: 'workflow',
    content: 'Connecting nodes… running the n8n-style workflow and model calls.',
    nodes,
  });
  replies.push(wf);

  // Leads
  let leads: Lead[] = [];
  if (getLeads) {
    if (!spendCredits(user.id, 10, 'lead_discovery')) {
      replies.push(
        saveMessage(threadId, {
          role: 'assistant',
          kind: 'credits',
          content: 'Finding leads needs 10 credits. Buy more to continue, or uncheck Get leads.',
        }),
      );
    } else {
      leads = await findLeads(icp, Math.min(plan.maxLeads, 12));
      nodes = nodes.map((n) => (n.id === 'n4' ? { ...n, status: 'done' } : n));
      replies.push(
        saveMessage(threadId, {
          role: 'assistant',
          kind: 'leads',
          content: `Found ${leads.length} high-fit leads for ${icp.industry || 'your ICP'} (10 credits). Select who to enroll — ${plan.name} plan cap ${plan.maxLeads}.`,
          leads,
        }),
      );
    }
  } else {
    replies.push(
      saveMessage(threadId, {
        role: 'assistant',
        kind: 'text',
        content: 'Lead discovery skipped (Get leads unchecked).',
      }),
    );
  }

  // Outreach + humanize
  const sample = leads.find((l) => l.selected)?.name || 'there';
  const preview = plan.quillbot
    ? await draftOutreach(icp, sample)
    : {
        original: `Hi ${sample}, quick note on ${icp.product || 'what we’re building'} for ${icp.industry || 'your team'}.`,
        humanized: '',
      };

  nodes = nodes.map((n) => {
    if (n.id === 'n6') return { ...n, status: 'done' };
    if (n.id === 'n7') return { ...n, status: plan.channels.includes('both') ? 'done' : 'error' };
    if (n.id === 'n8') return { ...n, status: plan.quillbot ? 'done' : 'error' };
    return n;
  });

  const channelNote = plan.channels.includes('both')
    ? 'Email + LinkedIn sequences'
    : 'Email sequence only (upgrade to Pro for LinkedIn)';

  replies.push(
    saveMessage(threadId, {
      role: 'assistant',
      kind: 'outreach',
      content: `Drafting outreach. Channels: **${channelNote}**.${
        plan.closely
          ? user.closely_connected
            ? ' Closely connected — ready to sync.'
            : ' Connect Closely to automate enrollment.'
          : ' Closely requires Pro or Enterprise.'
      }${plan.quillbot ? ' Copy humanized via LLM.' : ' Humanization requires Pro+.'}`,
      humanizedPreview: plan.quillbot
        ? { original: preview.original, humanized: preview.humanized || preview.original }
        : undefined,
      nodes,
    }),
  );

  // Persist campaign
  const campaignId = uid('camp_');
  const now = Date.now();
  db.prepare(
    `INSERT INTO campaigns (id, user_id, thread_id, status, icp_json, leads_json, sequence_json, created_at, updated_at)
     VALUES (?, ?, ?, 'ready', ?, ?, ?, ?, ?)`,
  ).run(
    campaignId,
    user.id,
    threadId,
    JSON.stringify(icp),
    JSON.stringify(leads),
    JSON.stringify(preview),
    now,
    now,
  );

  // n8n
  try {
    const n8n = await triggerN8nWorkflow({
      userId: user.id,
      campaignId,
      icp,
      leads: leads.filter((l) => l.selected),
      channels: plan.channels,
    });
    db.prepare('UPDATE campaigns SET n8n_run_id = ?, status = ?, updated_at = ? WHERE id = ?').run(
      n8n.runId,
      'workflow_queued',
      Date.now(),
      campaignId,
    );
    nodes = nodes.map((n) => (n.id === 'n9' ? { ...n, status: 'done', detail: n8n.mode } : n));
    replies.push(
      saveMessage(threadId, {
        role: 'assistant',
        kind: 'status',
        content: `Workflow: ${n8n.message} (run ${n8n.runId}). Say **launch** to push to Closely, or open Credits / Helpline anytime.`,
        nodes,
      }),
    );
  } catch (err) {
    replies.push(
      saveMessage(threadId, {
        role: 'assistant',
        kind: 'text',
        content: `n8n trigger error: ${err instanceof Error ? err.message : 'unknown'}`,
      }),
    );
  }

  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as DbUser;
  return { messages: replies, user: publicUser(fresh), campaignId };
}

export async function launchCampaign(user: DbUser, threadId: string) {
  const campaign = db
    .prepare('SELECT * FROM campaigns WHERE user_id = ? AND thread_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(user.id, threadId) as
    | {
        id: string;
        icp_json: string;
        leads_json: string;
        sequence_json: string;
      }
    | undefined;

  if (!campaign) {
    return saveMessage(threadId, {
      role: 'assistant',
      kind: 'text',
      content: 'No campaign ready yet. Start with ICP setup first.',
    });
  }

  const plan = getPlan(user.plan);
  const leads = JSON.parse(campaign.leads_json || '[]') as Lead[];
  const sequence = JSON.parse(campaign.sequence_json || '{}') as { original?: string; humanized?: string };
  const icp = JSON.parse(campaign.icp_json || '{}') as ICPProfile;

  if (plan.closely && !user.closely_connected) {
    return saveMessage(threadId, {
      role: 'assistant',
      kind: 'text',
      content: 'Connect Closely first (sidebar → Closely), then say launch again.',
    });
  }

  const result = await syncClosely({
    apiKey: user.closely_api_key,
    leads,
    sequence: {
      email: sequence.humanized || sequence.original,
      linkedin: plan.channels.includes('both')
        ? `Hey — quick note on ${icp.product || 'this'}. Worth a chat?`
        : undefined,
    },
    campaignName: `${icp.industry || 'OutNow'} campaign`,
  });

  db.prepare('UPDATE campaigns SET status = ?, updated_at = ? WHERE id = ?').run(
    result.ok ? 'launched' : 'launch_failed',
    Date.now(),
    campaign.id,
  );

  return saveMessage(threadId, {
    role: 'assistant',
    kind: 'status',
    content: result.message,
  });
}

export async function freeformReply(user: DbUser, threadId: string, text: string) {
  const history = listMessages(threadId)
    .slice(-12)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })) as {
    role: 'assistant' | 'user';
    content: string;
  }[];

  const answer = await complete([
    {
      role: 'system',
      content:
        'You are OutNow, an outbound campaign agent. Help with ICP, research, leads, Closely, n8n, credits, and outreach. Be concise.',
    },
    ...history,
    { role: 'user', content: text },
  ]);

  return saveMessage(threadId, {
    role: 'assistant',
    kind: 'text',
    content: answer,
  });
}
