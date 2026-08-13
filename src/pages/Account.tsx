import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { UsageState } from "../types";
import { sendMagicLink, signOut, currentSession, paddlePortal } from "../lib/supabase";
import InlineMessage from "../components/InlineMessage";
import Page from "../components/Page";

export default function Account({ usage }: { usage: UsageState | null }) {
  const [email, setEmail] = useState("");
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [portal, setPortal] = useState<string | null>(null);

  useEffect(() => {
    currentSession().then((session) => {
      setSignedIn(session?.user.email ?? null);
    });
    paddlePortal().then(setPortal);
  }, []);

  return (
    <Page>
      <h1 className="text-[22px]">account</h1>
      <p className="text-secondary">
        plan: {usage?.tier ?? "free"}
        {usage?.unlimited
          ? ". unlimited runs. no counter."
          : `. ${usage?.remaining ?? 3} free runs left.`}
      </p>

      {!signedIn ? (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setNote(null);
            try {
              await sendMagicLink(email.trim());
              setNote("check that inbox. the link logs you in.");
            } catch (err) {
              setNote(err instanceof Error ? err.message : "could not send the link.");
            }
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="work email"
            className="flex-1 h-nav px-3 rounded-btn bg-elevated text-primary placeholder:text-muted"
          />
          <button
            type="submit"
            className="h-nav px-4 rounded-btn bg-btn text-btn-text font-medium"
          >
            send magic link
          </button>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-secondary">signed in as {signedIn}</p>
          <button
            type="button"
            onClick={() => void signOut().then(() => setSignedIn(null))}
            className="self-start h-nav px-4 rounded-btn border border-line"
          >
            sign out
          </button>
        </div>
      )}

      {note ? <InlineMessage>{note}</InlineMessage> : null}

      <div className="rounded-card border border-line p-4">
        <p className="text-primary">billing</p>
        <p className="text-secondary mt-2 text-sm">
          paddle is the merchant of record. cancel, invoices, and tax live in their portal.
        </p>
        {portal ? (
          <a
            href={`https://customer-portal.paddle.com/${portal}`}
            className="inline-flex mt-3 h-nav px-4 rounded-btn bg-btn text-btn-text font-medium items-center"
          >
            manage billing
          </a>
        ) : (
          <Link
            to="/pricing"
            className="inline-flex mt-3 h-nav px-4 rounded-btn border border-line items-center"
          >
            see plans
          </Link>
        )}
      </div>
    </Page>
  );
}
