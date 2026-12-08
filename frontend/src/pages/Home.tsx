import { Flame, Mic, PenLine, Image as ImageIcon, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MeditationCard } from "../components/MeditationCard";
import { Orb } from "../components/Orb";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { Insights, Meditation } from "../types";

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Still awake" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const PROMPTS = [
  "I can't switch off after work",
  "Big presentation tomorrow, nervous",
  "Help me fall asleep tonight",
  "Feeling grateful, want to savour it",
];

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState<Meditation[] | null>(null);
  const [ins, setIns] = useState<Insights | null>(null);

  useEffect(() => {
    api.list().then(setItems).catch(() => setItems([]));
    api.insights().then(setIns).catch(() => {});
  }, []);

  return (
    <div className="pt-safe mx-auto max-w-lg px-5 pb-32">
      <header className="flex items-center justify-between pt-3">
        <div>
          <p className="text-sm text-slate-400">{greeting()}</p>
          <h1 className="font-display text-[30px] leading-tight">{user?.display_name || "Welcome back"}</h1>
        </div>
        {ins && ins.streak_days > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-ember/10 px-3 py-1.5 text-sm text-ember"><Flame size={16} />{ins.streak_days} day{ins.streak_days > 1 ? "s" : ""}</div>
        )}
      </header>

      <Link to="/create" className="card relative mt-6 block overflow-hidden p-6">
        <Orb size={150} className="absolute -right-8 -top-8 opacity-80" />
        <div className="relative max-w-[70%]">
          <div className="label mb-2 text-lilac-soft/80">New meditation</div>
          <h2 className="font-display text-2xl leading-snug">What do you need right now?</h2>
          <div className="mt-5 flex gap-2 text-slate-300">
            {[PenLine, Mic, ImageIcon].map((I, i) => <span key={i} className="grid h-10 w-10 place-items-center rounded-full bg-white/8"><I size={18} /></span>)}
          </div>
        </div>
      </Link>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {PROMPTS.map((p) => (
          <Link key={p} to={`/create?text=${encodeURIComponent(p)}`} className="chip-off shrink-0"><Sparkles size={14} />{p}</Link>
        ))}
      </div>

      {ins && ins.sessions_count > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          <Stat value={ins.minutes_this_week} label="min this week" />
          <Stat value={ins.sessions_count} label="sessions" />
          <Stat value={ins.avg_mood_lift !== null ? `${ins.avg_mood_lift > 0 ? "+" : ""}${ins.avg_mood_lift}` : "–"} label="mood lift" />
        </div>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-xl">Recent</h2>
          {items && items.length > 3 && <Link to="/library" className="text-sm text-lilac-soft">See all</Link>}
        </div>
        {items === null ? (
          <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="card h-[88px] animate-pulse" />)}</div>
        ) : items.length === 0 ? (
          <p className="card p-5 text-sm leading-relaxed text-slate-400">Your meditations will appear here. Each one is saved so you can come back to it.</p>
        ) : (
          <div className="space-y-3">{items.slice(0, 3).map((m) => <MeditationCard key={m.id} m={m} />)}</div>
        )}
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="card p-4 text-center">
      <div className="font-display text-2xl">{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-400">{label}</div>
    </div>
  );
}
