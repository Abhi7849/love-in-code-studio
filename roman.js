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


  // ---- v80 auto spelling correction (Roman Hindi, jaise log likhte hain) ----
  // Root cause: transliteration long vowels ee/oo/aa, retroflex doubles
  // tt/dd/nn/ll/rr aur schwa deta tha (zindagee, ttashan, sakate), aur
  // LRCLIB ke already-Roman lyrics waise ke waise aa jate the. Ye layer
  // backend me har Roman lyric ko readable spelling me badalta hai.
  var ENGLISH_KEEP = {};
  ('beautiful physics fool moon love baby girl heart night light feeling feelings ' +
   'free freedom sweet dream dreams queen king star stars fire water earth wind ' +
   'good mood cool school room soon noon spoon loop deep sleep keep street green ' +
   'need needed see seen seem meet week weekend hello goodbye sorry happy party ' +
   'dance dancing music rhythm melody harmony forever together tonight morning ' +
   'evening summer winter rain rainbow sunshine moonlight starlight heartbeat ' +
   'soulmate angel devil heaven hell magic magical wonder wonderful amazing ' +
   'crazy lazy easy busy ready steady pretty lovely lonely only every never ' +
   'ever over under after before again against between through about above ' +
   'below because become believe belong beside better bitter bigger brother ' +
   'mother father sister daughter summer butter letter little middle people ' +
   'yellow follow hollow pillow window shadow tomorrow sorrow borrow narrow ' +
   'coffee toffee cookie book look took shook cook hook wood stood blood flood ' +
   'door floor poor four your yours ours hour hours power flower shower tower ' +
   'chull beautiful physics gotta wanna gonna looking keeping feeling feelings ' +
   'speed syllables syllable innovative batter better letter little middle ' +
   'all call called calling fall falling small smaller really still will well ' +
   'barefoot looked looking looks carry carried carrying sorry happy pretty ' +
   'please release increase decrease disease please squeeze freeze breeze ' +
   'shooting rooting booting looting scooting tooting hooting ' +
   'rapping tapping clapping snapping happy puppy kitty funny sunny bunny ' +
   'running coming going doing being seeing feeling falling calling ' +
   'better never ever river silver cover lover over under thunder wonder ' +
   'summer hammer grammar drummer swimmer winner dinner beginner ' +
   'miss kiss bliss dress stress press guess bless mess less chess ' +
   'pass class glass grass brass mass bass cross loss toss boss moss ' +
   'full pull bull dull null skull hull gull ' +
   'tell bell sell fell hell shell smell spell swell dwell yell ' +
   'fill kill bill hill mill pill till will still chill thrill skill ' +
   'roll toll poll doll collar dollar follow hollow pillow yellow ' +
   'sorry borrow tomorrow sorrow narrow arrow sparrow ' +
   'carry marry hurry worry cherry berry merry ferry terry ' +
   'apple bottle battle cattle settle kettle little middle riddle ' +
   'coffee toffee giraffe staff stuff puff cliff stiff sniff ' +
   'balloon cartoon afternoon soon moon noon spoon raccoon typhoon ' +
   'see free tree three knee flee agree degree guarantee ' +
   'feel peel heel steel wheel kneel reel ' +
   'keep deep sleep sheep steep creep sweep weep beep jeep ' +
   'need feed seed weed deed speed greed breed indeed proceed succeed ' +
   'good hood wood stood understood blood flood mood food brood ' +
   'book look took cook hook shook brook crook nook ' +
   'cool pool fool tool school stool drool spool ' +
   'soon moon noon spoon loop hoop scoop troop group soup').split(/\s+/).forEach(function (w) { ENGLISH_KEEP[w] = 1; });
  var HINDI_KEEP = {}; // sahi spelling jisme double/aa hai — rule mat lagao
  ('mohabbat chull baat saath raat yaad aaj aap aankh aankhein aashiqui aashiq ' +
   'aawaz aadat aasman aaina aage aaya aayi aaye aana aane aao aasmaan baarish ' +
   'baadal baad baaki baatein baaton chaand chaahat chaahiye chaahta chaahti ' +
   'daastan jaan jaana jaane jaao jaata jaati jaate kaash khaas khaamosh khaali ' +
   'laakh laaya laayi maana maane maango naach naache paagal paani paas paaya ' +
   'pyaar pyaara pyaari pyaase raasta raaste raaton saaf saagar saal saara ' +
   'saari saath saathi saawan shaam shaan taara taare taaron thaam thaama ' +
   'waada waade waala waali waale waapas yaadein yaadon zaalim zamaana ' +
   'gallan balliye kudiyan soniye heeriye raniye jatt jatti pind sadda sadi ' +
   'sade tuhada mera tera hum tum dil hai hain tha thi the ho hoga hogi ' +
   'kya kyun kab kahan kaun koi kuch bhi na nahi nahin mat kar karo kare ' +
   'karke kiya kiye gaya gayi gaye raha rahi rahe raho rehna rehta rehti ' +
   'mujhe tujhe use ise humein tumhein mujhko tujhko humko tumko ' +
   'daayein baayein haath jaaun lagaaun rangaaun gaana gaata gaati ' +
   'saathiya saathi piya jiya diya liya kiya gaya aaya laaya').split(/\s+/)
   .forEach(function (w) { HINDI_KEEP[w] = 1; });
  var SPELL_FIX = {
    // live garbled (v79) -> readable
    daanyeebaanye:'daayein baayein', daanye:'daayein', baanye:'baayein',
    daayen:'daayein', baayen:'baayein', lakee:'ladki', ladakee:'ladki',
    mattakaamattak:'matka matka', mattakaa:'matka', mattaka:'matka',
    ttashan:'tashan', banaatthan:'ban than', kuiyaan:'kudiyan',
    chiiyaan:'chidiyan', bulabul:'bulbul', vilaitee:'vilayti',
    vilayatee:'vilayti', rahatee:'rahti', chamaacham:'cham cham',
    saanvalaa:'saanwala', saanvala:'saanwala', baavalaa:'baawla',
    baavala:'baawla', dillee:'dilli', nahee:'nahi', sakate:'sakte',
    kyoonkee:'kyunki', kyoonki:'kyunki', kyonki:'kyunki', kyonkee:'kyunki', dilagi:'dillagi', dillagee:'dillagi', zindagee:'zindagi',
    aashiqee:'aashiqui', tujhase:'tujhse', hma:'hum', hamaa:'hum',
    // common lyric words
    mujhase:'mujhse', hamase:'humse', tumase:'tumse', aapase:'aapse',
    kisase:'kisse', usase:'usse', isase:'isse', naheen:'nahin',
    nahein:'nahin', naahin:'nahin', koee:'koi', hee:'hi', kee:'ki',
    mujhako:'mujhko', tujhako:'tujhko', itanaa:'itna', kitanaa:'kitna',
    dhadakan:'dhadkan', karataa:'karta', karatee:'karti', hotaa:'hota',
    hotee:'hoti', jaataa:'jaata', jaatee:'jaati', aataa:'aata',
    aatee:'aati', rakhataa:'rakhta', kahataa:'kahta', sunataa:'sunta',
    dekhataa:'dekhta', sochataa:'sochta', chaahataa:'chahta',
    pyaaraa:'pyaara', meraa:'mera', teraa:'tera', hamaaraa:'hamara',
    tumhaaraa:'tumhara', apanaa:'apna', sapanaa:'sapna', kitana:'kitna',
    itana:'itna', utana:'utna', jitana:'jitna', samajha:'samjha',
    samajhata:'samajhta', nikala:'nikla', badala:'badla', chalaa:'chala',
    chalee:'chali', gaye:'gaye', aayee:'aayi', laayee:'laayi',
    bataae:'batae', lagaae:'lagae', rabbaa:'rabba', banaane:'banane',
    mee:'mein', hain:'hain', hoon:'hoon',
    kyoon:'kyun', kyo:'kyun', kaha:'kaha', kahaan:'kahan',
    jaha:'jaha', jahaan:'jahan', waha:'waha', wahaan:'wahan',
    zindage:'zindagi', mohabbata:'mohabbat', chaahata:'chahta',
    chaahatee:'chahti', deewaanaa:'deewana', deewaanee:'deewani',
    paravaanaa:'parwana', afasaanaa:'afsana', taraanaa:'tarana',
    bechaina:'bechain', bechainaee:'bechaini', tanaha:'tanha',
    tanahaee:'tanhai', judaee:'judai', khudaaee:'khudai',
    rusavaee:'ruswai', bewafaee:'bewafai', wafa:'wafa',
    ham:'hum', vajud:'wajood', chul:'chull', sanam:'sanam', jaaneman:'jaaneman', jaanemana:'jaaneman'
  };
  var HINDI_MARK = {};
  // v84: ambiguous English words (to/me/kal/bin/main) marker NAHI hain —
  // Rap God/Perfect jaise English gaane Hindi samajh liye gaye the aur
  // double letters strip ho gaye (gotta->gota, still->stil, looks->luks).
  ('hai hain tha thi the mera meri mere tera teri tere tum hum dil jaan ' +
   'pyaar ishq mohabbat zindagi kyunki nahi nahin bhi toh se ka ki ke ko ne ' +
   'na mat kar karo gaya gayi raha rahi aaya aayi ladki ladka kamar kaise ' +
   'kya kyun kab kahan koi kuch sab liye saath baat raat yaad abhi kabhi ' +
   'jahan wahan mujhe tujhe mujhko tujhko chull daayein baayein matka').split(/\s+/)
   .forEach(function (w) { HINDI_MARK[w] = 1; });
  var ENGLISH_MARK = {};
  ('the and you your yours i im ive ill id we they them this that with for ' +
   'not but all just like when what where who why how are is was were be ' +
   'been being have has had do does did will would can could should may ' +
   'might must shall into onto from than then there here their theirs ' +
   'my mine our ours his her hers its it if so as at by on in of an a ' +
   'found love know think feel look looking keep keeping wanna gotta ' +
   'every everybody everything nothing something anything someone anyone ' +
   'never always sometimes often really very much many more most other ' +
   'another same own only over under again once out up down off about ' +
   'because while until before after between through during each few ' +
   'both either neither none any some no nor too also now').split(/\s+/)
   .forEach(function (w) { ENGLISH_MARK[w] = 1; });
  function countMarks(text) {
    var ws = String(text || '').toLowerCase().match(/[a-z]+/g) || [];
    var hindi = 0, english = 0;
    for (var w of ws) {
      if (HINDI_MARK[w] || SPELL_FIX[w]) hindi++;
      else if (ENGLISH_MARK[w] || ENGLISH_KEEP[w]) english++;
    }
    return { hindi: hindi, english: english, words: ws.length };
  }
  function looksHindiRoman(text) {
    var m = countMarks(text);
    if (!m.words) return false;
    // Double letters (ll/tt/ee/oo) English me bhi aam hain — garble akela
    // kabhi Hindi ka saboot nahi (v84). Hindi markers English se zyada
    // hon, ya English marker bilkul na ho aur Hindi marker ho.
    if (m.hindi >= 2 && m.hindi > m.english) return true;
    if (m.hindi >= 1 && m.english === 0) return true;
    return false;
  }
  function isEnglishWord(low) {
    if (ENGLISH_KEEP[low] || ENGLISH_MARK[low]) return true;
    // English suffixes: looking/keeping, looked, really, syllables...
    if (/(ing|edly|edness|tion|sion|ness|ful|less|ment|ments|able|ible|ous|ious|eous|ally|ily|ely|est|ists|ism|ity|ies)$/.test(low) && low.length > 4) return true;
    if (/ed$/.test(low) && low.length > 3 && !SPELL_FIX[low]) return true;
    // English double-consonant patterns Hindi transliteration me nahi aate
    if (/(ss|ff|pp|gg|bb|cc|zz|mm)/.test(low)) return true;
    // English ee/oo endings: speed/feel/keep/seen, moon/cool/book/look
    if (/(eed|eel|een|eep|eet|eer|eek|eem|ool|oom|oon|oop|ook|oot|ood|oof)$/.test(low)) return true;
    return false;
  }
  function correctWord(w) {
    var low = w.toLowerCase();
    if (SPELL_FIX[low]) return SPELL_FIX[low];
    if (ENGLISH_KEEP[low] || HINDI_KEEP[low] || isEnglishWord(low)) return low;
    var x = low;
    x = x.replace(/^(tt|dd|nn|ll|rr)/, function (m) { return m[0]; }); // ttashan->tashan
    // Sirf retroflex tt/dd medial (mattaka/banaatthan type); ll/nn/rr
    // English me aam hain (all/will/still/carry) — kabhi strip nahi.
    x = x.replace(/tt/g, 't').replace(/dd/g, 'd');
    x = x.replace(/ee/g, 'i').replace(/oo/g, 'u'); // zindagee->zindagi, kyoon->kyun
    // aa: shuru wala rakho (aashiqui, aaj), beech/aakhir wala chhota karo
    x = x.replace(/(.)aa/g, '$1a').replace(/aa$/, 'a');
    x = x.replace(/hase$/, 'hse'); // tujhase->tujhse (please/release safe)
    x = x.replace(/hako$/, 'hko'); // mujhako->mujhko
    if (SPELL_FIX[x]) return SPELL_FIX[x];
    return x;
  }
  function correctRoman(text, forceHindi) {
    // Line-by-line language gate: English line (markers Hindi se zyada ya
    // barabar, kam-se-kam 2) bilkul untouched; Hindi/mixed line correct.
    return String(text || '').split('\n').map(function (line) {
      if (!forceHindi) {
        var m = countMarks(line);
        if (m.english >= 2 && m.english >= m.hindi) return line;
        if (m.hindi === 0 && m.english >= 1) return line;
        if (m.hindi === 0 && !looksHindiRoman(line)) {
          // Koi marker nahi: sirf pakke Hindi garble fixes (dictionary /
          // shuru wala double), English words heuristics se bache rahenge.
        }
      }
      var hindiLine = forceHindi || countMarks(line).hindi >= 1;
      return line.replace(/[A-Za-z]+/g, function (w) {
        // Hindi line me 'too' = tu hai; English line upar gate se bachi hai
        var fixed = (hindiLine && w.toLowerCase() === 'too') ? 'tu' : correctWord(w);
        if (w.length > 1 && w === w.toUpperCase()) return fixed.toUpperCase();
        if (w[0] === w[0].toUpperCase()) return fixed[0].toUpperCase() + fixed.slice(1);
        return fixed;
      }).replace(/[ \t]{2,}/g, ' ');
    }).join('\n');
  }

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
    // v80 auto spelling: Devanagari se aaya ho ya already-Roman Hindi
    // lyrics hon, dono par readable spelling. English gaana (Hindi marker
    // nahi) untouched; Tamil/Malayalam/Punjabi script par Hindi rules nahi.
    var src = String(text);
    if (/[\u0900-\u097F]/.test(src)) res = correctRoman(res, true);
    else if (looksHindiRoman(res)) res = correctRoman(res);
    return res;
  }

  return { toRoman: toRoman, hasNonLatin: hasNonLatin, scriptOf: scriptOf, correctRoman: correctRoman };
});
