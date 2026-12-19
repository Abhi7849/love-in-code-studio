# Backend Standards — Love in Code Studio

- Stack: Node/Express (Vercel) + Supabase Postgres (RLS owner
  policies). Frontend se sirf publishable anon key; service-role /
  encryption key kabhi frontend me nahi.
- Har API: auth (Supabase JWT, exp mandatory), authorization
  (owner check server-side), input validation + size caps,
  consistent error, rate limit (IP pehle, phir per-user),
  security headers, CORS https allowlist.
- DB: migrations repo me (`backend/supabase/migrations/`), RLS kabhi
  disable nahi feature chalane ke liye. Destructive migration bina
  backup + owner approval ke nahi.
- Provider adapters honest: blocked/configured-unverified label,
  fake success kabhi nahi. Paid infra bina approval ke nahi.
- Backend change ho toh: backend tests + live health/public-config
  verify. Frontend-only version me backend files checksum se
  untouched prove karo.
