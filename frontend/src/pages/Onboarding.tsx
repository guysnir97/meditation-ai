import { ArrowLeft, Check } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Orb } from "../components/Orb";
import { VoiceButton } from "../components/VoiceButton";
import { useAuth } from "../lib/auth";
import { GOALS, LEVELS, TECHNIQUES, VOICES } from "../lib/constants";
import type { Profile } from "../types";

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function Onboarding({ editing = false }: { editing?: boolean }) {
  const { profile, saveProfile, user } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState<Profile>(profile!);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const techniques = TECHNIQUES.filter((t) => t.id !== "auto");

  const steps = [
    {
      title: `Hi${user?.display_name ? ` ${user.display_name}` : ""}. How much have you meditated?`,
      body: (
        <div className="space-y-2.5">
          {LEVELS.map((l) => (
            <button key={l.id} onClick={() => set({ experience_level: l.id })}
              className={`card flex w-full items-center justify-between p-4 text-left transition ${p.experience_level === l.id ? "border-lilac/50 bg-lilac/10" : ""}`}>
              <div><div className="font-medium">{l.label}</div><div className="text-sm text-slate-400">{l.hint}</div></div>
              {p.experience_level === l.id && <Check className="text-lilac" size={20} />}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "What would you like help with?",
      body: (
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button key={g} className={p.goals.includes(g) ? "chip-on" : "chip-off"} onClick={() => set({ goals: toggle(p.goals, g) })}>{g}</button>
          ))}
        </div>
      ),
    },
    {
      title: "Which styles work for you?",
      body: (
        <div className="space-y-2.5">
          <p className="text-sm text-slate-400">Tap once if you like it, twice if it is not for you.</p>
          {techniques.map((t) => {
            const liked = p.liked_techniques.includes(t.id);
            const disliked = p.disliked_techniques.includes(t.id);
            const cycle = () => {
              if (!liked && !disliked) set({ liked_techniques: [...p.liked_techniques, t.id] });
              else if (liked) set({ liked_techniques: toggle(p.liked_techniques, t.id), disliked_techniques: [...p.disliked_techniques, t.id] });
              else set({ disliked_techniques: toggle(p.disliked_techniques, t.id) });
            };
            return (
              <button key={t.id} onClick={cycle} className={`card flex w-full items-center justify-between p-4 text-left ${liked ? "border-tide/50 bg-tide/10" : disliked ? "opacity-50" : ""}`}>
                <div><div className="font-medium">{t.label}</div><div className="text-sm text-slate-400">{t.hint}</div></div>
                <span className="text-sm text-slate-400">{liked ? "Love it" : disliked ? "Not for me" : ""}</span>
              </button>
            );
          })}
        </div>
      ),
    },
    {
      title: "Voice and length",
      body: (
        <div className="space-y-6">
          <div>
            <div className="label mb-3">Narrator</div>
            <div className="grid grid-cols-2 gap-2">
              {VOICES.map((v) => (
                <button key={v.id} className={p.preferred_voice === v.id ? "chip-on justify-center" : "chip-off justify-center"} onClick={() => set({ preferred_voice: v.id })}>{v.label} · {v.hint}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-3 flex justify-between"><span>Usual length</span><span className="text-lilac-soft">{p.preferred_length_min} min</span></div>
            <input type="range" min={3} max={30} step={1} value={p.preferred_length_min} onChange={(e) => set({ preferred_length_min: +e.target.value })} className="w-full" />
          </div>
        </div>
      ),
    },
    {
      title: "Your meditation story",
      body: (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-slate-400">
            Optional, and the most useful part. What has worked, what hasn't, where your mind goes, anything you want your guide to know. Type or speak it.
          </p>
          <textarea className="input min-h-40 resize-none leading-relaxed" placeholder="I tried apps before but the voices felt generic. Breathing counts help me. I get restless around minute five…"
            value={p.story} onChange={(e) => set({ story: e.target.value })} />
          <VoiceButton onText={(t) => set({ story: (p.story ? p.story + " " : "") + t })} />
        </div>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const next = async () => {
    if (!last) return setStep(step + 1);
    setSaving(true);
    await saveProfile({ ...p, onboarded: true });
    nav(editing ? "/profile" : "/create", { replace: true });
  };

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => (step ? setStep(step - 1) : nav(-1))} className={`grid h-10 w-10 place-items-center rounded-full hover:bg-white/8 ${step || editing ? "" : "invisible"}`} aria-label="Back"><ArrowLeft size={20} /></button>
        <div className="flex flex-1 gap-1.5">
          {steps.map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full transition ${i <= step ? "bg-lilac" : "bg-white/10"}`} />)}
        </div>
        <div className="w-10" />
      </div>
      <div key={step} className="animate-fade-up flex-1 py-8">
        {step === 0 && <Orb size={90} className="mb-6" />}
        <h1 className="mb-6 font-display text-[28px] leading-tight">{steps[step].title}</h1>
        {steps[step].body}
      </div>
      <div className="space-y-2 pb-4">
        <button className="btn-primary w-full" onClick={next} disabled={saving}>{last ? (editing ? "Save" : "Create my first meditation") : "Continue"}</button>
        {!last && step > 0 && <button className="w-full py-2 text-sm text-slate-400" onClick={() => setStep(step + 1)}>Skip</button>}
      </div>
    </div>
  );
}
