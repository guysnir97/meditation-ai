import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

export function Screen({ title, back, children, action }: { title?: string; back?: boolean; children: ReactNode; action?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="pt-safe mx-auto min-h-full max-w-lg px-5 pb-32">
      {(title || back) && (
        <header className="mb-5 flex items-center gap-2 pt-2">
          {back && (
            <button onClick={() => nav(-1)} className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-white/8" aria-label="Back">
              <ChevronLeft />
            </button>
          )}
          {title && <h1 className="flex-1 font-display text-[28px] leading-tight">{title}</h1>}
          {action}
        </header>
      )}
      <div className="animate-fade-up">{children}</div>
    </div>
  );
}
