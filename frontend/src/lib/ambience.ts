/** Generated background soundscapes (no audio files needed). */
export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private timers: number[] = [];
  private volume = 0.5;

  constructor(private kind: string) {}

  start() {
    if (this.kind === "none" || this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.master.gain.linearRampToValueAtTime(this.volume * 0.6, ctx.currentTime + 3);
    if (this.kind === "rain") this.rain();
    if (this.kind === "ocean") this.ocean();
    if (this.kind === "bowls") this.bowls();
  }

  private noise(): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish
      d[i] = last * 3.5 + white * 0.15;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  }

  private rain() {
    const ctx = this.ctx!;
    const src = this.noise();
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 400;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 6000;
    src.connect(hp).connect(lp).connect(this.master!);
    src.start();
    this.nodes.push(src);
  }

  private ocean() {
    const ctx = this.ctx!;
    const src = this.noise();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    const swell = ctx.createGain();
    swell.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(swell.gain);
    src.connect(lp).connect(swell).connect(this.master!);
    src.start();
    lfo.start();
    this.nodes.push(src, lfo);
  }

  private bowls() {
    const ctx = this.ctx!;
    const strike = () => {
      if (!this.ctx) return;
      const base = [174, 196, 220, 261.6][Math.floor(Math.random() * 4)];
      [1, 2.71, 5.2].forEach((mult, i) => {
        const o = ctx.createOscillator();
        o.frequency.value = base * mult;
        const g = ctx.createGain();
        const t = ctx.currentTime;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25 / (i + 1), t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 9);
        o.connect(g).connect(this.master!);
        o.start(t);
        o.stop(t + 9.5);
      });
      this.timers.push(window.setTimeout(strike, 9000 + Math.random() * 7000));
    };
    strike();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(v * 0.6, this.ctx.currentTime, 0.3);
  }

  pause() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }

  stop() {
    this.timers.forEach(clearTimeout);
    this.nodes.forEach((n) => { try { (n as AudioScheduledSourceNode).stop(); } catch { /* already stopped */ } });
    this.ctx?.close();
    this.ctx = null;
  }
}
