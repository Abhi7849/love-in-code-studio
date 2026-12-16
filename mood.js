// Song mood -> Step 3 look. Pure, offline. User manual pick always wins (app.js).
(function (root) {
  const MOODS = {
    romantic: { preset: 'dracula', label: '❤️ Romantic', words: 'love pyaar pyar ishq mohabbat dil jaan sanam tum hi ho mera meraa teri tera saath zindagi heartbeat forever kiss hug prem kadhal preethi premam sneham' },
    sad: { preset: 'nord', label: '🥺 Sad', words: 'sad dard aansu ansu judai juda alvida tanha tanhai akela akeli miss missing broken heartbreak rona roya bewafa dhokha chhod chod gaya gayi door dur' },
    attitude: { preset: 'cyberpunk', label: '🖤 Attitude', words: 'attitude king queen boss swag badmash don gangster power royal sher sherni villain entry mass rowdy thug' },
    lofi: { preset: 'mac', label: '🌙 Lo-fi', words: 'lofi lo-fi chill night raat baarish barish rain coffee slow sukoon neend khwab dream moon chand chaand' },
    energetic: { preset: 'synthwave', label: '⚡ Energetic', words: 'party dance nach nacho dj beat party shuru fire aag junoon energy pump workout gym run tez dhamaka celebration' }
  };
  function detect(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ') + ' ';
    let best = null;
    for (const [mood, cfg] of Object.entries(MOODS)) {
      let score = 0; const hits = [];
      for (const w of cfg.words.split(' ')) {
        const n = t.split(' ' + w + ' ').length - 1;
        if (n) { score += n; hits.push(w); }
      }
      if (score && (!best || score > best.score)) best = { mood, preset: cfg.preset, label: cfg.label, score, hits };
    }
    return best || { mood: 'trend', preset: 'trend', label: '🐍 Python Trend', score: 0, hits: [] };
  }
  root.SongMood = { detect, MOODS };
  if (typeof module !== 'undefined') module.exports = root.SongMood;
})(typeof window !== 'undefined' ? window : globalThis);
