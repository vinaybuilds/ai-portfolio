import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPlan } from '../data/plans';
import { api } from '../lib/api';
import type { ChatMessage, ChatThread, ICPProfile } from '../types';
import Sidebar from '../components/Sidebar';
import MessageList from '../components/MessageList';
import ChatInput from '../components/ChatInput';
import CreditsModal from '../components/CreditsModal';
import SupportHelpline from '../components/SupportHelpline';
import CloselyModal from '../components/CloselyModal';
import './ChatPage.css';

export default function ChatPage() {
  const { user, setUser, connectClosely } = useAuth();
  const plan = getPlan(user?.plan ?? 'free');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [closelyOpen, setCloselyOpen] = useState(false);
  const [getLeadsChecked, setGetLeadsChecked] = useState(true);
  const [bootError, setBootError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const loadThreads = useCallback(async () => {
    const data = await api<{ threads: ChatThread[] }>('/threads');
    setThreads(data.threads);
    return data.threads;
  }, []);

  const loadMessages = useCallback(async (threadId: string) => {
    const data = await api<{ messages: ChatMessage[] }>(`/threads/${threadId}/messages`);
    setMessages(data.messages);
    setActiveThreadId(threadId);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const list = await loadThreads();
        if (list[0]) await loadMessages(list[0].id);
        else {
          const created = await api<{ threadId: string; messages: ChatMessage[] }>('/threads', {
            method: 'POST',
          });
          setThreads([
            {
              id: created.threadId,
              title: 'New campaign setup',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ]);
          setActiveThreadId(created.threadId);
          setMessages(created.messages);
        }
      } catch (err) {
        setBootError(err instanceof Error ? err.message : 'Failed to load chat');
      }
    })();
  }, [loadThreads, loadMessages]);

  const chat = async (body: Record<string, unknown>) => {
    if (!activeThreadId) return;
    setTyping(true);
    try {
      const data = await api<{ messages: ChatMessage[]; user: typeof user }>(`/chat`, {
        method: 'POST',
        body: JSON.stringify({ threadId: activeThreadId, getLeads: getLeadsChecked, ...body }),
      });
      setMessages(data.messages);
      if (data.user) setUser(data.user);
      const refreshed = await loadThreads();
      setThreads(refreshed);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          kind: 'text',
          content: err instanceof Error ? err.message : 'Something went wrong',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const startNewChat = async () => {
    const created = await api<{ threadId: string; messages: ChatMessage[] }>('/threads', {
      method: 'POST',
    });
    await loadThreads();
    setActiveThreadId(created.threadId);
    setMessages(created.messages);
  };

  const handleReady = (yes: boolean) => {
    void chat({ action: yes ? 'ready_yes' : 'ready_no' });
  };

  const handleIcpSubmit = (icp: ICPProfile) => {
    void chat({ action: 'submit_icp', icp });
  };

  const handleSend = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes('credit') || lower.includes('buy')) {
      setCreditsOpen(true);
    }
    if (lower.includes('help') || lower.includes('helpline') || lower.includes('support')) {
      setSupportOpen(true);
    }
    if (/\blaunch\b/i.test(text)) {
      void chat({ action: 'launch', message: text });
      return;
    }
    void chat({ action: 'text', message: text });
  };

  const toggleLead = async (leadId: string) => {
    if (!activeThreadId) return;
    const current = messages.find((m) => m.kind === 'leads' && m.leads?.some((l) => l.id === leadId));
    const lead = current?.leads?.find((l) => l.id === leadId);
    if (!lead) return;
    const selected = !lead.selected;
    setMessages((prev) =>
      prev.map((m) => {
        if (m.kind !== 'leads' || !m.leads) return m;
        return {
          ...m,
          leads: m.leads.map((l) => (l.id === leadId ? { ...l, selected } : l)),
        };
      }),
    );
    try {
      await api('/leads/toggle', {
        method: 'POST',
        body: JSON.stringify({ threadId: activeThreadId, leadId, selected }),
      });
    } catch {
      /* keep optimistic UI */
    }
  };

  const activeTitle = useMemo(
    () => threads.find((t) => t.id === activeThreadId)?.title ?? 'OutNow AI',
    [threads, activeThreadId],
  );

  if (bootError) {
    return (
      <div className="chat-shell" style={{ placeItems: 'center', display: 'grid' }}>
        <p style={{ color: '#f87171' }}>{bootError}. Is the API running on :8787?</p>
      </div>
    );
  }

  return (
    <div className={`chat-shell ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        threads={threads}
        activeThreadId={activeThreadId || ''}
        onSelectThread={(id) => {
          void loadMessages(id);
        }}
        onNewChat={() => {
          void startNewChat();
        }}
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
          onToggleLead={(id) => {
            void toggleLead(id);
          }}
          onOpenCredits={() => setCreditsOpen(true)}
          onOpenClosely={() => setCloselyOpen(true)}
          planId={plan.id}
          closelyConnected={!!user?.closelyConnected}
        />
        <div ref={bottomRef} />

        <ChatInput onSend={handleSend} disabled={typing || !activeThreadId} />
      </main>

      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
      {supportOpen && <SupportHelpline onClose={() => setSupportOpen(false)} />}
      {closelyOpen && (
        <CloselyModal
          onClose={() => setCloselyOpen(false)}
          connected={!!user?.closelyConnected}
          allowed={plan.closely}
          onConnect={async (apiKey) => {
            await connectClosely(apiKey);
          }}
        />
      )}
    </div>
  );
}
