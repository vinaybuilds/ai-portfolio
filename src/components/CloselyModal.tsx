import { useState } from 'react';
import { Link2 } from 'lucide-react';
import './Modal.css';

interface Props {
  onClose: () => void;
  connected: boolean;
  allowed: boolean;
  onConnect: (apiKey?: string) => Promise<void> | void;
}

export default function CloselyModal({ onClose, connected, allowed, onConnect }: Props) {
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      await onConnect(apiKey.trim() || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connect failed');
    } finally {
      setBusy(false);
    }
  };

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
          <>
            <label className="modal-field">
              <span>Closely API key (optional)</span>
              <input
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Leave blank to use server CLOSELY_API_KEY"
              />
            </label>
            {error && <p className="auth-error">{error}</p>}
            <button type="button" className="modal-primary" disabled={busy} onClick={() => void connect()}>
              {busy ? 'Connecting…' : 'Connect Closely account'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
