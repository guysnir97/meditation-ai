import { ChevronDown, Download, Heart, Pause, Play, RotateCcw, Trash2, Volume1 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MoodPicker } from "../components/MoodPicker";
import { BreathGuide } from "../components/BreathGuide";
import { Orb } from "../components/Orb";
import { Ambience } from "../lib/ambience";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { fmtClock, fmtDuration, techniqueLabel } from "../lib/constants";
import { AudioNarrator, DeviceNarrator, type Narrator } from "../lib/narrator";
import type { Meditation } from "../types";

type Phase = "intro" | "playing" | "done";

export default function Player() {
  const { id } = useParams();
  const nav = useNavigate();
  const { profile } = useAuth();
  const breathGuide = profile?.breathing_guide ?? true;
  const [m, setM] = useState<Meditation | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [moodBefore, setMoodBefore] = useState<number>();
  const [moodAfter, setMoodAfter] = useState<number>();
  const [note, setNote] = useState("");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [line, setLine] = useState(0);
  const [bgVol, setBgVol] = useState(0.5);
  const [showScript, setShowScript] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const narrator = useRef<Narrator | null>(null);
  const ambience = useRef<Ambience | null>(null);
  const listened = useRef(0);

  useEffect(() => {
    api.get(Number(id)).then(setM).catch(() => nav("/library", { replace: true }));
  }, [id, nav]);

  useEffect(() => {
    if (!m?.audio_url) return;
    let url = "";
    api.audioBlob(m.audio_url).then((b) => { url = URL.createObjectURL(b); setAudioSrc(url); }).catch(() => {});
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [m?.audio_url]);

  useEffect(() => () => { narrator.current?.destroy(); ambience.current?.stop(); }, []);

  const begin = () => {
    if (!m) return;
    const n: Narrator = audioSrc ? new AudioNarrator(audioSrc, m.script, m.duration_sec) : new DeviceNarrator(m.script, m.voice);
    let last = 0;
    n.onTick = (t, l) => {
      if (t > last && t - last < 2) listened.current += t - last;
      last = t;
      setTime(t);
      setLine(l);
    };
    n.onEnd = () => finish();
    narrator.current = n;
    const amb = new Ambience(m.background);
    amb.setVolume(bgVol);
    amb.start();
    ambience.current = amb;
    n.play();
    setPlaying(true);
    setPhase("playing");
  };

  const toggle = () => {
    const n = narrator.current;
    if (!n) return;
    if (playing) { n.pause(); ambience.current?.pause(); } else { n.play(); ambience.current?.resume(); }
    setPlaying(!playing);
  };

  const finish = () => {
    narrator.current?.pause();
    ambience.current?.stop();
    setPlaying(false);
    setPhase("done");
  };

  const save = async () => {
    if (m) await api.logSession({ meditation_id: m.id, mood_before: moodBefore, mood_after: moodAfter, note, listened_sec: Math.round(listened.current) }).catch(() => {});
    nav("/", { replace: true });
  };

  const fav = async () => m && setM(await api.patch(m.id, { is_favorite: !m.is_favorite }));
  const remove = async () => {
    if (m && confirm("Delete this meditation?")) { await api.remove(m.id); nav("/library", { replace: true }); }
  };
  const download = () => {
    if (!audioSrc || !m) return;
    const a = document.createElement("a");
    a.href = audioSrc;
    a.download = `${m.title}.mp3`;
    a.click();
  };

  if (!m) return <div className="grid h-full place-items-center"><Orb size={120} /></div>;
  const duration = narrator.current?.duration ?? m.duration_sec;

  if (phase === "intro") {
    return (
      <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
        <div className="flex items-center justify-between pt-2">
          <button onClick={() => nav(-1)} className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-white/8" aria-label="Close"><ChevronDown /></button>
          <div className="flex gap-1">
            {audioSrc && <IconBtn onClick={download} label="Download"><Download size={19} /></IconBtn>}
            <IconBtn onClick={fav} label="Favorite"><Heart size={19} className={m.is_favorite ? "text-dawn" : ""} fill={m.is_favorite ? "currentColor" : "none"} /></IconBtn>
            <IconBtn onClick={remove} label="Delete"><Trash2 size={19} /></IconBtn>
          </div>
        </div>
        <div className="animate-fade-up flex flex-1 flex-col items-center pt-6 text-center">
          <Orb size={150} />
          <div className="label mt-8">{fmtDuration(m.duration_sec)} · {techniqueLabel(m.technique)}</div>
          <h1 className="mt-2 font-display text-[32px] leading-tight">{m.title}</h1>
          {m.why_for_you && <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-mist/80">{m.why_for_you}</p>}
          <div className="mt-8 w-full text-left">
            <div className="label mb-3 text-center">How are you feeling right now?</div>
            <MoodPicker value={moodBefore} onChange={setMoodBefore} />
          </div>
          <button onClick={() => setShowScript(!showScript)} className="mt-6 text-sm text-lilac-soft">{showScript ? "Hide script" : "Read the script"}</button>
          {showScript && (
            <div className="card mt-3 max-h-72 w-full space-y-3 overflow-y-auto p-5 text-left text-[15px] leading-relaxed text-slate-300">
              {m.script.map((s, i) => <p key={i}>{s.text}</p>)}
            </div>
          )}
        </div>
        <div className="sticky bottom-0 bg-gradient-to-t from-night-900 to-transparent pb-4 pt-6">
          <button className="btn-primary w-full" onClick={begin}><Play size={18} fill="currentColor" />Begin</button>
          <p className="mt-2 text-center text-xs text-slate-500">
            {m.narration === "device" ? "Narrated with your device's voice. Headphones recommended." : "Headphones recommended."}
          </p>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="pt-safe pb-safe animate-fade-up mx-auto flex min-h-full max-w-md flex-col px-6">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Orb size={120} paused />
          <h1 className="mt-8 font-display text-[30px]">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-400">{fmtClock(listened.current)} of stillness</p>
          <div className="mt-8 w-full text-left">
            <div className="label mb-3 text-center">How do you feel now?</div>
            <MoodPicker value={moodAfter} onChange={setMoodAfter} />
            <textarea className="input mt-4 min-h-24 resize-none" placeholder="Anything you noticed? (optional, private)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <button className="btn-primary mb-4 w-full" onClick={save}>Save and finish</button>
      </div>
    );
  }

  const current = m.script[line]?.text ?? "";
  return (
    <div className="pt-safe pb-safe fixed inset-0 z-50 flex flex-col bg-night-950">
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(800px 600px at 50% 35%, rgba(167,139,250,.18), transparent 70%)" }} />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6">
        <div className="flex items-center justify-between pt-2">
          <button onClick={finish} className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-white/8" aria-label="End session"><ChevronDown /></button>
          <span className="text-sm text-slate-400">{m.title}</span>
          <div className="w-10" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center">
          <Orb size={240} paused={!playing} />
          <div className="mt-8 h-4">{breathGuide && <BreathGuide running={playing} />}</div>
          <p key={line} className="animate-fade-up mt-6 min-h-24 max-w-sm text-center font-display text-[21px] leading-relaxed text-slate-100/90">{current}</p>
        </div>
        <div className="space-y-5 pb-4">
          <div>
            <input type="range" min={0} max={Math.max(1, Math.round(duration))} value={Math.round(time)} onChange={(e) => narrator.current?.seek(+e.target.value)} className="w-full" aria-label="Seek" />
            <div className="mt-1 flex justify-between text-xs text-slate-500"><span>{fmtClock(time)}</span><span>-{fmtClock(duration - time)}</span></div>
          </div>
          <div className="flex items-center justify-center gap-8">
            <IconBtn onClick={() => narrator.current?.seek(time - 15)} label="Back 15 seconds"><RotateCcw size={22} /></IconBtn>
            <button onClick={toggle} className="grid h-18 w-18 place-items-center rounded-full bg-white text-night-950" aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={finish} className="text-sm text-slate-400">End</button>
          </div>
          {m.background !== "none" && (
            <div className="flex items-center gap-3 text-slate-400">
              <Volume1 size={18} />
              <input type="range" min={0} max={1} step={0.05} value={bgVol} onChange={(e) => { setBgVol(+e.target.value); ambience.current?.setVolume(+e.target.value); }} className="flex-1" aria-label="Background volume" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return <button onClick={onClick} aria-label={label} className="grid h-10 w-10 place-items-center rounded-full text-slate-300 hover:bg-white/8">{children}</button>;
}
