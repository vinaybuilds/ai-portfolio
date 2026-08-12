import { CREDIT_PACKS, PLANS, getPlan } from '../data/plans';
import { useAuth } from '../context/AuthContext';
import type { PlanId } from '../types';
import './Modal.css';

interface Props {
  onClose: () => void;
}

export default function CreditsModal({ onClose }: Props) {
  const { user, addCredits, setPlan } = useAuth();
  const plan = getPlan(user?.plan ?? 'free');

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="modal-head">
          <h2>Credits & limits</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="modal-sub">
          You have <strong>{user?.credits ?? 0}</strong> credits on the {plan.name} plan.
          Lead discovery and AI research consume credits. Upgrade for higher limits.
        </p>

        <h3 className="modal-section">Buy credits</h3>
        <div className="pack-grid">
          {CREDIT_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              className="pack-card"
              onClick={() => {
                void addCredits(pack.id);
              }}
            >
              <div className="pack-label">{pack.label}</div>
              <div className="pack-price">${pack.price}</div>
            </button>
          ))}
        </div>

        <h3 className="modal-section">Upgrade plan</h3>
        <div className="plan-mini">
          {PLANS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`plan-mini-item ${user?.plan === p.id ? 'current' : ''}`}
              onClick={() => void setPlan(p.id as PlanId)}
              disabled={user?.plan === p.id}
            >
              <div>
                <strong>{p.name}</strong>
                <div className="plan-mini-meta">
                  {p.maxLeads} leads · {p.channels.includes('both') ? 'Email+LI' : 'Email'}
                </div>
              </div>
              <span>{user?.plan === p.id ? 'Current' : p.price}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
