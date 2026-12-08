import { useState, type FormEvent } from "react";
import { Orb } from "../components/Orb";
import { useAuth } from "../lib/auth";

export default function Welcome() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"intro" | "signup" | "signin">("intro");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") await signUp(email, password, name);
      else await signIn(email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <Orb size={mode === "intro" ? 230 : 140} className="mb-10 transition-all duration-700" />
        <h1 className="font-display text-[40px] leading-[1.05] tracking-tight">
          Meditation,<br /><span className="bg-gradient-to-r from-dawn via-lilac to-tide bg-clip-text text-transparent">written for you</span>
        </h1>
        {mode === "intro" && (
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-mist/80">
            Say what's on your mind, share a photo of your calm place, or drop in your journal. Get a guided meditation made for this moment.
          </p>
        )}
      </div>

      {mode === "intro" ? (
        <div className="animate-fade-up space-y-3 pb-6">
          <button className="btn-primary w-full" onClick={() => setMode("signup")}>Get started</button>
          <button className="btn-ghost w-full" onClick={() => setMode("signin")}>I already have an account</button>
        </div>
      ) : (
        <form onSubmit={submit} className="animate-fade-up space-y-3 pb-6">
          {mode === "signup" && (
            <input className="input" placeholder="Your first name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          )}
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <input className="input" type="password" placeholder="Password (6+ characters)" value={password} onChange={(e) => setPassword(e.target.value)}
            required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{mode === "signup" ? "Create account" : "Sign in"}</button>
          <button type="button" className="w-full py-2 text-sm text-slate-400" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
            {mode === "signup" ? "Have an account? Sign in" : "New here? Create an account"}
          </button>
        </form>
      )}
    </div>
  );
}
