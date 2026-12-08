import type { Technique } from "../types";

export const TECHNIQUES: { id: Technique; label: string; hint: string }[] = [
  { id: "auto", label: "Let AI choose", hint: "Picks what fits what you shared" },
  { id: "breath", label: "Breath", hint: "Steady, anchoring, good for stress" },
  { id: "body-scan", label: "Body scan", hint: "Release tension, head to toe" },
  { id: "visualization", label: "Visualization", hint: "A calm place, in vivid detail" },
  { id: "loving-kindness", label: "Loving-kindness", hint: "Warmth for you and others" },
  { id: "sleep", label: "Sleep", hint: "Slow, heavy, drifting off" },
  { id: "open-awareness", label: "Open awareness", hint: "Spacious, little instruction" },
];

export const VOICES = [
  { id: "calm-female", label: "Calm, female" },
  { id: "calm-male", label: "Calm, male" },
  { id: "warm-female", label: "Warm, female" },
  { id: "warm-male", label: "Warm, male" },
];

export const BACKGROUNDS = [
  { id: "rain", label: "Soft rain" },
  { id: "ocean", label: "Ocean" },
  { id: "bowls", label: "Singing bowls" },
  { id: "none", label: "Silence" },
];

export const GOALS = ["Stress", "Anxiety", "Sleep", "Focus", "Self-compassion", "Grief", "Energy", "Pain", "Confidence", "Gratitude"];

export const LEVELS = [
  { id: "new", label: "Brand new", hint: "I have never really meditated" },
  { id: "beginner", label: "Beginner", hint: "A few apps or classes, on and off" },
  { id: "intermediate", label: "Regular", hint: "I practice most weeks" },
  { id: "experienced", label: "Experienced", hint: "Years of practice, I like more silence" },
] as const;

export const techniqueLabel = (id: string) => TECHNIQUES.find((t) => t.id === id)?.label ?? id;

export const fmtDuration = (sec: number) => {
  const m = Math.round(sec / 60);
  return m < 1 ? "<1 min" : `${m} min`;
};

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
