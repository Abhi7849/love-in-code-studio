# PRIVATE_LINK_ENV_REPORT — V134 Agent 1 (2026-12-19)

Scope: private-link environment only. No secret values read, printed, or committed.
Local repo version.json = 133 (live). Backend: Vercel `love-in-code-backend`.
Frontend: GitHub Pages, no build step, no frontend env vars at all.

## Verdict

Code + validation complete and correct. Production configuration incomplete:
per parent/browser verification (2026-12-19), **no `SHARED_ACCESS_*` variables
exist in Vercel yet**, so the private link is currently disabled in production
(fail-closed, app itself still opens direct/no-login). This needs owner
action (below) — it cannot be completed from code alone, and no token/secret
must ever be pasted in chat or committed.

## Variable inventory (code references vs `.env.example`)

Every `env.*` reference in `backend/src` + `backend/api` was cross-checked
against `backend/.env.example`: **exact match, no missing names, no unused
private-link names.** (`VERCEL`/`VERCEL_ENV`/`VERCEL_URL` are platform-set.)

### Private-link variables — backend (Vercel) only, all secret except TTL

| Variable | Where | Format | Configured in prod? | Notes |
|---|---|---|---|---|
| `SHARED_ACCESS_ENABLED` | Vercel backend env | `true`/`false` | **No** (absent = disabled) | Only exact `true` enables |
| `SHARED_ACCESS_OWNER_ID` | Vercel backend env | Supabase auth user UUID | **No** | Authenticated user allowed to enable/rotate/disable; required if enabled |
| `SHARED_ACCESS_TOKEN_HASH` | Vercel backend env | 64-char lowercase SHA-256 hex of link token | **No** | Raw token never stored anywhere; required if enabled |
| `SHARED_ACCESS_SESSION_SECRET` | Vercel backend env | any long random string | No (optional) | Blank = derived from `ENCRYPTION_KEY` (hashed, raw key never used/logged) |
| `SHARED_ACCESS_SESSION_TTL_SEC` | Vercel backend env | seconds, default 43200 | No (optional) | Clamped 300s–7d in code |

### Pre-existing backend variables (already configured, health verified)

`NODE_ENV`, `PORT`, `CORS_ORIGINS=https://abhi7849.github.io`,
`SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable/anon only — validated),
`SUPABASE_SERVICE_ROLE_KEY` (secret, server-only), `SUPABASE_JWT_SECRET`
(optional legacy), `ENCRYPTION_KEY` (secret), `RATE_LIMIT_PER_MINUTE`,
`ALLOW_DEV_AUTH=false`. Live `GET /health/ready` → `{"ok":true,"store":"supabase"}`
(re-checked 2026-12-19). Values not inspected.

### Frontend

No env vars, no secrets. `private-access.js` contains only the public backend
URL (`https://love-in-code-backend.vercel.app/api/shared-access/session`);
`backend-client.js` only the public base URL. Grep of all frontend JS/HTML for
`SHARED_ACCESS|SUPABASE_SERVICE|ENCRYPTION_KEY|sb_secret|service_role`: **clean**.
The only public config served is `/api/public-config` (Supabase URL + anon key,
with misconfiguration guard rejecting service-role/secret/other-project keys).

## Validation behaviour (verified in code + tests)

- `backend/src/config.js`: enabled + missing owner → deploy fails
  (`SHARED_ACCESS_OWNER_ID required...`); enabled + non-SHA256 hash → deploy
  fails. So setting `ENABLED=true` alone breaks the backend — all three of
  ENABLED/OWNER_ID/TOKEN_HASH must be set together, then redeploy.
- `backend/src/sharedAccess.js`: enabled only if flag true **and** hash format
  valid; otherwise fail-closed disabled. Token compare is timing-safe on hashes.
- `.env.example` placeholders only (blanks/`replace-me`), safe to commit.
  No real `.env` file exists in the repo; none is tracked by git.
- Fix applied by this agent: `.gitignore` did **not** ignore `.env` — added
  `.env` (matches at any depth, `.env.example` unaffected).

## Owner action checklist (exact, no secrets in chat)

1. Sign in once on the live studio (magic link, Advanced) **or** open Supabase
   dashboard → Authentication → Users, and copy your own user UUID.
   → that UUID is `SHARED_ACCESS_OWNER_ID`.
2. Generate the link token + hash on a trusted machine (never in chat):
   `node -e "const c=require('crypto');const t='lcv_'+c.randomBytes(32).toString('base64url');console.log('LINK TOKEN (keep private):',t);console.log('HASH for Vercel:',c.createHash('sha256').update(t).digest('hex'))"`
3. Vercel → `love-in-code-backend` → Settings → Environment Variables
   (Production): set `SHARED_ACCESS_ENABLED=true`,
   `SHARED_ACCESS_OWNER_ID=<uuid>`, `SHARED_ACCESS_TOKEN_HASH=<hash>`.
   Optional: `SHARED_ACCESS_SESSION_SECRET=<long random>`,
   `SHARED_ACCESS_SESSION_TTL_SEC=43200`.
4. Redeploy the backend (env changes need a new deployment; no frontend
   rebuild — static Pages site reads nothing at build time).
5. Share link format: `https://abhi7849.github.io/love-in-code-studio/#k=<LINK TOKEN>`
   (hash fragment: not sent to servers/logs; app strips it from the URL
   immediately and exchanges it for a signed session).
6. Verify: open link in incognito → "🔒 Private link active"; wrong/old token
   → generic invalid message, studio still runs local.
7. Rotate/disable later via owner-authenticated
   `POST /api/shared-access/rotate|disable`; after rotate, update
   `SHARED_ACCESS_TOKEN_HASH` in Vercel with the returned `tokenHash` and
   redeploy — runtime state is instance-local, env is the durable truth,
   otherwise a restart revives the old hash.

## Known limits (honest)

- Rotation/disable durability: instance-local until env updated (above) or a
  DB table is approved. Multi-instance serverless can briefly disagree.
- Anonymous visitor rows: derived UUID is not an `auth.users` row, so visitor
  project/lyrics writes will fail FK in production Supabase until an
  anonymous-auth/schema decision. Local/memory isolation is fully enforced.
- Local dev: copy `backend/.env.example` → `backend/.env` (now gitignored),
  same three variables; `ALLOW_DEV_AUTH` stays off in production.
