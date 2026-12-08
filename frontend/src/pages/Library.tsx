import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MeditationCard } from "../components/MeditationCard";
import { Screen } from "../components/Screen";
import { api } from "../lib/api";
import { techniqueLabel } from "../lib/constants";
import type { Meditation } from "../types";

export default function Library() {
  const [items, setItems] = useState<Meditation[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  useEffect(() => { api.list().then(setItems).catch(() => setItems([])); }, []);

  const techniques = useMemo(() => Array.from(new Set((items ?? []).map((m) => m.technique))), [items]);
  const shown = (items ?? []).filter((m) =>
    (filter === "all" || (filter === "fav" ? m.is_favorite : m.technique === filter)) &&
    (!q || `${m.title} ${m.summary} ${m.prompt_text}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <Screen title="Library">
      <input className="input mb-3" placeholder="Search your meditations" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[["all", "All"], ["fav", "Favorites"], ...techniques.map((t) => [t, techniqueLabel(t)])].map(([id, label]) => (
          <button key={id} className={`${filter === id ? "chip-on" : "chip-off"} shrink-0`} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      {items === null ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="card h-[88px] animate-pulse" />)}</div>
      ) : shown.length ? (
        <div className="space-y-3">{shown.map((m) => <MeditationCard key={m.id} m={m} />)}</div>
      ) : (
        <div className="card p-6 text-center">
          <p className="text-slate-400">{items.length ? "Nothing matches that." : "No meditations yet."}</p>
          {!items.length && <Link to="/create" className="btn-primary mt-4">Create your first</Link>}
        </div>
      )}
    </Screen>
  );
}
