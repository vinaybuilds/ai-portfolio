import { useState } from "react";
import { Link } from "react-router-dom";
import { openCheckout, prices } from "../lib/paddle";
import { currentSession } from "../lib/supabase";
import InlineMessage from "../components/InlineMessage";
import Page from "../components/Page";

const tiers = [
  {
    name: "free",
    monthly: 0,
    annual: 0,
    priceKey: null,
    contents:
      "3 sims, 1 preset persona, score + verdict, share link",
  },
  {
    name: "pro",
    monthly: 20,
    annual: 16,
    priceKey: "pro" as const,
    contents:
      "unlimited sims, custom personas, rewrite engine, 4-email sequence sim, subject-line a/b lab, voice matching, saved projects, export",
  },
  {
    name: "team",
    monthly: 79,
    annual: 63,
    priceKey: "team" as const,
    contents:
      "3 seats, shared persona library, team benchmark dashboard",
  },
  {
    name: "agency",
    monthly: 199,
    annual: 159,
    priceKey: "agency" as const,
    contents:
      "white-label pdf reports, 10 client workspaces, no branding",
  },
];

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buy = async (key: "pro" | "team" | "agency") => {
    setError(null);
    const map = {
      pro: annual ? prices.proAnnual : prices.proMonthly,
      team: annual ? prices.teamAnnual : prices.teamMonthly,
      agency: annual ? prices.agencyAnnual : prices.agencyMonthly,
    };
    const session = await currentSession();
    try {
      await openCheckout(map[key], session?.user.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "checkout failed.");
    }
  };

  return (
    <Page>
      <h1 className="text-[22px]">pricing</h1>
      <p className="text-secondary">
        annual is 20% off. you are buying fewer deleted emails, not software.
      </p>
      <button
        type="button"
        onClick={() => setAnnual((v) => !v)}
        className="self-start h-nav px-4 rounded-btn border border-line text-secondary"
      >
        {annual ? "showing annual" : "showing monthly"}
      </button>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <div className="grid gap-3">
        {tiers.map((tier) => (
          <div key={tier.name} className="rounded-card border border-line p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-primary">{tier.name}</p>
              <p className="text-secondary">
                {tier.monthly === 0
                  ? "$0"
                  : `$${annual ? tier.annual : tier.monthly}/mo`}
              </p>
            </div>
            <p className="text-secondary mt-2 text-sm">{tier.contents}</p>
            {tier.priceKey ? (
              <button
                type="button"
                onClick={() => void buy(tier.priceKey!)}
                className="mt-4 h-nav px-4 rounded-btn bg-btn text-btn-text font-medium"
              >
                start {tier.name}
              </button>
            ) : (
              <Link
                to="/"
                className="inline-flex mt-4 h-nav px-4 rounded-btn border border-line items-center"
              >
                use it now
              </Link>
            )}
          </div>
        ))}
        <div className="rounded-card border border-line p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-primary">done-for-you outbound</p>
            <p className="text-secondary">$5,000/mo</p>
          </div>
          <p className="text-secondary mt-2 text-sm">
            dedicated account manager. we send the mail. you take the meetings.
          </p>
          <Link
            to="/services"
            className="inline-flex mt-4 h-nav px-4 rounded-btn bg-btn text-btn-text font-medium items-center"
          >
            talk to us
          </Link>
        </div>
      </div>
    </Page>
  );
}
