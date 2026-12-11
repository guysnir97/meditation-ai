import { ChevronRight, Cpu, LogOut, Smartphone, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { Screen } from "../components/Screen";
import { useAuth } from "../lib/auth";
import { LEVELS, techniqueLabel } from "../lib/constants";

export default function Profile() {
  const { user, profile, config, signOut } = useAuth();
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return (
    <Screen title="You">
      <div className="card flex items-center gap-4 p-5">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-dawn/60 via-lilac/60 to-tide/60"><UserRound /></span>
        <div className="min-w-0">
          <div className="font-display text-xl">{user?.display_name || "Friend"}</div>
          <div className="truncate text-sm text-slate-400">{user?.email}</div>
        </div>
      </div>

      <Link to="/profile/edit" className="card mt-4 block p-5">
        <div className="flex items-center justify-between"><div className="label">Your meditation profile</div><ChevronRight size={18} className="text-slate-500" /></div>
        <dl className="mt-3 space-y-1.5 text-sm">
          <Row k="Experience" v={LEVELS.find((l) => l.id === profile?.experience_level)?.label ?? "–"} />
          <Row k="Goals" v={profile?.goals.join(", ") || "–"} />
          <Row k="Likes" v={profile?.liked_techniques.map(techniqueLabel).join(", ") || "–"} />
          <Row k="Usual length" v={`${profile?.preferred_length_min} min`} />
        </dl>
        {profile?.story && <p className="mt-3 line-clamp-3 text-sm italic text-slate-400">“{profile.story}”</p>}
      </Link>

      {!standalone && (
        <div className="card mt-4 flex gap-3 p-5">
          <Smartphone className="mt-0.5 shrink-0 text-tide" size={20} />
          <div className="text-sm leading-relaxed text-slate-300">
            <div className="mb-1 font-medium text-slate-100">Add to your home screen</div>
            {isIOS ? "In Safari, tap Share, then “Add to Home Screen”." : "In Chrome, open the menu and tap “Install app” or “Add to Home screen”."}
          </div>
        </div>
      )}

      <div className="card mt-4 flex gap-3 p-5 text-sm">
        <Cpu className="mt-0.5 shrink-0 text-lilac" size={20} />
        <div className="leading-relaxed text-slate-300">
          <div className="mb-1 font-medium text-slate-100">Engine</div>
          Scripts: {config?.script_provider === "ollama" ? "local AI model (Ollama)" : ["groq", "gemini", "openai"].includes(config?.script_provider ?? "") ? "hosted AI model" : config?.ai_enabled ? "Claude AI" : "built-in templates (add an AI key or a local model on the server for personal scripts)"}<br />
          Voice: {config?.tts_provider === "device" ? "your device's voice" : config?.tts_provider}
          {config?.daily_limit ? <><br />Free meditations: {config.daily_limit} a day</> : null}
        </div>
      </div>

      <button onClick={signOut} className="btn-ghost mt-6 w-full"><LogOut size={18} />Sign out</button>
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex gap-3"><dt className="w-28 shrink-0 text-slate-500">{k}</dt><dd className="text-slate-200">{v}</dd></div>;
}
