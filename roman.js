/* Love in Code Studio — Roman (English-letter) lyrics converter.
 * Converts lyrics written in Indian scripts (Devanagari/Hindi, Tamil, Telugu,
 * Kannada, Malayalam, Bengali, Punjabi, Gujarati, Odia), Urdu/Arabic, Greek,
 * Cyrillic, Hebrew, Japanese kana and Korean hangul into Roman letters, so any
 * language song shows in English letters in the code editor.
 * Pure + offline: no API key, no upload. Works in browser and Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RomanLyrics = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- Indic scripts -----------------------------------------------------
  // Most Indic blocks share the same layout offsets from their block base.
  var BASES = {
    0x0900: 'devanagari', 0x0980: 'bengali', 0x0A00: 'gurmukhi',
    0x0A80: 'gujarati', 0x0B00: 'odia', 0x0B80: 'tamil',
    0x0C00: 'telugu', 0x0C80: 'kannada', 0x0D00: 'malayalam'
  };
  // independent vowels by offset
  var VOWEL = { 0x05:'a',0x06:'aa',0x07:'i',0x08:'ee',0x09:'u',0x0A:'oo',0x0B:'ri',0x0C:'li',
                0x0D:'ae',0x0F:'e',0x10:'ai',0x11:'o',0x13:'o',0x14:'au',0x60:'ri',0x61:'li' };
  var VOWEL_X = { // south scripts: short/long e and o are separate letters
    tamil:     { 0x0E:'e',0x0F:'ee',0x10:'ai',0x12:'o',0x13:'oo',0x14:'au' },
    telugu:    { 0x0E:'e',0x0F:'ee',0x10:'ai',0x12:'o',0x13:'oo',0x14:'au' },
    kannada:   { 0x0E:'e',0x0F:'ee',0x10:'ai',0x12:'o',0x13:'oo',0x14:'au' },
    malayalam: { 0x0E:'e',0x0F:'ee',0x10:'ai',0x12:'o',0x13:'oo',0x14:'au' },
    bengali:   { 0x0F:'e',0x10:'oi',0x13:'o',0x14:'ou' }
  };
  // consonant stems (no inherent vowel) by offset, common layout
  var CONS = { 0x15:'k',0x16:'kh',0x17:'g',0x18:'gh',0x19:'ng',0x1A:'ch',0x1B:'chh',0x1C:'j',
               0x1D:'jh',0x1E:'ny',0x1F:'tt',0x20:'tth',0x21:'dd',0x22:'ddh',0x23:'nn',
               0x24:'t',0x25:'th',0x26:'d',0x27:'dh',0x28:'n',0x29:'nn',0x2A:'p',0x2B:'ph',
               0x2C:'b',0x2D:'bh',0x2E:'m',0x2F:'y',0x30:'r',0x31:'rr',0x32:'l',0x33:'ll',
               0x34:'zh',0x35:'v',0x36:'sh',0x37:'sh',0x38:'s',0x39:'h' };
  // script-specific consonant overrides
  var CONS_X = {
    tamil:     { 0x15:'k',0x19:'ng',0x1A:'ch',0x1C:'j',0x1E:'ny',0x1F:'tt',0x23:'nn',0x24:'th',
                 0x28:'n',0x29:'nn',0x2A:'p',0x2E:'m',0x2F:'y',0x30:'r',0x31:'rr',0x32:'l',
                 0x33:'ll',0x34:'zh',0x35:'v',0x36:'sh',0x37:'sh',0x38:'s',0x39:'h' },
    bengali:   { 0x2C:'b',0x35:'b',0x2F:'j',0x30:'r',0x5C:'rr',0x5D:'rrh',0x5F:'y' },
    malayalam: { 0x31:'rr',0x34:'zh',0x7A:'nn',0x7B:'n',0x7C:'r',0x7D:'l',0x7E:'ll',0x7F:'k' },
    gurmukhi:  { 0x32:'l',0x33:'ll',0x35:'v' }
  };
  // dependent vowel signs (matras) by offset
  var MATRA = { 0x3E:'aa',0x3F:'i',0x40:'ee',0x41:'u',0x42:'oo',0x43:'ri',0x44:'ri',
                0x46:'e',0x47:'e',0x48:'ai',0x4A:'o',0x4B:'o',0x4C:'au',0x57:'au',
                0x62:'li',0x63:'li' };
  var MATRA_X = {
    tamil:     { 0x46:'e',0x47:'ee',0x48:'ai',0x4A:'o',0x4B:'oo',0x4C:'au' },
    malayalam: { 0x46:'e',0x47:'ee',0x48:'ai',0x4A:'o',0x4B:'oo',0x4C:'au' },
    telugu:    { 0x46:'e',0x47:'ee',0x48:'ai',0x4A:'o',0x4B:'oo',0x4C:'au' },
    kannada:   { 0x46:'e',0x47:'ee',0x48:'ai',0x4A:'o',0x4B:'oo',0x4C:'au' },
    bengali:   { 0x46:'e',0x47:'e',0x48:'oi',0x4B:'o',0x4C:'ou' }
  };
  // nukta-modified stems (e.g. ड़ -> r, ज़ -> z, फ़ -> f)
  var NUKTA = { k:'q', kh:'kh', g:'gh', j:'z', dd:'d', ddh:'dh', ph:'f', l:'ll', ch:'ch' };
  var WORD_FIX = { tumase:'tumse', hamase:'humse', aapase:'aapse', naheen:'nahin', nahein:'nahin',
                   hama:'hum', aapa:'aap', meraa:'mera', teraa:'tera', dhadakan:'dhadkan',
                   karadaa:'karda', karataa:'karta', hotaa:'hota', jaataa:'jaata' };
  // scripts where the final inherent vowel is usually not pronounced (Hindi-style)
  var SCHWA_DROP = { devanagari:1, gujarati:1, gurmukhi:1, bengali:1, odia:1 };

  function indicWord(word, base, script) {
    var cons = Object.assign({}, CONS, CONS_X[script] || {});
    var matra = Object.assign({}, MATRA, MATRA_X[script] || {});
    var vowel = Object.assign({}, VOWEL, VOWEL_X[script] || {});
    var inherent = script === 'bengali' ? 'o' : 'a';
    var out = '', i = 0, syllables = 0;
    var chars = Array.from(word);
    while (i < chars.length) {
      var cp = chars[i].codePointAt(0), off = cp - base;
      if (off < 0 || off > 0x7F) { out += chars[i]; i++; continue; }
      if (off === 0x02 || off === 0x01 || off === 0x70) { out += 'n'; i++; continue; } // anusvara/tippi
      if (off === 0x03) { out += 'h'; i++; continue; }                                 // visarga
      if (off === 0x50) { out += 'om'; syllables++; i++; continue; }
      if (off >= 0x66 && off <= 0x6F) { out += String(off - 0x66); i++; continue; }    // digits
      if (vowel[off] != null && !(script === 'tamil' && off === 0x0C)) {
        var v = vowel[off];
        if (script === 'bengali' && off === 0x05) v = 'o';
        out += v; syllables++; i++; continue;
      }
      if (cons[off] != null) {
        var stem = cons[off]; i++;
        // nukta
        if (i < chars.length && chars[i].codePointAt(0) - base === 0x3C) {
          stem = NUKTA[stem] || stem; i++;
        }
        // precomposed nukta letters in Bengali (ড় ঢ় য়)
        if (script === 'bengali' && off === 0x5C) stem = 'r';
        if (script === 'bengali' && off === 0x5D) stem = 'rh';
        var nextOff = i < chars.length ? chars[i].codePointAt(0) - base : -1;
        if (nextOff === 0x4D) {                       // virama: no vowel
          if ((script === 'tamil' || script === 'malayalam') && (stem === 'nn' || stem === 'll')) stem = stem[0];
          out += stem; i++;
          // ZWJ/ZWNJ after virama
          while (i < chars.length && (chars[i] === '‍' || chars[i] === '‌')) i++;
        } else if (matra[nextOff] != null) {
          out += stem + matra[nextOff]; i++;
        } else if (nextOff === 0x71) {                // Punjabi addak: double next consonant handled below
          out += stem + inherent; i++;
        } else {
          out += stem + inherent;
        }
        syllables++;
        continue;
      }
      if (off === 0x71) { // addak before consonant: geminate it
        var nOff = i + 1 < chars.length ? chars[i + 1].codePointAt(0) - base : -1;
        if (cons[nOff]) out += cons[nOff][0];
        i++; continue;
      }
      if (matra[off] != null) { out += matra[off]; i++; continue; }
      if (off === 0x4D || off === 0x3C || off === 0x3D) { i++; continue; }
      i++; // other signs dropped
    }
    // Hindi-style final schwa deletion: दिल -> dil, तुम -> tum, घर -> ghar
    if (SCHWA_DROP[script] && syllables > 1 && /[bcdfghjklmnpqrstvwxyz]a$/.test(out) &&
        !/(aa|ee|oo|ai|au|ia|ua)$/.test(out)) {
      out = out.slice(0, -1);
    }
    out = out.replace(/een$/, 'in'); // naheen -> nahin
    return WORD_FIX[out] || out;
  }

  // ---- other scripts ------------------------------------------------------
  var SIMPLE = {};
  ('αa βb γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo ' +
   'аa бb вv гg дd еe ёyo жzh зz иi йy кk лl мm нn оo пp рr сs тt уu фf хkh цts чch шsh щshch ъ ыy ь эe юyu яya ' +
   'א  בb גg דd הh וv זz חkh טt יy כk ךk לl מm םm נn ןn סs ע  פp ףp צts ץts קq רr שsh תt'
  ).split(/\s+/).forEach(function (p) { if (p.length >= 1) SIMPLE[p[0]] = p.slice(1); });
  var ARABIC = { 'ا':'a','آ':'aa','أ':'a','إ':'i','ب':'b','پ':'p','ت':'t','ٹ':'tt','ث':'s','ج':'j','چ':'ch',
    'ح':'h','خ':'kh','د':'d','ڈ':'dd','ذ':'z','ر':'r','ڑ':'r','ز':'z','ژ':'zh','س':'s','ش':'sh','ص':'s',
    'ض':'z','ط':'t','ظ':'z','ع':'','غ':'gh','ف':'f','ق':'q','ک':'k','ك':'k','گ':'g','ل':'l','م':'m','ن':'n',
    'ں':'n','و':'o','ؤ':'o','ہ':'h','ه':'h','ھ':'h','ة':'a','ی':'i','ي':'i','ے':'e','ئ':'i','ء':'',
    'َ':'a','ِ':'i','ُ':'u','ٰ':'aa','ّ':'','ْ':'','ً':'an','ٍ':'in','ٌ':'un' };
  var KANA = { 'ア':'a','イ':'i','ウ':'u','エ':'e','オ':'o','カ':'ka','キ':'ki','ク':'ku','ケ':'ke','コ':'ko',
    'サ':'sa','シ':'shi','ス':'su','セ':'se','ソ':'so','タ':'ta','チ':'chi','ツ':'tsu','テ':'te','ト':'to',
    'ナ':'na','ニ':'ni','ヌ':'nu','ネ':'ne','ノ':'no','ハ':'ha','ヒ':'hi','フ':'fu','ヘ':'he','ホ':'ho',
    'マ':'ma','ミ':'mi','ム':'mu','メ':'me','モ':'mo','ヤ':'ya','ユ':'yu','ヨ':'yo','ラ':'ra','リ':'ri',
    'ル':'ru','レ':'re','ロ':'ro','ワ':'wa','ヲ':'wo','ン':'n','ガ':'ga','ギ':'gi','グ':'gu','ゲ':'ge','ゴ':'go',
    'ザ':'za','ジ':'ji','ズ':'zu','ゼ':'ze','ゾ':'zo','ダ':'da','ヂ':'ji','ヅ':'zu','デ':'de','ド':'do',
    'バ':'ba','ビ':'bi','ブ':'bu','ベ':'be','ボ':'bo','パ':'pa','ピ':'pi','プ':'pu','ペ':'pe','ポ':'po',
    'ャ':'ya','ュ':'yu','ョ':'yo','ッ':'','ー':'-' };
  Object.keys(KANA).forEach(function (k) { // hiragana = katakana - 0x60
    KANA[String.fromCodePoint(k.codePointAt(0) - 0x60)] = KANA[k];
  });
  var HANGUL_I = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
  var HANGUL_V = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
  var HANGUL_F = ['','k','k','ks','n','nj','nh','t','l','lk','lm','lb','ls','lt','lp','lh','m','p','ps','t','t','ng','t','t','k','t','p','t'];

  function scriptOf(text) {
    var counts = {};
    for (var ch of String(text || '')) {
      var cp = ch.codePointAt(0), name = null;
      for (var b in BASES) if (cp >= +b && cp < +b + 0x80) name = BASES[b];
      if (!name) {
        if (cp >= 0x0600 && cp <= 0x06FF) name = 'urdu';
        else if (cp >= 0x0370 && cp <= 0x03FF) name = 'greek';
        else if (cp >= 0x0400 && cp <= 0x04FF) name = 'cyrillic';
        else if (cp >= 0x3040 && cp <= 0x30FF) name = 'japanese';
        else if (cp >= 0xAC00 && cp <= 0xD7A3) name = 'korean';
        else if (cp >= 0x4E00 && cp <= 0x9FFF) name = 'chinese';
        else if (cp >= 0x0041 && cp <= 0x024F) name = 'latin';
      }
      if (name) counts[name] = (counts[name] || 0) + 1;
    }
    var best = 'latin', n = 0;
    for (var k in counts) if (counts[k] > n) { n = counts[k]; best = k; }
    return best;
  }
  function hasNonLatin(text) {
    return /[^\u0000-\u024F\u1E00-\u1EFF\s\d\p{P}\p{S}]/u.test(String(text || ''));
  }

  function toRoman(text) {
    if (!text) return '';
    // Indic: convert word by word so schwa rules apply per word
    var out = String(text).replace(/[^\s]+/g, function (word) {
      var base = null, script = null;
      for (var ch of word) {
        var cp = ch.codePointAt(0);
        for (var b in BASES) if (cp >= +b && cp < +b + 0x80) { base = +b; script = BASES[b]; }
        if (base) break;
      }
      return base ? indicWord(word, base, script) : word;
    });
    // character-level scripts
    var res = '';
    for (var ch of out) {
      var cp = ch.codePointAt(0);
      if (ARABIC[ch] != null) { res += ARABIC[ch]; continue; }
      if (KANA[ch] != null) { res += KANA[ch]; continue; }
      if (cp >= 0xAC00 && cp <= 0xD7A3) {
        var s = cp - 0xAC00, f = s % 28, v = ((s - f) / 28) % 21, ini = Math.floor(s / 588);
        res += HANGUL_I[ini] + HANGUL_V[v] + HANGUL_F[f]; continue;
      }
      var low = ch.toLowerCase();
      if (SIMPLE[low] != null && cp > 0x024F) {
        var r = SIMPLE[low];
        res += (ch !== low && r) ? r[0].toUpperCase() + r.slice(1) : r;
        continue;
      }
      res += ch;
    }
    // tidy: double spaces, stray combining marks, long-vowel hyphen from kana
    res = res.replace(/([aeiou])-/g, '$1$1').replace(/[̀-ͯ]/g, '')
              .replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n');
    // v30 readability: no triple letters (kaalllani -> kaallani), and common
    // Hindi roman spellings jaise hum type karte hain (mujhko, koi, hi, na)
    res = res.replace(/([a-zA-Z])\1\1+/g, '$1$1');
    if (/[\u0900-\u097F]/.test(String(text))) {
      var fix = { mujhako:'mujhko', tujhako:'tujhko', itanaa:'itna', kitanaa:'kitna',
        koee:'koi', hee:'hi', kee:'ki', naa:'na', bataae:'batae', lagaae:'lagae',
        rabbaa:'rabba', banaane:'banane', dhadkan:'dhadkan' };
      res = res.replace(/[A-Za-z]+/g, function (w) {
        var f = fix[w.toLowerCase()];
        return f ? (w[0] === w[0].toUpperCase() ? f[0].toUpperCase() + f.slice(1) : f) : w;
      });
    }
    return res;
  }

  return { toRoman: toRoman, hasNonLatin: hasNonLatin, scriptOf: scriptOf };
});
