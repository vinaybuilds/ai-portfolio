import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, publicUser, type DbUser } from './db.js';
import {
  addCredits,
  authMiddleware,
  loginUser,
  providerLogin,
  registerUser,
  setUserPlan,
  signToken,
  type AuthRequest,
} from './auth.js';
import {
  createThread,
  ensureWelcomeThread,
  freeformReply,
  launchCampaign,
  listMessages,
  runCampaignPipeline,
} from './agent.js';
import { llmStatus } from './llm.js';
import { CREDIT_PACKS, PLANS, getPlan, type ICPProfile, type PlanId, uid } from '../shared/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 8787);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    llm: llmStatus(),
    integrations: {
      n8n: !!process.env.N8N_WEBHOOK_URL,
      closely: !!process.env.CLOSELY_API_KEY,
      apollo: !!process.env.APOLLO_API_KEY,
    },
  });
});

app.get('/api/plans', (_req, res) => {
  res.json({ plans: PLANS, packs: CREDIT_PACKS });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };
    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return res.status(400).json({ error: 'Name, email, and password required' });
    }
    const user = registerUser(name.trim(), email.trim(), password);
    const token = signToken(user.id);
    ensureWelcomeThread(user.id);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Register failed' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password?.trim()) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    const user = loginUser(email.trim(), password);
    const token = signToken(user.id);
    ensureWelcomeThread(user.id);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Login failed' });
  }
});

app.post('/api/auth/oauth', (req, res) => {
  const { provider, name } = req.body as { provider?: 'google' | 'apple'; name?: string };
  if (provider !== 'google' && provider !== 'apple') {
    return res.status(400).json({ error: 'Invalid provider' });
  }
  // Production: exchange Google/Apple ID token here. Dev: create provider session.
  const user = providerLogin(provider, name);
  const token = signToken(user.id);
  ensureWelcomeThread(user.id);
  res.json({ token, user: publicUser(user) });
});

app.get('/api/me', authMiddleware, (req: AuthRequest, res) => {
  res.json({ user: req.user, llm: llmStatus() });
});

app.get('/api/threads', authMiddleware, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT id, title, created_at, updated_at FROM threads WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user!.id);
  res.json({
    threads: rows.map((r) => {
      const row = r as { id: string; title: string; created_at: number; updated_at: number };
      return {
        id: row.id,
        title: row.title,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }),
  });
});

app.post('/api/threads', authMiddleware, (req: AuthRequest, res) => {
  const id = createThread(req.user!.id);
  res.json({ threadId: id, messages: listMessages(id) });
});

