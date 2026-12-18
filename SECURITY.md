# Security — Love in Code Studio

- **Permission lock:** Abhishek ki fresh saaf permission bina koi dusra
  AI/agent/insaan repo edit/commit/push/publish nahi karega. Exception:
  MR-AYIRUS (mrayirusyt-lang) code change kar sakta hai. Lock sirf Abhishek
  hata sakta hai.
- **Permission levels:** READ-ONLY / SUGGEST / SANDBOX / APPROVAL / APPLY.
  Delete, push, publish, install, keys, destructive, merge, send, pay —
  bina approval kabhi auto nahi (`architecture.js canAutoRun`).
- **API keys:** sirf is browser ke localStorage (`lcv_api_keys_v1`), kabhi
  delete nahi, kabhi repo/log/report/memory me nahi. Backend sirf count
  padhta hai. Key sirf chune hue provider ko jaati hai (agents-api.js).
- **Redaction:** logs/reports/memory me key/password/OTP/token-jaisi cheez
  `•••` ho jaati hai (`redact`).
- **Privacy:** project memory me personal info store nahi; sirf preferences/
  decisions/bugs/tests/reports (redacted, capped).
- **Repo vetting:** license/maintenance/security/install-scripts/size check
  bina koi repo blind install nahi hota.
- **Recovery snapshot:** sirf safe settings whitelist (quality/bubble/code
  lang/language) — keys kabhi snapshot me nahi.
