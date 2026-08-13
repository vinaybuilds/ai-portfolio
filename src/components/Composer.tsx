import type { FormEvent } from "react";

export default function Composer(props: {
  email: string;
  persona: string;
  busy: boolean;
  onEmail: (value: string) => void;
  onPersona: (value: string) => void;
  onSubmit: () => void;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    props.onSubmit();
  };

  return (
    <form
      onSubmit={submit}
      className="sticky bottom-0 pt-4 pb-6 bg-main"
    >
      <div className="rounded-composer bg-elevated border border-line p-3 pr-3 flex gap-3 items-end">
        <div className="flex-1 flex flex-col gap-2">
          <input
            value={props.persona}
            onChange={(e) => props.onPersona(e.target.value)}
            placeholder="who is this going to? title, company, whatever you know"
            className="w-full bg-transparent text-primary placeholder:text-muted px-2 py-1 text-[15px]"
          />
          <textarea
            value={props.email}
            onChange={(e) => props.onEmail(e.target.value)}
            placeholder="paste the cold email"
            rows={4}
            className="w-full bg-transparent text-primary placeholder:text-muted px-2 py-1 font-mono text-[13px] leading-5 resize-none"
          />
        </div>
        <button
          type="submit"
          disabled={props.busy}
          className="shrink-0 w-10 h-10 rounded-full bg-btn text-btn-text font-medium disabled:opacity-40"
          aria-label="run simulation"
        >
          go
        </button>
      </div>
    </form>
  );
}