app.get('/api/threads/:id/messages', authMiddleware, (req: AuthRequest, res) => {
  const thread = db
    .prepare('SELECT id FROM threads WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user!.id);
  if (!thread) return res.status(404).json({ error: 'Thread not found' });
  res.json({ messages: listMessages(req.params.id) });
});

app.post('/api/chat', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { threadId, message, action, icp, getLeads = true } = req.body as {
      threadId?: string;
      message?: string;
      action?: 'ready_yes' | 'ready_no' | 'submit_icp' | 'launch' | 'text';
      icp?: ICPProfile;
      getLeads?: boolean;
    };

    let tid = threadId;
    if (!tid) tid = ensureWelcomeThread(req.user!.id);
    const owned = db
      .prepare('SELECT id FROM threads WHERE id = ? AND user_id = ?')
      .get(tid, req.user!.id);
    if (!owned) return res.status(404).json({ error: 'Thread not found' });

    const userRow = req.dbUser!;

    if (action === 'ready_yes' || (message && /^(yes|start|ready)/i.test(message.trim()))) {
      // Persist user affirmation if provided
      if (message) {
        db.prepare(
          `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
           VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
        ).run(uid('m_'), tid, message, Date.now());
      } else {
        db.prepare(
          `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
           VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
        ).run(uid('m_'), tid, "Yes, let's set it up", Date.now());
      }
      db.prepare(
        `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
         VALUES (?, ?, 'assistant', 'icp_form', ?, ?, ?)`,
      ).run(
        uid('m_'),
        tid,
        'Great. Tell me about your Ideal Customer Profile (ICP). I’ll research the market and find leads.',
        JSON.stringify({
          icp: {
            industry: '',
            companySize: '51–200',
            titles: '',
            geography: '',
            painPoints: '',
            product: '',
          },
        }),
        Date.now(),
      );
      return res.json({
        messages: listMessages(tid),
        user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id) as DbUser),
      });
    }

    if (action === 'ready_no') {
      db.prepare(
        `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
         VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
      ).run(uid('m_'), tid, 'Not yet', Date.now());
      db.prepare(
        `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
         VALUES (?, ?, 'assistant', 'text', ?, '{}', ?)`,
      ).run(
        uid('m_'),
        tid,
        'No rush. When you’re ready, type “start campaign” or click Yes.',
        Date.now(),
      );
      return res.json({ messages: listMessages(tid), user: publicUser(userRow) });
    }

    if (action === 'submit_icp' && icp) {
      db.prepare(
        `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
         VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
      ).run(
        uid('m_'),
        tid,
        `ICP → Industry: ${icp.industry}; Size: ${icp.companySize}; Titles: ${icp.titles}; Geo: ${icp.geography}; Pain: ${icp.painPoints}; Product: ${icp.product}`,
        Date.now(),
      );
      const result = await runCampaignPipeline({
        user: userRow,
        threadId: tid,
        icp,
        getLeads: !!getLeads,
      });
      return res.json({
        messages: listMessages(tid),
        user: result.user,
        campaignId: result.campaignId,
      });
    }

    if (action === 'launch' || (message && /\blaunch\b/i.test(message))) {
      if (message) {
        db.prepare(
          `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
           VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
        ).run(uid('m_'), tid, message, Date.now());
      }
      await launchCampaign(userRow, tid);
      return res.json({
        messages: listMessages(tid),
        user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id) as DbUser),
      });
    }

    const text = (message || '').trim();
    if (!text) return res.status(400).json({ error: 'Empty message' });

    db.prepare(
      `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
       VALUES (?, ?, 'user', 'text', ?, '{}', ?)`,
    ).run(uid('m_'), tid, text, Date.now());

    if (/start campaign|ready|set up/i.test(text)) {
      db.prepare(
        `INSERT INTO messages (id, thread_id, role, kind, content, payload, created_at)
         VALUES (?, ?, 'assistant', 'icp_form', ?, ?, ?)`,
      ).run(
        uid('m_'),
        tid,
        'Great. Tell me about your Ideal Customer Profile (ICP).',
        JSON.stringify({
          icp: {
            industry: '',
            companySize: '51–200',
            titles: '',
            geography: '',
            painPoints: '',
            product: '',
          },
        }),
        Date.now(),
      );
      return res.json({ messages: listMessages(tid), user: publicUser(userRow) });
    }

    await freeformReply(userRow, tid, text);
    res.json({
      messages: listMessages(tid),
      user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id) as DbUser),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Chat failed' });
  }
});

app.post('/api/credits/buy', authMiddleware, (req: AuthRequest, res) => {
  const { packId } = req.body as { packId?: string };
  const pack = CREDIT_PACKS.find((p) => p.id === packId);
  if (!pack) return res.status(400).json({ error: 'Invalid pack' });
  // Stripe hook point: verify payment intent here before granting credits.
  const credits = addCredits(req.user!.id, pack.credits, `purchase:${pack.id}`);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as DbUser;
  res.json({ user: publicUser(user), credits, note: 'Demo purchase granted (wire Stripe for live billing).' });
});

app.post('/api/plan', authMiddleware, (req: AuthRequest, res) => {
  const { plan } = req.body as { plan?: PlanId };
  if (!plan || !getPlan(plan)) return res.status(400).json({ error: 'Invalid plan' });
  const user = setUserPlan(req.user!.id, plan);
  res.json({ user: publicUser(user) });
});

app.post('/api/closely/connect', authMiddleware, (req: AuthRequest, res) => {
  const plan = getPlan(req.user!.plan);
  if (!plan.closely) {
    return res.status(403).json({ error: 'Closely requires Pro or Enterprise' });
  }
  const { apiKey } = req.body as { apiKey?: string };
  db.prepare('UPDATE users SET closely_connected = 1, closely_api_key = ? WHERE id = ?').run(
    apiKey || process.env.CLOSELY_API_KEY || null,
    req.user!.id,
  );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as DbUser;
  res.json({
    user: publicUser(user),
    mode: apiKey || process.env.CLOSELY_API_KEY ? 'live' : 'simulated',
  });
});

app.post('/api/leads/toggle', authMiddleware, (req: AuthRequest, res) => {
  const { threadId, leadId, selected } = req.body as {
    threadId?: string;
    leadId?: string;
    selected?: boolean;
  };
  if (!threadId || !leadId) return res.status(400).json({ error: 'threadId and leadId required' });
  const msgs = listMessages(threadId);
  const leadMsg = [...msgs].reverse().find((m) => m.kind === 'leads' && m.leads);
  if (!leadMsg?.leads) return res.status(404).json({ error: 'No leads message' });
  leadMsg.leads = leadMsg.leads.map((l) => (l.id === leadId ? { ...l, selected: !!selected } : l));
  db.prepare('UPDATE messages SET payload = ? WHERE id = ?').run(
    JSON.stringify({
      leads: leadMsg.leads,
      nodes: leadMsg.nodes,
      researchSteps: leadMsg.researchSteps,
      humanizedPreview: leadMsg.humanizedPreview,
      icp: leadMsg.icp,
    }),
    leadMsg.id,
  );
  const campaign = db
    .prepare('SELECT id, leads_json FROM campaigns WHERE thread_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(threadId) as { id: string; leads_json: string } | undefined;
  if (campaign) {
    db.prepare('UPDATE campaigns SET leads_json = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(leadMsg.leads),
      Date.now(),
      campaign.id,
    );
  }
  res.json({ leads: leadMsg.leads });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`OutNow API on http://0.0.0.0:${PORT}`);
  console.log(`LLM mode: ${llmStatus().active}`);
});
