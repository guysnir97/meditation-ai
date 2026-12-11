import { ChevronDown, FileText, Image as ImageIcon, Loader2, Mic, PenLine, Shuffle, Sparkles, Square, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Screen } from "../components/Screen";
import { Waveform } from "../components/Waveform";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { LENGTHS, SOUNDS, TECHNIQUES, VOICES, randomIdea } from "../lib/constants";
import { previewVoice } from "../lib/narrator";
import { VoiceRecorder, speechRecognitionSupported } from "../lib/recorder";
import type { Asset, Technique } from "../types";

interface Attachment { id: string; kind: "image" | "file" | "audio"; name: string; preview?: string; asset?: Asset; error?: string }

const nearestLength = (min: number) => LENGTHS.reduce((a, b) => (Math.abs(b - min) < Math.abs(a - min) ? b : a));

/**
 * One calm screen: say what you want in a line (or shuffle for an idea), pick a voice, a sound and a length,
 * and create. Speaking, photos and files are there for anyone who wants to share more.
 */
export default function Create() {
  const { profile, config } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get("text") ?? "");
  const [idea, setIdea] = useState(randomIdea);
  const [transcript, setTranscript] = useState("");
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [length, setLength] = useState(nearestLength(profile?.preferred_length_min ?? 10));
  const [technique, setTechnique] = useState<Technique>("auto");
  const [voice, setVoice] = useState(profile?.preferred_voice ?? "calm-female");
  const [sound, setSound] = useState("ambient");
  const [showStyle, setShowStyle] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [rec, setRec] = useState<VoiceRecorder | null>(null);
  const [live, setLive] = useState("");
  const [recBusy, setRecBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [shuffleTurn, setShuffleTurn] = useState(0);
  const photoInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // While the box is empty, the example idea in it changes every few seconds.
  useEffect(() => {
    if (text) return;
    const t = window.setInterval(() => setIdea(randomIdea()), 4000);
    return () => clearInterval(t);
  }, [text]);

  useEffect(() => () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }, []);

  const uploading = atts.some((a) => !a.asset && !a.error);
  const hasOwnInput = text.trim() || transcript.trim() || atts.some((a) => a.asset);

  const shuffle = () => {
    setText(randomIdea());
    setShuffleTurn((n) => n + 1);
  };

  const chooseVoice = (id: string) => {
    setVoice(id);
    if (config?.tts_provider === "device" || !config) {
      const name = VOICES.find((v) => v.id === id)?.label ?? "";
      previewVoice(id, `Hi, I'm ${name}. Take a slow breath with me.`);
    }
  };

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
    if (finalText) {
      setTranscript((x) => (x ? `${x} ${finalText}` : finalText));
      setSpeaking(false);
    } else setError("I couldn't make out the recording on this device. Try again closer to the mic, or type it instead.");
    setLive("");
    setRecBusy(false);
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const m = await api.create({
        // Nothing typed or shared: go with the idea showing in the box, the way a placeholder invites.
        text: hasOwnInput ? text : idea,
        transcript, length_min: length, technique, voice, background: sound,
        asset_ids: atts.filter((a) => a.asset).map((a) => a.asset!.id),
      });
      nav(`/create/progress/${m.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <Screen back>
      <div className="animate-fade-up text-center">
        <h1 className="font-display text-[34px] leading-tight">What do you need today?</h1>
        <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-slate-400">
          Describe it in a few words, or shuffle for an idea. I'll write a session just for you.
        </p>
      </div>

      <div className="card mt-6 flex items-start gap-2 p-2 focus-within:border-lilac/40">
        <button onClick={shuffle} aria-label="Shuffle for an idea" title="Shuffle for an idea"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-lilac/15 text-lilac-soft transition hover:bg-lilac/25 active:scale-95">
          <Shuffle size={19} key={shuffleTurn} className={shuffleTurn ? "animate-[spin_.5s_ease-out_1]" : ""} />
        </button>
        <textarea rows={2} className="min-h-11 w-full resize-none bg-transparent py-2.5 pr-2 text-[17px] leading-snug text-slate-100 outline-none placeholder:text-slate-500"
          placeholder={idea} value={text} onChange={(e) => setText(e.target.value)} aria-label="What would you like to meditate on?" />
        {text && (
          <button onClick={() => setText("")} className="mt-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-white/10" aria-label="Clear"><X size={15} /></button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
        <span className="whitespace-nowrap text-slate-500">Add:</span>
        <AddBtn on={speaking} onClick={() => setSpeaking(!speaking)} icon={<Mic size={15} />} label="Speak" />
        <AddBtn onClick={() => photoInput.current?.click()} icon={<ImageIcon size={15} />} label="Photo" />
        <AddBtn onClick={() => fileInput.current?.click()} icon={<FileText size={15} />} label="Note" />
        <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files, "image"); e.target.value = ""; }} />
        <input ref={fileInput} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" multiple hidden onChange={(e) => { addFiles(e.target.files, "file"); e.target.value = ""; }} />
      </div>

      {speaking && (
        <div className="card animate-fade-up mt-3 flex flex-col items-center p-5 text-center">
          {rec ? (
            <>
              <Waveform analyser={rec.analyser} />
              <p className="mt-3 min-h-12 text-[15px] leading-relaxed text-slate-200">{live || "Listening… take your time."}</p>
              <button onClick={stopRec} className="mt-3 grid h-14 w-14 place-items-center rounded-full bg-rose-400/90 text-night-950" aria-label="Stop recording"><Square size={20} fill="currentColor" /></button>
            </>
          ) : (
            <>
              <button onClick={startRec} disabled={recBusy} className="grid h-16 w-16 place-items-center rounded-full text-night-950 shadow-[0_10px_40px_-8px_rgba(167,139,250,.8)]"
                style={{ background: "linear-gradient(135deg,#f5d0fe,#a78bfa 50%,#2dd4bf)" }} aria-label="Start recording">
                {recBusy ? <Loader2 className="animate-spin" /> : <Mic size={26} />}
              </button>
              <p className="mt-3 text-sm text-slate-400">{recBusy ? "Transcribing…" : "Tap and talk, like a voice note to a friend."}</p>
              {!speechRecognitionSupported() && <p className="mt-1 text-xs text-slate-500">Live captions aren't available in this browser; I'll transcribe when you stop.</p>}
            </>
          )}
        </div>
      )}

      {(transcript || atts.length > 0) && (
        <div className="mt-3 space-y-2">
          {transcript && <Pill icon={<Mic size={14} />} label={transcript} onRemove={() => setTranscript("")} />}
          {atts.map((a) => (
            <Pill key={a.id} label={a.error ? `${a.name}: ${a.error}` : a.name} error={!!a.error}
              icon={a.preview ? <img src={a.preview} className="h-8 w-8 rounded-lg object-cover" alt="" /> : a.asset ? <FileText size={14} /> : <Loader2 size={14} className="animate-spin" />}
              onRemove={() => setAtts((x) => x.filter((y) => y.id !== a.id))} />
          ))}
        </div>
      )}

      <div className="mt-7 space-y-5">
        <Segmented label="Voice" extra={<Volume2 size={13} className="text-slate-500" />} value={voice} onChange={chooseVoice}
          options={VOICES.map((v) => ({ id: v.id, label: v.label, title: v.hint }))} />
        <Segmented label="Sound" value={sound} onChange={setSound} options={SOUNDS} />
        <Segmented label="Length" value={String(length)} onChange={(v) => setLength(+v)}
          options={LENGTHS.map((l) => ({ id: String(l), label: `${l} min` }))} />

        <div>
          <button onClick={() => setShowStyle(!showStyle)} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200">
            <PenLine size={14} />Style: <span className="text-lilac-soft">{TECHNIQUES.find((t) => t.id === technique)?.label}</span>
            <ChevronDown size={15} className={`transition ${showStyle ? "rotate-180" : ""}`} />
          </button>
          {showStyle && (
            <div className="animate-fade-up mt-3 flex flex-wrap gap-2">
              {TECHNIQUES.map((t) => (
                <button key={t.id} title={t.hint} className={technique === t.id ? "chip-on" : "chip-off"} onClick={() => setTechnique(t.id)}>{t.label}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}

      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-night-900 via-night-900/95 to-transparent px-5 pt-6">
        <div className="mx-auto max-w-lg">
          <button className="btn-primary w-full" onClick={submit} disabled={uploading || submitting || !!rec}>
            {submitting ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {uploading ? "Uploading…" : "Create"}
          </button>
          {config?.daily_limit ? <p className="mt-2 text-center text-xs text-slate-500">{config.daily_limit} free meditations a day</p> : null}
        </div>
      </div>
    </Screen>
  );
}

function AddBtn({ icon, label, onClick, on }: { icon: React.ReactNode; label: string; onClick: () => void; on?: boolean }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${on ? "bg-lilac/15 text-lilac-soft" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}>
      {icon}{label}
    </button>
  );
}

function Pill({ icon, label, onRemove, error }: { icon: React.ReactNode; label: string; onRemove: () => void; error?: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${error ? "border-rose-400/30 bg-rose-400/5" : "border-white/8 bg-white/4"}`}>
      <span className="shrink-0 text-slate-400">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-left text-sm text-slate-300">{label}</span>
      <button onClick={onRemove} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-white/10" aria-label="Remove"><X size={14} /></button>
    </div>
  );
}

/** A row of equal buttons, one of which is on. */
function Segmented({ label, value, onChange, options, extra }: {
  label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string; title?: string }[]; extra?: React.ReactNode;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="label mb-2 flex items-center gap-1.5">{label}{extra}</div>
      <div className="grid gap-1 rounded-2xl bg-white/5 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button key={o.id} role="radio" aria-checked={value === o.id} title={o.title} onClick={() => onChange(o.id)}
            className={`truncate rounded-xl px-1 py-2.5 text-sm font-medium transition ${value === o.id ? "bg-white/12 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
