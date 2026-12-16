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
  // v34: designed emoji pops — song mood + lyric word ke hisaab se emoji
  // apne aap change hota hai. Pure/deterministic (preview = export).
  const EMOJIS = {
    romantic: ['❤️', '💖', '✨', '🌹', '💫', '🥰', '💕', '🫶'],
    sad: ['🥺', '💔', '🌧️', '😢', '🫧', '🌙', '💧', '🥀'],
    attitude: ['🖤', '😎', '🔥', '👑', '💥', '⚡', '🦁', '💯'],
    lofi: ['🌙', '☕', '🌧️', '✨', '🎧', '🍃', '⭐', '🫧'],
    energetic: ['🔥', '⚡', '🎉', '💃', '🕺', '✨', '🎶', '💥'],
    trend: ['🎵', '✨', '💻', '❤️', '🔥', '🎧', '💫', '🎶']
  };
  const KEYWORD_EMOJI = [
    [/^(dil|heart|jaan|pyaar|pyar|love|ishq|mohabbat|kadhal|preethi|premam)$/, '❤️'],
    [/^(aansu|ansu|tears|rona|roya|dard|judai|bewafa|dhokha|miss|missing|akela|akeli|tanha)$/, '🥺'],
    [/^(raat|night|moon|chand|chaand|neend|khwab|dream)$/, '🌙'],
    [/^(baarish|barish|rain|saawan|sawan)$/, '🌧️'],
    [/^(aag|fire|junoon|shola)$/, '🔥'],
    [/^(king|queen|royal|boss|don|sher)$/, '👑'],
    [/^(dance|nach|nacho|party|dj|celebration)$/, '💃'],
    [/^(coffee|chai)$/, '☕'],
    [/^(sitaara|sitara|star|taara|tara)$/, '⭐'],
    [/^(phool|gulab|rose|flower)$/, '🌹'],
    [/^(attitude|swag|badmash|villain|mass|rowdy)$/, '😎'],
    [/^(gaana|gana|song|music|dhun)$/, '🎵'],
    [/^(aankhein|aankhen|mizhi|eyes|naina|nain)$/, '👀'],
    [/^(smile|muskurahat|hansi|hasna)$/, '😊'],
    [/^(zindagi|life|duniya|world)$/, '🌍']
  ];
  function emojiForWord(word, mood, i) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    for (const [rx, e] of KEYWORD_EMOJI) if (rx.test(w)) return e;
    const set = EMOJIS[mood] || EMOJIS.trend;
    return set[Math.abs(i || 0) % set.length];
  }
  const SLOTS = [
    { x: 0.07, y: 0.15 }, { x: 0.83, y: 0.19 }, { x: 0.09, y: 0.76 },
    { x: 0.82, y: 0.72 }, { x: 0.46, y: 0.08 }, { x: 0.06, y: 0.44 },
    { x: 0.85, y: 0.46 }, { x: 0.42, y: 0.84 }
  ];
  const rand = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // words: [{w,start,end}] clip-relative. Har ~1.8s par ek pop, keyword
  // word par turant (min gap 0.95s) — emoji bada hoke gayab hota hai.
  function planPops(words, mood, duration) {
    const pops = [];
    if (!words || !words.length) return pops;
    const dur = duration || (words[words.length - 1].end + 1);
    let last = -10, idx = 0;
    for (const w of words) {
      const t = Math.max(0, +w.start || 0);
      if (t > dur - 0.4) break;
      const kw = emojiForWord(w.w, mood, idx);
      const isKw = KEYWORD_EMOJI.some(([rx]) => rx.test(String(w.w || '').toLowerCase().replace(/[^a-z]/g, '')));
      if (!(isKw && t - last >= 0.95) && t - last < 1.8) continue;
      if (t < 0.25 && pops.length) continue;
      const slot = SLOTS[idx % SLOTS.length];
      pops.push({
        t: +t.toFixed(3), dur: 1.5, emoji: kw, word: w.w,
        x: +(slot.x + (rand(idx * 3 + 1) - 0.5) * 0.05).toFixed(3),
        y: +(slot.y + (rand(idx * 3 + 2) - 0.5) * 0.05).toFixed(3),
        size: +(0.095 + rand(idx * 3 + 3) * 0.04).toFixed(3),
        rot: Math.round((rand(idx * 5 + 4) - 0.5) * 28)
      });
      last = t; idx++;
    }
    return pops;
  }
  root.SongMood = { detect, MOODS, EMOJIS, emojiForWord, planPops };
  if (typeof module !== 'undefined') module.exports = root.SongMood;
})(typeof window !== 'undefined' ? window : globalThis);
