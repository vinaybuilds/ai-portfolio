import { Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { PLANS } from '../data/plans';
import { useAuth } from '../context/AuthContext';
import type { PlanId } from '../types';
import './PricingPage.css';

export default function PricingPage() {
  const { user, setPlan } = useAuth();

  return (
    <div className="pricing-shell">
      <header className="pricing-top">
        <Link to="/app" className="back-link">
          <ArrowLeft size={16} />
          Back to OutNow
        </Link>
        <div className="pricing-brand">OutNow AI</div>
      </header>

      <main className="pricing-main">
        <h1>Plans for every outbound motion</h1>
        <p className="pricing-lead">
          Free for email-only tests. Pro unlocks Closely + LinkedIn + QuillBot. Enterprise for
          high-volume n8n pipelines.
        </p>

        <div className="pricing-grid">
          {PLANS.map((plan) => {
            const current = user?.plan === plan.id;
            return (
              <div key={plan.id} className={`price-card ${plan.id === 'pro' ? 'featured' : ''}`}>
                <div className="price-name">{plan.name}</div>
                <div className="price-row">
                  <span className="price-amount">{plan.price}</span>
                  <span className="price-note">{plan.priceNote}</span>
                </div>
                <ul>
                  {plan.features.map((f) => (
                    <li key={f}>
                      <Check size={14} />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="price-cta"
                  disabled={current}
                  onClick={() => void setPlan(plan.id as PlanId)}
                >
                  {current ? 'Current plan' : plan.id === 'enterprise' ? 'Choose Enterprise' : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
