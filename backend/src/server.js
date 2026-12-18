'use strict';
const { loadConfig, assertProductionConfig } = require('./config');
const { createMemoryStore, createSupabaseStore } = require('./store');
const { createAuth } = require('./auth');
const { createServer } = require('./app');

const config = loadConfig();
assertProductionConfig(config);
const store = config.supabaseConfigured ? createSupabaseStore(config) : createMemoryStore();
if (!config.supabaseConfigured) console.warn('[backend] Supabase not configured - in-memory store (dev only, data lost on restart)');
const server = createServer({ config, store, authenticate: createAuth({ config }) });
server.listen(config.port, () => console.log('[backend] listening on :' + config.port + ' store=' + store.kind));
