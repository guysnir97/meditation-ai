const MOODS = [
  { v: 1, e: "😣", l: "Rough" },
  { v: 2, e: "😕", l: "Low" },
  { v: 3, e: "😐", l: "Okay" },
  { v: 4, e: "🙂", l: "Good" },
  { v: 5, e: "😌", l: "Calm" },
];

export function MoodPicker({ value, onChange }: { value?: number; onChange: (v: number) => void }) {
  return (
    <div className="flex justify-between gap-2">
      {MOODS.map((m) => (
        <button key={m.v} type="button" onClick={() => onChange(m.v)}
          className={`flex flex-1 flex-col items-center gap-1 rounded-2xl border py-3 transition ${value === m.v ? "border-lilac/60 bg-lilac/15" : "border-white/8 bg-white/4 hover:bg-white/8"}`}>
          <span className="text-2xl">{m.e}</span>
          <span className="text-[11px] text-slate-400">{m.l}</span>
        </button>
      ))}
    </div>
  );
}
