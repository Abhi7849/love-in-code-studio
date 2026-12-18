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
  // v36: designed emoji pops — har mood ke bade expanded sets.
  // Love = saare hearts + stars + sparkles + phool + pyaar wale faces;
  // baaki mood bhi apne hisaab ke emojis. Pure/deterministic
  // (preview = export), rotation se apne aap change hote rehte hain.
  const EMOJIS = {
    romantic: ['❤️', '💖', '💕', '💗', '💓', '💞', '💘', '💝', '💟', '❣️', '🩷', '♥️', '⭐', '🌟', '✨', '💫', '🌠', '☄️', '🌌', '🌹', '🌷', '🌸', '🌺', '💐', '🪷', '🥰', '😍', '😘', '🫶', '💋', '💌', '💍', '🦋', '🌈', '🍓', '🧸'],
    sad: ['🥺', '💔', '😢', '😭', '🥹', '😞', '😔', '🌧️', '💧', '🌙', '🥀', '🫧', '🌫️', '🍂', '🕯️', '🌕', '☁️', '💭', '🤍', '🩵', '🌊', '❄️', '🍃', '🫧', '📭', '🚶', '🌌', '⭐'],
    attitude: ['🤍', '😎', '🔥', '👑', '💥', '⚡', '🦁', '💯', '✨', '💎', '🏆', '🥇', '🚀', '💪', '🦅', '🐺', '🎯', '💸', '🏎️', '⌚', '🧢', '🌟', '💫', '🛡️', '🌪️', '⭐', '🤙', '👊'],
    lofi: ['🌙', '☕', '🌧️', '✨', '🎧', '🍃', '⭐', '🫧', '🌌', '🕯️', '📚', '🎹', '🎸', '🌿', '🍵', '🧸', '💤', '🌠', '🪟', '☁️', '🌸', '🍂', '🎶', '💭', '🛋️', '🌃', '🦉', '🪴'],
    energetic: ['🔥', '⚡', '🎉', '💃', '🕺', '✨', '🎶', '💥', '🎊', '🪩', '🎧', '🎤', '🥁', '🎸', '🚀', '💪', '🏋️', '🏃', '🌈', '⭐', '💫', '🎆', '🎇', '🙌', '👏', '🤩', '😆', '🌟'],
    trend: ['🎵', '✨', '💻', '❤️', '🔥', '🎧', '💫', '🎶', '⭐', '🌟', '💖', '🎤', '🪩', '🌈', '🦋', '💎', '🚀', '🎸', '🌙', '☕', '👑', '😎', '🥰', '🎉']
  };
  // Keyword par usi theme ke emojis rotate hote hain (har baar alag).
  const KEYWORD_EMOJI = [
    [/^(dil|heart|jaan|pyaar|pyar|love|ishq|mohabbat|kadhal|preethi|premam|sanam|prem|sneham|kaathal|kathal)$/, ['❤️', '💖', '💕', '💗', '💓', '💞', '💘', '🩷', '🥰', '🫶']],
    [/^(kiss|hug|gale|baahon|bahon|seene|seena)$/, ['💋', '🫶', '🥰', '😘', '💞']],
    [/^(aansu|ansu|tears|rona|roya|dard|judai|bewafa|dhokha|miss|missing|akela|akeli|tanha|tanhai|alvida)$/, ['🥺', '💔', '😢', '😭', '🥹', '🥀']],
    [/^(raat|night|moon|chand|chaand|neend|khwab|dream|sapna|sapne)$/, ['🌙', '⭐', '🌟', '✨', '💫', '🌠', '🌌', '💤']],
    [/^(baarish|barish|rain|saawan|sawan|boond|boondein)$/, ['🌧️', '💧', '☔', '🌈', '🫧']],
    [/^(aag|fire|junoon|shola|jal|jwala)$/, ['🔥', '💥', '⚡', '🌋', '✨']],
    [/^(king|queen|royal|boss|don|sher|raja|rani|badshah)$/, ['👑', '💎', '🏆', '🦁', '✨']],
    [/^(dance|nach|nacho|party|dj|celebration|jashn)$/, ['💃', '🕺', '🪩', '🎉', '🎊', '🎶']],
    [/^(coffee|chai)$/, ['☕', '🍵', '🧋']],
    [/^(sitaara|sitara|star|taara|tara|stars)$/, ['⭐', '🌟', '✨', '💫', '🌠', '☄️']],
    [/^(phool|gulab|rose|flower|kali|bagh|bahaar|bahar)$/, ['🌹', '🌷', '🌸', '🌺', '💐', '🪷', '🌻']],
    [/^(attitude|swag|badmash|villain|mass|rowdy|gangster)$/, ['😎', '🤍', '✨', '🔥', '💯']],
    [/^(gaana|gana|song|music|dhun|sur|awaaz|awaz)$/, ['🎵', '🎶', '🎧', '🎤', '🎸', '🎹']],
    [/^(aankhein|aankhen|mizhi|eyes|naina|nain|nazar|nazrein)$/, ['👀', '✨', '💫', '🥰']],
    [/^(smile|muskurahat|hansi|hasna|khushi|khush)$/, ['😊', '😄', '🥰', '✨', '🌈']],
    [/^(zindagi|life|duniya|world|jahan)$/, ['🌍', '🌈', '✨', '🦋', '🌸']],
    [/^(suraj|subah|morning|dhoop|roshni|ujala)$/, ['☀️', '🌅', '✨', '🌻', '💛']],
    [/^(shaam|sham|evening|sunset)$/, ['🌇', '🌆', '🧡', '✨', '🌙']],
    [/^(samandar|sagar|nadi|lehar|paani|pani|sea|ocean)$/, ['🌊', '💙', '🫧', '🐚', '⛵']],
    [/^(hawa|hawaa|wind|udaan|udna|aasman|aasmaan|sky)$/, ['🍃', '🦋', '🕊️', '☁️', '🌈']],
    [/^(dost|yaar|yaari|friend|friends|bhai)$/, ['🤝', '🫶', '😄', '🔥', '💙']],
    [/^(jeet|win|winner|champion|fateh)$/, ['🏆', '🥇', '🎉', '💪', '🔥']],
    [/^(gussa|anger|naraz|krodh)$/, ['😤', '🔥', '💢', '⚡']],
    [/^(safar|raasta|rasta|manzil|musafir|journey)$/, ['🧭', '🚶', '🌅', '✨', '🗺️']],
    [/^(maa|amma|mother|ammi)$/, ['❤️', '🫶', '🌸', '🥰', '🙏']]
  ];
  function emojiForWord(word, mood, i) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    const n = Math.abs(i || 0);
    for (const [rx, set] of KEYWORD_EMOJI) if (rx.test(w)) return set[n % set.length];
    const set = EMOJIS[mood] || EMOJIS.trend;
    return set[n % set.length];
  }
  const SLOTS = [
    { x: 0.07, y: 0.15 }, { x: 0.83, y: 0.19 }, { x: 0.09, y: 0.76 },
    { x: 0.82, y: 0.72 }, { x: 0.46, y: 0.08 }, { x: 0.06, y: 0.44 },
    { x: 0.85, y: 0.46 }, { x: 0.42, y: 0.84 }
  ];
  const rand = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // words: [{w,start,end}] clip-relative. v41: glass bubble ke andar
  // light-colour emoji float karta hai aur slowly gayab hota hai —
  // har ~1.6s par ek bubble (dur 3.0s, overlap ke saath dheere fade),
  // keyword word par turant (min gap 0.95s), aur pehla word der se
  // aaye toh shuru me hi ek intro bubble.
  function planPops(words, mood, duration) {
    const pops = [];
    if (!words || !words.length) return pops;
    const dur = duration || (words[words.length - 1].end + 1);
    let last = -10, idx = 0;
    const add = (t, word) => {
      const slot = SLOTS[idx % SLOTS.length];
      const packed = root.LCVEmojiPack ? root.LCVEmojiPack.pick(mood, word, idx) : null;
      pops.push({
        t: +t.toFixed(3), dur: 3.0, emoji: packed ? packed.emoji : emojiForWord(word, mood, idx), word,
        category: packed ? packed.category : mood,
        intensity: packed ? packed.intensity : 'medium',
        x: +(slot.x + (rand(idx * 3 + 1) - 0.5) * 0.05).toFixed(3),
        y: +(slot.y + (rand(idx * 3 + 2) - 0.5) * 0.05).toFixed(3),
        size: +(0.13 + rand(idx * 3 + 3) * 0.045).toFixed(3),
        rot: Math.round((rand(idx * 5 + 4) - 0.5) * 28)
      });
      last = t; idx++;
    };
    if ((+words[0].start || 0) > 0.35) add(0.12, words[0].w);
    for (const w of words) {
      const t = Math.max(0, +w.start || 0);
      if (t > dur - 0.4) break;
      const isKw = KEYWORD_EMOJI.some(([rx]) => rx.test(String(w.w || '').toLowerCase().replace(/[^a-z]/g, '')));
      if (!(isKw && t - last >= 0.95) && t - last < 1.6) continue;
      add(t, w.w);
    }
    return pops;
  }
  root.SongMood = { detect, MOODS, EMOJIS, emojiForWord, planPops };
  if (typeof module !== 'undefined') module.exports = root.SongMood;
})(typeof window !== 'undefined' ? window : globalThis);
