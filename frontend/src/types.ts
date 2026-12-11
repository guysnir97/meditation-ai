export type Technique = "auto" | "breath" | "body-scan" | "visualization" | "loving-kindness" | "sleep" | "open-awareness";

export interface User { id: number; email: string; display_name: string }

export interface Profile {
  experience_level: "new" | "beginner" | "intermediate" | "experienced";
  goals: string[];
  liked_techniques: string[];
  disliked_techniques: string[];
  preferred_voice: string;
  preferred_length_min: number;
  story: string;
  onboarded: boolean;
  breathing_guide: boolean;
  use_name: boolean;
}

export interface Segment { text: string; pause_sec: number }

export type Status = "queued" | "understanding" | "writing" | "narrating" | "mixing" | "ready" | "failed";

export interface Meditation {
  id: number;
  title: string;
  summary: string;
  why_for_you: string;
  technique: string;
  duration_sec: number;
  voice: string;
  background: string;
  status: Status;
  error: string;
  prompt_text: string;
  transcript: string;
  script: Segment[];
  audio_url: string | null;
  narration: string;
  source: string;
  is_favorite: boolean;
  created_at: string;
}

export interface Asset { id: number; kind: "image" | "audio" | "file"; filename: string; mime_type: string; extracted_text: string }

export interface Insights {
  streak_days: number;
  total_minutes: number;
  minutes_this_week: number;
  sessions_count: number;
  avg_mood_lift: number | null;
  week: number[];
}

export interface AppConfig { ai_enabled: boolean; script_provider?: string; daily_limit?: number; tts_provider: string; server_transcription: boolean }
