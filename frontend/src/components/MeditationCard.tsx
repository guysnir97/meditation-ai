import { Heart, Loader2, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { fmtDuration, techniqueLabel } from "../lib/constants";
import type { Meditation } from "../types";

const GRADIENTS: Record<string, string> = {
  breath: "from-sky-400/40 to-lilac/40",
  "body-scan": "from-tide/40 to-emerald-300/30",
  visualization: "from-amber-300/40 to-rose-300/30",
  "loving-kindness": "from-rose-300/40 to-dawn/40",
  sleep: "from-indigo-500/50 to-night-600",
  "open-awareness": "from-cyan-300/30 to-lilac/30",
};

export function MeditationCard({ m }: { m: Meditation }) {
  const busy = m.status !== "ready" && m.status !== "failed";
  const to = busy ? `/create/progress/${m.id}` : `/play/${m.id}`;
  return (
    <Link to={to} className="card group flex items-center gap-4 p-3 pr-4 transition hover:bg-white/[0.07]">
      <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${GRADIENTS[m.technique] ?? "from-lilac/40 to-tide/30"}`}>
        {busy ? <Loader2 className="animate-spin text-white/80" size={22} /> : <Play className="text-white/90" size={22} fill="currentColor" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-display text-[17px] text-slate-100">{busy ? "Creating…" : m.title}</div>
        <div className="mt-0.5 truncate text-sm text-slate-400">
          {m.status === "failed" ? "Could not be created" : `${fmtDuration(m.duration_sec)} · ${techniqueLabel(m.technique)}`}
        </div>
      </div>
      {m.is_favorite && <Heart size={16} className="shrink-0 text-dawn" fill="currentColor" />}
    </Link>
  );
}
