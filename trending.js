// Love in Code Studio — trending song auto-select (v69, v83 non-song, v86 no-repeat, v87 only-songs strict)
// Pure logic only: koi network/background kaam nahi. App open + user
// button dabaye tabhi app.js trending sources fetch karta hai, phir
// yahan se best candidate chun kar existing pickSuggestion() chalata hai
// (lyrics + YouTube link + audio automatic). Saved API keys se koi lena-dena nahi.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TrendingSongs = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  // Net/source sab fail ho jayein toh bhi button kaam kare. Pehla gaana
  // Abhishek ne khud trending bataya tha (Alfaaz — Hamza Malik, 2026-12-17),
  // baaki evergreen backup hain taaki dobara dabane par naya gaana mile.
  const FALLBACK = [
    { trackName: 'Alfaaz', artistName: 'Hamza Malik', albumName: '', duration: 0,
      plainLyrics: '', syncedLyrics: '', _src: 'trending-fallback', _ytId: 'cQq6iLF66Gc', _rank: 1 },
    { trackName: 'Kesariya', artistName: 'Arijit Singh', albumName: '', duration: 268,
      plainLyrics: '', syncedLyrics: '', _src: 'trending-fallback', _ytId: '', _rank: 2 },
    { trackName: 'Tum Hi Ho', artistName: 'Arijit Singh', albumName: '', duration: 262,
      plainLyrics: '', syncedLyrics: '', _src: 'trending-fallback', _ytId: '', _rank: 3 },
    { trackName: 'Perfect', artistName: 'Ed Sheeran', albumName: '', duration: 263,
      plainLyrics: '', syncedLyrics: '', _src: 'trending-fallback', _ytId: '', _rank: 4 },
    { trackName: 'Kalyani', artistName: 'ARJN', albumName: '', duration: 287,
      plainLyrics: '', syncedLyrics: '', _src: 'trending-fallback', _ytId: '', _rank: 5 },
  ];

  const BAD_WORDS = ['remix', 'slowed', 'reverb', 'sped', 'nightcore', '8d',
    'karaoke', 'instrumental', 'cover', 'live', 'concert', 'reaction',
    'tutorial', 'status', 'shorts', 'mashup', 'teaser', 'trailer', 'lofi',
    'lo fi', 'duet', 'reprise', 'ringtone', 'jukebox', 'nonstop', 'non stop'];

  // v83: trending chart me ASMR/horror/podcast jaise non-song bhi
  // ghus aate hain ("Kai ASMR - Daily Massage Practice 1 hour",
  // "kG Empire - THIS HORROR BABY IS VERY SCARY" — Abhishek ke
  // screenshots 2026-12-18). Pehla pick hi asli gaana hona chahiye,
  // fallback par bharosa nahi. Title/artist/channel/genre — kahin
  // bhi ye nishan mile toh candidate trending se bahar.
  // Pakke non-song nishan (akela shabd hi kaafi). 'story/sleep/radio'
  // jaise shabd asli gaano ke naam me bhi hote hain (Love Story) —
  // woh neeche phrase ke roop me hain, akela shabd reject nahi karega.
  const NON_SONG = [
    'asmr', 'massage', 'horror', 'scary', 'satisfying', 'meditation',
    'meditate', 'podcast', 'gameplay', 'vlog', 'tutorial', 'livestream',
    'live stream', 'cartoon', 'nursery', 'rhyme', 'rhymes', 'compilation',
    'playlist', 'jukebox', 'unboxing', 'documentary', 'white noise',
    'rain sounds', 'nature sounds', 'study with me', '24 7',
    'non stop', 'nonstop', 'all songs', 'best songs', 'top songs',
    'hit songs', 'song collection', 'songs collection', 'audio jukebox',
    'video jukebox', 'mashup', 'sleep music', 'sleep sounds',
    'sleeping music', 'story time', 'horror story', 'scary story',
    'kahani', 'reaction video', 'reacts to', 'gaming video',
    'news bulletin', 'breaking news', 'kids song', 'kids songs',
    'children song', 'baby songs', 'full movie', 'full episode',
    'episode 1', 'interview with', 'comedy show', 'stand up comedy',
    'prank video', 'motivational speech', 'how to', 'lofi radio',
    'hip hop radio', 'live radio', 'radio station',
    // v87: Abhishek "only songs rakho, faltu audio bhi hai" — aur
    // sakht. Spoken/audiobook/ambient/nature/beat-only/dialogue/
    // meme/SFX/status/edit-version sab trending se bahar.
    'audiobook', 'audio book', 'spoken word', 'narration', 'narrated',
    'chapter 1', 'novel', 'ambient', 'ambience', 'nature sound',
    'rain sound', 'thunder sound', 'ocean waves', 'bird sounds',
    'forest sounds', 'fireplace', 'cafe ambience', 'brown noise',
    'pink noise', 'sleeping sounds', 'relaxing sounds', 'healing music',
    'study beats', 'chill beats', 'lofi beats', 'type beat',
    'free beat', 'beat only', 'only beat', 'backing track',
    'minus one', 'no vocals', 'vocals only', 'vocal only', 'acapella',
    'a cappella', 'karaoke version', 'instrumental version',
    'ringtone', 'notification sound', 'alarm tone', 'sound effect',
    'sound effects', 'sfx', 'meme', 'funny sound', 'whatsapp status',
    'status video', 'dialogue', 'dialogues', 'movie scene',
    'best scene', 'comedy scene', 'entry scene', 'scene clip',
    'trailer', 'teaser', 'review', 'unboxing', 'walkthrough',
    'lets play', 'gaming', 'bgm', 'background music', 'theme music',
    'slowed and reverb', 'slowed reverb', 'nightcore', '8d audio',
    'sped up', 'speed up', 'pitch shifted', 'bass boosted',
    'lyrics status', 'song status', 'shorts audio', 'viral audio',
    'original audio', 'trending audio', 'reel audio', 'audio edit',
    'fan edit', 'edit audio', 'phonk drift', 'drift phonk',
  ];
  // Title me lambi duration likhi ho ("1 hour", "10 hours",
  // "60 minutes") toh metadata duration 0 ho tab bhi non-song/lamba.
  const LONG_TITLE = /\b(\d+(?:\.\d+)?)\s*(hours?|hrs?|ghante)\b|\b([6-9]\d|\d{3,})\s*(minutes?|mins?)\b|\b(full|complete)\s+(movie|album|concert|show)\b/;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function keyOf(c) {
    return norm(cleanTitle(c && c.trackName)) + '|' + norm(c && c.artistName);
  }
  function cleanTitle(s) {
    return String(s || '')
      .replace(/\((?:official|music|lyric|lyrics|video|audio|full song|hd|4k)[^)]*\)/gi, ' ')
      .replace(/\[(?:official|music|lyric|lyrics|video|audio|full song|hd|4k)[^\]]*\]/gi, ' ')
      .replace(/\b(?:official\s+)?(?:music\s+)?(?:video|audio|lyric(?:al)?\s+video|full\s+song)\b/gi, ' ')
      .replace(/\s*[-|]\s*$/, '')
      .replace(/\s+/g, ' ').trim();
  }
  function hasBadWord(c) {
    const t = ' ' + norm((c && c.trackName) + ' ' + (c && c._ytTitle)) + ' ';
    return BAD_WORDS.some((w) => t.includes(' ' + w + ' '));
  }
  function candidateText(c) {
    return ' ' + norm([c && c.trackName, c && c.artistName, c && c._ytTitle,
      c && c._channel, c && c._genre, c && c.albumName].filter(Boolean).join(' ')) + ' ';
  }
  // Asli gaane ke nishan — score me bonus, aur kamzor non-song
  // shabdon ke saath ho toh gaana bach sakta hai.
  function musicSignal(c) {
    const t = candidateText(c);
    let n = 0;
    if (/\b(official audio|official video|music video|full song|lyrical|lyrics|audio song|video song)\b/.test(t)) n += 2;
    if (/\b(vevo|topic|records|music|t series|zee music|sony music|saregama|tips official)\b/.test(t)) n += 1;
    if (c && c.syncedLyrics) n += 2;
    else if (c && c.plainLyrics) n += 1;
    if (c && /\s[-–—]\s/.test(String(c._ytTitle || ''))) n += 1; // Artist - Title format
    // Artist ka naam title/channel me = asli gaana hone ka nishan
    // (Arijit Singh channel par "Kesariya - Arijit Singh").
    const artistTok = norm(c && c.artistName).split(' ').filter((w) => w.length > 2);
    const titleChan = norm(((c && c._ytTitle) || '') + ' ' + ((c && c._channel) || ''));
    if (artistTok.length && artistTok.some((w) => titleChan.split(' ').includes(w))) n += 1;
    if (String((c && c._src) || '').startsWith('trending-apple')) n += 1; // chart = gaana
    return n;
  }
  function isNonSong(c) {
    if (!c) return true;
    const t = candidateText(c);
    if (LONG_TITLE.test(t)) return true;
    if (NON_SONG.some((w) => t.includes(' ' + w + ' ') || t.includes(' ' + w))) return true;
    // Genre pakka non-music ho toh bahar (Apple chart par bhi kabhi
    // comedy/spoken-word ghus aata hai).
    if (/\b(comedy|spoken word|podcast|audiobook|ambient|relaxation|new age|instrumental|nature|meditation)\b/.test(norm(c._genre || ''))) return true;
    return false;
  }

  // v87: artist/channel generic ho toh gaana nahi, spam channel hai.
  const GENERIC_ARTIST = /^(unknown artist|various artists|youtube|music|songs|song|lyrics|lyrical|status|audio|trending|viral|official|channel|entertainment|media|records|topic)$/;
  // Asli lyrics hain ya nahi — chhota tukda/status text lyrics nahi.
  function hasLyrics(c) {
    if (!c) return false;
    const synced = String(c.syncedLyrics || '');
    if ((synced.match(/\[\d+:\d+/g) || []).length >= 4) return true;
    const plain = String(c.plainLyrics || '').trim();
    return plain.length >= 200 && plain.split(/\n/).filter((l) => l.trim()).length >= 4;
  }
  // v87 only-songs gate: naam artist jaisa, duration gaane jaisa,
  // YouTube candidate par music ke pakke nishan. Apple chart aur
  // known fallback pehle se gaane hain, unpar halka gate.
  function isOnlySong(c) {
    if (!c || isNonSong(c) || hasBadWord(c) || isSpamCandidate(c)) return false;
    const track = norm(cleanTitle(c.trackName));
    const artist = norm(c.artistName);
    if (!track || track.split(' ').length > 12) return false;
    if (!artist || GENERIC_ARTIST.test(artist)) return false;
    const dur = +c.duration || 0;
    if (dur && (dur < 90 || dur > 480)) return false;
    if (c._src === 'trending-youtube') {
      if (!dur) return false; // duration pata nahi = clip/shorts risk
      if (musicSignal(c) < 2 && !hasLyrics(c)) return false;
    }
    return true;
  }

  // Spam/AI-jukebox uploads ("New Song 2026 | Top 10 Hindi Romantic
  // Songs", "Sagar Bairagi - New trend") trending search me ghus jaate
  // hain; unka audio kisi aur gaane ka hota hai aur lyrics kahin aur
  // se aa jaate hain — audio/lyrics mismatch ki jad yahi hai
  // (2026-12-17 wala galat video). Aise generic title auto-select
  // kabhi nahi honge; asli gaane ka naam chahiye.
  const GENERIC_TRACK = /^(new|latest|trending|best|top|romantic|sad|hindi|punjabi|bollywood|viral|superhit)( (song|songs|trend|music|video|hits?))?( 20\d\d)?$/;
  function isSpamCandidate(c) {
    const track = norm(cleanTitle(c && c.trackName));
    const title = norm((c && c._ytTitle) || '');
    if (!track || GENERIC_TRACK.test(track)) return true;
    if (/\b(new song|new hindi song|top \d+|audio jukebox|jukebox|song collection|songs collection|best of|romantic songs|hindi songs|all songs)\b/.test(title)) return true;
    if (/\b20\d\d\b/.test(track) && /\b(song|songs|trend|hits?)\b/.test(track)) return true;
    return false;
  }

  // Lyrics wala hit aur trending candidate ek hi gaana hain ya nahi.
  // Sirf naam milna kaafi nahi — artist bhi milna chahiye, warna
  // dusre gaane ke lyrics is gaane ke audio par chipak jaate hain.
  function tokenSet(s) { return new Set(norm(s).split(' ').filter((w) => w.length > 1)); }
  function coverOf(a, b) {
    const A = tokenSet(a), B = tokenSet(b);
    if (!A.size || !B.size) return 0;
    let hit = 0;
    A.forEach((w) => { if (B.has(w)) hit++; });
    return hit / A.size;
  }
  function sameSong(a, b) {
    if (!a || !b) return false;
    const trackCover = Math.max(coverOf(a.trackName, b.trackName), coverOf(b.trackName, a.trackName));
    if (trackCover < 0.8) return false;
    if (!norm(a.artistName) || !norm(b.artistName)) return trackCover >= 0.99;
    const artistCover = Math.max(coverOf(a.artistName, b.artistName), coverOf(b.artistName, a.artistName));
    return artistCover >= 0.5;
  }

  // Apple Music RSS: { feed: { results: [{ name, artistName, artworkUrl100, genres }] } }
  function parseAppleRss(json, source) {
    const rows = (json && json.feed && json.feed.results) || [];
    return rows.map((r, i) => ({
      trackName: cleanTitle(r && r.name),
      artistName: String((r && r.artistName) || '').trim(),
      albumName: '',
      duration: 0,
      artwork: String((r && r.artworkUrl100) || '').replace('100x100', '600x600'),
      plainLyrics: '', syncedLyrics: '',
      _genre: ((r && r.genres) || []).map((g) => (g && g.name) || g).join(' '),
      _src: source || 'trending-apple', _ytId: '', _rank: i + 1,
    })).filter((c) => c.trackName);
  }

  // Piped / Invidious trending ya search items:
  // [{ videoId|url, title, author|uploaderName, lengthSeconds|duration, views|viewCount }]
  function parseVideoItems(items, source) {
    return (Array.isArray(items) ? items : []).map((it, i) => {
      const id = (it && it.videoId) ||
        ((String((it && it.url) || '').match(/[?&]v=([A-Za-z0-9_-]{6,})/) || [])[1] || '');
      const rawTitle = String((it && it.title) || '').trim();
      // "Gaana - Singer | ..." wala aam format tod kar naam/artist alag karo.
      let track = rawTitle.split('|')[0].trim();
      let artist = String((it && (it.author || it.uploaderName)) || '').trim();
      const dash = track.split(/\s+[-–—]\s+/);
      if (dash.length >= 2 && dash[0].length >= 2 && dash[1].length >= 2) {
        track = dash[0].trim();
        if (!artist || /topic|vevo|records|music/i.test(artist)) artist = dash.slice(1).join(' - ').trim();
      }
      return {
        trackName: cleanTitle(track),
        artistName: artist.replace(/\s*-\s*topic$/i, '').trim(),
        albumName: '',
        duration: +(it && (it.lengthSeconds || it.duration)) || 0,
        artwork: id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '',
        plainLyrics: '', syncedLyrics: '',
        _channel: String((it && (it.author || it.uploaderName)) || '').trim(),
        _src: source || 'trending-youtube', _ytId: id, _ytTitle: rawTitle,
        _rank: i + 1,
        _views: +(it && (it.views || it.viewCount)) || 0,
      };
    }).filter((c) => c.trackName && c._ytId);
  }

  function scoreCandidate(c, opts) {
    opts = opts || {};
    if (!c || !cleanTitle(c.trackName)) return -9999;
    const dur = +c.duration || 0;
    if (dur && (dur < 90 || dur > 480)) return -9999; // v87 90s se chhota clip/shorts/status nahi, 8min+ bhi nahi
    if (!isOnlySong(c)) return -9999; // v87 only songs: non-song/spam/generic artist/music-signal bina YouTube audio kabhi nahi
    // v87 final pick par lyrics pakke chahiye (opts.requireLyrics):
    // enrich me lyrics nahi mile toh candidate skip, agla gaana.
    if (opts.requireLyrics && !hasLyrics(c)) return -9999;
    let sc = 120 - Math.min(60, ((+c._rank || 20) - 1) * 3); // upar ka rank = zyada trending
    if (String(c._src || '').startsWith('trending-apple')) sc += 22;
    if (c._src === 'trending-youtube') sc += 12;
    if (c._src === 'trending-fallback') sc += 4;
    if (c._ytId) sc += 8; // link pakka, audio turant try hoga
    if (hasLyrics(c) && c.syncedLyrics) sc += 42; // v83 synced lyrics wala asli gaana sabse upar
    else if (hasLyrics(c)) sc += 20;
    sc += musicSignal(c) * 6; // official audio/vevo/artist-title format
    if (dur >= 120 && dur <= 360) sc += 14; // v83 2-6 min asli gaana
    else if (dur > 360) sc -= 10; // 6-8 min chalega par peeche
    else if (dur) sc += 2;
    if (c._views > 0) sc += Math.min(18, Math.round(Math.log10(c._views + 1) * 2.5));
    const key = keyOf(c);
    if ((opts.recentKeys || []).includes(key)) sc -= 38; // abhi suna hua dobara nahi
    if (opts.lastKey && key === opts.lastKey) sc -= 90; // dobara dabao toh agla gaana
    return sc;
  }

  // v86: trending repeat fix. Pehle sirf last gaana (-90) + recent
  // top-3 (-38) penalty tha aur choose hamesha deterministic top
  // score deta tha — isliye Kesariya/Perfect cycle ghumta raha.
  // Ab persistent history (app.js localStorage, last 30) ke gaane
  // hard-exclude honge jab tak pool me naya gaana hai; top quality
  // window ke andar score-weighted random pick hoga taaki har press
  // par alag gaana aaye. Pool khatm ho jaye toh sabse purana suna
  // gaana pehle (rotation), phir usse agla purana, aise hi.
  const HISTORY_MAX = 30;
  function normalizeHistory(entries) {
    const byKey = new Map();
    (Array.isArray(entries) ? entries : []).forEach((e, i) => {
      let key = '', at = 0;
      if (typeof e === 'string') key = e;
      else if (e && typeof e === 'object') {
        key = e.key || (e.trackName ? keyOf(e) : '');
        at = +e.at || 0;
      }
      key = String(key || '').trim();
      if (!key) return;
      // Bina timestamp wali entry ko order se purana maano (pehle = purana).
      if (!at) at = i + 1;
      const prev = byKey.get(key);
      if (!prev || at > prev.at) byKey.set(key, { key, at });
    });
    return [...byKey.values()].sort((a, b) => a.at - b.at).slice(-HISTORY_MAX);
  }
  function recordHistory(entries, keyOrCandidate, at) {
    const key = typeof keyOrCandidate === 'string'
      ? keyOrCandidate : keyOf(keyOrCandidate || {});
    const list = normalizeHistory(entries).filter((e) => e.key !== key);
    if (key) list.push({ key, at: +at || Date.now() });
    return list.slice(-HISTORY_MAX);
  }
  function seenMap(opts) {
    const map = new Map();
    normalizeHistory(opts.history).forEach((e) => map.set(e.key, e.at));
    // Purane signals bhi seen maano: recent top-3 + last trending.
    // Inka timestamp history se naya rakho taaki ye sabse aakhir me ghumein.
    const base = Math.max(0, ...map.values());
    (opts.recentKeys || []).forEach((k, i) => {
      if (k && !map.has(k)) map.set(k, base + 1000 + ((opts.recentKeys.length - i) * 10));
    });
    if (opts.lastKey && !map.has(opts.lastKey)) map.set(opts.lastKey, base + 2000);
    return map;
  }
  function weightedPickIndex(items, randomFn) {
    if (items.length <= 1) return 0;
    const max = items[0].sc;
    const weights = items.map((x) => Math.max(0.04, Math.exp((x.sc - max) / 18)));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = (typeof randomFn === 'function' ? randomFn() : Math.random()) * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return items.length - 1;
  }

  // Dedupe (same gaana kai sources se) + no-repeat rotation order:
  // [is press ka pick, baaki naye gaane score order me, sune hue
  // gaane sabse purane pehle] — audio fail ho toh agla candidate
  // bhi alag gaana hi hoga.
  function choose(candidates, opts) {
    opts = opts || {};
    const byKey = new Map();
    for (const c of candidates || []) {
      if (!c || !cleanTitle(c.trackName)) continue;
      const key = keyOf(c);
      const prev = byKey.get(key);
      if (!prev) { byKey.set(key, { ...c }); continue; }
      // Richer wala rakho, kamiyan dusre source se bhar do.
      const rich = (x) => (x.syncedLyrics ? 4 : 0) + (x.plainLyrics ? 3 : 0) +
        (x._ytId ? 2 : 0) + (x.duration ? 1 : 0) + (x.artwork ? 1 : 0);
      const keep = rich(c) > rich(prev) ? { ...c } : prev;
      const other = keep === prev ? c : prev;
      keep._ytId = keep._ytId || other._ytId || '';
      keep._ytTitle = keep._ytTitle || other._ytTitle || '';
      keep._channel = keep._channel || other._channel || '';
      keep._genre = keep._genre || other._genre || '';
      keep.duration = keep.duration || other.duration || 0;
      keep.artwork = keep.artwork || other.artwork || '';
      keep.plainLyrics = keep.plainLyrics || other.plainLyrics || '';
      keep.syncedLyrics = keep.syncedLyrics || other.syncedLyrics || '';
      keep._rank = Math.min(+keep._rank || 99, +other._rank || 99);
      keep._views = Math.max(+keep._views || 0, +other._views || 0);
      byKey.set(key, keep);
    }
    const scored = [...byKey.entries()]
      .map(([key, c]) => ({ c, key, sc: scoreCandidate(c, opts) }))
      .filter((x) => x.sc > -9000)
      .sort((a, b) => b.sc - a.sc);
    if (!scored.length) return [];
    const seen = seenMap(opts);
    const isSeen = (x) => seen.has(x.key) || (x.c._trendKey && seen.has(x.c._trendKey));
    const seenAt = (x) => Math.max(seen.get(x.key) || 0, seen.get(x.c._trendKey) || 0);
    const unseen = scored.filter((x) => !isSeen(x));
    const heard = scored.filter(isSeen)
      .sort((a, b) => (seenAt(a) - seenAt(b)) || (b.sc - a.sc)); // sabse purana pehle
    let ordered;
    if (!unseen.length) {
      ordered = heard; // pool khatm: oldest-first rotation
    } else if (opts.preferKey && unseen.some((x) => x.key === opts.preferKey || x.c._trendKey === opts.preferKey)) {
      // Enrich ke baad dusri choose() pehle wala pick hi rakhegi,
      // dobara random karke gaana nahi badlegi.
      const i = unseen.findIndex((x) => x.key === opts.preferKey || x.c._trendKey === opts.preferKey);
      ordered = [unseen[i], ...unseen.filter((_, j) => j !== i), ...heard];
    } else if (opts.rotate === false) {
      ordered = [...unseen, ...heard];
    } else {
      // Top quality window: best se 35 score ke andar, max 6 —
      // synced/acha gaana hi aayega, par har press par wahi nahi.
      const windowItems = unseen.filter((x) => x.sc >= unseen[0].sc - 35).slice(0, 6);
      const pickIdx = weightedPickIndex(windowItems, opts.random);
      const pick = windowItems[pickIdx];
      ordered = [pick, ...unseen.filter((x) => x !== pick), ...heard];
    }
    return ordered.map((x) => ({ ...x.c, _trendScore: x.sc, _trendKey: x.key }));
  }

  const TREND_CACHE_MS = 6 * 60 * 60 * 1000;
  function parseITunes(json, source, region) {
    const rows = (json && json.results) || [];
    return rows.map((r,i)=>({
      trackName: cleanTitle(r && r.trackName), artistName: String((r&&r.artistName)||'').trim(),
      albumName: String((r&&r.collectionName)||''), duration: Math.round(((r&&r.trackTimeMillis)||0)/1000),
      artwork: String((r&&r.artworkUrl100)||'').replace('100x100','600x600'),
      plainLyrics:'', syncedLyrics:'', _genre:String((r&&r.primaryGenreName)||''),
      _src:source||'trending-itunes', _region:region||'IN', _rank:i+1,
      _trackId:String((r&&r.trackId)||''), _isrc:String((r&&r.isrc)||''),
      _releaseDate:String((r&&r.releaseDate)||''), _fetchedAt:Date.now()
    })).filter(c=>c.trackName);
  }
  function dedupeKey(c){ return c&&c._isrc ? 'isrc:'+norm(c._isrc) : keyOf(c); }
  function dedupeCandidates(list){
    const by=new Map();
    for(const c of list||[]){ if(!c)continue; const k=dedupeKey(c), prev=by.get(k);
      if(!prev){by.set(k,{...c,_sources:[c._src].filter(Boolean)});continue;}
      const keep=(c.syncedLyrics?4:0)+(c._ytId?2:0)>(prev.syncedLyrics?4:0)+(prev._ytId?2:0)?{...c}:prev;
      const other=keep===prev?c:prev;
      keep._sources=[...new Set([...(prev._sources||[]),c._src].filter(Boolean))];
      keep._rank=Math.min(+keep._rank||99,+other._rank||99);
      keep._releaseDate=keep._releaseDate||other._releaseDate||'';
      keep._isrc=keep._isrc||other._isrc||''; keep._trackId=keep._trackId||other._trackId||'';
      keep.duration=keep.duration||other.duration||0; keep._ytId=keep._ytId||other._ytId||'';
      by.set(k,keep);
    }
    return [...by.values()];
  }
  // Freshness/recency/source-count ranking — koi fabricated views/growth nahi.
  // Growth sirf pichle snapshot rank se measured hoga jab caller de.
  function rankFresh(list, opts){
    opts=opts||{}; const now=+opts.now||Date.now(), prev=opts.previousRanks||{};
    return dedupeCandidates(list).map(c=>{
      const rel=Date.parse(c._releaseDate||''); const ageDays=isFinite(rel)?Math.max(0,(now-rel)/86400000):null;
      const recency=ageDays==null?0:Math.max(0,30-ageDays)*1.2;
      const sourceCount=(c._sources||[c._src]).filter(Boolean).length;
      const growth=(prev[dedupeKey(c)]&&c._rank)?Math.max(-20,Math.min(30,(prev[dedupeKey(c)]-c._rank)*2)):0;
      const seen=(opts.history||[]).some(e=>(e.key||e)===keyOf(c)||(e.key||e)===dedupeKey(c));
      return {...c,_freshScore:Math.round((100-Math.min(60,((+c._rank||20)-1)*3)+recency+sourceCount*8+growth)*10)/10,
        _ageDays:ageDays==null?null:Math.round(ageDays),_growthMeasured:!!prev[dedupeKey(c)],
        _returningTrend:!!seen,_trendLabel:freshnessLabel(c,{now,returning:seen}).label};
    }).sort((a,b)=>b._freshScore-a._freshScore);
  }
  // v107 honest freshness: static fallback kabhi live/fresh nahi,
  // cache apni umar ke saath, live sirf asal fetch timestamp par.
  function sourceKind(c){
    const src=String((c&&c._src)||'');
    if(src==='trending-fallback')return 'static-fallback';
    if(src.startsWith('trending-'))return 'live-chart';
    return 'unknown-source';
  }
  function ageText(ms){
    if(ms==null||!isFinite(ms)||ms<0)return 'time nahi';
    const m=Math.floor(ms/60000);
    if(m<1)return 'abhi';
    if(m<60)return m+' min pehle';
    const h=Math.floor(m/60); return h<24?h+' ghante pehle':Math.floor(h/24)+' din pehle';
  }
  function freshnessLabel(c,opts){
    opts=opts||{}; const now=+opts.now||Date.now(), kind=sourceKind(c);
    if(kind==='static-fallback')return {kind,label:'static fallback (live trending nahi)',live:false};
    if(opts.returning)return {kind,label:'returning trend',live:kind==='live-chart'};
    const at=+(c&&c._fetchedAt)||0;
    if(kind==='live-chart'&&at)return {kind,label:'live chart · '+ageText(now-at),live:now-at<TREND_CACHE_MS,ageMs:now-at};
    if(kind==='live-chart')return {kind,label:'chart source · fetch time nahi',live:false};
    return {kind,label:'source time nahi',live:false};
  }
  function cacheLabel(cache,now){
    const st=cacheState(cache,now), src=((cache&&cache.sources)||[]).join(', ')||'source nahi';
    return (st.fresh?'Cache (fresh)':'Cache (stale)')+' · '+ageText(st.ageMs)+' · sources: '+src;
  }
  function cacheState(cache, now){
    now=+now||Date.now(); const at=+(cache&&cache.at)||0;
    return {fresh:!!at&&now-at<TREND_CACHE_MS, stale:!at||now-at>=TREND_CACHE_MS,
      ageMs:at?now-at:null, expiresAt:at?at+TREND_CACHE_MS:null,
      label:at?new Date(at).toISOString():'kabhi nahi'};
  }

  return { FALLBACK, BAD_WORDS, NON_SONG, HISTORY_MAX, norm, keyOf, cleanTitle, hasBadWord,
    isSpamCandidate, isNonSong, isOnlySong, hasLyrics, musicSignal, sameSong, normalizeHistory, recordHistory,
    parseAppleRss, parseVideoItems, parseITunes, dedupeCandidates, rankFresh, cacheState, freshnessLabel, cacheLabel, sourceKind, ageText, scoreCandidate, choose, TREND_CACHE_MS };
});
