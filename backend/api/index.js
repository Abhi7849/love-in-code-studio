'use strict';
const { loadConfig, assertProductionConfig } = require('../src/config');
const { createMemoryStore, createSupabaseStore } = require('../src/store');
const { createAuth } = require('../src/auth');
const { createServer } = require('../src/app');
const config = loadConfig();
assertProductionConfig(config);
const store = config.supabaseConfigured ? createSupabaseStore(config) : createMemoryStore();
module.exports = createServer({ config, store, authenticate: createAuth({ config }) });
