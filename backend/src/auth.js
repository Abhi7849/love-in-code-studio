'use strict';
const crypto = require('node:crypto');
const b64url = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
// v116 hardening: token size cap, exp REQUIRED (pehle bina exp wala token
// kabhi expire nahi hota tha), nbf/iat sanity, aud/iss/role strict,
// Auth-API call par timeout (pehle hang ho sakta tha).
function createAuth({ config, fetchImpl = globalThis.fetch } = {}) {
  return async function authenticate(req) {
    const header = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    const m = /^Bearer\s+(\S+)$/i.exec(String(header).trim());
    const token = m ? m[1] : '';
    if (!token || token.length > 4096) return null;
    // Defence-in-depth: config manually bana ho tab bhi production/
    // deployed par dev: impersonation kabhi nahi chalega.
    if (config.allowDevAuth && !config.isProduction && !config.deployed &&
        config.env !== 'production' && token.startsWith('dev:'))
      return { id: token.slice(4) || 'dev-user', email: null, dev: true };
    if (config.supabaseJwtSecret) {
      const parts = token.split('.');
      if (parts.length !== 3 || parts.some(p => !p)) return null;
      let head, payload;
      try { head = JSON.parse(b64url(parts[0]).toString('utf8')); payload = JSON.parse(b64url(parts[1]).toString('utf8')); }
      catch { return null; }
      if (head.alg !== 'HS256') return null;
      const expected = crypto.createHmac('sha256', config.supabaseJwtSecret).update(parts[0] + '.' + parts[1]).digest();
      const given = b64url(parts[2]);
      if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
      const now = Math.floor(Date.now() / 1000);
      if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
      if (!Number.isFinite(payload.exp) || payload.exp <= now) return null;
      if (Number.isFinite(payload.nbf) && payload.nbf > now + 60) return null;
      if (Number.isFinite(payload.iat) && payload.iat > now + 300) return null;
      const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
      if (!auds.includes('authenticated')) return null;
      if (payload.role && payload.role !== 'authenticated') return null;
      if (config.supabaseUrl && payload.iss !== config.supabaseUrl.replace(/\/$/, '') + '/auth/v1') return null;
      return { id: payload.sub, email: payload.email || null };
    }
    if (config.supabaseUrl && config.supabaseAnonKey && fetchImpl) {
      try {
        const opts = { headers: { apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + token } };
        if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) opts.signal = AbortSignal.timeout(5000);
        const r = await fetchImpl(config.supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', opts);
        if (!r.ok) return null;
        const u = await r.json();
        if (!u || !u.id || (u.role && u.role !== 'authenticated')) return null;
        return { id: u.id, email: u.email || null };
      } catch { return null; }
    }
    return null;
  };
}
module.exports = { createAuth };
