'use strict';
const { parseKey } = require('./crypto');

// Public-config key validation: /api/public-config unauthenticated hai,
// isliye SUPABASE_ANON_KEY me galti se service-role/secret key paste ho
// jaye toh wo kabhi public response me nahi jana chahiye. Sirf do format
// accept hote hain:
//  1. Nayi publishable key: sb_publishable_...
//  2. Legacy anon JWT: payload role === 'anon' aur ref SUPABASE_URL ke
//     project ref se match kare (signature verify nahi hota — ye sirf
//     misconfiguration guard hai, auth decision nahi).
// sb_secret_*, service_role JWT, random string, dusre project ki key,
// ya service-role key ke barabar value — sab reject (fail closed).
function validatePublicSupabaseConfig(cfg) {
  const url = cfg && cfg.supabaseUrl;
  const key = cfg && cfg.supabaseAnonKey;
  if (!url || !key) return { ok: false, reason: 'missing' };
  if (typeof key !== 'string' || key.length > 4096 || /\s/.test(key))
    return { ok: false, reason: 'invalid-key' };
  if (cfg.supabaseServiceRoleKey && key === cfg.supabaseServiceRoleKey)
    return { ok: false, reason: 'key-equals-service-role' };
  let parsed;
  try { parsed = new URL(url); } catch { return { ok: false, reason: 'invalid-url' }; }
  // Sirf hosted Supabase project URL: https://<ref>.supabase.co
  // (credentials/port/path/query wala URL auth token galat host par
  // bhej sakta hai, isliye allowlist strict hai).
  const host = /^([a-z0-9][a-z0-9-]{6,30}[a-z0-9])\.supabase\.co$/.exec(parsed.hostname);
  if (parsed.protocol !== 'https:' || !host || parsed.username || parsed.password ||
      parsed.port || parsed.search || parsed.hash ||
      (parsed.pathname !== '/' && parsed.pathname !== ''))
    return { ok: false, reason: 'invalid-url' };
  const ref = host[1];
  if (/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(key)) return { ok: true, ref };
  const parts = key.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'invalid-key' };
  let payload;
  try { payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')); }
  catch { return { ok: false, reason: 'invalid-key' }; }
  if (!payload || payload.role !== 'anon') return { ok: false, reason: 'invalid-key' };
  if (payload.iss !== undefined && payload.iss !== 'supabase')
    return { ok: false, reason: 'invalid-key' };
  if (payload.ref !== ref) return { ok: false, reason: 'key-url-mismatch' };
  return { ok: true, ref };
}
function loadConfig(env = process.env) {
  // Fail-closed production: safety sirf NODE_ENV par depend nahi karegi.
  // Deployed host (Vercel) par NODE_ENV missing/mis-set ho toh bhi
  // production rules lagenge — dev auth band, localhost CORS band,
  // assertProductionConfig required env maangega (memory store par
  // chup-chaap fallback nahi).
  const deployed = Boolean(env.VERCEL || env.VERCEL_ENV || env.VERCEL_URL);
  const isProduction = env.NODE_ENV === 'production' || env.VERCEL_ENV === 'production' || deployed;
  const cfg = {
    env: isProduction ? 'production' : (env.NODE_ENV || 'development'),
    isProduction,
    deployed,
    port: Number(env.PORT || 8080),
    // Sirf https origins; localhost dev exception sirf non-production.
    corsOrigins: (env.CORS_ORIGINS || 'https://abhi7849.github.io').split(',').map(s => s.trim())
      .filter(o => /^https:\/\/[^/]+$/.test(o) ||
        (!isProduction && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o))),
    supabaseUrl: (env.SUPABASE_URL || '').replace(/\/$/, ''),
    supabaseAnonKey: env.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseJwtSecret: env.SUPABASE_JWT_SECRET || '',
    encryptionKey: env.ENCRYPTION_KEY || '',
    rateLimitPerMinute: Math.min(10000, Math.max(1, Number(env.RATE_LIMIT_PER_MINUTE || 120) || 120)),
    allowDevAuth: env.ALLOW_DEV_AUTH === 'true' && !isProduction && !deployed,
    // v133 private-link shared access. Sirf token ka SHA-256 hash env
    // me rehta hai, raw token kabhi nahi. Owner id wo authenticated
    // user hai jo enable/rotate/disable kar sakta hai.
    sharedAccessEnabled: env.SHARED_ACCESS_ENABLED === 'true',
    sharedAccessTokenHash: (env.SHARED_ACCESS_TOKEN_HASH || '').trim().toLowerCase(),
    sharedAccessOwnerId: (env.SHARED_ACCESS_OWNER_ID || '').trim(),
    sharedAccessSessionSecret: env.SHARED_ACCESS_SESSION_SECRET || '',
    sharedAccessSessionTtlSec: Number(env.SHARED_ACCESS_SESSION_TTL_SEC || 43200) || 43200,
  };
  cfg.supabaseConfigured = Boolean(cfg.supabaseUrl && (cfg.supabaseServiceRoleKey || cfg.supabaseAnonKey));
  return cfg;
}
function assertProductionConfig(cfg) {
  if (!(cfg.isProduction || cfg.deployed || cfg.env === 'production')) return;
  const missing = [];
  if (!cfg.supabaseUrl) missing.push('SUPABASE_URL');
  if (!cfg.supabaseAnonKey) missing.push('SUPABASE_ANON_KEY'); // public-config + Auth API ke liye
  if (!cfg.supabaseServiceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!cfg.encryptionKey) missing.push('ENCRYPTION_KEY');
  if (missing.length) throw new Error('Missing required env: ' + missing.join(', '));
  parseKey(cfg.encryptionKey); // galat format deploy par hi fail, pehle request par nahi
  if (!/^https:\/\//.test(cfg.supabaseUrl)) throw new Error('SUPABASE_URL must be https');
  // Anon key asal me anon/publishable ho aur usi project ki ho — warna
  // public-config service-role secret leak kar sakta hai. Deploy par hi fail.
  if (!validatePublicSupabaseConfig(cfg).ok)
    throw new Error('SUPABASE_ANON_KEY must be the anon/publishable key for SUPABASE_URL project');
  if (cfg.allowDevAuth) throw new Error('ALLOW_DEV_AUTH must be off in production');
  // Shared access on hai toh owner + sahi hash dono zaroori — warna
  // link ya toh koi control nahi kar payega ya validate hi nahi hoga.
  if (cfg.sharedAccessEnabled) {
    if (!cfg.sharedAccessOwnerId) throw new Error('SHARED_ACCESS_OWNER_ID required when SHARED_ACCESS_ENABLED=true');
    if (!/^[0-9a-f]{64}$/.test(cfg.sharedAccessTokenHash || ''))
      throw new Error('SHARED_ACCESS_TOKEN_HASH must be sha256 hex when SHARED_ACCESS_ENABLED=true');
  }
}
module.exports = { loadConfig, assertProductionConfig, validatePublicSupabaseConfig };
