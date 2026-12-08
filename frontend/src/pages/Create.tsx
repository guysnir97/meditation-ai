import { FileText, Image as ImageIcon, Loader2, Mic, PenLine, SlidersHorizontal, Sparkles, Square, X } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Screen } from "../components/Screen";
import { Waveform } from "../components/Waveform";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BACKGROUNDS, TECHNIQUES, VOICES } from "../lib/constants";
import { VoiceRecorder, speechRecognitionSupported } from "../lib/recorder";
import type { Asset, Technique } from "../types";

type Mode = "write" | "speak" | "photo" | "file";
interface Attachment { id: string; kind: "image" | "file" | "audio"; name: string; preview?: string; asset?: Asset; error?: string }

const MODES: { id: Mode; label: string; icon: typeof PenLine }[] = [
  { id: "write", label: "Write", icon: PenLine },
  { id: "speak", label: "Speak", icon: Mic },
  { id: "photo", label: "Photo", icon: ImageIcon },
  { id: "file", label: "File", icon: FileText },
];

export default function Create() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>("write");
  const [text, setText] = useState(params.get("text") ?? "");
  const [transcript, setTranscript] = useState("");
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [length, setLength] = useState(profile?.preferred_length_min ?? 10);
  const [technique, setTechnique] = useState<Technique>("auto");
  const [voice, setVoice] = useState(profile?.preferred_voice ?? "calm-female");
  const [bg, setBg] = useState("rain");
  const [showOpts, setShowOpts] = useState(false);
  const [rec, setRec] = useState<VoiceRecorder | null>(null);
  const [live, setLive] = useState("");
  const [recBusy, setRecBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const uploading = atts.some((a) => !a.asset && !a.error);
  const hasInput = text.trim() || transcript.trim() || atts.some((a) => a.asset);

  const addFiles = (files: FileList | null, kind: "image" | "file") => {
    if (!files) return;
    for (const f of Array.from(files)) {
      const id = crypto.randomUUID();
      const preview = kind === "image" ? URL.createObjectURL(f) : undefined;
      setAtts((a) => [...a, { id, kind, name: f.name, preview }]);
      api.upload(f, f.name)
        .then((asset) => setAtts((a) => a.map((x) => (x.id === id ? { ...x, asset } : x))))
        .catch((e) => setAtts((a) => a.map((x) => (x.id === id ? { ...x, error: (e as Error).message } : x))));
    }
  };

  const startRec = async () => {
    setError("");
    try {
      const r = new VoiceRecorder();
      r.onTranscript = setLive;
      await r.start();
      setRec(r);
    } catch {
      setError("I couldn't reach your microphone. Allow microphone access in your browser settings.");
    }
  };

  const stopRec = async () => {
    if (!rec) return;
    setRecBusy(true);
    const { blob, transcript: t, mime } = await rec.stop();
    setRec(null);
    let finalText = t || live;
    const name = `voice-note.${mime.includes("mp4") ? "m4a" : "webm"}`;
    try {
      const asset = await api.transcribe(blob, name);
      if (!finalText && asset.extracted_text) finalText = asset.extracted_text;
    } catch { /* keep the live transcript */ }
    if (finalText) setTranscript((x) => (x ? `${x} ${finalText}` : finalText));
    else setError("I couldn't make out the recording on this device. Try again closer to the mic, or write it instead.");
    setLive("");
    setRecBusy(false);
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const m = await api.create({
        text, transcript, length_min: length, technique, voice, background: bg,
        asset_ids: atts.filter((a) => a.asset).map((a) => a.asset!.id),
      });
      nav(`/create/progress/${m.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <Screen title="Create" back>
      <p className="-mt-2 mb-5 text-[15px] leading-relaxed text-slate-400">
        Tell me what's going on, in any way that's easy. Mix and match: words, your voice, a photo, a note.
      </p>

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-2xl bg-white/5 p-1">
        {MODES.map(({ id, label, icon: I }) => (
          <button key={id} onClick={() => setMode(id)}
            className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-medium transition ${mode === id ? "bg-white/12 text-white" : "text-slate-400 hover:text-slate-200"}`}>
            <I size={18} />{label}
          </button>
        ))}
      </div>

      <div className="card p-4">
        {mode === "write" && (
          <textarea autoFocus className="min-h-36 w-full resize-none bg-transparent text-[16px] leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
            placeholder="I've had a heavy week. My shoulders are tight and I keep replaying a conversation with my sister…"
            value={text} onChange={(e) => setText(e.target.value)} />
        )}
        {mode === "speak" && (
          <div className="flex flex-col items-center py-3 text-center">
            {rec ? (
              <>
                <Waveform analyser={rec.analyser} />
                <p className="mt-3 min-h-12 text-[15px] leading-relaxed text-slate-200">{live || "Listening… take your time."}</p>
                <button onClick={stopRec} className="mt-4 grid h-16 w-16 place-items-center rounded-full bg-rose-400/90 text-night-950" aria-label="Stop recording"><Square size={22} fill="currentColor" /></button>
              </>
            ) : (
              <>
                <button onClick={startRec} disabled={recBusy} className="grid h-20 w-20 place-items-center rounded-full text-night-950 shadow-[0_10px_40px_-8px_rgba(167,139,250,.8)]"
                  style={{ background: "linear-gradient(135deg,#f5d0fe,#a78bfa 50%,#2dd4bf)" }} aria-label="Start recording">
                  {recBusy ? <Loader2 className="animate-spin" /> : <Mic size={30} />}
                </button>
                <p className="mt-4 text-sm text-slate-400">{recBusy ? "Transcribing…" : "Tap and talk, like a voice note to a friend."}</p>
                {!speechRecognitionSupported() && <p className="mt-1 text-xs text-slate-500">Live captions aren't available in this browser; I'll transcribe when you stop.</p>}
              </>
            )}
          </div>
        )}
        {mode === "photo" && (
          <button onClick={() => photoInput.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 py-8 text-slate-400 hover:bg-white/4">
            <ImageIcon size={28} />
            <span className="text-sm">Add a photo: your calm place, a view, something that matters</span>
          </button>
        )}
        {mode === "file" && (
          <button onClick={() => fileInput.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 py-8 text-slate-400 hover:bg-white/4">
            <FileText size={28} />
            <span className="text-sm">Add a journal page or notes (PDF, TXT, MD)</span>
          </button>
        )}
        <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files, "image"); e.target.value = ""; }} />
        <input ref={fileInput} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" multiple hidden onChange={(e) => { addFiles(e.target.files, "file"); e.target.value = ""; }} />
      </div>

      {(transcript || atts.length > 0 || (mode !== "write" && text)) && (
        <div className="mt-3 space-y-2">
          {mode !== "write" && text && <Pill icon={<PenLine size={14} />} label={text} onRemove={() => setText("")} onClick={() => setMode("write")} />}
          {transcript && <Pill icon={<Mic size={14} />} label={transcript} onRemove={() => setTranscript("")} />}
          {atts.map((a) => (
            <Pill key={a.id} label={a.error ? `${a.name}: ${a.error}` : a.name} error={!!a.error}
              icon={a.preview ? <img src={a.preview} className="h-8 w-8 rounded-lg object-cover" alt="" /> : a.asset ? <FileText size={14} /> : <Loader2 size={14} className="animate-spin" />}
              onRemove={() => setAtts((x) => x.filter((y) => y.id !== a.id))} />
          ))}
        </div>
      )}

      <button onClick={() => setShowOpts(!showOpts)} className="mt-5 flex w-full items-center justify-between rounded-2xl px-1 py-2 text-sm text-slate-300">
        <span className="flex items-center gap-2"><SlidersHorizontal size={16} />{length} min · {TECHNIQUES.find((t) => t.id === technique)?.label} · {BACKGROUNDS.find((b) => b.id === bg)?.label}</span>
        <span className="text-lilac-soft">{showOpts ? "Done" : "Adjust"}</span>
      </button>

      {showOpts && (
        <div className="card animate-fade-up mt-2 space-y-6 p-5">
          <div>
            <div className="label mb-3 flex justify-between"><span>Length</span><span className="text-lilac-soft">{length} min</span></div>
            <input type="range" min={3} max={30} value={length} onChange={(e) => setLength(+e.target.value)} className="w-full" />
          </div>
          <Choice label="Style" value={technique} onChange={(v) => setTechnique(v as Technique)} options={TECHNIQUES} />
          <Choice label="Voice" value={voice} onChange={setVoice} options={VOICES} />
          <Choice label="Background" value={bg} onChange={setBg} options={BACKGROUNDS} />
        </div>
      )}

      {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}

      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-night-900 via-night-900/95 to-transparent px-5 pt-6">
        <div className="mx-auto max-w-lg">
          <button className="btn-primary w-full" onClick={submit} disabled={!hasInput || uploading || submitting || !!rec}>
            {submitting ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {uploading ? "Uploading…" : "Create my meditation"}
          </button>
        </div>
      </div>
    </Screen>
  );
}

function Pill({ icon, label, onRemove, onClick, error }: { icon: React.ReactNode; label: string; onRemove: () => void; onClick?: () => void; error?: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${error ? "border-rose-400/30 bg-rose-400/5" : "border-white/8 bg-white/4"}`}>
      <span className="shrink-0 text-slate-400">{icon}</span>
      <button onClick={onClick} className="min-w-0 flex-1 truncate text-left text-sm text-slate-300">{label}</button>
      <button onClick={onRemove} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-white/10" aria-label="Remove"><X size={14} /></button>
    </div>
  );
}

function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) {
  return (
    <div>
      <div className="label mb-3">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <button key={o.id} className={value === o.id ? "chip-on" : "chip-off"} onClick={() => onChange(o.id)}>{o.label}</button>)}
      </div>
    </div>
  );
}
