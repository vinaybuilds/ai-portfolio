import type { Lead } from '../types';
import './Blocks.css';

interface Props {
  content: string;
  leads: Lead[];
  onToggle: (id: string) => void;
}

export default function LeadsBlock({ content, leads, onToggle }: Props) {
  const selected = leads.filter((l) => l.selected).length;
  return (
    <div className="leads-block">
      <p className="msg-text">{content}</p>
      <div className="leads-table">
        <div className="leads-head">
          <span>Prospects</span>
          <span>{selected} selected</span>
        </div>
        {leads.map((lead) => (
          <label key={lead.id} className="lead-row">
            <input
              type="checkbox"
              checked={lead.selected}
              onChange={() => onToggle(lead.id)}
            />
            <div className="lead-main">
              <div className="lead-name">{lead.name}</div>
              <div className="lead-meta">
                {lead.title} · {lead.company}
              </div>
            </div>
            <div className="lead-score">{lead.score}</div>
          </label>
        ))}
      </div>
    </div>
  );
}
