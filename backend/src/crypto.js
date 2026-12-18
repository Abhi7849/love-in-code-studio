'use strict';
const crypto = require('node:crypto');

function parseKey(raw) {
  if (!raw) throw new Error('ENCRYPTION_KEY not set');
  let buf = null;
  if (/^[0-9a-fA-F]{64}$/.test(raw.trim())) buf = Buffer.from(raw.trim(), 'hex');
  else { try { buf = Buffer.from(raw.trim(), 'base64'); } catch { buf = null; } }
  if (!buf || buf.length !== 32) throw new Error('ENCRYPTION_KEY must decode to exactly 32 bytes (base64 or hex)');
  return buf;
}
// AES-256-GCM. Stored format: v1.<iv b64>.<tag b64>.<ciphertext b64>
function encryptSecret(plaintext, rawKey) {
  const key = parseKey(rawKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), ct.toString('base64')].join('.');
}
function decryptSecret(stored, rawKey) {
  const key = parseKey(rawKey);
  const [v, iv, tag, ct] = String(stored).split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('Bad ciphertext format');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64')), decipher.final()]).toString('utf8');
}
const fingerprint = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const mask = s => { const v = String(s); return v.length <= 8 ? '••••' : v.slice(0, 3) + '••••' + v.slice(-4); };

function detectProvider(key) {
  const k = String(key || '').trim();
  if (/^sk-or-/.test(k)) return 'openrouter';
  if (/^gsk_/.test(k)) return 'groq';
  if (/^AIza/.test(k)) return 'gemini';
  if (/^sk-ant-/.test(k)) return 'anthropic';
  if (/^sk-/.test(k)) return 'openai';
  if (/^xai-/.test(k)) return 'xai';
  return 'other';
}
module.exports = { encryptSecret, decryptSecret, fingerprint, mask, detectProvider, parseKey };
