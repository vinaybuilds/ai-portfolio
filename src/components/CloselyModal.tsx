import { Link2 } from 'lucide-react';
import './Modal.css';

interface Props {
  onClose: () => void;
  connected: boolean;
  allowed: boolean;
  onConnect: () => void;
}

export default function CloselyModal({ onClose, connected, allowed, onConnect }: Props) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="modal-head">
          <h2>Closely integration</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="modal-sub">
          Connect Closely to automate email & LinkedIn outreach sequences from OutNow campaigns.
        </p>

        {!allowed ? (
          <div className="closely-locked">
            Closely sync is available on <strong>Pro</strong> and <strong>Enterprise</strong>.
            Upgrade from Plans & limits.
          </div>
        ) : connected ? (
          <div className="closely-ok">
            <Link2 size={18} />
            Closely account connected. Campaigns will enroll selected leads automatically.
          </div>
        ) : (
          <button
            type="button"
            className="modal-primary"
            onClick={() => {
              onConnect();
            }}
          >
            Connect Closely account
          </button>
        )}
      </div>
    </div>
  );
}
