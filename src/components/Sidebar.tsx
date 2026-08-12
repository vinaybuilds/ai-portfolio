import { Link } from 'react-router-dom';
import {
  PanelLeft,
  Plus,
  MessageSquare,
  Coins,
  Headset,
  Link2,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPlan } from '../data/plans';
import type { ChatThread } from '../types';
import './Sidebar.css';

interface Props {
  open: boolean;
  onToggle: () => void;
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onNewChat: () => void;
  onOpenCredits: () => void;
  onOpenSupport: () => void;
  onOpenClosely: () => void;
  getLeadsChecked: boolean;
  onToggleGetLeads: () => void;
}

export default function Sidebar({
  open,
  onToggle,
  threads,
  activeThreadId,
  onSelectThread,
  onNewChat,
  onOpenCredits,
  onOpenSupport,
  onOpenClosely,
  getLeadsChecked,
  onToggleGetLeads,
}: Props) {
  const { user, logout } = useAuth();
  const plan = getPlan(user?.plan ?? 'free');

  return (
    <aside className={`sidebar ${open ? 'open' : 'closed'}`}>
      <div className="sidebar-top">
        <button type="button" className="sidebar-new" onClick={onNewChat}>
          <Plus size={16} />
          New campaign
        </button>
        <button type="button" className="sidebar-icon" onClick={onToggle} aria-label="Collapse sidebar">
          <PanelLeft size={18} />
        </button>
      </div>

      <div className="sidebar-brand">
        <div className="sidebar-logo">ON</div>
        <div>
          <div className="sidebar-brand-name">OutNow AI</div>
          <div className="sidebar-brand-sub">{plan.name} plan</div>
        </div>
      </div>

      <div className="sidebar-section-label">Chats</div>
      <nav className="sidebar-threads">
        {threads.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`thread-item ${t.id === activeThreadId ? 'active' : ''}`}
            onClick={() => onSelectThread(t.id)}
          >
            <MessageSquare size={15} />
            <span>{t.title}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <label className="leads-toggle">
          <input type="checkbox" checked={getLeadsChecked} onChange={onToggleGetLeads} />
          <span>Get leads</span>
        </label>

        <button type="button" className="sidebar-link" onClick={onOpenCredits}>
          <Coins size={16} />
          Get more credits
          <span className="pill">{user?.credits ?? 0}</span>
        </button>

        <Link to="/pricing" className="sidebar-link">
          <Sparkles size={16} />
          Plans & limits
        </Link>

        <button type="button" className="sidebar-link" onClick={onOpenClosely}>
          <Link2 size={16} />
          Closely
          <span className={`dot ${user?.closelyConnected ? 'on' : ''}`} />
        </button>

        <button type="button" className="sidebar-link" onClick={onOpenSupport}>
          <Headset size={16} />
          Customer helpline
        </button>

        <div className="sidebar-user">
          <div className="avatar">{(user?.name ?? 'U').slice(0, 1).toUpperCase()}</div>
          <div className="user-meta">
            <div className="user-name">{user?.name}</div>
            <div className="user-email">{user?.email}</div>
          </div>
          <button type="button" className="sidebar-icon" onClick={logout} aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
