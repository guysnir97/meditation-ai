# MeditationAI

Guided meditations written for you. Describe what you need by typing, speaking, sharing a photo or uploading a file, and the app writes and narrates a meditation for this moment.

- **Frontend:** React 19 + TypeScript + Vite + Tailwind 4, installable PWA (iPhone and Android "Add to Home Screen").
- **Backend:** FastAPI + SQLAlchemy 2 (SQLite in dev, Postgres via `DATABASE_URL`), JWT auth.
- **AI:** Claude writes the script (reads text, voice transcripts, photos, PDFs). Narration through OpenAI TTS or ElevenLabs, mixed with timed silences by ffmpeg.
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
| `ANTHROPIC_API_KEY` | Personal scripts from Claude (`CLAUDE_MODEL`, default `claude-opus-5-5`) |
| `TTS_PROVIDER=openai` + `OPENAI_API_KEY` | Server narration with OpenAI TTS, plus server transcription of voice notes |
| `TTS_PROVIDER=elevenlabs` + `ELEVENLABS_API_KEY` | Server narration with ElevenLabs |
| `DATABASE_URL` | Postgres in production, e.g. `postgresql+psycopg://user:pass@host/db` |
| `JWT_SECRET` | Set a long random value in production |

## Layout

```
backend/app/
  main.py            app, routers, serves frontend/dist
  models.py          users, profiles, meditations, media_assets, sessions_log
  routers/           auth, profile, uploads (+ transcribe), meditations, sessions (+ insights, config)
  services/
    pipeline.py      understand -> write -> narrate -> mix (background task)
    ai.py            Claude script writer (structured output)
    fallback_script.py  free template writer
    tts.py           OpenAI / ElevenLabs narration and transcription
    audio.py         ffmpeg mixing of clips and silences
frontend/src/
  pages/             Welcome, Onboarding, Home, Create, Progress, Player, Library, Insights, Profile
  lib/narrator.ts    audio-file and device-voice narration behind one interface
  lib/ambience.ts    generated rain, ocean and singing-bowl backgrounds
  lib/recorder.ts    voice recording with live captions
```
