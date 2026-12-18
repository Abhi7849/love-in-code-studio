'use strict';
function loadConfig(env = process.env) {
  const cfg = {
    env: env.NODE_ENV || 'development',
    port: Number(env.PORT || 8080),
    corsOrigins: (env.CORS_ORIGINS || 'https://abhi7849.github.io').split(',').map(s => s.trim()).filter(Boolean),
    supabaseUrl: env.SUPABASE_URL || '',
    supabaseAnonKey: env.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseJwtSecret: env.SUPABASE_JWT_SECRET || '',
    encryptionKey: env.ENCRYPTION_KEY || '',
    rateLimitPerMinute: Math.max(1, Number(env.RATE_LIMIT_PER_MINUTE || 120)),
    allowDevAuth: env.ALLOW_DEV_AUTH === 'true' && env.NODE_ENV !== 'production',
  };
  cfg.supabaseConfigured = Boolean(cfg.supabaseUrl && (cfg.supabaseServiceRoleKey || cfg.supabaseAnonKey));
  return cfg;
}
function assertProductionConfig(cfg) {
  if (cfg.env !== 'production') return;
  const missing = [];
  if (!cfg.supabaseUrl) missing.push('SUPABASE_URL');
  if (!cfg.supabaseServiceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!cfg.encryptionKey) missing.push('ENCRYPTION_KEY');
  if (missing.length) throw new Error('Missing required env: ' + missing.join(', '));
}
module.exports = { loadConfig, assertProductionConfig };
