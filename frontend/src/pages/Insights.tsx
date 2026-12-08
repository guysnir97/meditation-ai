import { useEffect, useState } from "react";
import { Screen } from "../components/Screen";
import { api } from "../lib/api";
import type { Insights as T } from "../types";

export default function Insights() {
  const [d, setD] = useState<T | null>(null);
  useEffect(() => { api.insights().then(setD).catch(() => {}); }, []);
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString(undefined, { weekday: "narrow" }));
  const max = Math.max(10, ...(d?.week ?? [0]));
  return (
    <Screen title="Insights">
      {!d ? <div className="card h-48 animate-pulse" /> : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Big value={d.streak_days} unit={d.streak_days === 1 ? "day" : "days"} label="Current streak" />
            <Big value={d.total_minutes} unit="min" label="Total mindful time" />
            <Big value={d.sessions_count} unit="" label="Sessions" />
            <Big value={d.avg_mood_lift === null ? "–" : `${d.avg_mood_lift > 0 ? "+" : ""}${d.avg_mood_lift}`} unit="" label="Avg mood lift (1–5)" />
          </div>
          <div className="card p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <div className="label">Last 7 days</div>
              <div className="text-sm text-slate-400">{d.minutes_this_week} min</div>
            </div>
            <div className="flex h-36 items-end gap-2.5">
              {d.week.map((m, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <div className="relative w-full flex-1">
                    <div className="absolute bottom-0 w-full rounded-lg bg-gradient-to-t from-lilac/70 to-tide/70 transition-all" style={{ height: `${Math.max(m ? 6 : 2, (m / max) * 100)}%`, opacity: m ? 1 : 0.25 }} title={`${m} min`} />
                  </div>
                  <span className="text-[11px] text-slate-500">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="px-1 text-sm leading-relaxed text-slate-500">A day counts toward your streak when you listen for at least a minute. Mood lift compares your check-in before and after each session.</p>
        </div>
      )}
    </Screen>
  );
}

function Big({ value, unit, label }: { value: number | string; unit: string; label: string }) {
  return (
    <div className="card p-5">
      <div className="font-display text-[34px] leading-none">{value}<span className="ml-1 text-base text-slate-400">{unit}</span></div>
      <div className="mt-2 text-xs text-slate-400">{label}</div>
    </div>
  );
}
