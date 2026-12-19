'use strict';
const crypto = require('node:crypto');
const TABLES = ['profiles', 'user_settings', 'api_connections', 'projects', 'lyrics', 'presets', 'history_events', 'cipher_tasks', 'cipher_jobs', 'usage_events'];
// v116: authoritative fields row/patch se kabhi override nahi honge
// (pehle memory insert me ...row id/user_id badal sakta tha).
const clean = row => { const r = { ...(row || {}) }; delete r.id; delete r.user_id; delete r.created_at; delete r.updated_at; return r; };
const clampLimit = n => Math.min(500, Math.max(1, Math.floor(Number(n) || 100)));
// v125 lean list: caller sirf chahiye columns maange (connections list
// me encrypted_key DB se fetch hi nahi hoga). Internal allowlist shape.
const safeCols = cols => Array.isArray(cols)
  ? [...new Set(cols.filter(c => typeof c === 'string' && /^[a-z_][a-z0-9_]*$/.test(c)))] : null;
const project = (row, cols) => {
  const c = safeCols(cols); if (!c || !c.length) return row;
  return Object.fromEntries(c.filter(k => k in row).map(k => [k, row[k]]));
};

function createMemoryStore() {
  const data = Object.fromEntries(TABLES.map(t => [t, new Map()]));
  const now = () => new Date().toISOString();
  return {
    kind: 'memory',
    async list(table, userId, filter = {}, limit, columns) {
      return [...data[table].values()].filter(r => r.user_id === userId && Object.entries(filter).every(([k, v]) => r[k] === v))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, clampLimit(limit))
        .map(r => project(r, columns));
    },
    async get(table, userId, id) { const r = data[table].get(id); return r && r.user_id === userId ? r : null; },
    async insert(table, userId, row) {
      const r = { ...clean(row), id: crypto.randomUUID(), user_id: userId, created_at: now(), updated_at: now() };
      data[table].set(r.id, r); return r;
    },
    async update(table, userId, id, patch) {
      const r = await this.get(table, userId, id); if (!r) return null;
      Object.assign(r, clean(patch), { updated_at: now() }); return r;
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

function createSupabaseStore(config, client) {
  let sb = client || null;
  function getClient() {
    if (!sb) {
      const { createClient } = require('@supabase/supabase-js');
      // Service-role hi: anon key se RLS CRUD block karega aur galat
      // "configured" impression dega. Production assert pehle hi rokta hai.
      if (!config.supabaseServiceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY required for supabase store');
      sb = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, { auth: { persistSession: false } });
    }
    return sb;
  }
  const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  return {
    kind: 'supabase',
    async list(table, userId, filter = {}, limit, columns) {
      const cols = safeCols(columns);
      let q = getClient().from(table).select(cols && cols.length ? cols.join(',') : '*').eq('user_id', userId).order('created_at', { ascending: false }).limit(clampLimit(limit));
      for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
      return unwrap(await q) || [];
    },
    async get(table, userId, id) {
      const rows = unwrap(await getClient().from(table).select('*').eq('user_id', userId).eq('id', id).limit(1));
      return rows && rows[0] ? rows[0] : null;
    },
    async insert(table, userId, row) {
      const rows = unwrap(await getClient().from(table).insert({ ...clean(row), user_id: userId }).select());
      return rows[0];
    },
    async update(table, userId, id, patch) {
      const rows = unwrap(await getClient().from(table).update(clean(patch)).eq('user_id', userId).eq('id', id).select());
      return rows && rows[0] ? rows[0] : null;
    },
    async remove(table, userId, id) {
      const rows = unwrap(await getClient().from(table).delete().eq('user_id', userId).eq('id', id).select());
      return Boolean(rows && rows.length);
    },
    async upsertSettings(userId, patch) {
      const rows = unwrap(await getClient().from('user_settings').upsert({ ...clean(patch), user_id: userId }, { onConflict: 'user_id' }).select());
      return rows[0];
    },
    async health() {
      // v116: DB error message public health par leak nahi hoga.
      try { unwrap(await getClient().from('profiles').select('id').limit(1)); return { ok: true, store: 'supabase' }; }
      catch { return { ok: false, store: 'supabase' }; }
    },
  };
}
module.exports = { createMemoryStore, createSupabaseStore, TABLES };
