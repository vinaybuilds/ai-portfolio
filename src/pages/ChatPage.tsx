import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPlan } from '../data/plans';
import {
  SAMPLE_LEADS,
  buildResearchSteps,
  buildWorkflowNodes,
  humanizeMessage,
  uid,
} from '../data/agent';
import type {
  AgentStep,
  ChatMessage,
  ChatThread,
  ICPProfile,
  Lead,
  WorkflowNode,
} from '../types';
import Sidebar from '../components/Sidebar';
import MessageList from '../components/MessageList';
import ChatInput from '../components/ChatInput';
import CreditsModal from '../components/CreditsModal';
import SupportHelpline from '../components/SupportHelpline';
import CloselyModal from '../components/CloselyModal';
import './ChatPage.css';

const emptyIcp: ICPProfile = {
  industry: '',
  companySize: '',
  titles: '',
  geography: '',
  painPoints: '',
  product: '',
};

function welcomeMessage(): ChatMessage {
  return {
    id: uid(),
    role: 'assistant',
    kind: 'ready_prompt',
    content:
      "I'm OutNow — your outbound campaign agent. I research markets, find leads, wire n8n workflows, sync Closely, and humanize copy with QuillBot.\n\nReady to set up your campaign?",
    timestamp: Date.now(),
  };
}

