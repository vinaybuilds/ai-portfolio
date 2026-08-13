import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import Page from "./components/Page";
import Sidebar from "./components/Sidebar";
import Simulator from "./pages/Simulator";
import Share from "./pages/Share";
import Pricing from "./pages/Pricing";
import Account from "./pages/Account";
import Services from "./pages/Services";
import Sequence from "./pages/Sequence";
import SubjectLab from "./pages/SubjectLab";
import { getUsage } from "./lib/api";
import { loadRecent, type RecentRun } from "./lib/recent";
import { supabase } from "./lib/supabase";
import type { UsageState } from "./types";

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [usage, setUsage] = useState<UsageState | null>(null);
  const [recent, setRecent] = useState<RecentRun[]>(() => loadRecent());
  const navigate = useNavigate();

  const refresh = () => {
    setRecent(loadRecent());
    getUsage()
      .then(setUsage)
      .catch(() => undefined);
  };

  useEffect(() => {
    refresh();
    const sb = supabase();
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen flex bg-main text-primary">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNew={() => {
          navigate("/");
          window.dispatchEvent(new Event("coldsim:new"));
        }}
        recent={recent}
        usage={usage}
      />
      <div className="flex-1 min-w-0">
        {!sidebarOpen ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="m-3 h-nav px-3 rounded-btn hover:bg-hover text-secondary"
          >
            menu
          </button>
        ) : null}
        <main className="max-w-column mx-auto px-4 min-h-screen flex flex-col">
          <Routes>
            <Route
              path="/"
              element={<Simulator usage={usage} onRan={refresh} />}
            />
            <Route path="/r/:id" element={<Share />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/account" element={<Account usage={usage} />} />
            <Route path="/services" element={<Services />} />
            <Route
              path="/sequence"
              element={<Sequence usage={usage} onRan={refresh} />}
            />
            <Route
              path="/lab"
              element={<SubjectLab usage={usage} onRan={refresh} />}
            />
            <Route
              path="*"
              element={
                <Page>
                  <p className="text-secondary">that page does not exist.</p>
                  <Link to="/" className="text-accent mt-4 inline-block">
                    back to the simulator
                  </Link>
                </Page>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}
