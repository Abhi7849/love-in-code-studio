'use strict';
const crypto = require('node:crypto');
const b64url = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
// Verify a Supabase access token. HS256 locally when JWT secret is set,
// otherwise ask Supabase Auth API (works with asymmetric signing keys).
// fetchImpl injectable for tests.
function createAuth({ config, fetchImpl = globalThis.fetch } = {}) {
  return async function authenticate(req) {
    const header = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return null;
    if (config.allowDevAuth && token.startsWith('dev:')) return { id: token.slice(4) || 'dev-user', email: null, dev: true };
    if (config.supabaseJwtSecret) {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const expected = crypto.createHmac('sha256', config.supabaseJwtSecret).update(parts[0] + '.' + parts[1]).digest();
      const given = b64url(parts[2]);
      if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
      let payload; try { payload = JSON.parse(b64url(parts[1]).toString('utf8')); } catch { return null; }
      let header; try { header = JSON.parse(b64url(parts[0]).toString('utf8')); } catch { return null; }
      if (header.alg !== 'HS256') return null;
      if (!payload.sub || (payload.exp && payload.exp * 1000 < Date.now())) return null;
      if (payload.aud && payload.aud !== 'authenticated') return null;
      if (config.supabaseUrl && payload.iss && payload.iss !== config.supabaseUrl.replace(/\/$/, '') + '/auth/v1') return null;
      return { id: payload.sub, email: payload.email || null };
    }
    if (config.supabaseUrl && config.supabaseAnonKey && fetchImpl) {
      try {
        const r = await fetchImpl(config.supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
          headers: { apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + token },
        });
        if (!r.ok) return null;
        const u = await r.json();
        return u && u.id ? { id: u.id, email: u.email || null } : null;
      } catch { return null; }
    }
    return null;
  };
}
module.exports = { createAuth };
