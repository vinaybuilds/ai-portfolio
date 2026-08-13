import { Link, NavLink } from "react-router-dom";
import type { UsageState } from "../types";
import type { RecentRun } from "../lib/recent";

const items = [
  { to: "/", label: "simulator", end: true },
  { to: "/pricing", label: "pricing" },
  { to: "/services", label: "done-for-you" },
  { to: "/account", label: "account" },
];

export default function Sidebar(props: {
  open: boolean;
  onClose: () => void;
  onNew: () => void;
  recent: RecentRun[];
  usage: UsageState | null;
}) {
  return (
    <aside
      className={`${
        props.open ? "w-sidebar" : "w-0"
      } shrink-0 overflow-hidden h-screen sticky top-0 bg-sidebar border-r border-line flex flex-col transition-[width] duration-150`}
    >
      <div className="w-sidebar h-full flex flex-col px-3 py-4">
        <div className="flex items-center justify-between px-2 mb-4">
          <Link to="/" className="text-primary font-medium">
            coldsim
          </Link>
          <button
            type="button"
            onClick={props.onClose}
            className="h-nav px-2 rounded-btn text-muted hover:bg-hover"
          >
            hide
          </button>
        </div>
        <button
          type="button"
          onClick={props.onNew}
          className="h-nav px-3 rounded-btn bg-btn text-btn-text font-medium"
        >
          new simulation
        </button>
        <nav className="mt-3 flex flex-col gap-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `h-nav px-3 rounded-card flex items-center text-sm ${
                  isActive ? "bg-hover text-primary" : "text-secondary hover:bg-hover"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/lab"
            className={({ isActive }) =>
              `h-nav px-3 rounded-card flex items-center text-sm ${
                isActive ? "bg-hover text-primary" : "text-secondary hover:bg-hover"
              }`
            }
          >
            subject-line lab
          </NavLink>
          <NavLink
            to="/sequence"
            className={({ isActive }) =>
              `h-nav px-3 rounded-card flex items-center text-sm ${
                isActive ? "bg-hover text-primary" : "text-secondary hover:bg-hover"
              }`
            }
          >
            4-email sequence
          </NavLink>
        </nav>
        <p className="mt-6 px-3 text-muted text-sm">recent</p>
        <div className="mt-2 flex-1 overflow-auto">
          {props.recent.length === 0 ? (
            <p className="px-3 text-sm text-muted">no runs yet.</p>
          ) : (
            props.recent.map((run) => (
              <Link
                key={run.id}
                to={`/r/${run.id}`}
                className="h-nav px-3 rounded-card flex items-center gap-2 text-sm text-secondary hover:bg-hover"
              >
                <span className="font-mono text-primary">{run.score}</span>
                <span className="truncate">{run.persona_label}</span>
              </Link>
            ))
          )}
        </div>
        <QuotaMeter usage={props.usage} />
      </div>
    </aside>
  );
}

function QuotaMeter({ usage }: { usage: UsageState | null }) {
  if (!usage || usage.unlimited) return null;
  const left = usage.remaining ?? 0;
  return (
    <div className="mt-3 px-3 py-3 rounded-card border border-line">
      <p className="text-sm text-secondary">
        {left} of 3 free runs left
      </p>
      <div className="mt-2 h-1 rounded-btn bg-elevated overflow-hidden">
        <div
          className="h-full bg-accent"
          style={{ width: `${(usage.used / 3) * 100}%` }}
        />
      </div>
    </div>
  );
}
