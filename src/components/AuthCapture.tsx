import { useEffect, useState } from "react";
import { sendMagicLink } from "../lib/supabase";
import InlineMessage from "./InlineMessage";

export default function AuthCapture({
  message,
}: {
  message: string;
}) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNote(null);
  }, [message]);

  return (
    <div className="rounded-card border border-line p-4 flex flex-col gap-3">
      <InlineMessage>{message}</InlineMessage>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setNote(null);
          try {
            await sendMagicLink(email.trim());
            setNote("check that inbox. the link logs you in. then run it again.");
          } catch (err) {
            setNote(err instanceof Error ? err.message : "could not send the link.");
          } finally {
            setBusy(false);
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
          disabled={busy}
          className="h-nav px-4 rounded-btn bg-btn text-btn-text font-medium disabled:opacity-40"
        >
          send link
        </button>
      </form>
      {note ? <InlineMessage>{note}</InlineMessage> : null}
    </div>
  );
}
