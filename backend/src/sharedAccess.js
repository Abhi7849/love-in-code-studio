'use strict';
const crypto = require('node:crypto');

// v133 private-link shared access (personal use, no login for visitors).
//
// Model:
// - Owner (authenticated, id === SHARED_ACCESS_OWNER_ID) enable/rotate/
//   disable karta hai. Visitor ko sirf private link ka token milta hai;
//   wo token backend par validate hota hai, frontend source/config me
//   kabhi nahi rehta.
// - Server token ka sirf SHA-256 hash rakhta hai (env
//   SHARED_ACCESS_TOKEN_HASH ya runtime state) — raw token kahin store
//   nahi hota, rotate/enable par owner ko ek baar return hota hai.
// - Valid token par visitor ko signed anonymous session milta hai:
//   sessionId + expiry + generation, HMAC-signed. Har visitor ka alag
//   sessionId => alag derived user id => projects/lyrics/presets
//   isolated. Browser-supplied user id kabhi trust nahi hota; identity
//   sirf signature se banti hai.
// - Rotate/disable generation badha deta hai, isliye purane link ke
//   saath-saath pehle se issue hue anonymous sessions bhi turant
//   invalid ho jate hain.
// - State instance-local hai, env se seed hota hai. Serverless ke
//   alag instances / restart par env hi source of truth hai: rotate
//   ke baad naya hash env me daalna hoga warna restart par purana
//   env hash wapas aa jayega. Durable rotation ke liye DB table
//   chahiye hoga (migration approval ke bina nahi chalaya gaya).

const HASH_RE = /^[0-9a-f]{64}$/;
const hashToken = token => crypto.createHash('sha256').update(String(token)).digest('hex');
const generateToken = () => 'lcv_' + crypto.randomBytes(32).toString('base64url');
const safeEqualHex = (a, b) => {
  if (!HASH_RE.test(a || '') || !HASH_RE.test(b || '')) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
};
// Session id se deterministic UUID-shaped identity (memory store aur
// future DB dono ke liye). Asli auth.users row nahi hai — Supabase
// tables ka user_id FK auth.users ko hai, isliye anon rows production
// DB me tab tak nahi jayengi jab tak anonymous-auth/schema decision
// na ho. Local/memory me isolation poori tarah enforce hota hai.
function anonUserId(sessionId) {
  const h = crypto.createHash('sha256').update('lcv-anon:' + sessionId).digest('hex');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) +
    '-' + ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16) + h.slice(17, 20) +
    '-' + h.slice(20, 32);
}

function createSharedAccess({ config = {}, now = () => Date.now() } = {}) {
  const envHash = typeof config.sharedAccessTokenHash === 'string'
    ? config.sharedAccessTokenHash.trim().toLowerCase() : '';
  const state = {
    enabled: config.sharedAccessEnabled === true && HASH_RE.test(envHash),
    tokenHash: HASH_RE.test(envHash) ? envHash : null,
    generation: 1,
  };
  const ttlSec = Math.min(7 * 24 * 3600, Math.max(300,
    Math.floor(Number(config.sharedAccessSessionTtlSec) || 12 * 3600)));
  // Session signing secret: dedicated env, warna encryption key se
  // derive (raw key kabhi use/log nahi hoti), warna per-instance
  // random (restart par sessions invalid — safe default).
  const secret = config.sharedAccessSessionSecret || config.encryptionKey
    ? crypto.createHash('sha256')
        .update('lcv-anon-session:' + (config.sharedAccessSessionSecret || config.encryptionKey))
        .digest()
    : crypto.randomBytes(32);
  const sign = payload => crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  const status = () => ({
    enabled: state.enabled,
    configured: Boolean(state.tokenHash),
    generation: state.generation,
    ownerConfigured: Boolean(config.sharedAccessOwnerId),
  });
  // Owner-only response me hash ja sakta hai taaki owner use env me
  // persist kar sake. High-entropy token ka hash offline guess se
  // nahi khulta. Public/visitor response me hash kabhi nahi.
  const ownerView = extra => ({ ...status(), tokenHash: state.tokenHash, ...extra });

  return {
    status,
    isOwner: user => Boolean(user && config.sharedAccessOwnerId &&
      String(user.id) === String(config.sharedAccessOwnerId)),
    validateToken(token) {
      if (!state.enabled || !state.tokenHash) return false;
      if (typeof token !== 'string' || token.length < 16 || token.length > 512) return false;
      return safeEqualHex(hashToken(token.trim()), state.tokenHash);
    },
    enable() {
      if (state.tokenHash) { state.enabled = true; return ownerView({ token: null }); }
      const token = generateToken();
      state.tokenHash = hashToken(token);
      state.enabled = true;
      state.generation += 1;
      return ownerView({ token });
    },
    rotate() {
      const token = generateToken();
      state.tokenHash = hashToken(token);
      state.enabled = true;
      state.generation += 1; // purana link + purane sessions dono invalid
      return ownerView({ token });
    },
    disable() {
      state.enabled = false;
      state.tokenHash = null; // dobara enable par naya link banega
      state.generation += 1;
      return ownerView({ token: null });
    },
    issueSession() {
      const sessionId = crypto.randomBytes(18).toString('base64url');
      const exp = Math.floor(now() / 1000) + ttlSec;
      const payload = sessionId + '.' + exp + '.' + state.generation;
      return {
        sessionToken: payload + '.' + sign(payload),
        expiresAt: new Date(exp * 1000).toISOString(),
        anonymous: true,
      };
    },
    verifySession(token) {
      if (!state.enabled || typeof token !== 'string' || token.length > 512) return null;
      const parts = token.split('.');
      if (parts.length !== 4) return null;
      const [sessionId, expRaw, genRaw, sig] = parts;
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(sessionId)) return null;
      const payload = sessionId + '.' + expRaw + '.' + genRaw;
      const expected = sign(payload);
      const a = Buffer.from(sig), b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      if (!/^\d+$/.test(expRaw) || Number(expRaw) <= Math.floor(now() / 1000)) return null;
      if (Number(genRaw) !== state.generation) return null; // rotate/disable ke baad purana session band
      return { id: anonUserId(sessionId), email: null, anonymous: true };
    },
  };
}
module.exports = { createSharedAccess, hashToken, generateToken, anonUserId };
