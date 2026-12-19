# Love in Code Studio — Backend

Node/Express + Supabase backend. **Deployed (Vercel + Supabase, health live); frontend
Advanced panel se health/auth/CRUD client wired hai.** Authenticated CRUD asal
magic-link sign-in par abhi live-verify baaki hai. Saved browser API keys untouched.
No credentials are stored in this repo; env values host dashboard me hi hain.

## What it does
- **Auth:** Supabase access-token verification (HS256 locally if `SUPABASE_JWT_SECRET` set,
  otherwise via Supabase Auth API). Dev mock auth only with `ALLOW_DEV_AUTH=true`, never in production.
- **Encrypted API-key manager:** `POST /api/connections` encrypts with AES-256-GCM
  (`ENCRYPTION_KEY`, server-only) before storage. Plaintext is never stored, returned, or logged.
  Responses show provider, label, masked key, fingerprint only.
- **Data:** settings, projects, lyrics, presets, history, CIPHER tasks/jobs, usage — all
  scoped by `user_id` in code and by Row Level Security in Postgres.
- **Safety (v116):** pre-auth IP + per-user rate limit (Retry-After), CORS https allowlist,
  1 MB body + per-field JSON caps, strict validators/UUID/pagination, provider/status
  allowlists, duplicate-key 409, JWT exp/aud/iss strict, security headers + no-store,
  generic 500s, health error leak band. DB hardening: `supabase/migrations/202612190002_hardening.sql`
  (Supabase SQL editor me chalana baaki).

## API
| Route | Notes |
|---|---|
| `GET /health`, `GET /health/ready` | public |
| `GET /api/me` | session verify (id/email/store) |
| `GET/PUT /api/settings` | preferences object required |
| `GET/POST /api/connections`, `DELETE /api/connections/:id` | encrypted keys |
| `GET/POST/PUT/DELETE /api/projects[/:id]` | + `lyrics`, `presets`, `cipher/tasks`, `cipher/jobs` same shape |
| `GET/POST /api/history` | events |
| `GET/POST /api/usage` | GET = summary (events, tokens, by kind) |

All `/api/*` need `Authorization: Bearer <Supabase access token>`.

## Run locally (no Supabase needed for a smoke test)
```bash
cd backend
npm test          # mock/in-memory tests, no network, no install needed
ALLOW_DEV_AUTH=true ENCRYPTION_KEY=$(openssl rand -base64 32) npm start
curl localhost:8080/health
curl -H "Authorization: Bearer dev:me" localhost:8080/api/projects
```
Without Supabase env it uses an in-memory store (data lost on restart, dev only).
`npm install` adds Express + supabase-js for production; before install, a built-in
http fallback serves the same routes.

## Deploy (Abhishek's accounts — do together, ~15 min)
1. **Supabase:** create a free project at supabase.com → SQL Editor → run
   `supabase/migrations/202612180001_init.sql` (tables + RLS). Copy Project URL,
   anon key, service-role key from Settings → API. Enable Google auth provider if wanted.
2. **Encryption key:** `openssl rand -base64 32` — save it in a password manager.
   Losing it makes stored API keys undecryptable.
3. **Hosting:** any Node host (Render/Railway/Fly free tiers work). Root directory
   `backend`, start command `npm start`. Set env from `.env.example` with real values
   in the host's dashboard only — never in chat or git.
4. **CORS:** `CORS_ORIGINS=https://abhi7849.github.io`.
5. **Verify:** `curl https://<your-backend>/health/ready` → `{"ok":true,"store":"supabase"}`.
6. **Frontend hookup (separate step, with approval):** point the studio at the backend,
   migrate browser keys only after backend verification, keep local keys until then.

## Known limits (honest)
- Rate limiter is in-memory (single instance). Multi-instance → Redis/Upstash.
- No background worker yet: `cipher_jobs` rows are stored/queued; a worker process is a later phase.
- Provider key validation is format/detection only; live provider ping is a later phase.
- Key rotation for `ENCRYPTION_KEY` needs a re-encrypt migration (not built yet).
