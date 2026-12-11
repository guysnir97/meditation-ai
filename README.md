# MeditationAI

Guided meditations written for you. Describe what you need by typing, speaking, sharing a photo or uploading a file, and the app writes and narrates a meditation for this moment.

- **Frontend:** React 19 + TypeScript + Vite + Tailwind 4, installable PWA (iPhone and Android "Add to Home Screen").
- **Backend:** FastAPI + SQLAlchemy 2 (SQLite in dev, Postgres via `DATABASE_URL`), JWT auth.
- **AI:** Claude, or a free local model through Ollama, writes the script (reads text, voice transcripts, photos, PDFs). Narration through OpenAI TTS or ElevenLabs, mixed with timed silences by ffmpeg.
- **Runs with no keys:** a built-in template writer and the device's own speech voice, so the whole flow works for free in development.

## Run locally

Needs Python 3.11+, Node 20+, and ffmpeg (only for server narration).

```bash
# API
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # add keys if you have them
uvicorn app.main:app --reload --port 8000

# Web app (second terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173, proxies /api to :8000
```

Open http://localhost:5173 on your computer. To try it on your phone on the same Wi-Fi, open `http://<your-computer-ip>:5173`. Microphone and install-to-home-screen need HTTPS on phones, so for real phone testing deploy it or use a tunnel (for example `cloudflared tunnel --url http://localhost:5173`).

### Single-server mode

`npm run build` in `frontend/`, then run only the API: it serves the built app from `frontend/dist` at http://localhost:8000.

### Smoke test

With the API running: `./backend/scripts/smoke.sh` registers a user, uploads a file, generates a meditation, logs a session and prints insights.

## Keys (backend/.env)

| Variable | What it turns on |
| --- | --- |
| `LLM_PROVIDER` | One writer or a chain tried in order, e.g. `groq,gemini`. Writers: `groq`, `gemini`, `openai`, `ollama`, `anthropic`, `template`; `auto` (default) = Claude if a key is set, else templates |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | Free-tier hosted models (`GROQ_MODEL` default `llama-3.1-8b-instant`, `GEMINI_MODEL` default `gemini-3.8-flash`) |
| `DAILY_MEDITATION_LIMIT` | New meditations per user per day, default 3, 0 = unlimited |
| `OLLAMA_MODEL`, `OLLAMA_BASE_URL` | Local model for `LLM_PROVIDER=ollama` (default `llama3.1:8b` at `http://localhost:11434`) |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Any other OpenAI-compatible host for `LLM_PROVIDER=openai` (Together, OpenRouter) |
| `ANTHROPIC_API_KEY` | Personal scripts from Claude (`CLAUDE_MODEL`, default `claude-haiku-5-5`, the cheapest; `claude-opus-5-5` writes best) |
| `TTS_PROVIDER=openai` + `OPENAI_API_KEY` | Server narration with OpenAI TTS, plus server transcription of voice notes |
| `TTS_PROVIDER=elevenlabs` + `ELEVENLABS_API_KEY` | Server narration with ElevenLabs |
| `DATABASE_URL` | Postgres in production, e.g. `postgresql+psycopg://user:pass@host/db` |
| `JWT_SECRET` | Set a long random value in production |

## Local AI with Ollama (free, no API key)

Personal scripts from an open model running on your own computer. No per-call cost.

1. Run Ollama, either natively (recommended on Mac, it uses the Apple GPU) from https://ollama.com, or with Docker:
   ```bash
   docker compose up -d ollama ollama-pull   # starts Ollama on :11434 and downloads OLLAMA_MODEL
   ```
   Natively, run `ollama pull llama3.1:8b` once.
2. In `backend/.env`:
   ```
   LLM_PROVIDER=ollama
   OLLAMA_MODEL=llama3.1:8b
   ```
3. Restart the API. Profile > Engine shows "local AI model (Ollama)".

Model suggestions: `llama3.1:8b` or `qwen2.5:7b` (about 5 GB, need about 8 GB of RAM), `qwen2.5:14b` for better writing on a 16 GB+ machine, `llama3.2:3b` for small laptops. For photos, use a vision model such as `qwen2.5vl:7b` or `gemma3` and set `OLLAMA_VISION=true`; otherwise photos are mentioned but not seen.

If Ollama is down or returns something unusable, the meditation is still made with the template writer, and `source` shows `template`. On CPU only, a 10 minute script can take a few minutes; `OLLAMA_TIMEOUT_SEC` (default 600) caps the wait. `POLLS=300 ./backend/scripts/smoke.sh` gives the smoke test longer to wait.

## Which AI to use where

A local model only runs on your own computer, so the public app uses hosted models. Each meditation script is about 1,000 to 1,500 words, which a small model writes well for a fraction of a cent, and free tiers cover launch.

| Where | `backend/.env` | Cost |
| --- | --- | --- |
| Your computer, development | `LLM_PROVIDER=ollama` | Free |
| Free public app (default plan) | `LLM_PROVIDER=groq,gemini` + `GROQ_API_KEY` + `GEMINI_API_KEY` | Free tiers: Groq Llama 3.1 8B (the same model as local), Gemini Flash as backup |
| Growing traffic | Same, on paid Groq/Gemini plans, or `anthropic` (`claude-haiku-5-5`) | A fraction of a cent per meditation |
| Very high traffic | `ollama` with `OLLAMA_BASE_URL` on your own GPU server | Fixed monthly server cost |

How a meditation is written: each provider in `LLM_PROVIDER` is tried in order (a free-tier rate limit or outage moves on to the next), and the built-in template writer is the last resort, so users always get a meditation.

Keeping it free:
- `DAILY_MEDITATION_LIMIT` (default 3) caps new meditations per user per day; failed ones don't count. Set 0 for no limit.
- Creating a meditation needs an account, and every meditation is saved: replays from the library never call the AI again.
- Narration stays on the device's own voice (`TTS_PROVIDER=device`), which is free. Server voices cost more than the script.

Other OpenAI-compatible hosts (Together, OpenRouter): `LLM_PROVIDER=openai` with `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL`.

## Layout

```
backend/app/
  main.py            app, routers, serves frontend/dist
  models.py          users, profiles, meditations, media_assets, sessions_log
  routers/           auth, profile, uploads (+ transcribe), meditations, sessions (+ insights, config)
  services/
    pipeline.py      understand -> write -> narrate -> mix (background task)
    ai.py            Claude script writer (structured output) and the shared prompt
    ollama.py        local-model script writer (Ollama, JSON schema output)
    openai_compat.py hosted script writer (Groq, Gemini, Together, ...)
    fallback_script.py  free template writer
    tts.py           OpenAI / ElevenLabs narration and transcription
    audio.py         ffmpeg mixing of clips and silences
frontend/src/
  pages/             Welcome, Onboarding, Home, Create, Progress, Player, Library, Insights, Profile
  lib/narrator.ts    audio-file and device-voice narration behind one interface
  lib/ambience.ts    generated rain, ocean and singing-bowl backgrounds
  lib/recorder.ts    voice recording with live captions
```
