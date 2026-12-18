'use strict';
const crypto = require('node:crypto');
const TABLES = ['profiles', 'user_settings', 'api_connections', 'projects', 'lyrics', 'presets', 'history_events', 'cipher_tasks', 'cipher_jobs', 'usage_events'];

// In-memory repository: dev + tests. Same interface as Supabase repo.
// Every row is scoped by user_id; cross-user access returns null/[].
function createMemoryStore() {
  const data = Object.fromEntries(TABLES.map(t => [t, new Map()]));
  const now = () => new Date().toISOString();
  return {
    kind: 'memory',
    async list(table, userId, filter = {}) {
      return [...data[table].values()].filter(r => r.user_id === userId && Object.entries(filter).every(([k, v]) => r[k] === v))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    },
    async get(table, userId, id) { const r = data[table].get(id); return r && r.user_id === userId ? r : null; },
    async insert(table, userId, row) {
      const r = { id: crypto.randomUUID(), user_id: userId, created_at: now(), updated_at: now(), ...row };
      data[table].set(r.id, r); return r;
    },
    async update(table, userId, id, patch) {
      const r = await this.get(table, userId, id); if (!r) return null;
      Object.assign(r, patch, { updated_at: now() }); return r;
    },
    async remove(table, userId, id) {
      const r = await this.get(table, userId, id); if (!r) return false;
      data[table].delete(id); return true;
    },
    async upsertSettings(userId, patch) {
      const existing = [...data.user_settings.values()].find(r => r.user_id === userId);
      if (existing) return this.update('user_settings', userId, existing.id, patch);
      return this.insert('user_settings', userId, patch);
    },
    async health() { return { ok: true, store: 'memory' }; },
  };
}

// Supabase repository (service-role client; user_id scoping enforced here AND by RLS
// for direct client access). supabase-js is required lazily so tests run without it.
function createSupabaseStore(config, client) {
  let sb = client || null;
  function getClient() {
    if (!sb) {
      const { createClient } = require('@supabase/supabase-js');
      sb = createClient(config.supabaseUrl, config.supabaseServiceRoleKey || config.supabaseAnonKey, { auth: { persistSession: false } });
    }
    return sb;
  }
  const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  return {
    kind: 'supabase',
    async list(table, userId, filter = {}) {
      let q = getClient().from(table).select('*').eq('user_id', userId).order('created_at', { ascending: false });
      for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
      return unwrap(await q) || [];
    },
    async get(table, userId, id) {
      const rows = unwrap(await getClient().from(table).select('*').eq('user_id', userId).eq('id', id).limit(1));
      return rows && rows[0] ? rows[0] : null;
    },
    async insert(table, userId, row) {
      const rows = unwrap(await getClient().from(table).insert({ ...row, user_id: userId }).select());
      return rows[0];
    },
    async update(table, userId, id, patch) {
      const rows = unwrap(await getClient().from(table).update(patch).eq('user_id', userId).eq('id', id).select());
      return rows && rows[0] ? rows[0] : null;
    },
    async remove(table, userId, id) {
      const rows = unwrap(await getClient().from(table).delete().eq('user_id', userId).eq('id', id).select());
      return Boolean(rows && rows.length);
    },
    async upsertSettings(userId, patch) {
      const rows = unwrap(await getClient().from('user_settings').upsert({ ...patch, user_id: userId }, { onConflict: 'user_id' }).select());
      return rows[0];
    },
    async health() {
      try { unwrap(await getClient().from('profiles').select('id').limit(1)); return { ok: true, store: 'supabase' }; }
      catch (e) { return { ok: false, store: 'supabase', error: e.message }; }
    },
  };
}
module.exports = { createMemoryStore, createSupabaseStore, TABLES };
