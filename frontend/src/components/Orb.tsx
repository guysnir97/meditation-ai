interface Props { size?: number; paused?: boolean; intensity?: number; className?: string }

/** The breathing orb: the app's visual anchor. Inhale about 4.5 s, exhale about 5.5 s. */
export function Orb({ size = 220, paused = false, intensity = 1, className = "" }: Props) {
  return (
    <div className={`relative ${paused ? "paused" : ""} ${className}`} style={{ width: size, height: size }} aria-hidden>
      <div
        className="orb-halo absolute inset-[-18%] rounded-full opacity-60 blur-2xl"
        style={{ background: "conic-gradient(from 0deg, #a78bfa55, #2dd4bf44, #f5d0fe55, #a78bfa55)", opacity: 0.5 * intensity }}
      />
      <div
        className="orb-core absolute inset-0 rounded-full"
        style={{
          background: "radial-gradient(circle at 42% 35%, #fdf4ff 0%, #f5d0fe 14%, #a78bfa 48%, #2dd4bf 100%)",
          boxShadow: "0 0 80px 10px rgba(167,139,250,.35), inset 0 -20px 60px rgba(11,13,26,.35)",
        }}
      />
      <div className="orb-core absolute inset-[18%] rounded-full bg-white/10 blur-xl" />
    </div>
  );
}
