import type { Segment } from "../types";

/** A single interface for both narration modes, so the player does not care which one runs. */
export interface Narrator {
  readonly duration: number;
  play(): void;
  pause(): void;
  seek(sec: number): void;
  destroy(): void;
  onTick?: (time: number, line: number) => void;
  onEnd?: () => void;
}

const WPS = 2.4; // speaking speed estimate at rate 0.85

function timeline(segments: Segment[], scale = 1) {
  const starts: number[] = [];
  let t = 1.5;
  for (const s of segments) {
    starts.push(t);
    t += (s.text.split(/\s+/).length / WPS + Math.max(s.pause_sec, 0.4)) * scale;
  }
  return { starts, total: t };
}

const lineAt = (starts: number[], time: number) => {
  let i = 0;
  while (i + 1 < starts.length && starts[i + 1] <= time) i++;
  return i;
};

const FEMALE = /female|samantha|karen|moira|serena|victoria|zira|aria|jenny|libby|sonia|tessa|fiona|ava|allison|susan/i;
const MALE = /\bmale|daniel|alex|arthur|oliver|guy|ryan|david|tom|aaron|fred|mark|george/i;

/** Calm voices are slower and a touch lower; warm voices a little brighter. */
const voiceStyle = (pref: string) => (pref.startsWith("warm") ? { rate: 0.9, pitch: 1.02 } : { rate: 0.85, pitch: 0.95 });

/**
 * The device voice that best fits one of our narrator voices. Calm voices take the best matching voice, warm
 * voices the next one, so the two sound different when the device has more than one.
 */
export function pickDeviceVoice(pref: string): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const isMale = pref.includes("male") && !pref.includes("female");
  const want = voices.filter((v) => (isMale ? MALE.test(v.name) && !FEMALE.test(v.name) : FEMALE.test(v.name)));
  const ranked = [...want.filter((v) => /enhanced|premium|natural|neural/i.test(v.name)), ...want.filter((v) => !/enhanced|premium|natural|neural/i.test(v.name))];
  const nth = pref.startsWith("warm") && ranked.length > 1 ? 1 : 0;
  return ranked[nth] ?? voices[0] ?? null;
}

/** Say a short line in a narrator voice, so people can hear it before they choose. */
export function previewVoice(pref: string, text: string) {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickDeviceVoice(pref);
  if (v) u.voice = v;
  const { rate, pitch } = voiceStyle(pref);
  u.rate = rate;
  u.pitch = pitch;
  speechSynthesis.speak(u);
}

/** Narration from a mixed server MP3. */
export class AudioNarrator implements Narrator {
  private el: HTMLAudioElement;
  private starts: number[];
  onTick?: (time: number, line: number) => void;
  onEnd?: () => void;

  constructor(src: string, private segments: Segment[], private estimate: number) {
    this.el = new Audio(src);
    this.el.preload = "auto";
    this.starts = timeline(segments).starts;
    this.el.addEventListener("loadedmetadata", () => {
      const est = timeline(this.segments);
      this.starts = timeline(this.segments, this.el.duration / est.total).starts;
    });
    this.el.addEventListener("timeupdate", () => this.onTick?.(this.el.currentTime, lineAt(this.starts, this.el.currentTime)));
    this.el.addEventListener("ended", () => this.onEnd?.());
  }
  get duration() { return Number.isFinite(this.el.duration) ? this.el.duration : this.estimate; }
  play() { void this.el.play(); }
  pause() { this.el.pause(); }
  seek(sec: number) { this.el.currentTime = Math.max(0, Math.min(sec, this.duration)); }
  destroy() { this.el.pause(); this.el.src = ""; }
}

/** Narration with the device's own speech voice, with timed silences between lines. */
export class DeviceNarrator implements Narrator {
  private starts: number[];
  private total: number;
  private index = 0;
  private playing = false;
  private time = 0;
  private lastWall = 0;
  private waitTimer: number | null = null;
  private clock: number | null = null;
  private waitLeft = 0;
  private phase: "speaking" | "waiting" | "idle" = "idle";
  private voice: SpeechSynthesisVoice | null = null;
  private style = { rate: 0.85, pitch: 0.95 };
  onTick?: (time: number, line: number) => void;
  onEnd?: () => void;

  constructor(private segments: Segment[], voicePref: string) {
    const tl = timeline(segments);
    this.starts = tl.starts;
    this.total = tl.total;
    this.style = voiceStyle(voicePref);
    const pick = () => { this.voice = pickDeviceVoice(voicePref); };
    pick();
    speechSynthesis.addEventListener?.("voiceschanged", pick);
  }

  get duration() { return this.total; }

  private startClock() {
    this.lastWall = performance.now();
    this.clock = window.setInterval(() => {
      const now = performance.now();
      if (this.playing) this.time += (now - this.lastWall) / 1000;
      this.lastWall = now;
      this.onTick?.(Math.min(this.time, this.total), this.index);
    }, 250);
  }

  private speak() {
    if (!this.playing) return;
    if (this.index >= this.segments.length) {
      this.playing = false;
      this.phase = "idle";
      this.time = this.total;
      this.onEnd?.();
      return;
    }
    const seg = this.segments[this.index];
    this.time = Math.max(this.time, this.starts[this.index]);
    const u = new SpeechSynthesisUtterance(seg.text);
    u.rate = this.style.rate;
    u.pitch = this.style.pitch;
    if (this.voice) u.voice = this.voice;
    const idx = this.index;
    u.onend = () => {
      if (!this.playing || this.index !== idx || this.phase !== "speaking") return;
      this.wait(Math.max(seg.pause_sec, 0.4));
    };
    this.phase = "speaking";
    speechSynthesis.speak(u);
  }

  private wait(sec: number) {
    this.phase = "waiting";
    this.waitLeft = sec;
    const startedAt = performance.now();
    this.waitTimer = window.setTimeout(() => {
      this.waitTimer = null;
      this.index++;
      this.speak();
    }, sec * 1000);
    this.waitStarted = startedAt;
  }
  private waitStarted = 0;

  play() {
    if (this.playing) return;
    if (this.index >= this.segments.length) { this.index = 0; this.time = 0; }
    this.playing = true;
    if (this.clock === null) this.startClock();
    this.lastWall = performance.now();
    if (this.phase === "waiting") {
      this.wait(this.waitLeft);
    } else {
      speechSynthesis.cancel();
      this.speak();
    }
  }

  pause() {
    this.playing = false;
    if (this.phase === "waiting" && this.waitTimer !== null) {
      clearTimeout(this.waitTimer);
      this.waitTimer = null;
      this.waitLeft = Math.max(0, this.waitLeft - (performance.now() - this.waitStarted) / 1000);
    } else {
      this.phase = "idle"; // restart the current line on resume
      speechSynthesis.cancel();
    }
  }

  seek(sec: number) {
    const wasPlaying = this.playing;
    this.pause();
    this.phase = "idle";
    this.index = lineAt(this.starts, sec);
    this.time = this.starts[this.index] ?? 0;
    this.onTick?.(this.time, this.index);
    if (wasPlaying) this.play();
  }

  destroy() {
    this.playing = false;
    if (this.waitTimer !== null) clearTimeout(this.waitTimer);
    if (this.clock !== null) clearInterval(this.clock);
    speechSynthesis.cancel();
  }
}
