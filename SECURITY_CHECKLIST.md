# Security Checklist — Love in Code Studio

- [x] Secrets frontend bundle me nahi (service-role/encryption key
      sirf Vercel env me)
- [x] Saved user API keys browser localStorage me hi, commit kabhi nahi
- [x] JWT exp/aud/iss/role strict, Auth-API timeout
- [x] Rate limit auth se pehle (IP) + per-user, Retry-After
- [x] Input validation, JSON size caps, allowlists (provider/status)
- [x] CORS https-only allowlist, security headers, no-store
- [x] Session-fixation guard (hash token sirf pending sign-in par)
- [x] Queue me secret kabhi nahi (connections/apiKey blocked)
- [x] Upload size/type guard (80MB), objectURL revoke
- [ ] Live authenticated CRUD + cross-user RLS test (magic-link) —
      NOT VERIFIED
- [ ] Hardening migration live DB par — NOT VERIFIED
- [ ] Dependency audit CI me — abhi nahi (zero-dep frontend,
      backend deps chhote hain)
