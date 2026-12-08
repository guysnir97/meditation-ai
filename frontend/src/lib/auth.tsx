import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { AppConfig, Profile, User } from "../types";
import { api, getToken, setToken } from "./api";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  config: AppConfig | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => void;
  saveProfile: (p: Profile) => Promise<void>;
}

const Ctx = createContext<AuthState>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    api.config().then(setConfig).catch(() => {});
    if (!getToken()) { setLoading(false); return; }
    try {
      const [u, p] = await Promise.all([api.me(), api.profile()]);
      setUser(u);
      setProfile(p);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const out = () => { setUser(null); setProfile(null); };
    window.addEventListener("mai:logout", out);
    return () => window.removeEventListener("mai:logout", out);
  }, [load]);

  const finish = async (token: string, u: User) => {
    setToken(token);
    setUser(u);
    setProfile(await api.profile());
  };

  const value: AuthState = {
    user, profile, config, loading,
    signIn: async (email, password) => { const r = await api.login(email, password); await finish(r.token, r.user); },
    signUp: async (email, password, name) => { const r = await api.register(email, password, name); await finish(r.token, r.user); },
    signOut: () => { setToken(null); setUser(null); setProfile(null); },
    saveProfile: async (p) => setProfile(await api.saveProfile(p)),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
