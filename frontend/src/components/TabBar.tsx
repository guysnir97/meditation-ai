import { Activity, Home, Library, Plus, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";

const item = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium transition";

export function TabBar() {
  const cls = ({ isActive }: { isActive: boolean }) => `${item} ${isActive ? "text-lilac-soft" : "text-slate-500 hover:text-slate-300"}`;
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/6 bg-night-900/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-end px-4">
        <NavLink to="/" end className={cls}><Home size={22} />Home</NavLink>
        <NavLink to="/library" className={cls}><Library size={22} />Library</NavLink>
        <NavLink to="/create" className="-mt-6 flex flex-1 justify-center" aria-label="Create a meditation">
          <span className="grid h-14 w-14 place-items-center rounded-full text-night-950 shadow-[0_10px_30px_-6px_rgba(167,139,250,.7)]"
            style={{ background: "linear-gradient(135deg,#f5d0fe,#a78bfa 50%,#2dd4bf)" }}>
            <Plus size={28} strokeWidth={2.4} />
          </span>
        </NavLink>
        <NavLink to="/insights" className={cls}><Activity size={22} />Insights</NavLink>
        <NavLink to="/profile" className={cls}><UserRound size={22} />You</NavLink>
      </div>
    </nav>
  );
}