export default function ChatPage() {
  const { user, spendCredits, connectClosely } = useAuth();
  const plan = getPlan(user?.plan ?? 'free');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [threads, setThreads] = useState<ChatThread[]>(() => [
    { id: 't1', title: 'New campaign setup', createdAt: Date.now(), updatedAt: Date.now() },
  ]);
  const [activeThreadId, setActiveThreadId] = useState('t1');
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage()]);
  const [step, setStep] = useState<AgentStep>('awaiting_ready');
  const [, setIcp] = useState<ICPProfile>(emptyIcp);
  const [typing, setTyping] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [closelyOpen, setCloselyOpen] = useState(false);
  const [getLeadsChecked, setGetLeadsChecked] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const push = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    setMessages((prev) => [...prev, { ...msg, id: uid(), timestamp: Date.now() }]);
  }, []);

  const delay = useCallback((ms: number, fn: () => void) => {
    const t = window.setTimeout(fn, ms);
    timers.current.push(t);
  }, []);

  const updateThreadTitle = useCallback(
    (title: string) => {
      setThreads((prev) =>
        prev.map((th) =>
          th.id === activeThreadId ? { ...th, title, updatedAt: Date.now() } : th,
        ),
      );
    },
    [activeThreadId],
  );

  const startNewChat = () => {
    clearTimers();
    const id = uid();
    setThreads((prev) => [
      { id, title: 'New campaign setup', createdAt: Date.now(), updatedAt: Date.now() },
      ...prev,
    ]);
    setActiveThreadId(id);
    setMessages([welcomeMessage()]);
    setStep('awaiting_ready');
    setIcp(emptyIcp);
    setTyping(false);
    setGetLeadsChecked(true);
  };

  const runResearch = (profile: ICPProfile) => {
    setStep('research');
    setTyping(true);
    const steps = buildResearchSteps(profile);
    delay(600, () => {
      setTyping(false);
      push({
        role: 'assistant',
        kind: 'research',
        content: 'Browsing the web and running market research…',
        researchSteps: steps,
      });
      delay(steps.length * 700 + 800, () => runWorkflow(profile));
    });
  };

  const runWorkflow = (profile: ICPProfile) => {
    setStep('workflow');
    setTyping(true);
    const nodes = buildWorkflowNodes(profile, plan.closely && !!user?.closelyConnected, plan.quillbot);
    delay(700, () => {
      setTyping(false);
      const msgId = uid();
      push({
        role: 'assistant',
        kind: 'workflow',
        content:
          'Connecting nodes… spinning up an n8n workflow and calling ChatGPT 5.6 / Claude 4.7 for messaging strategy.',
        nodes,
      });
      // animate nodes by updating the last workflow message
      nodes.forEach((_, i) => {
        delay((i + 1) * 650, () => {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.kind !== 'workflow' || !m.nodes) return m;
              // update the most recent workflow msg
              const isLast =
                m.id ===
                [...prev].reverse().find((x) => x.kind === 'workflow')?.id;
              if (!isLast) return m;
              const nextNodes: WorkflowNode[] = m.nodes.map((n, idx) => {
                if (idx < i) return { ...n, status: 'done' };
                if (idx === i) return { ...n, status: 'running' };
                return n;
              });
              return { ...m, nodes: nextNodes, id: m.id || msgId };
            }),
          );
        });
      });
      delay(nodes.length * 650 + 900, () => {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.kind !== 'workflow' || !m.nodes) return m;
            const isLast =
              m.id === [...prev].reverse().find((x) => x.kind === 'workflow')?.id;
            if (!isLast) return m;
            return {
              ...m,
              nodes: m.nodes.map((n) => ({
                ...n,
                status:
                  (!plan.closely && n.id === 'n5') || (!plan.quillbot && n.id === 'n8')
                    ? 'error'
                    : 'done',
              })),
            };
          }),
        );
        runLeads(profile);
      });
    });
  };

  const runLeads = (profile: ICPProfile) => {
    setStep('leads');
    if (!getLeadsChecked) {
      push({
        role: 'assistant',
        kind: 'text',
        content:
          'Lead discovery skipped (Get leads unchecked). You can still configure outreach sequences manually or buy a lead pack from Credits.',
      });
      delay(500, () => runOutreach(profile, []));
      return;
    }

    const cost = 10;
    if (!spendCredits(cost)) {
      push({
        role: 'assistant',
        kind: 'credits',
        content: `Finding leads costs ${cost} credits. You’re out of credits — buy more to continue, or upgrade your plan.`,
      });
      setCreditsOpen(true);
      return;
    }

    setTyping(true);
    delay(900, () => {
      setTyping(false);
      const capped = SAMPLE_LEADS.slice(0, Math.min(plan.maxLeads, SAMPLE_LEADS.length));
      push({
        role: 'assistant',
        kind: 'leads',
        content: `Found ${capped.length} high-fit leads for ${profile.industry || 'your ICP'} (used ${cost} credits). Select who to enroll — limited by your ${plan.name} plan (${plan.maxLeads} leads max).`,
        leads: capped,
      });
      delay(400, () => runOutreach(profile, capped.filter((l) => l.selected)));
    });
  };

  const runOutreach = (profile: ICPProfile, leads: Lead[]) => {
    setStep('outreach');
    setTyping(true);
    delay(800, () => {
      setTyping(false);
      const sample = leads[0]?.name ?? 'there';
      const preview = plan.quillbot
        ? humanizeMessage(profile.product, sample)
        : undefined;

      const channelNote =
        plan.channels.includes('both') || plan.channels.includes('linkedin')
          ? 'Email + LinkedIn sequences'
          : 'Email sequence only (upgrade to Pro for LinkedIn)';

      push({
        role: 'assistant',
        kind: 'outreach',
        content: `Drafting outreach. Channels on your plan: **${channelNote}**.${
          plan.closely
            ? user?.closelyConnected
              ? ' Closely is connected — sequences will sync automatically.'
              : ' Connect Closely to automate enrollment.'
            : ' Closely sync requires Pro or Enterprise.'
        }${
          plan.quillbot
            ? ' Routing copy through QuillBot to humanize messages.'
            : ' QuillBot humanization requires Pro or Enterprise.'
        }`,
        humanizedPreview: preview,
      });

      if (!plan.closely || !user?.closelyConnected) {
        // soft prompt
      }

      delay(600, () => {
        setStep('complete');
        push({
          role: 'assistant',
          kind: 'text',
          content:
            'Campaign scaffold is ready. Say “launch” to activate, “new campaign” to start over, or open Pricing / Credits anytime from the sidebar. Need help? Use the helpline.',
        });
      });
    });
  };

  const handleReady = (yes: boolean) => {
    if (step !== 'awaiting_ready') return;
    push({ role: 'user', kind: 'text', content: yes ? "Yes, let's set it up" : 'Not yet' });
    if (!yes) {
      setTyping(true);
      delay(500, () => {
        setTyping(false);
        push({
          role: 'assistant',
          kind: 'text',
          content: 'No rush. When you’re ready, type “start campaign” or click Yes above.',
        });
      });
      return;
    }
    setStep('icp');
    setTyping(true);
    delay(600, () => {
      setTyping(false);
      push({
        role: 'assistant',
        kind: 'icp_form',
        content:
          'Great. Tell me about your Ideal Customer Profile (ICP). I’ll use this to research the market and find leads.',
        icp: emptyIcp,
      });
    });
  };

  const handleIcpSubmit = (profile: ICPProfile) => {
    setIcp(profile);
    updateThreadTitle(profile.industry ? `${profile.industry} campaign` : 'Campaign setup');
    push({
      role: 'user',
      kind: 'text',
      content: `ICP → Industry: ${profile.industry}; Size: ${profile.companySize}; Titles: ${profile.titles}; Geo: ${profile.geography}; Pain: ${profile.painPoints}; Product: ${profile.product}`,
    });
    runResearch(profile);
  };

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    push({ role: 'user', kind: 'text', content: trimmed });

    const lower = trimmed.toLowerCase();

    if (lower.includes('start') || lower.includes('ready') || lower.includes('campaign')) {
      if (step === 'awaiting_ready' || step === 'complete' || step === 'welcome') {
        handleReady(true);
        return;
      }
    }

    if (lower.includes('launch') && step === 'complete') {
      setTyping(true);
      delay(700, () => {
        setTyping(false);
        const ok = plan.closely && user?.closelyConnected;
        push({
          role: 'assistant',
          kind: 'text',
          content: ok
            ? 'Campaign launched in Closely. Sequences are live for selected leads. I’ll keep optimizing replies as signals come in.'
            : plan.closely
              ? 'Almost — connect your Closely account first (sidebar → Closely), then say “launch” again.'
              : 'Launch queued for email-only mode on Free. Upgrade to Pro to push LinkedIn + Closely automation.',
        });
      });
      return;
    }

    if (lower.includes('new campaign')) {
      startNewChat();
      return;
    }

    if (lower.includes('credit') || lower.includes('buy')) {
      setCreditsOpen(true);
      push({
        role: 'assistant',
        kind: 'text',
        content: 'Opening credits & limits. You can also upgrade plans for higher lead caps and Closely/QuillBot.',
      });
      return;
    }

    if (lower.includes('help') || lower.includes('support') || lower.includes('helpline')) {
      setSupportOpen(true);
      return;
    }

    setTyping(true);
    delay(700, () => {
      setTyping(false);
      push({
        role: 'assistant',
        kind: 'text',
        content:
          step === 'icp'
            ? 'Please complete the ICP form above, or describe your ICP in chat and I’ll map it.'
            : 'I can set up campaigns, find leads, sync Closely, humanize via QuillBot, or open Credits / Helpline. Try “start campaign”.',
      });
    });
  };

  const toggleLead = (leadId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.kind !== 'leads' || !m.leads) return m;
        return {
          ...m,
          leads: m.leads.map((l) => (l.id === leadId ? { ...l, selected: !l.selected } : l)),
        };
      }),
    );
  };

  const activeTitle = useMemo(
    () => threads.find((t) => t.id === activeThreadId)?.title ?? 'OutNow AI',
    [threads, activeThreadId],
  );

  return (
    <div className={`chat-shell ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={(id) => {
          setActiveThreadId(id);
        }}
        onNewChat={startNewChat}
        onOpenCredits={() => setCreditsOpen(true)}
        onOpenSupport={() => setSupportOpen(true)}
        onOpenClosely={() => setCloselyOpen(true)}
        getLeadsChecked={getLeadsChecked}
        onToggleGetLeads={() => setGetLeadsChecked((v) => !v)}
      />

      <main className="chat-main">
        <header className="chat-topbar">
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            ☰
          </button>
          <div className="chat-title">{activeTitle}</div>
          <div className="topbar-meta">
            <span className="plan-chip">{plan.name}</span>
            <span className="credits-chip">{user?.credits ?? 0} credits</span>
          </div>
        </header>

        <MessageList
          messages={messages}
          typing={typing}
          onReady={handleReady}
          onIcpSubmit={handleIcpSubmit}
          onToggleLead={toggleLead}
          onOpenCredits={() => setCreditsOpen(true)}
          onOpenClosely={() => setCloselyOpen(true)}
          planId={plan.id}
          closelyConnected={!!user?.closelyConnected}
        />
        <div ref={bottomRef} />

        <ChatInput onSend={handleSend} disabled={typing} />
      </main>

      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
      {supportOpen && <SupportHelpline onClose={() => setSupportOpen(false)} />}
      {closelyOpen && (
        <CloselyModal
          onClose={() => setCloselyOpen(false)}
          connected={!!user?.closelyConnected}
          allowed={plan.closely}
          onConnect={connectClosely}
        />
      )}
    </div>
  );
}
