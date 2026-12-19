# Tech Stack (distilled, full-stack patterns — no migration)
Frontend: vanilla JS PWA, Canvas preview/export, Web Audio, SW cache.
Backend: Node/Express serverless (Vercel), Supabase Postgres + RLS,
AES-256-GCM encrypted connections, JWT auth, rate limit.
AI/media: Groq Whisper (word timestamps), Gemini, OpenRouter,
LRCLIB synced lyrics, local beat/onset/spectral analysis.
Patterns applied where benefit: provider adapters + honest blocked
status, fail-closed quality gate, idempotent queue (backend-client),
validation at boundaries, least-privilege RLS, no secrets frontend
(service-role kabhi nahi; user keys sirf unke browser me).
Framework migration (React/Next) abhi benefit nahi: working static
PWA, zero build, Pages hosting — todna risk, fayda kam. Incremental
modular split hi rasta hai.
