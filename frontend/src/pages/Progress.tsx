import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Orb } from "../components/Orb";
import { api } from "../lib/api";
import type { Meditation, Status } from "../types";

const STEPS: { id: Status; label: string; sub: string }[] = [
  { id: "understanding", label: "Understanding you", sub: "Reading your words, voice, photos and notes" },
  { id: "writing", label: "Writing your script", sub: "Shaping a session around what you shared" },
  { id: "narrating", label: "Recording the narration", sub: "A calm voice, with room to breathe" },
  { id: "mixing", label: "Finishing touches", sub: "Placing pauses and silence" },
];
const ORDER: Status[] = ["queued", "understanding", "writing", "narrating", "mixing", "ready"];

export default function Progress() {
  const { id } = useParams();
  const nav = useNavigate();
  const [m, setM] = useState<Meditation | null>(null);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const x = await api.get(Number(id));
        if (stop) return;
        setM(x);
        if (x.status === "ready") { setTimeout(() => nav(`/play/${x.id}`, { replace: true }), 700); return; }
        if (x.status === "failed") return;
      } catch { /* retry */ }
      if (!stop) setTimeout(tick, 1200);
    };
    tick();
    return () => { stop = true; };
  }, [id, nav]);

  const at = ORDER.indexOf(m?.status ?? "queued");
  const steps = STEPS.filter((s) => s.id !== "narrating" && s.id !== "mixing" || m?.narration !== "device" || at < 3);

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col items-center px-6 text-center">
      <div className="flex flex-1 flex-col items-center justify-center">
        <Orb size={200} />
        <h1 className="mt-10 font-display text-[28px]">{m?.status === "failed" ? "That didn't work" : "Creating your meditation"}</h1>
        <p className="mt-2 text-sm text-slate-400">{m?.status === "failed" ? m.error : "Breathe with the orb while you wait."}</p>
      </div>
      {m?.status === "failed" ? (
        <div className="w-full space-y-2 pb-6">
          <button className="btn-primary w-full" onClick={() => nav("/create", { replace: true })}>Try again</button>
          <button className="btn-ghost w-full" onClick={() => nav("/", { replace: true })}>Home</button>
        </div>
      ) : (
        <ul className="w-full space-y-3 pb-10 text-left">
          {steps.map((s) => {
            const idx = ORDER.indexOf(s.id);
            const done = at > idx;
            const active = at === idx;
            return (
              <li key={s.id} className={`flex items-center gap-3 transition ${done || active ? "opacity-100" : "opacity-35"}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? "bg-tide/20 text-tide" : "bg-white/8"}`}>
                  {done ? <Check size={16} /> : active ? <Loader2 size={16} className="animate-spin text-lilac" /> : null}
                </span>
                <div><div className="text-[15px]">{s.label}</div><div className="text-xs text-slate-500">{s.sub}</div></div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
