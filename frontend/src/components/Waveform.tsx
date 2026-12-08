import { useEffect, useRef } from "react";

export function Waveform({ analyser }: { analyser: AnalyserNode | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!analyser) return;
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;
    const draw = () => {
      analyser.getByteFrequencyData(data);
      const w = (c.width = c.clientWidth * devicePixelRatio);
      const h = (c.height = c.clientHeight * devicePixelRatio);
      g.clearRect(0, 0, w, h);
      const bars = 36;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const v = data[Math.floor((i / bars) * data.length * 0.7)] / 255;
        const bh = Math.max(h * 0.08, v * h);
        const grad = g.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, "#f5d0fe");
        grad.addColorStop(0.5, "#a78bfa");
        grad.addColorStop(1, "#2dd4bf");
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(i * bw + bw * 0.25, (h - bh) / 2, bw * 0.5, bh, bw * 0.25);
        g.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [analyser]);
  return <canvas ref={ref} className="h-14 w-full" />;
}
