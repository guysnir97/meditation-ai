import type { AppConfig, Asset, Insights, Meditation, Profile, Technique, User } from "../types";

const TOKEN_KEY = "mai.token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("content-type", "application/json");
  const res = await fetch(path, { ...init, headers });
  if (res.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event("mai:logout"));
  }
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const body = await res.json();
      msg = typeof body.detail === "string" ? body.detail : body.detail?.[0]?.msg ?? msg;
    } catch { /* not json */ }
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  register: (email: string, password: string, display_name: string) =>
    request<{ token: string; user: User }>("/api/auth/register", { method: "POST", body: json({ email, password, display_name }) }),
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/api/auth/login", { method: "POST", body: json({ email, password }) }),
  me: () => request<User>("/api/auth/me"),
  config: () => request<AppConfig>("/api/config"),
  profile: () => request<Profile>("/api/profile"),
  saveProfile: (p: Profile) => request<Profile>("/api/profile", { method: "PUT", body: json(p) }),
  upload: (file: Blob, name: string) => {
    const fd = new FormData();
    fd.append("file", file, name);
    return request<Asset>("/api/uploads", { method: "POST", body: fd });
  },
  transcribe: (file: Blob, name: string) => {
    const fd = new FormData();
    fd.append("file", file, name);
    return request<Asset>("/api/transcribe", { method: "POST", body: fd });
  },
  create: (body: {
    text: string; transcript: string; asset_ids: number[]; length_min: number; technique: Technique; voice: string; background: string;
  }) => request<Meditation>("/api/meditations", { method: "POST", body: json(body) }),
  list: () => request<Meditation[]>("/api/meditations"),
  get: (id: number) => request<Meditation>(`/api/meditations/${id}`),
  patch: (id: number, body: Partial<Pick<Meditation, "title" | "is_favorite">>) =>
    request<Meditation>(`/api/meditations/${id}`, { method: "PATCH", body: json(body) }),
  remove: (id: number) => request<void>(`/api/meditations/${id}`, { method: "DELETE" }),
  audioBlob: async (url: string) => {
    const res = await fetch(url, { headers: { authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new ApiError(res.status, "Could not load audio");
    return res.blob();
  },
  logSession: (body: { meditation_id: number; mood_before?: number; mood_after?: number; note?: string; listened_sec: number }) =>
    request<{ id: number }>("/api/sessions", { method: "POST", body: json(body) }),
  insights: () => request<Insights>("/api/insights"),
};
