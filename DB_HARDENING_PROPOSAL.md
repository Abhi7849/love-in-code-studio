# WS6 — DB Hardening Migration Proposal (APPROVAL REQUIRED)

Status: **APPROVAL REQUIRED — production par kuch nahi chalaya gaya.**
Date: 2026-12-19. Scope: proposal + rollback only.

## Current state (inspected)
- Supabase project `love-in-code-studio` (Mumbai, free), 10 tables, RLS enabled, owner policies (`auth.uid() = user_id`).
- Init migration `backend/supabase/migrations/202612180001_init.sql` live chali thi.
- Hardening `202612190002_hardening.sql` **live DB par nahi chali** — app-level guards hain, DB-level baaki.
- Backend Vercel par service-role se kaam karta hai (RLS bypass by design, app validators lagte hain).

## Risks jo ye migration band karegi
1. **Direct PostgREST bypass:** signed-in user anon key + apna token lekar seedha tables par ja sakta hai, backend validators/rate-limit/idempotency bypass. `api_connections` ciphertext+fingerprint readable/writable.
2. **Cross-user lyrics:** app guard hai, DB composite FK nahi.
3. **Duplicate stored key:** app check hai, DB unique nahi (race possible).
4. **Oversized/invalid rows:** length/provider/status checks sirf app me.
5. `set_updated_at()` search_path pin nahi; `profiles.id ≠ user_id` possible.

## Proposed changes (2 steps)
### Step A — existing hardening file (already written, reviewed)
`202612190002_hardening.sql`: composite FK lyrics→projects (NOT VALID), unique (user_id, fingerprint), length/provider/status/token checks (NOT VALID), 3 indexes. NOT VALID = purani rows par turant fail nahi, nayi rows par lagu. Baad me alag se `VALIDATE CONSTRAINT`.
### Step B — naya proposal (is doc ke saath, file banana approval ke baad)
- `revoke all on all tables in schema public from anon, authenticated;` (backend service-role unaffected; frontend seedha table access use nahi karta — verified 2026-12-19: backend-client.js me sirf `/auth/v1/*` calls hain, `/rest/v1` table calls 0; phir bhi chalane se pehle dobara grep)
- `alter function public.set_updated_at() set search_path = '';`
- `alter table public.profiles add constraint profiles_id_user check (id = user_id) not valid;`

## Backup / downtime / impact
- Pehle Supabase dashboard se backup/export (free tier: manual pg_dump ya table export) + row counts note karo.
- Downtime: ~0 (NOT VALID constraints + indexes chhoti tables par seconds). Unique index tab fail hoga agar duplicate fingerprint rows pehle se hain — pehle duplicate-check query chalegi, duplicates mile toh pehle report, delete sirf approval se.
- Data impact: koi row delete/transform nahi. Sirf naye invalid writes rukenge.
- Compatibility: backend code bina migration ke bhi chalta hai; migration ke baad bhi same API. Step B ke baad direct PostgREST table access band — agar koi frontend feature seedha table padhta ho toh tootega, isliye pehle grep verify mandatory.

## Rollback
`backend/supabase/migrations/202612190002_hardening_rollback.sql` (saath me banaya): saare naye constraints/indexes drop, grants wapas. Rollback data nahi khota. Step B rollback = grants re-issue (rollback file me included, commented section approval ke saath uncomment).

## Test plan (staging/local, production nahi)
1. Local Postgres/Supabase local par init + hardening + rollback sequence.
2. Duplicate fingerprint insert → unique violation expected.
3. Cross-user lyrics insert → FK violation expected.
4. Backend tests `node --test backend/tests/backend.test.js` pass.
5. Staging na ho toh: production par sirf read-only pre-checks (duplicate query, row counts) approval ke baad.

## Approval request
Abhishek se explicit approval chahiye: (1) backup lena, (2) Step A chalana, (3) Step B chalana, (4) baad me VALIDATE CONSTRAINT. Bina approval production par kuch nahi chalega.
