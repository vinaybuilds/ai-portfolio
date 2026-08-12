import { Phone, Mail, Clock } from 'lucide-react';
import { SUPPORT } from '../data/plans';
import './Modal.css';

interface Props {
  onClose: () => void;
}

export default function SupportHelpline({ onClose }: Props) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="modal-head">
          <h2>Customer service helpline</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="modal-sub">
          Stuck on Closely sync, n8n workflows, or billing? Our tech team is here.
        </p>
        <div className="support-list">
          <a className="support-item" href={`tel:${SUPPORT.phone.replace(/[^\d+]/g, '')}`}>
            <Phone size={18} />
            <div>
              <strong>{SUPPORT.phone}</strong>
              <div>Call helpline</div>
            </div>
          </a>
          <a className="support-item" href={`mailto:${SUPPORT.email}`}>
            <Mail size={18} />
            <div>
              <strong>{SUPPORT.email}</strong>
              <div>Email support</div>
            </div>
          </a>
          <div className="support-item static">
            <Clock size={18} />
            <div>
              <strong>{SUPPORT.hours}</strong>
              <div>Support hours</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
