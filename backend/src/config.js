'use strict';
const { parseKey } = require('./crypto');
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
  if (cfg.allowDevAuth) throw new Error('ALLOW_DEV_AUTH must be off in production');
}
module.exports = { loadConfig, assertProductionConfig };
