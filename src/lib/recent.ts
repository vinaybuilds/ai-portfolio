import type { SimulationResult } from "../types";

export type RecentRun = {
  id: string;
  score: number;
  verdict: string;
  persona_label: string;
  at: string;
};

const KEY = "coldsim.recent";

export function loadRecent(): RecentRun[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as RecentRun[];
  } catch {
    return [];
  }
}

export function pushRecent(run: RecentRun) {
  const next = [run, ...loadRecent().filter((r) => r.id !== run.id)].slice(0, 20);
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function exportResult(result: SimulationResult, personaLabel: string) {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          persona: personaLabel,
          ...result,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `coldsim-${result.score}-${result.verdict.toLowerCase()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
