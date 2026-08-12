import type { PlanId } from '../types';
import './Blocks.css';

interface Props {
  content: string;
  preview?: { original: string; humanized: string };
  planId: PlanId;
  closelyConnected: boolean;
  onOpenClosely: () => void;
}

export default function OutreachBlock({
  content,
  preview,
  planId,
  closelyConnected,
  onOpenClosely,
}: Props) {
  return (
    <div className="outreach-block">
      <p className="msg-text">{formatBold(content)}</p>

      {preview && (
        <div className="humanize-pair">
          <div className="humanize-col">
            <div className="humanize-label">Draft</div>
            <p>{preview.original}</p>
          </div>
          <div className="humanize-col accent">
            <div className="humanize-label">QuillBot humanized</div>
            <p>{preview.humanized}</p>
          </div>
        </div>
      )}

      {!preview && (
        <div className="plan-note">QuillBot humanization is available on Pro & Enterprise.</div>
      )}

      {(planId === 'pro' || planId === 'enterprise') && !closelyConnected && (
        <button type="button" className="block-primary" onClick={onOpenClosely}>
          Connect Closely account
        </button>
      )}
    </div>
  );
}

function formatBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}
