import { Mic, Square } from "lucide-react";
import { useRef, useState } from "react";
import { api } from "../lib/api";
import { VoiceRecorder } from "../lib/recorder";
import { Waveform } from "./Waveform";

/** Small inline dictation control used outside the composer (for example in onboarding). */
export function VoiceButton({ onText }: { onText: (t: string) => void }) {
  const rec = useRef<VoiceRecorder | null>(null);
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const [live, setLive] = useState("");
  const [err, setErr] = useState("");

  const start = async () => {
    setErr("");
    try {
      const r = new VoiceRecorder();
      r.onTranscript = setLive;
      await r.start();
      rec.current = r;
      setState("rec");
    } catch {
      setErr("Microphone not available. Check browser permissions.");
    }
  };
  const stop = async () => {
    setState("busy");
    const { blob, transcript, mime } = await rec.current!.stop();
    let text = transcript;
    if (!text) {
      try { text = (await api.transcribe(blob, `note.${mime.includes("mp4") ? "m4a" : "webm"}`)).extracted_text; } catch { /* ignore */ }
    }
    if (text) onText(text);
    else setErr("Could not transcribe on this device. Try typing instead.");
    setLive("");
    setState("idle");
  };

  return (
    <div>
      {state === "rec" ? (
        <div className="card space-y-2 p-3">
          <Waveform analyser={rec.current?.analyser ?? null} />
          {live && <p className="text-sm text-slate-300">{live}</p>}
          <button className="btn-ghost w-full" onClick={stop}><Square size={16} fill="currentColor" />Done</button>
        </div>
      ) : (
        <button className="btn-ghost" onClick={start} disabled={state === "busy"}><Mic size={18} />{state === "busy" ? "Transcribing…" : "Speak instead"}</button>
      )}
      {err && <p className="mt-2 text-sm text-rose-300">{err}</p>}
    </div>
  );
}
