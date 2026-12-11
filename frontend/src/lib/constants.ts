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

/** Narrator voices. The ids stay stable for the server voices; the names are what people see. */
export const VOICES = [
  { id: "calm-female", label: "Lena", hint: "Calm, female" },
  { id: "calm-male", label: "Theo", hint: "Calm, male" },
  { id: "warm-female", label: "Ivy", hint: "Warm, female" },
  { id: "warm-male", label: "Ari", hint: "Warm, male" },
];

/** Background sound, generated in the browser (see lib/ambience.ts). */
export const SOUNDS = [
  { id: "ambient", label: "Ambient" },
  { id: "melodic", label: "Melodic" },
  { id: "nature", label: "Nature" },
  { id: "none", label: "Silent" },
];

/** Older sound ids, still playable for meditations made before SOUNDS existed. */
export const BACKGROUNDS = [
  ...SOUNDS,
  { id: "rain", label: "Soft rain" },
  { id: "ocean", label: "Ocean" },
  { id: "bowls", label: "Singing bowls" },
];

export const LENGTHS = [2, 5, 10, 20];

/** Ideas for the shuffle button: a practice and a place, picked at random. */
const IDEA_PRACTICES = [
  "Slow breathing", "Body scan", "Loving-kindness", "Gratitude", "Letting go of the day", "Deep sleep",
  "Morning energy", "Calm before a big moment", "Grounding", "Self-compassion", "Quiet focus", "Open awareness",
];
const IDEA_PLACES = [
  "on a quiet beach at dawn", "under a pine forest canopy", "by a mountain lake", "in a warm cabin while it rains",
  "in a desert at night under the stars", "on a sailboat drifting slowly", "in a Japanese stone garden",
  "beside a waterfall", "in a meadow of tall grass", "on a cloud above the city", "in a lantern-lit courtyard",
  "on a snowy hillside",
];
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
export const randomIdea = () => `${pick(IDEA_PRACTICES)} ${pick(IDEA_PLACES)}`;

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
