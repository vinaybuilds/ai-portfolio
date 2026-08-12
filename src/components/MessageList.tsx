import type { ChatMessage, ICPProfile, PlanId } from '../types';
import ReadyPrompt from './ReadyPrompt';
import IcpForm from './IcpForm';
import ResearchBlock from './ResearchBlock';
import WorkflowBlock from './WorkflowBlock';
import LeadsBlock from './LeadsBlock';
import OutreachBlock from './OutreachBlock';
import './MessageList.css';

interface Props {
  messages: ChatMessage[];
  typing: boolean;
  onReady: (yes: boolean) => void;
  onIcpSubmit: (icp: ICPProfile) => void;
  onToggleLead: (id: string) => void;
  onOpenCredits: () => void;
  onOpenClosely: () => void;
  planId: PlanId;
  closelyConnected: boolean;
}

export default function MessageList({
  messages,
  typing,
  onReady,
  onIcpSubmit,
  onToggleLead,
  onOpenCredits,
  onOpenClosely,
  planId,
  closelyConnected,
}: Props) {
  return (
    <div className="message-list">
      <div className="message-inner">
        {messages.map((m) => (
          <div key={m.id} className={`msg-row ${m.role} fade-up`}>
            {m.role === 'assistant' && (
              <div className="msg-avatar" aria-hidden>
                ON
              </div>
            )}
            <div className="msg-body">
              {m.role === 'assistant' && <div className="msg-label">OutNow</div>}
              {m.kind === 'ready_prompt' ? (
                <ReadyPrompt content={m.content} onReady={onReady} />
              ) : m.kind === 'icp_form' ? (
                <>
                  <p className="msg-text">{m.content}</p>
                  <IcpForm onSubmit={onIcpSubmit} />
                </>
              ) : m.kind === 'research' ? (
                <ResearchBlock content={m.content} steps={m.researchSteps ?? []} />
              ) : m.kind === 'workflow' ? (
                <WorkflowBlock content={m.content} nodes={m.nodes ?? []} />
              ) : m.kind === 'leads' ? (
                <LeadsBlock content={m.content} leads={m.leads ?? []} onToggle={onToggleLead} />
              ) : m.kind === 'outreach' ? (
                <OutreachBlock
                  content={m.content}
                  preview={m.humanizedPreview}
                  planId={planId}
                  closelyConnected={closelyConnected}
                  onOpenClosely={onOpenClosely}
                />
              ) : m.kind === 'credits' ? (
                <div>
                  <p className="msg-text">{m.content}</p>
                  <button type="button" className="inline-cta" onClick={onOpenCredits}>
                    Buy credits
                  </button>
                </div>
              ) : (
                <p className="msg-text">{formatText(m.content)}</p>
              )}
            </div>
          </div>
        ))}

        {typing && (
          <div className="msg-row assistant fade-up">
            <div className="msg-avatar">ON</div>
            <div className="msg-body">
              <div className="msg-label">OutNow</div>
              <div className="typing">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function formatText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}
