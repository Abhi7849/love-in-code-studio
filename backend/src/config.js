'use strict';
const { parseKey } = require('./crypto');
function loadConfig(env = process.env) {
  const cfg = {
    env: env.NODE_ENV || 'development',
    port: Number(env.PORT || 8080),
    // v116: sirf https origins (localhost dev exception) — galat env se
    // wildcard/http origin allow nahi hoga.
    corsOrigins: (env.CORS_ORIGINS || 'https://abhi7849.github.io').split(',').map(s => s.trim())
      .filter(o => /^https:\/\/[^/]+$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)),
    supabaseUrl: (env.SUPABASE_URL || '').replace(/\/$/, ''),
    supabaseAnonKey: env.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseJwtSecret: env.SUPABASE_JWT_SECRET || '',
    encryptionKey: env.ENCRYPTION_KEY || '',
    rateLimitPerMinute: Math.min(10000, Math.max(1, Number(env.RATE_LIMIT_PER_MINUTE || 120) || 120)),
    allowDevAuth: env.ALLOW_DEV_AUTH === 'true' && env.NODE_ENV !== 'production',
  };
  cfg.supabaseConfigured = Boolean(cfg.supabaseUrl && (cfg.supabaseServiceRoleKey || cfg.supabaseAnonKey));
  return cfg;
}
function assertProductionConfig(cfg) {
  if (cfg.env !== 'production') return;
  const missing = [];
  if (!cfg.supabaseUrl) missing.push('SUPABASE_URL');
  if (!cfg.supabaseAnonKey) missing.push('SUPABASE_ANON_KEY'); // public-config + Auth API ke liye
  if (!cfg.supabaseServiceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!cfg.encryptionKey) missing.push('ENCRYPTION_KEY');
  if (missing.length) throw new Error('Missing required env: ' + missing.join(', '));
  parseKey(cfg.encryptionKey); // galat format deploy par hi fail, pehle request par nahi
  if (!/^https:\/\//.test(cfg.supabaseUrl)) throw new Error('SUPABASE_URL must be https');
}
module.exports = { loadConfig, assertProductionConfig };
