(function () {
'use strict';
window.__lcvVersion = '14';
const $ = (id) => document.getElementById(id);
// v123 modular split: pure helpers app-utils.js me hain (window.LCVUtils,
// index.html me app.js se pehle defer-load hota hai). Naam wahi rakhe hain
// taaki baaki 6000 lines bilkul na badlein.
const _U = window.LCVUtils;
const localStorageGet = _U.localStorageGet, localStorageSet = _U.localStorageSet;
const fmt = _U.fmtTime, parseTime = _U.parseTime, withTimeout = _U.withTimeout;
const normKey = _U.normKey, stripTitleNoise = _U.stripTitleNoise;
const phoneticKey = _U.phoneticKey, editDist = _U.editDist;
const wordFuzzy = _U.wordFuzzy, tokenCover = _U.tokenCover;
const escHtml = _U.escapeHtml; // central helper (app-utils) — innerHTML audit
const STR = {
  en: {
    sub: 'Turn any song into a vertical video where the lyrics are typed as code. Everything runs in your browser. Nothing is uploaded.',
    local: '100% local', hero_a: 'Turn lyrics into', hero_b: 'code that sings.',
    meta1: '16 look presets', meta2: 'Renders in your browser', meta3: 'No upload. No install.',
    h_song: 'Song', l_yt: 'YouTube link', ytgo: 'Lyrics lao', h_yt: '', ytbad: 'That YouTube link was not recognised. Paste a valid link.', ytsearch: 'Finding the song…', ytnolyrics: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', ytgot: (t) => `Lyrics ready: ${t}. Now pick the mp3 and the video builds itself.`, ytgot2: (t) => `Lyrics ready: ${t}. Building your video…`, pick: '🎵 Gaana chuno', drop: '', l_start: 'Start at', l_dur: 'Length', dur_full: 'Full song', l_tstart: 'From', l_tend: 'To', tapply: 'Use this part', tbad: 'Enter a valid range inside the song, e.g. 1:03 to 1:33.', tok: (a,b) => `Part set: ${a} to ${b}.`, l_len: 'Length', listen: 'Listen to this part', stop: 'Stop',
    wave_sel: 'Selected part', exp_note: 'keep this screen on',
    h_len: '',
    h_lyrics: 'Lyrics', ph_lyrics: 'Paste the lyrics for this part here, one line per line.\n[Chorus] style labels are ignored.',
    h_lyr: '',
    lyr_auto: 'Auto', lyr_paste: 'Paste', l_songname: 'Gaana', lyr_search: 'Find lyrics', lyr_whisper: 'Whisper', lyr_whisper_hint: '', h_lyrauto: '', l_roman: 'English letters', lyr_searching: 'Finding lyrics…', lyr_found: (t) => `Lyrics filled: ${t} (Roman letters)`, lyr_notfound: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', lyr_pasted: 'Pasted. Converted to Roman letters.', lyr_pastehint: 'Paste your lyrics in the box — any language, it becomes Roman letters automatically.', l_templates: 'Style', l_aspect: 'Video shape', l_wm: 'Watermark name', l_intro: 'Intro text', l_outro: 'Outro text', l_particles: 'Particles', l_typing: 'Typing sound',
    h_look: 'Look', l_res: 'Video size', l_title: 'Name shown in the code (file name)',
    h_timing: 'Timing', m_tap: 'Tap along', m_tap2: 'Most accurate', m_auto: 'Auto', m_auto2: 'AI, experimental', m_even: 'Even', m_even2: 'Rough, instant',
    l_shift: 'Shift all timing', tapstart: 'Start tapping to the song',
    h_prev: 'Video', pv_empty: '🎵',
    play: 'Play', pause: 'Pause', make: 'Create MP4', cancel: 'Cancel', dlcancel: '✖ Cancel download', dlcanceling: 'Canceling download…', l_audio: 'Include the song audio in the video',
    dl: 'Download MP4', share: 'Share / save', foot: '',
    songinfo: (n, d) => `${n} · ${d}`, noaudio: 'Could not read this audio file. Try mp3 or m4a.', needsong: 'Choose an audio file first.',
    tapttl: 'Tap when each line starts', tapundo: 'Undo', tapclose: 'Done', taphint: 'The song plays. Tap the big button (or press Space) the moment each highlighted line begins being sung.',
    tapbtn: 'TAP', taptapfirst: 'Tap to start line 1', tapfinished: '✔ All lines tapped. Press Done.',
    lyrcount: (n) => `${n} lines.`, lyrsplit: (a, b) => `${a} long lines were split into ${b} short phrases so the code stays readable.`,
    needlyr: 'Paste your lyrics first.', tapmsg: (n, t) => `${n} of ${t} lines tapped.`, tapnone: 'No taps yet. Press the pink button and tap along with the song.',
    evenmsg: 'Lines are spread evenly across the clip. Good for a quick look, but tapping or Auto is much better.',
    automsg: 'Downloads a speech model the first time (needs internet). Your lyrics are matched to what was heard.',
    autoneedlyr: 'No lyrics yet? Whisper will listen to the picked mp3 and write the lyrics for you (Roman letters). With lyrics pasted, it only syncs timing — that is more accurate.',
    asrgo: 'Detect word timing', asrload: 'Loading the model…', asrrun: 'Listening to the song…', asrok: (m, t) => `Done. ${m}/${t} lyric words matched.`, asrdone: (n) => `Done. Lyrics auto-generated from the song (${n} words, Roman letters). Edit any wrong word in the box.`,
    asr_tiny: 'Whisper tiny (~40 MB, fast)', asr_base: 'Whisper base (~80 MB, better)', asr_small: 'Whisper small (~250 MB, most accurate, slow)', asr_auto: 'Auto language',
    asrdev_auto: 'Auto device', asrdev_cpu: 'CPU (safe)', asrdev_gpu: 'GPU (fast)',
    asrfail: 'Speech model could not run here. Synced-lyrics timing or “Tap along” will still work.', syncedok: (n) => `✔ Synced lyrics timing applied (${n} lines) — Whisper not needed.`, syncedhint: '',
    asrslow: 'still running on the CPU — tiny is much faster',
    asrslowclip: 'Whisper small is the reliable choice for singing; a 1-minute clip can take a few minutes. Base is faster but often misses the first verse. If the GPU feels slow, Auto retries on CPU.',
    asrbasehint: 'Whisper base is fast but often misses words in singing. If the timing looks off, choose Whisper small and detect again.',
    asrgpuslow: 'GPU was too slow for this clip, retrying on CPU…',
    asrcancel: 'Canceling…',
    capok: 'Your browser can create MP4 files.', capnoh264: 'This browser cannot encode H.264 video. Use Chrome or Edge (Android or computer).',
    capnoaac: 'No AAC encoder in this browser: the video is saved without sound. Add the song in Instagram or any editor.',
    needmp3: '🔇 No song audio yet — pick the mp3 for sound. A YouTube link gives lyrics only, not the song.', pickmp3: '🎵 Pick mp3 for sound', autodl: '⬇️ Downloading to your device…', dlmanual: '⬇️ Tap MP4 download / Share to save on this phone.',
    exp: (p) => `Rendering ${Math.round(p * 100)}% · keep this screen on`, expdone: 'Done!', expfail: 'Export failed: ', aborted: 'Canceled.',
    resmsg: (mb, a) => `${mb.toFixed(1)} MB · ${a ? 'with song audio' : 'no audio'}`,
    resaudio: 'Tip: for Instagram, export without audio and add music from the Instagram library to avoid copyright strikes.',
    nodur: 'The song is shorter than the chosen length. Length was reduced.'
  },
  hi: {
    sub: 'Gaana daalo, lyrics daalo — Whisper timing sync karega aur vertical video banega jisme lyrics VS Code me code ki tarah type honge, gaane ke saath-saath. Sab tumhare browser me hota hai, kuch upload nahi hota.',
    local: '100% phone par', hero_a: 'Lyrics ko banao', hero_b: 'gaata hua code.',
    meta1: '16 look presets', meta2: 'Browser me hi render', meta3: 'No upload. No install.',
    h_song: 'Gaana', l_yt: 'YouTube link', ytgo: 'Lyrics lao', h_yt: '', ytbad: 'Ye YouTube link samajh nahi aaya. Sahi link paste karo.', ytsearch: 'Gaana dhoondh raha hai…', ytnolyrics: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', ytgot: (t) => `Lyrics aa gaye: ${t}. Ab mp3 chuno, video apne aap banega.`, ytgot2: (t) => `Lyrics aa gaye: ${t}. Video ban raha hai…`, pick: '🎵 Gaana chuno', drop: '', l_start: 'Start yahan se', l_dur: 'Length', dur_full: 'Pura gaana', l_tstart: 'Kahan se', l_tend: 'Kahan tak', tapply: 'Ye hissa lo', tbad: 'Time sahi daalo, jaise 1:03 se 1:33 (gaane ke andar hona chahiye).', tok: (a,b) => `Hissa set: ${a} se ${b} tak.`, l_len: 'Length', listen: 'Ye hissa suno', stop: 'Ruko',
    wave_sel: 'Chuna hua hissa', exp_note: 'screen on rakho',
    h_len: '',
    h_lyrics: 'Lyrics', ph_lyrics: 'Is hisse ke lyrics yahan paste karo, ek line me ek line.\n[Chorus] jaise label ignore ho jayenge.',
    h_lyr: '',
    lyr_auto: 'Auto', lyr_paste: 'Paste', l_songname: 'Gaana', lyr_search: 'Lyrics lao', lyr_whisper: 'Whisper', lyr_whisper_hint: '', h_lyrauto: '', l_roman: 'English letters', lyr_searching: 'Lyrics dhoondh raha hai…', lyr_found: (t) => `Lyrics aa gaye: ${t} (Roman letters me)`, lyr_notfound: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', lyr_pasted: 'Paste ho gaya. Roman letters me badal diya.', lyr_pastehint: 'Box me lyrics paste karo — koi bhi language, apne aap Roman letters ban jayenge.', l_templates: 'Style', l_aspect: 'Video shape', l_wm: 'Watermark naam', l_intro: 'Intro text', l_outro: 'Outro text', l_particles: 'Particles', l_typing: 'Typing sound',
    h_look: 'Look', l_res: 'Video size', l_title: 'Code me dikhne wala naam (file name)',
    h_timing: 'Timing', m_tap: 'Tap karo', m_tap2: 'Sabse sahi', m_auto: 'Auto (Whisper)', m_auto2: 'AI sync', m_even: 'Barabar baanto', m_even2: 'Jaldi, rough',
    l_shift: 'Saari timing shift karo', tapstart: 'Gaane ke saath tap shuru karo',
    h_prev: 'Video', pv_empty: '🎵',
    play: 'Play', pause: 'Pause', make: 'MP4 banao', cancel: 'Cancel', dlcancel: '✖ Download cancel karo', dlcanceling: 'Download cancel ho raha hai…', l_audio: 'Video me gaane ki awaaz bhi daalo',
    dl: 'MP4 download karo', share: 'Share / save karo', foot: '',
    songinfo: (n, d) => `${n} · ${d}`, noaudio: 'Ye audio file padh nahi paya. mp3 ya m4a try karo.', needsong: 'Pehle gaana chuno.',
    tapttl: 'Har line start hote hi tap karo', tapundo: 'Undo', tapclose: 'Ho gaya', taphint: 'Gaana bajega. Jaise hi highlighted line gaana shuru ho, bada button tap karo (ya Space dabao).',
    tapbtn: 'TAP', taptapfirst: 'Line 1 ke liye tap karo', tapfinished: '✔ Saari lines ho gayi. Ho gaya dabao.',
    lyrcount: (n) => `${n} lines.`, lyrsplit: (a, b) => `${a} lambi lines ko ${b} chhote hisso me baanta taaki code saaf dikhe.`,
    needlyr: 'Pehle lyrics paste karo.', tapmsg: (n, t) => `${t} me se ${n} lines tap ho gayi.`, tapnone: 'Abhi tap nahi hua. Pink button dabao aur gaane ke saath tap karo.',
    evenmsg: 'Lines clip me barabar baant di gayi hain. Quick dekhne ke liye theek hai, par Tap ya Auto (Whisper) zyada sahi hoga.',
    automsg: 'Pehli baar Whisper model download hoga (internet chahiye). Tumhare lyrics ko suni hui awaaz se match kiya jayega.',
    autoneedlyr: 'Lyrics nahi hai? Whisper chuni hui mp3 sun ke lyrics khud likh dega (Roman letters me). Lyrics paste ho toh sirf timing sync hoga — woh zyada sahi hai.',
    asrgo: 'Whisper se timing pata karo', asrload: 'Model load ho raha hai…', asrrun: 'Gaana sun raha hai…', asrok: (m, t) => `Ho gaya. ${m}/${t} lyric words match hue.`, asrdone: (n) => `Ho gaya. Gaane se lyrics auto ban gaye (${n} words, Roman letters me). Galat word box me theek kar lena.`,
    asr_tiny: 'Whisper tiny (~40 MB, fast)', asr_base: 'Whisper base (~80 MB, better)', asr_small: 'Whisper small (~250 MB, sabse sahi, slow)', asr_auto: 'Language auto',
    asrdev_auto: 'Device auto', asrdev_cpu: 'CPU (safe)', asrdev_gpu: 'GPU (fast)',
    asrfail: 'Speech model yahan nahi chal paya. Synced lyrics timing ya Tap wala tareeka chalega.', syncedok: (n) => `✔ Synced lyrics se timing lag gaya (${n} lines) — Whisper ki zaroorat nahi.`, syncedhint: '',
    asrslow: 'CPU par abhi chal raha hai — tiny zyada fast hai',
    asrslowclip: 'Gaane ke liye Whisper small sabse bharosemand hai; 1 minute ki clip me kuch minute lag sakte hain. Base fast hai par aksar pehla hissa miss kar deta hai.',
    asrbasehint: 'Whisper base fast hai par gaane me words miss kar sakta hai. Timing galat lage toh Whisper small chuno aur phir se detect karo.',
    asrgpuslow: 'GPU is clip ke liye slow tha, CPU par dobara try kar raha hai…',
    asrcancel: 'Cancel ho raha hai…',
    capok: 'Tumhara browser MP4 bana sakta hai.', capnoh264: 'Ye browser H.264 video nahi bana sakta. Chrome ya Edge use karo (Android ya computer).',
    capnoaac: 'Is browser me AAC encoder nahi hai: video bina awaaz ke save hoga. Gaana Instagram ya kisi editor me add kar lena.',
    needmp3: '🎵 Gaana search karke select karo — lyrics + audio automatic aayega, ya mp3 chuno.', pickmp3: '🎵 Awaaz ke liye mp3 chuno', autodl: '⬇️ Video device me download ho raha hai…', dlmanual: '⬇️ Is phone par save karne ke liye MP4 download / Share dabao.',
    exp: (p) => `Render ho raha hai ${Math.round(p * 100)}% · screen on rakho`, expdone: 'Ho gaya!', expfail: 'Export fail: ', aborted: 'Cancel ho gaya.',
    resmsg: (mb, a) => `${mb.toFixed(1)} MB · ${a ? 'gaane ki awaaz ke saath' : 'bina awaaz'}`,
    resaudio: 'Tip: Instagram ke liye bina audio export karo aur Instagram library se music add karo, copyright strike se bachoge.',
    nodur: 'Gaana chuni hui length se chhota hai. Length kam kar di.'
  },
  id: {
    sub: 'Ubah lagu jadi video vertikal di mana liriknya diketik sebagai kode. Semua berjalan di browser kamu. Tidak ada yang diunggah.',
    local: '100% lokal', hero_a: 'Ubah lirik jadi', hero_b: 'kode yang bernyanyi.',
    meta1: '16 preset tampilan', meta2: 'Render di browser kamu', meta3: 'Tanpa upload. Tanpa install.',
    h_song: 'Lagu', l_yt: 'Link YouTube', ytgo: 'Lirik', h_yt: '', ytbad: 'Link YouTube tidak dikenali.', ytsearch: 'Mencari lagu…', ytnolyrics: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', ytgot: (t) => `Lirik siap: ${t}. Pilih mp3-nya, video dibuat otomatis.`, ytgot2: (t) => `Lirik siap: ${t}. Membuat video…`, pick: '🎵 Lagu', drop: '', l_start: 'Mulai dari', l_dur: 'Durasi', dur_full: 'Lagu penuh', l_tstart: 'Dari', l_tend: 'Sampai', tapply: 'Pakai bagian ini', tbad: 'Masukkan rentang yang valid, mis. 1:03 sampai 1:33.', tok: (a,b) => `Bagian diatur: ${a} sampai ${b}.`, l_len: 'Durasi', listen: 'Dengarkan bagian ini', stop: 'Berhenti',
    wave_sel: 'Bagian terpilih', exp_note: 'biarkan layar menyala',
    h_len: '',
    h_lyrics: 'Lirik', ph_lyrics: 'Tempel lirik bagian ini di sini, satu baris per baris.\nLabel seperti [Chorus] diabaikan.',
    h_lyr: '',
    lyr_auto: 'Auto', lyr_paste: 'Paste', l_songname: 'Lagu', lyr_search: 'Cari lirik', lyr_whisper: 'Whisper', lyr_whisper_hint: '', h_lyrauto: '', l_roman: 'Huruf Roman', lyr_searching: 'Mencari lirik…', lyr_found: (t) => `Lirik terisi: ${t} (huruf Roman)`, lyr_notfound: '🎵 Lyrics la raha hu — gaana chunte hi apne aap aa jayenge…', lyr_pasted: 'Ditempel. Diubah ke huruf Roman.', lyr_pastehint: 'Tempel lirik di kotak — bahasa apa pun jadi huruf Roman.', l_templates: 'Style', l_aspect: 'Bentuk video', l_wm: 'Nama watermark', l_intro: 'Teks intro', l_outro: 'Teks outro', l_particles: 'Partikel', l_typing: 'Suara ketik',
    h_look: 'Tampilan', l_res: 'Ukuran video', l_title: 'Nama yang tampil di kode (nama file)',
    h_timing: 'Timing', m_tap: 'Ketuk', m_tap2: 'Paling akurat', m_auto: 'Otomatis', m_auto2: 'AI, eksperimental', m_even: 'Rata', m_even2: 'Kasar, instan',
    l_shift: 'Geser semua timing', tapstart: 'Mulai mengetuk mengikuti lagu',
    h_prev: 'Video', pv_empty: '🎵',
    play: 'Putar', pause: 'Jeda', make: 'Buat MP4', cancel: 'Batal', dlcancel: '✖ Batalkan unduhan', dlcanceling: 'Membatalkan unduhan…', l_audio: 'Sertakan audio lagu di video',
    dl: 'Unduh MP4', share: 'Bagikan / simpan', foot: '',
    songinfo: (n, d) => `${n} · ${d}`, noaudio: 'File audio tidak bisa dibaca. Coba mp3 atau m4a.', needsong: 'Pilih file audio dulu.',
    tapttl: 'Ketuk saat tiap baris mulai', tapundo: 'Batal', tapclose: 'Selesai', taphint: 'Lagu diputar. Ketuk tombol besar (atau tekan Spasi) tepat saat baris yang disorot mulai dinyanyikan.',
    tapbtn: 'KETUK', taptapfirst: 'Ketuk untuk memulai baris 1', tapfinished: '✔ Semua baris selesai. Tekan Selesai.',
    lyrcount: (n) => `${n} baris.`, lyrsplit: (a, b) => `${a} baris panjang dipecah jadi ${b} frasa pendek supaya kodenya tetap enak dibaca.`,
    needlyr: 'Tempel liriknya dulu.', tapmsg: (n, t) => `${n} dari ${t} baris sudah diketuk.`, tapnone: 'Belum ada ketukan. Tekan tombol pink lalu ketuk mengikuti lagu.',
    evenmsg: 'Baris disebar rata di sepanjang klip. Cukup untuk lihat-lihat, tapi mengetuk atau Otomatis jauh lebih bagus.',
    automsg: 'Pertama kali akan mengunduh model suara (butuh internet). Lirikmu dicocokkan dengan yang terdengar.',
    autoneedlyr: 'Belum ada lirik? Whisper akan mendengarkan mp3 dan menulis liriknya untukmu (huruf Roman). Kalau lirik ditempel, ia hanya menyinkronkan timing — lebih akurat.',
    asrgo: 'Deteksi timing kata', asrload: 'Memuat model…', asrrun: 'Mendengarkan lagu…', asrok: (m, t) => `Selesai. ${m}/${t} kata lirik cocok.`, asrdone: (n) => `Selesai. Lirik dibuat otomatis dari lagu (${n} kata, huruf Roman). Perbaiki kata yang salah di kotak.`,
    asr_tiny: 'Whisper tiny (~40 MB, cepat)', asr_base: 'Whisper base (~80 MB, lebih baik)', asr_small: 'Whisper small (~250 MB, paling akurat, lambat)', asr_auto: 'Deteksi bahasa otomatis',
    asrdev_auto: 'Perangkat otomatis', asrdev_cpu: 'CPU (aman)', asrdev_gpu: 'GPU (cepat)',
    asrfail: 'Model suara tidak bisa jalan di sini. Timing lirik tersinkron atau “Ketuk” tetap bisa.', syncedok: (n) => `✔ Timing lirik tersinkron dipakai (${n} baris) — Whisper tidak perlu.`, syncedhint: '',
    asrslow: 'masih jalan di CPU — tiny jauh lebih cepat',
    asrslowclip: 'Whisper small paling andal untuk nyanyian; klip 1 menit bisa beberapa menit. Base lebih cepat tapi sering melewatkan bait awal. Kalau GPU lambat, Auto akan mencoba lagi di CPU.',
    asrbasehint: 'Whisper base cepat tapi sering melewatkan kata di nyanyian. Kalau timing terasa meleset, pilih Whisper small lalu deteksi ulang.',
    asrgpuslow: 'GPU terlalu lambat untuk klip ini, mencoba lagi di CPU…',
    asrcancel: 'Membatalkan…',
    capok: 'Browser kamu bisa membuat file MP4.', capnoh264: 'Browser ini tidak bisa meng-encode video H.264. Pakai Chrome atau Edge (Android atau komputer).',
    capnoaac: 'Browser ini tidak punya encoder AAC: video disimpan tanpa suara. Tambahkan lagunya di Instagram atau editor apa saja.',
    needmp3: '🔇 Belum ada audio lagu — pilih mp3 untuk suara. Link YouTube hanya memberi lirik, bukan lagunya.', pickmp3: '🎵 Pilih mp3 untuk suara', autodl: '⬇️ Mengunduh ke perangkatmu…', dlmanual: '⬇️ Ketuk Unduh MP4 / Bagikan untuk menyimpan di ponsel ini.',
    exp: (p) => `Merender ${Math.round(p * 100)}% · biarkan layar tetap menyala`, expdone: 'Selesai!', expfail: 'Ekspor gagal: ', aborted: 'Dibatalkan.',
    resmsg: (mb, a) => `${mb.toFixed(1)} MB · ${a ? 'dengan audio lagu' : 'tanpa audio'}`,
    resaudio: 'Tips: untuk Instagram, ekspor tanpa audio lalu tambahkan musik dari perpustakaan Instagram agar aman dari hak cipta.',
    nodur: 'Lagunya lebih pendek dari durasi yang dipilih. Durasi dikurangi.'
  }
};
const PDESC_ID = {
  clean: 'Tampilan VS Code rapi: kursor putih, refleksi, autocomplete, garis error merah, zoom-out ke terminal. Cocok untuk video referensi 1.',
  glitch: 'Monolog batin yang gelisah: kursor blok merah, depth-of-field, whip blur, RGB split, popup “not responding”, kumbang, lampu kamera. Cocok untuk video referensi 2.',
  light: 'Editor siang yang terang dan bersih. Pas untuk lagu tenang, ceria, atau akustik.',
  dracula: 'Palet ungu-merah muda Dracula. Cocok untuk lagu sendu, romantis, atau malam.',
  nord: 'Biru-abu arktik yang dingin. Tenang, melankolis, cocok untuk lagu musim dingin.',
  gruvbox: 'Cokelat dan oranye retro yang hangat. Nostalgia, folk, lagu lawas.',
  monokai: 'Monokai klasik: kata kunci merah muda, pemanggilan hijau, properti sian. Pop dan rock energik.',
  synthwave: 'Teks neon berkilau di atas matahari terbenam retro dan grid perspektif bergerak. Synth-pop, 80-an, elektronik.',
  cyberpunk: 'Kursor kuning neon, teks sian dan merah muda menyala, scanline dan glitch. Rap, EDM, dark pop.',
  mac: 'Jendela gaya macOS dengan lampu lalu lintas di atas wallpaper peach-lavender. Zoom-out memperlihatkan seluruh jendela. Lo-fi, chill, edit estetik.',
  pastel: 'Jendela pastel terang di gradasi merah muda-biru. Manis dan lucu, nuansa K-pop / indie-pop.',
  terminal: 'Shell: lirik diketik sebagai perintah (echo, git commit, grep...) dengan output di bawah tiap perintah.',
  matrix: 'Shell fosfor hijau di atas hujan karakter. Lagu hacker, gelap, techno, sinematik.',
  amber: 'Monitor fosfor amber lawas dengan scanline, glow, bar bergulir, dan kedip halus. Retro, vintage, oldies.',
  vim: 'Neovim dalam mode insert: nomor baris relatif, status line line:col, “-- INSERT --”. Untuk developer dan edit bernuansa nerd.'
};
let lang = ['hi','en','id'].includes(localStorageGet('lcvlang')) ? localStorageGet('lcvlang') : 'hi';
const T = (k, ...a) => { const v = STR[lang][k]; return typeof v === 'function' ? v(...a) : v; };

const S = { presets: null, preset: 'trend', presetPicked: false, moodManual: false, styleManual: false, songKey: '', clipResetPending: false, exporting: false, lyricsManual: false, lyricsAutoText: '', segLines: [], mood: '', method: 'auto', taps: [], asrRel: null, asrInfo: '', buf: null, peaks: null, fileName: '', songDur: 0,
            start: 0, len: 30, durMode: '30', songTitle: '', songArtist: '', artwork: '', duetOn: false, duetManual: false, codeLang: 'python', bubbleOn: localStorageGet('lcv_bubble_emoji') === '1', bubbleManual: localStorageGet('lcv_bubble_emoji') !== null, fxManual: false, fxAuto: '', pickedStart: false, trendingPart: false, trendingPending: false, trendingSeg: null, trendingSegKey: '', projectStart: null, projectLen: null, shift: 0, cipher: null, project: null, lcv: null, stage: null, tapLive: false, playing: false, abort: null, outUrl: null };
const aud = $('aud');
let toastTimer = null;
function clearToast() { const el = $('toast'); clearTimeout(toastTimer); toastTimer = null; if (el) el.classList.remove('on'); }
function toast(msg, ms) {
  const el = $('toast'); if (!el) return;
  el.textContent = msg; el.classList.add('on');
  // v95: toast kabhi atke nahi — zyada se zyada 6s, aam taur par 3.2s.
  const dur = Math.max(900, Math.min(6000, +ms || 3200));
  clearTimeout(toastTimer); toastTimer = setTimeout(clearToast, dur);
}
// v82: naya gaana select = purana gaana turant saaf. Screenshot bug:
// trending/search me naya naam+link aa gaya par waveform purane gaane
// (Tum Hi Ho 2:16-2:46) ka dikhta raha, kyunki select par buf/peaks/
// lyrics clear hi nahi hote the aur audio fetch minutes atak sakta tha.
// songGen token: purane gaane ka koi bhi late async result (lyrics/
// link/audio/decode) naye gaane ko overwrite nahi karega.
let songGen = 0;
const isCurrentSong = (gen) => gen == null || gen === songGen;
function beginNewSong(title) {
  const gen = ++songGen;
  if (S.exporting && S.abort) { try { S.abort.abort(); } catch (e) {} }
  try { stopPreview(); } catch (e) {}
  try { aud.pause(); aud.removeAttribute('src'); if (aud.load) aud.load(); } catch (e) {}
  S.buf = null; S.peaks = null; S.fileName = ''; S.songDur = 0;
  S.autoAudio = false; S.streamUrl = ''; S.audioLoading = true; S.cipher = null;
  S.project = null; S.bestPart = null; S.segLines = []; S.taps = []; S.songKey = ''; S.syncIdentity = null; S.syncSource = ''; S.syncErrors = []; S.judgeReport = null; S.judgeOverride = false; S.judgeGainFactor = 1; S.judgeRepairHistory = []; S.judgeRepairAttempts = 0; S.judgeSnapshot = null; if (typeof renderJudgePlaceholder === 'function') renderJudgePlaceholder('Judge rating: gaana select karo, phir rating yahin dikhegi (92+ = READY FOR EXPORT).');
  S.songTitle = ''; S.songArtist = ''; S.artwork = '';
  S.start = 0; S.pickedStart = false; S.clipResetPending = true;
  if (S.durMode !== 'full' && S.durMode !== 'custom') S.len = +(S.durMode || 30) || 30;
  S.lyricsManual = false; S.lyricsAutoText = '';
  syncedTiming = null; syncedOffset = 0; lyricsSongDur = 0; lyrOriginal = '';
  autoAudioSeq++; autoAudioFor = ''; autoAudioInflight = null;
  ytAutoSeq++; ytLastId = ''; ytSelectedSong = null; autoHash = '';
  clearAsrResult();
  const lyr = $('lyrics'); if (lyr) lyr.value = '';
  if ($('yturl')) $('yturl').value = '';
  if ($('ytmsg')) $('ytmsg').textContent = '';
  if ($('trendingmsg')) { $('trendingmsg').textContent = ''; $('trendingmsg').className = 'hint'; } // v84 stale trending label saaf
  if ($('result')) $('result').hidden = true;
  updateLyrNums(); updateLyrInfo();
  if ($('wavecard')) $('wavecard').hidden = false;
  if ($('partbox')) $('partbox').hidden = false;
  if ($('wavename')) $('wavename').textContent = (title || 'Naya gaana') + ' — audio aa raha hai…';
  if ($('wavedur')) $('wavedur').textContent = '…';
  const cv = $('wave');
  if (cv) { try { const c = cv.getContext('2d'); c && c.clearRect(0, 0, cv.width, cv.height); } catch (e) {} }
  const info = $('songinfo');
  if (info) { info.className = 'hint'; info.textContent = '🎵 ' + (title || 'Naya gaana') + ' — audio + lyrics la raha hu…'; }
  updateRanges(); rebuild();
  if ($('wavename')) $('wavename').textContent = (title || 'Naya gaana') + ' — audio aa raha hai…';
  if ($('wavedur')) $('wavedur').textContent = '…';
  return gen;
}
window.__lcvSongGen = () => songGen;
window.__lcvBeginNewSong = beginNewSong;
window.__lcvIsCurrentSong = isCurrentSong;

// ---- v94 Music Sync & Song Verification Engine ----
// Song identity verify, per-track calibration (global fixed delay nahi),
// diagnostics. Keys storage ko haath nahi — offset alag key me hai.
function syncOffsetStore() {
  return window.LCVMusicSync ? LCVMusicSync.parseOffsetStore(localStorageGet('lcv_sync_offsets_v1')) : {};
}
function syncIdentitySong() {
  return { trackName: S.songTitle || '', artistName: S.songArtist || '',
    duration: S.songDur || (typeof lyricsSongDur !== 'undefined' ? lyricsSongDur : 0) || 0,
    id: (typeof ytLastId !== 'undefined' && ytLastId) || '' };
}
function syncTrackKey() {
  return window.LCVMusicSync ? LCVMusicSync.identityKey(syncIdentitySong()) : '';
}
function syncManualOffset() {
  if (!window.LCVMusicSync || !S.songTitle) return 0;
  return LCVMusicSync.getTrackOffset(syncOffsetStore(), syncTrackKey());
}
function updateSyncDiag() {
  const el = $('syncdiag'); if (!el || !window.LCVMusicSync) return;
  const words = S.judgeWords || [];
  const d = LCVMusicSync.diagnostics({
    title: S.songTitle, artist: S.songArtist, identity: S.syncIdentity || null,
    lyricsSource: S.syncSource || '', timingSource: S.judgeTimingMethod || S.judgeTimingSource || 'unknown',
    clipStart: S.start, clipLen: S.len, songDuration: S.songDur || knownSongDur(),
    autoOffset: (typeof syncedOffset !== 'undefined' ? syncedOffset : 0),
    manualOffset: syncManualOffset(),
    firstWordAt: words.length ? words[0].start : null,
    lastWordAt: words.length ? words[words.length - 1].start : null,
    currentTime: aud && isFinite(aud.currentTime) ? aud.currentTime : null,
    errors: S.syncErrors || []
  });
  const _ae = (window.LCVAudioEngine ? '\n' + LCVAudioEngine.capabilitySummary().text : '') +
    (S.independentAsrStatus ? '\n' + S.independentAsrStatus : '');
  if (el.textContent !== d.text + _ae) el.textContent = d.text + _ae;
  const val = $('syncoffsetval');
  if (val) val.textContent = (syncManualOffset() > 0 ? '+' : '') + syncManualOffset().toFixed(2) + 's';
}
function adjustSyncOffset(delta) {
  if (!window.LCVMusicSync) return;
  if (!S.songTitle) { toast('🎵 Pehle gaana select karo, phir sync calibration'); return; }
  const key = syncTrackKey();
  const next = LCVMusicSync.clampOffset(syncManualOffset() + delta);
  const store = LCVMusicSync.setTrackOffset(syncOffsetStore(), key, next);
  localStorageSet('lcv_sync_offsets_v1', JSON.stringify(store));
  toast('🎚️ Is gaane ka sync offset: ' + (next > 0 ? '+' : '') + next.toFixed(2) + 's (sirf ye gaana)');
  rebuild(); updateSyncDiag();
}
function resetSyncOffset() {
  if (!window.LCVMusicSync || !S.songTitle) return;
  const store = LCVMusicSync.setTrackOffset(syncOffsetStore(), syncTrackKey(), 0);
  localStorageSet('lcv_sync_offsets_v1', JSON.stringify(store));
  toast('🎚️ Sync offset reset (0s) — sirf is gaane ka');
  rebuild(); updateSyncDiag();
}
[['syncearly5', -0.5], ['syncearly1', -0.1], ['synclate1', 0.1], ['synclate5', 0.5]].forEach(([id, d]) => {
  const b = $(id); if (b) b.addEventListener('click', () => adjustSyncOffset(d));
});
if ($('syncreset')) $('syncreset').addEventListener('click', resetSyncOffset);
window.__lcvSyncDiag = () => { updateSyncDiag(); return $('syncdiag') ? $('syncdiag').textContent : ''; };


// ------------------------------------------------------------------ i18n
function setLabel(id, text) {
  const el = $(id); if (!el) return;
  const lbl = el.querySelector('.lbl');
  if (lbl) lbl.textContent = text; else el.textContent = text;
}
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((el) => { const v = T(el.dataset.t); if (typeof v === 'string') el.textContent = v; });
  // Safe Whisper defaults: tiny + CPU. Base/GPU often returns [no words] on singing.
if ($('asrmodel')) $('asrmodel').value = 'Xenova/whisper-tiny';
if ($('asrdev')) $('asrdev').value = 'wasm';
document.querySelectorAll('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
  setLabel('pick', T('pick')); setLabel('ytgo', T('ytgo')); setLabel('tapply', T('tapply')); setLabel('listen', S.playing === 'listen' ? T('stop') : T('listen'));
  $('listen').classList.toggle('is-playing', S.playing === 'listen');
  $('lyrics').placeholder = T('ph_lyrics'); setLabel('tapstart', T('tapstart')); setLabel('asrgo', asrBusy ? T('cancel') : T('asrgo'));
  setLabel('play', S.playing === 'play' ? T('pause') : T('play'));
  $('play').classList.toggle('is-playing', S.playing === 'play');
  setLabel('make', T('make')); if (!S.exporting) setLabel('cancel', T('dlcancel') || T('cancel'));
  setLabel('dl', T('dl')); setLabel('share', T('share')); setLabel('pickmp3', T('pickmp3'));
  $('tapttl').textContent = T('tapttl'); setLabel('tapundo', T('tapundo')); setLabel('tapclose', T('tapclose'));
  $('taphint').textContent = T('taphint'); setLabel('tapbtn', T('tapbtn'));
  const am = ($('asrmodel') && $('asrmodel').options) || [], al = ($('asrlang') && $('asrlang').options) || [];
  if (am[0]) am[0].textContent = T('asr_tiny'); if (am[1]) am[1].textContent = T('asr_base'); if (am[2]) am[2].textContent = T('asr_small');
  if (al[0]) al[0].textContent = T('asr_auto');
  markPreset();
  updateSongInfo(); updateTimeMsg(); updateLyrInfo(); updateCaps();
  drawWave();
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.l; localStorageSet('lcvlang', lang); applyLang(); }));

// ------------------------------------------------------------------ presets
async function loadPresets() {
  const r = await fetch('presets.json?v=135'); S.presets = await r.json();
  const box = $('chips');
  S.presets.order.forEach((n) => {
    const pd = LCVCore.resolvePreset(S.presets, n);
    const b = document.createElement('button'); b.className = 'chip'; b.dataset.n = n; b.type = 'button';
    b.setAttribute('role', 'option'); b.setAttribute('aria-label', pd.label || n);
    const sw = document.createElement('span'); sw.className = 'swatch';
    const bg = pd.bg || '#10131c';
    const c1 = (pd.colors && (pd.colors.kw || pd.colors.head)) || '#8b6bff';
    const c2 = (pd.colors && (pd.colors.str || pd.colors.prop)) || '#38e8ff';
    sw.style.background = `linear-gradient(135deg, ${bg} 0 34%, ${c1} 34% 67%, ${c2} 67%)`;
    const full = pd.label || n;
    const m = full.match(/^([^(]+)\((.+)\)\s*$/);
    const noteMap = { dracula: 'purple night', nord: 'arctic blue', gruvbox: 'warm retro', monokai: 'classic vivid' };
    const name = (m ? m[1] : full).trim();
    const note = (m ? m[2].split(',')[0] : noteMap[n] || pd.family || 'look').trim();
    const tx = document.createElement('span'); tx.className = 'chip-text';
    const nm = document.createElement('span'); nm.className = 'chip-name'; nm.textContent = name;
    const nt = document.createElement('span'); nt.className = 'chip-note'; nt.textContent = note;
    tx.append(nm, nt); b.append(sw, tx);
    b.addEventListener('click', () => { S.preset = n; S.presetPicked = true; S.moodManual = true; S.styleManual = true; moodStatus('✋ Tumne khud look chuna — mood auto band'); markPreset(); rebuild(); });
    box.appendChild(b);
  });
  markPreset();
}
function markPreset() {
  document.querySelectorAll('.chip').forEach((c) => { const on = c.dataset.n === S.preset; c.classList.toggle('on', on); c.setAttribute('aria-selected', on ? 'true' : 'false'); });
  const pd = S.presets && LCVCore.resolvePreset(S.presets, S.preset);
  $('pdesc').textContent = pd ? (lang === 'id' && PDESC_ID[S.preset]) || pd.description || '' : '';
  updateFilePrev();
}

function moodStatus(msg){ const el=$('moodmsg'); if(el) el.textContent=msg; }
// ---- v60: effects auto-best select (backend, frontend same simple) ----
// Gaane ke mood ke hisaab se sabse achha effect combo khud chuna jata hai:
// mood look + particles + emoji bubble pops + duet colour (2 singer ho toh).
// Typing sound band rehta hai taaki gaana saaf sune. User khud look/effect
// badle toh manual choice jeet-ti hai, auto use override nahi karta.
const EFFECT_PROFILES = {
  romantic:  { template: 'romantic', preset: 'rosewave', label: '🌹 Rose Wave (romantic glow + beat rings)' },
  sad:       { template: 'sad', preset: 'oceanrain', label: '🌊 Ocean Rain (sad soft + aurora)' },
  attitude:  { template: 'attitude', preset: 'neonmass', label: '⚡ Neon Mass (attitude energy + sparks)' },
  lofi:      { template: 'lofi', preset: 'sunsetlofi', label: '🌇 Sunset Lo-fi (warm chill)' },
  energetic: { template: 'attitude', preset: 'neonmass', label: '⚡ Neon Mass (energetic + beat rings)' },
  trend:     { template: 'trend',    preset: 'trend',     label: '🐍 Python Reel (love_me_not.py)' },
};
function bestEffectsFor(mood) {
  const p = EFFECT_PROFILES[mood] || EFFECT_PROFILES.trend;
  return { mood: EFFECT_PROFILES[mood] ? mood : 'trend', template: p.template, preset: p.preset,
           label: p.label, particles: false, typingSound: false, emojiPops: false }; // v63 emoji nahi (bubble sirf toggle On par)
}
function applyBestEffects(mood, opts) {
  opts = opts || {};
  if ((S.moodManual || S.styleManual) && !opts.force) return null;
  const fx = bestEffectsFor(mood || S.mood);
  // v79: user ka khud chuna style kabhi auto-override nahi hoga — force
  // (quality loop / edit director) bhi nahi. Manual choice hamesha jeetegi.
  if (!opts.keepLook && !S.styleManual && S.preset !== fx.preset) { S.preset = fx.preset; S.presetPicked = true; markPreset(); }
  if (!S.fxManual || opts.force) {
    if ($('fxparticles')) $('fxparticles').checked = fx.particles;
    if ($('fxtyping')) $('fxtyping').checked = fx.typingSound;
  }
  if (!S.bubbleManual) setBubble(false); // default emoji nahi
  if (typeof autoDuet === 'function') autoDuet(S.songArtist, $('lyrics') ? $('lyrics').value : '');
  S.fxAuto = fx.label;
  return fx;
}
function autoMoodLook(){
  if(!window.SongMood) return;
  if(S.moodManual || S.styleManual){ showTrendSuggestion(); return; } // v79 manual style jeetega, trend Lagao ke saath suggest hoga
  const text=[$('songname')&&$('songname').value,$('title')&&$('title').value,$('lyrics')&&$('lyrics').value].join(' ');
  if(text.trim().length<4) return;
  const m=SongMood.detect(text); S.mood=m.mood;
  const before=S.preset;
  const fx=applyBestEffects(m.mood); applyAutoFilter(); fitPreview();
  if(S.preset!==before) rebuild();
  moodStatus('🎵 Song mood: '+m.label+' — look + effects automatic best lag gaye'+(fx?' ('+fx.label+')':'')+'. Badalna ho toh koi look tap karo.'); showTrendSuggestion();
}
// ---- v78 auto trend setting: backend khud suggest kare "ye trend me hai" ----
// Mood ke hisaab se trending style + Karaoke Glow (Dec 2026 trend). Ek line,
// one-tap apply, manual choice jeetegi, dismiss ke baad nag nahi karega.
let trendCfg = null; // v78 auto trend refresh: repo trends.json se, fallback built-in
function trendPick(mood, currentPreset) {
  const cfg = trendCfg && trendCfg.moods && trendCfg.moods[mood || 'trend'];
  const fx = cfg && cfg.preset ? { preset: cfg.preset, label: cfg.label || cfg.preset } : bestEffectsFor(mood || 'trend');
  const feat = (trendCfg && trendCfg.feature) || 'Karaoke Glow';
  return { preset: fx.preset, label: fx.label, already: currentPreset === fx.preset,
           text: '🔥 Ye trend me hai: ' + feat + ' + ' + fx.label };
}
// trends.json update hote hi suggestion khud naya ho jayega (code change
// nahi chahiye). Fetch fail ho toh built-in trend hi chalega — kabhi blank nahi.
function loadTrends() {
  return fetch('trends.json?t=' + Date.now(), { cache: 'no-store' })
    .then((r) => r.json())
    .then((cfg) => {
      if (cfg && cfg.moods && typeof cfg.moods === 'object') {
        trendCfg = cfg;
        if (S.mood) showTrendSuggestion();
      }
      return trendCfg;
    })
    .catch(() => null); // fallback: built-in EFFECT_PROFILES
}
window.__lcvLoadTrends = loadTrends;
let trendSuggestion = null;
function showTrendSuggestion() {
  const box = $('trendmsg'); if (!box) return;
  trendSuggestion = trendPick(S.mood, S.preset);
  let dismissed = null; try { dismissed = sessionStorage.getItem('lcv_trend_dismissed'); } catch (e) {}
  if (dismissed === trendSuggestion.preset) { box.hidden = true; return; }
  $('trendtext').textContent = trendSuggestion.text + (trendSuggestion.already ? ' — lag gaya hai ✅' : '');
  $('trendapply').hidden = trendSuggestion.already;
  box.hidden = false;
}
if ($('trendapply')) $('trendapply').addEventListener('click', () => {
  if (!trendSuggestion) return;
  S.preset = trendSuggestion.preset; S.presetPicked = true; S.moodManual = true; S.styleManual = true; // v79 Lagao bhi user ki choice hai
  markPreset(); rebuild(); showTrendSuggestion();
});
if ($('trenddismiss')) $('trenddismiss').addEventListener('click', () => {
  try { if (trendSuggestion) sessionStorage.setItem('lcv_trend_dismissed', trendSuggestion.preset); } catch (e) {}
  $('trendmsg').hidden = true;
});
window.__lcvTrendPick = trendPick;
window.__lcvStyleState = () => ({ preset: S.preset, styleManual: !!S.styleManual, moodManual: !!S.moodManual });
loadTrends(); // app khulte hi fresh trend config
let moodTimer=null;
function scheduleMood(){ clearTimeout(moodTimer); moodTimer=setTimeout(autoMoodLook,500); }

// ------------------------------------------------------------------ audio file + waveform
function computePeaks(buf) {
  const ch = buf.getChannelData(0), N = 1400, out = new Float32Array(N);
  const per = Math.max(1, Math.floor(ch.length / N));
  const stride = Math.max(1, Math.floor(per / 12));
  let gmax = 0;
  for (let i = 0; i < N; i++) {
    let max = 0; const a = i * per, b = Math.min(ch.length, a + per);
    for (let j = a; j < b; j += stride) { const v = Math.abs(ch[j]); if (v > max) max = v; }
    out[i] = max; if (max > gmax) gmax = max;
  }
  if (gmax > 0) for (let i = 0; i < N; i++) out[i] = out[i] / gmax;
  return out;
}
function drawWave() {
  const cv = $('wave');
  if (!cv || !S.buf || !S.peaks || $('wavecard').hidden) return;
  const w = cv.clientWidth || 280, h = cv.clientHeight || 64;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const n = S.peaks.length, dur = S.songDur || 1;
  const selA = Math.max(0, Math.min(1, S.start / dur)), selB = Math.max(0, Math.min(1, (S.start + S.len) / dur));
  c.fillStyle = 'rgba(56,232,255,.055)'; c.fillRect(selA * w, 0, Math.max(0, selB - selA) * w, h);
  const grad = c.createLinearGradient(selA * w, 0, Math.max(selA * w + 1, selB * w), 0);
  grad.addColorStop(0, '#38e8ff'); grad.addColorStop(1, '#ff5cd6');
  const step = 2;
  for (let x = 0; x < w; x += step) {
    const idx = Math.min(n - 1, Math.floor(x / w * n));
    const bh = Math.max(2, S.peaks[idx] * (h - 8));
    const inSel = x / w >= selA && x / w <= selB;
    c.fillStyle = inSel ? grad : 'rgba(255,255,255,.13)';
    c.fillRect(x, (h - bh) / 2, Math.max(1, step - 1), bh);
  }
  c.fillStyle = 'rgba(56,232,255,.65)'; c.fillRect(Math.round(selA * w), 0, 1, h);
  c.fillStyle = 'rgba(255,92,214,.75)'; c.fillRect(Math.max(0, Math.round(selB * w) - 1), 0, 1, h);
  if (S.playing === 'listen' && aud && !aud.paused) { const px = Math.round((aud.currentTime / dur) * w); c.fillStyle = '#ffffff'; c.fillRect(px, 0, 2, h); }
  // drag handles (bade, touch-friendly)
  [[selA,'#38e8ff'],[selB,'#ff5cd6']].forEach(([f,col])=>{ const x=Math.max(3,Math.min(w-3,f*w)); c.fillStyle=col; c.beginPath(); if(c.roundRect)c.roundRect(x-3,4,6,h-8,3); else c.rect(x-3,4,6,h-8); c.fill(); c.fillStyle='rgba(0,0,0,.55)'; c.fillRect(x-1,18,2,18); });
  S.taps.forEach((t) => {
    if (t == null) return;
    const x = Math.round(((S.start + t) / dur) * w);
    c.fillStyle = 'rgba(255,92,214,.85)'; c.fillRect(x, 0, 1, h);
  });
}
// v47: mp3/m4a ke andar ka title/artist (ID3 / ©nam) — filename galat ho
// toh bhi gaana chunte hi sahi lyrics automatic aa jaye.
function parseAudioTags(bytes) {
  try {
    const u8 = new Uint8Array(bytes);
    const dec = (buf, enc) => {
      try {
        if (enc === 1) return new TextDecoder('utf-16').decode(buf);
        if (enc === 2) return new TextDecoder('utf-16be').decode(buf);
        return new TextDecoder(enc === 0 ? 'iso-8859-1' : 'utf-8').decode(buf);
      } catch (e) { return ''; }
    };
    if (u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) { // ID3v2
      const ver = u8[3];
      const size = ((u8[6] & 127) << 21) | ((u8[7] & 127) << 14) | ((u8[8] & 127) << 7) | (u8[9] & 127);
      let p = 10; const out = {};
      while (p + 10 <= Math.min(u8.length, 10 + size)) {
        const id = String.fromCharCode(u8[p], u8[p+1], u8[p+2], u8[p+3]);
        if (!/^[A-Z0-9]{4}$/.test(id)) break;
        let fsize = ver === 4
          ? ((u8[p+4] & 127) << 21) | ((u8[p+5] & 127) << 14) | ((u8[p+6] & 127) << 7) | (u8[p+7] & 127)
          : (u8[p+4] << 24) | (u8[p+5] << 16) | (u8[p+6] << 8) | u8[p+7];
        if (fsize <= 0 || p + 10 + fsize > u8.length) break;
        if (id === 'TIT2' || id === 'TPE1') {
          const txt = dec(u8.slice(p + 11, p + 10 + fsize), u8[p + 10])
            .replace(/\0.*$/s, '').trim();
          if (txt) out[id === 'TIT2' ? 'title' : 'artist'] = txt;
        }
        p += 10 + fsize;
      }
      if (out.title) return out;
    }
    // m4a/mp4: ©nam / ©ART atom ke andar data atom
    const scan = (name) => {
      const needle = [0xa9, ...[...name].map((c) => c.charCodeAt(0))];
      for (let i = 0; i + 24 < u8.length; i++) {
        if (needle.every((b, j) => u8[i + j] === b)) {
          for (let j = i; j < Math.min(u8.length - 16, i + 64); j++) {
            if (String.fromCharCode(u8[j+4], u8[j+5], u8[j+6], u8[j+7]) === 'data') {
              const sz = (u8[j] << 24) | (u8[j+1] << 16) | (u8[j+2] << 8) | u8[j+3];
              if (sz > 16 && j + sz <= u8.length)
                return new TextDecoder('utf-8').decode(u8.slice(j + 16, j + sz)).trim();
            }
          }
        }
      }
      return '';
    };
    const title = scan('nam'), artist = scan('ART');
    if (title) return { title, artist };
  } catch (e) { /* tag na mile toh filename hi sahi */ }
  return null;
}
const MAX_AUDIO_BYTES = 80 * 1024 * 1024; // v122: bada file pura memory me decode se pehle roko
async function loadAudioFile(f, gen) {
  if (!f) return;
  if (!f.size || f.size > MAX_AUDIO_BYTES || (f.type && !f.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg)$/i.test(f.name || ''))) {
    $('songinfo').textContent = T('noaudio') + (f.size > MAX_AUDIO_BYTES ? ' (80MB se chhoti file do)' : '');
    $('songinfo').className = 'hint err'; return;
  }
  $('songinfo').className = 'hint'; $('songinfo').textContent = '…';
  let tags = null;
  try {
    const bytes = await f.arrayBuffer();
    tags = parseAudioTags(bytes.slice(0, 512 * 1024));
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let decoded; try { decoded = await ctx.decodeAudioData(bytes); } finally { if (ctx.close) ctx.close().catch(() => {}); }
    if (!isCurrentSong(gen)) return false; // v82 purane gaane ka decode naye par nahi
    S.buf = decoded;
  } catch (err) {
    if (!isCurrentSong(gen)) return false;
    S.buf = null; S.peaks = null;
    $('wavecard').hidden = true; $('partbox').hidden = false; // v32 selector bina mp3 bhi
    $('songinfo').textContent = T('noaudio'); $('songinfo').className = 'hint err';
    rebuild(); return;
  }
  S.fileName = f.name; S.songDur = S.buf.duration; S.peaks = computePeaks(S.buf);
  if (S.outUrl) { URL.revokeObjectURL(S.outUrl); S.outUrl = null; }
  if (S.fileUrl) URL.revokeObjectURL(S.fileUrl); // v122 purana upload URL leak nahi
  S.fileUrl = URL.createObjectURL(f); aud.src = S.fileUrl;
  const base = f.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} ]+/gu, ' ').trim();
  $('title').value = base.slice(0, 28) || 'song';
  $('start').max = Math.max(10, Math.ceil(S.songDur));
  $('len').max = Math.max(10, Math.ceil(S.songDur));
  // v26: user ne 60s/full chuna hai toh file load par 30s par reset NAHI hoga
  // v76: floor(songDur) hata diya — 29.x s ke gaane par wahi len ko 29s
  // kar raha tha. End clamp ab clampClip se: start peeche, len 30s+ wahi.
  const wantLen = S.durMode === 'full' ? S.songDur
    : S.durMode === 'custom' ? (S.len || 30) // v42 custom hissa mp3 load par bhi
    : (+(S.durMode || 30) || 30);
  S.len = Math.max(10, wantLen);
  // v40: lyrics pehle select hue (synced best clip S.start par hai) toh mp3
  // load par start 0 par reset mat karo — warna audio shuru se, lyrics beech se.
  const keepStart = ((syncedTiming && !S.clipResetPending) || S.pickedStart) ? S.start : null; // v79 naya gaana purana start nahi lega
  if (!S.pickedStart) S.pickedStart = false; // v42 user ka chuna hissa mp3 load par bhi wahi
  S.start = S.durMode === 'full' ? 0
    : keepStart != null ? Math.max(0, Math.min(keepStart, Math.max(0, S.songDur - S.len)))
    : S.durMode === '30' ? 0 : bestStartFor(S.len);
  $('start').value = S.start; $('len').value = S.len;
  $('partbox').hidden = false; $('wavecard').hidden = false; $('songinfo').className = 'hint';
  S.taps = []; clearAsrResult();
  $('result').hidden = true;
  updateSongInfo(); updateRanges(); updateTimeMsg(); rebuild(); scheduleAuto(); if(typeof scheduleAutoJudge==='function') scheduleAutoJudge();
  // CIPHER CORE (invisible): background audio analyse, original file/buffer
  // kabhi overwrite nahi hota; gain sirf export copy par lagega, woh bhi
  // sirf jab zaroorat ho. Status existing capmsg area me chhota sa.
  S.cipher = null;
  if (window.LCVCipher) LCVCipher.analyseAudioBuffer(S.buf).then((c) => {
    S.cipher = c; updateCaps(); // footer updateCaps hi likhega, overwrite nahi
  }).catch(() => {});
  if (!LCVCore.linesOf($('lyrics').value, true).length) {
    const q = tags && tags.title
      ? [tags.artist, tags.title].filter(Boolean).join(' - ') : base;
    if (q) autoGenerateLyrics(q); // na mile toh autoWhisperLyrics khud chalega
  }
  return true;
}
$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { const gen = ++songGen; autoAudioSeq++; autoAudioInflight = null; S.autoAudio = false; autoAudioFor = ''; loadAudioFile(f, gen); } });
const dz = $('dropzone');
['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
dz.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { const gen = ++songGen; autoAudioSeq++; autoAudioInflight = null; S.autoAudio = false; autoAudioFor = ''; loadAudioFile(f, gen); } });

function updateSongInfo() {
  if (!S.buf) return;
  $('songinfo').textContent = T('songinfo', S.fileName, fmt(S.songDur));
  $('wavename').textContent = S.fileName;
  $('wavedur').textContent = fmt(S.songDur);
}
function fillRange(el) {
  if (!el) return;
  const min = +el.min || 0, max = +el.max || 100, v = +el.value;
  el.style.setProperty('--fill', max > min ? ((v - min) / (max - min) * 100) + '%' : '0%');
}
let syncedTiming = null; // {lines:[{t,text}], title, duration} LRCLIB synced
let syncedOffset = 0; // v52: mp3 ke hisaab se LRC offset — box scroll/preview dono isi par
function shiftedSyncedLines() {
  if (!syncedTiming) return [];
  if (!syncedOffset) return syncedTiming.lines;
  return syncedTiming.lines.map((l) => ({ t: Math.max(0, l.t + syncedOffset), text: l.text, end: l.end ? l.end + syncedOffset : l.end }));
}
let lyricsSongDur = 0; // v42: search-select (plain bhi) ki duration — bina mp3 part selection ke liye
function knownSongDur() {
  if (S.buf && S.songDur > 0) return S.songDur;
  if (syncedTiming) return syncedTiming.duration || (window.SyncedLyrics ? SyncedLyrics.fullDuration(syncedTiming.lines) : 0) || lyricsSongDur;
  return lyricsSongDur || 0;
}
// v75: trending hissa jitna lamba, video utna hi — par hamesha 30s+.
// Synced lines se hook/chorus block ki asal lambai (30–60s) nikaal kar
// wahi start+len lagta hai; hook chhota ho toh 30s pura hoga. User khud
// duration/hissa badle toh trendingPart band (manual hamesha jeetega).
function applyTrendingSegment() {
  if (!S.trendingPart || !syncedTiming || !window.SyncedLyrics || !SyncedLyrics.trendingSegment) return null;
  const key = (syncedTiming.title || S.songTitle || '') + '|' + syncedTiming.lines.length + '|' + syncedOffset;
  if (S.trendingSeg && S.trendingSegKey === key &&
      Math.abs(S.start - S.trendingSeg.start) < 0.05 && Math.abs(S.len - S.trendingSeg.len) < 0.05) return S.trendingSeg;
  const seg = SyncedLyrics.trendingSegment(shiftedSyncedLines(), knownSongDur());
  if (!seg) { // v75 fallback me bhi video 30s se kam nahi (gaana chhota ho toh pura)
    const kd = knownSongDur();
    const want = kd > 0 ? Math.min(kd, Math.max(30, S.len || 30)) : Math.max(30, S.len || 30);
    if (Math.abs((S.len || 0) - want) > 0.05) {
      S.len = want;
      if (kd > S.len) S.start = Math.max(0, Math.min(S.start || 0, kd - S.len));
      if ($('len')) $('len').value = S.len;
      if ($('start')) $('start').value = S.start;
      updateRanges();
    }
    return null;
  }
  // v76: asal audio duration known (integer) duration se chhota ho toh
  // end clamp len nahi kaatega — start peeche shift, len 30s+ wahi.
  if (S.buf && S.songDur > 0 && window.SyncedLyrics.clampClip) {
    const fit = SyncedLyrics.clampClip(seg.start, seg.len, S.songDur, 30);
    seg.start = fit.start; seg.len = fit.len; seg.end = Math.round((fit.start + fit.len) * 10) / 10;
  }
  S.trendingSeg = seg; S.trendingSegKey = key;
  S.start = seg.start; S.len = seg.len; S.durMode = 'custom'; S.pickedStart = true;
  if ($('start')) $('start').value = S.start;
  if ($('len')) $('len').value = S.len;
  S.taps = []; clearAsrResult(); autoHash = '';
  updateRanges();
  const msg = $('trendingmsg');
  if (msg) { msg.className = 'hint ok'; msg.textContent = '🔥 Trending hissa ' + fmt(seg.start) + ' – ' + fmt(seg.start + seg.len) + ' (' + seg.len + 's) — video utna hi banega, hamesha 30s+'; }
  return seg;
}
function clearTrendingPart() { S.trendingPart = false; S.trendingPending = false; S.trendingSeg = null; S.trendingSegKey = '';
  // v84: manual pick/hissa par purana "Trending hissa ..." label nahi atkege
  const m = $('trendingmsg'); if (m && /Trending (hissa|select)/.test(m.textContent || '')) { m.textContent = ''; m.className = 'hint'; } }
// v52: hissa select karne par lyrics box bhi wahi line par scroll ho —
// pehle box hamesha line 1 (Hum tere bin...) par atka rehta tha, user ko
// lagta tha selected part (Ab tum hi ho) laga hi nahi, preview bhi first se hai.
function clipFirstBoxLine() {
  const box = $('lyrics');
  if (!box || !box.value.trim()) return 0;
  const raw = box.value.split('\n');
  const norm = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (syncedTiming && syncedTiming.lines.length && window.SyncedLyrics) {
    const tr = romanOn() && window.RomanLyrics ? (x) => RomanLyrics.toRoman(x) : null;
    // preview ke pehle words hi sach hai: box me wahi line dhoondho
    const built = SyncedLyrics.buildSyncedWords(shiftedSyncedLines(), S.start, S.len, tr);
    let si = shiftedSyncedLines().findIndex((l) => l.t + 7 > S.start);
    if (si < 0) si = syncedTiming.lines.length - 1;
    if (built.words.length) {
      const first = norm(built.words.slice(0, 3).map((w) => w.w).join(' '));
      let best = -1, bestDist = 1e9;
      raw.forEach((l, i) => {
        const nl = norm(l);
        if (nl && (nl === first || nl.startsWith(first) || first.startsWith(nl))) {
          const d = Math.abs(i - si); // repeated chorus: sahi occurrence, pehla nahi
          if (d < bestDist) { bestDist = d; best = i; }
        }
      });
      if (best >= 0) return best;
    }
    // instrumental hissa: agle sung line par le jao
    const nx = shiftedSyncedLines().findIndex((l) => l.t >= S.start);
    return Math.max(0, Math.min(raw.length - 1, nx >= 0 ? nx : si));
  }
  const dur = knownSongDur();
  if (!(dur > 0) || !(S.start > 0)) return 0;
  const wts = raw.map((l) => l.length + 1), tot = wts.reduce((a, b) => a + b, 0) || 1;
  let cur = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = cur / tot * dur; cur += wts[i];
    const b = cur / tot * dur;
    if (b > S.start && a < S.start + S.len && raw[i].trim()) return i;
  }
  return Math.max(0, raw.length - 1);
}

// v81: waveform hissa badalte hi lyrics segment khud select/rebuild —
// song select par bhi clip+lyrics saath, drag/scroll par bhi wahi hissa.
// Manual edit protection: user ne lyrics khud badle hon toh auto kabhi
// box overwrite nahi karega; usi manual text ka hissa proportional lagega.
function segmentBoxIndices() {
  const box = $('lyrics'); if (!box || !box.value.trim()) return null;
  const raw = box.value.split('\n');
  if (syncedTiming && syncedTiming.lines.length && window.SyncedLyrics && SyncedLyrics.segmentLines) {
    const seg = SyncedLyrics.segmentLines(shiftedSyncedLines(), S.start, S.len);
    S.segLines = seg;
    if (!seg.length) return null;
    // auto box = synced lines hi hain (order same) toh index seedha sach hai
    if (!S.lyricsManual && raw.filter((x) => x.trim()).length === syncedTiming.lines.length) {
      const idx = seg.map((x) => x.index).filter((i) => i >= 0 && i < raw.length);
      if (idx.length) return { first: Math.min(...idx), last: Math.max(...idx), count: seg.length };
    }
    const first = clipFirstBoxLine();
    return { first, last: Math.min(raw.length - 1, first + seg.length - 1), count: seg.length };
  }
  S.segLines = [];
  const dur = knownSongDur();
  if (!(dur > 0)) return { first: 0, last: raw.length - 1, count: raw.filter((x) => x.trim()).length };
  const wts = raw.map((l) => l.length + 1), tot = wts.reduce((a, b) => a + b, 0) || 1;
  let cur = 0, first = -1, last = -1, count = 0;
  raw.forEach((l, i) => {
    const a = cur / tot * dur; cur += wts[i];
    const b = cur / tot * dur;
    if (b > S.start && a < S.start + S.len && l.trim()) { if (first < 0) first = i; last = i; count++; }
  });
  return first < 0 ? null : { first, last, count };
}
function highlightSegmentLines() {
  const box = $('lyrics'); if (!box) return null;
  const seg = segmentBoxIndices();
  // line numbers + minimap par segment highlight (box text kabhi nahi badalta)
  const raw = box.value.split('\n');
  const nums = $('lyrnums');
  if (nums) {
    nums.innerHTML = raw.map((_, i) =>
      seg && i >= seg.first && i <= seg.last ? '<span class="seg">' + (i + 1) + '</span>' : String(i + 1)).join('\n');
    nums.scrollTop = box.scrollTop;
  }
  const map = $('lyrmap');
  if (map) [...map.children].forEach((el, i) => el.classList.toggle('seg', !!(seg && i >= seg.first && i <= seg.last)));
  if (seg && window.SyncedLyrics && SyncedLyrics.segmentTextRange && document.activeElement !== box) {
    const r = SyncedLyrics.segmentTextRange(box.value, seg.first, seg.last);
    try { box.setSelectionRange(r.start, r.end); } catch (e) {}
  }
  if (seg && $('lyreditinfo')) $('lyreditinfo').textContent = `${fmt(S.start)} – ${fmt(S.start + S.len)} · ${S.len} s · ${seg.count} lines select`;
  return seg;
}
let rangeLyricsTimer = null, lastRangeApplied = '';
function applyRangeLyrics(reason) {
  // ek hi jagah se: synced segment / plain proportional segment / manual
  if (S.lyricsManual) { rebuild(); scrollLyricsToClip(); highlightSegmentLines(); return true; }
  const ok = trySyncedTiming();
  if (!ok) { rebuild(); scrollLyricsToClip(); }
  highlightSegmentLines();
  if (reason !== 'noschedule') scheduleAuto();
  return ok;
}
function scheduleRangeLyrics(ms) {
  const key = Math.round(S.start * 2) + '|' + Math.round(S.len * 2);
  if (key === lastRangeApplied && !rangeLyricsTimer) return;
  clearTimeout(rangeLyricsTimer);
  rangeLyricsTimer = setTimeout(() => {
    rangeLyricsTimer = null;
    lastRangeApplied = Math.round(S.start * 2) + '|' + Math.round(S.len * 2);
    applyRangeLyrics('range');
  }, ms == null ? 180 : ms);
}
window.__lcvApplyRangeLyrics = applyRangeLyrics;
window.__lcvSegmentBoxIndices = segmentBoxIndices;
function scrollLyricsToClip() {
  const box = $('lyrics');
  if (!box || !box.value.trim()) return;
  const idx = clipFirstBoxLine();
  let lh = 0;
  try { const cs = getComputedStyle(box); lh = parseFloat(cs.lineHeight); if (!isFinite(lh) || lh <= 0) lh = (parseFloat(cs.fontSize) || 14) * 1.5; } catch (e) { lh = 21; }
  box.scrollTop = Math.max(0, idx * lh - 4);
  if ($('lyrnums')) $('lyrnums').scrollTop = box.scrollTop;
}
function updateRanges() {
  // v31: bina mp3 songDur=0 hai — purana clamp len ko 30->5 kar deta tha.
  // v32: bina gaane ke bhi chuna duration exact (30/60/full=synced pura
  // gaana) aur S.start reset NAHI — synced best clip wahi rahega, warna
  // intro se sirf 4 lines aati thi. Video exact len ka, 2x speed nahi.
  if (!S.buf || !(S.songDur > 0)) {
    const kd = knownSongDur();
    // v42: 'custom' = Kahan se/tak ya slider se chuna hissa — len reset nahi hoga
    S.len = S.durMode === 'full' ? Math.max(10, kd || S.len || 30)
      : S.durMode === 'custom' ? Math.max(5, S.len || 30)
      : Math.max(10, +(S.durMode || 30) || 30);
    if (S.durMode === 'full') S.start = 0;
    else if (kd > 0 && window.SyncedLyrics && SyncedLyrics.clampClip) {
      // v76 end clamp: len kaato mat, start peeche — 30s kabhi 29 nahi
      const fit = SyncedLyrics.clampClip(S.start || 0, S.len, kd, S.trendingPart ? 30 : 0);
      S.start = fit.start; S.len = Math.max(5, fit.len);
    } else S.start = Math.max(0, S.start || 0);
    $('start').max = Math.max(100, kd > S.len ? kd - S.len : S.start);
    $('len').max = Math.max(600, kd || 0);
    $('len').value = S.len; $('start').value = S.start;
  } else {
    S.start = +$('start').value; S.len = +$('len').value;
    $('start').max = Math.max(10, Math.ceil(S.songDur));
    $('len').max = Math.max(10, Math.ceil(S.songDur));
    // v76: pehle yaha floor(songDur-start) len ko 30 -> 29 kar deta tha
    // (segment end ke paas ho / audio known duration se chhota ho).
    // Ab start peeche shift hoga, len wahi rahega — hamesha 30s+.
    if (window.SyncedLyrics && SyncedLyrics.clampClip) {
      const fit = SyncedLyrics.clampClip(S.start, S.len, S.songDur, S.trendingPart ? 30 : 0);
      S.start = fit.start; S.len = Math.max(5, fit.len);
    } else if (S.start + S.len > S.songDur) S.start = Math.max(0, S.songDur - S.len);
    $('start').value = S.start; $('len').value = S.len;
  }
  $('startv').textContent = fmt(S.start); $('lenv').textContent = S.len + ' s';
  // v42: Kahan se/tak box hamesha chune hisse se sync (type karte waqt nahi)
  if ($('tstart') && document.activeElement !== $('tstart')) $('tstart').value = fmt(S.start);
  if ($('tend') && document.activeElement !== $('tend')) $('tend').value = fmt(S.start + S.len);
  if ($('lyreditinfo')) $('lyreditinfo').textContent = `${fmt(S.start)} – ${fmt(S.start + S.len)} · ${S.len} s`;
  fillRange($('start')); fillRange($('len'));
  $('wavesel').textContent = `${fmt(S.start)} – ${fmt(S.start + S.len)}`;
  document.querySelectorAll('#durbtns button').forEach((b) => b.classList.toggle('on',
    b.dataset.dur === 'full' ? S.durMode === 'full' : +b.dataset.dur === S.len));
  drawWave();
}
let rbTimer = null;
['start', 'len'].forEach((id) => { $(id).addEventListener('input', () => {
  clearTrendingPart(); // v74 manual hissa = trending duration auto band
  S.pickedStart = true;
  if (!S.buf) { // v42: bina mp3 slider ki value hi sach hai
    if (id === 'start') S.start = +$('start').value;
    else { S.len = +$('len').value; S.durMode = 'custom'; }
  }
  updateRanges(); S.taps = []; clearAsrResult(); autoHash = '';
  scheduleRangeLyrics(220);
}); });
// ---- waveform drag: chuna hua hissa move/resize + auto play loop ----
let waveDrag=null, waveLoopOn=false, waveSeekAt=0;
function waveSync(start,len){
  clearTrendingPart(); // v74 waveform drag = manual hissa
  const minLen=Math.min(10,S.songDur||10);
  len=Math.max(minLen,Math.min(len,S.songDur));
  start=Math.max(0,Math.min(start,S.songDur-len));
  S.start=Math.round(start*2)/2; S.len=Math.max(minLen,Math.round(len));
  if(S.start+S.len>S.songDur) S.start=Math.max(0,Math.floor((S.songDur-S.len)*2)/2);
  $('start').value=S.start; $('len').value=S.len;
  if($('tstart'))$('tstart').value=fmt(S.start);
  if($('tend'))$('tend').value=fmt(S.start+S.len);
  updateRanges(); // sliders se S.start/S.len + wavesel + drawWave
}
function wavePlayLoop(seek){
  if(!aud.src) return;
  S.playing='listen'; applyLang();
  if(seek||aud.currentTime<S.start||aud.currentTime>=S.start+S.len){ try{aud.currentTime=S.start;}catch(e){} }
  aud.play().catch(()=>{});
  if(waveLoopOn) return; waveLoopOn=true;
  let lastDraw=0;
  const chk=(ts)=>{ if(S.playing!=='listen'){waveLoopOn=false;drawWave();return;}
    if(aud.currentTime>=S.start+S.len||aud.currentTime<S.start-0.1){ try{aud.currentTime=S.start;}catch(e){} aud.play().catch(()=>{}); }
    if(ts-lastDraw>90){lastDraw=ts;drawWave();}
    requestAnimationFrame(chk); };
  requestAnimationFrame(chk);
}
function waveTime(e){ const cv=$('wave'),r=cv.getBoundingClientRect(); return Math.max(0,Math.min(S.songDur,(e.clientX-r.left)/Math.max(1,r.width)*S.songDur)); }
(function(){
  const cv=$('wave'); if(!cv) return;
  cv.addEventListener('pointerdown',(e)=>{
    if(!S.buf||!S.songDur) return;
    e.preventDefault(); try{cv.setPointerCapture(e.pointerId);}catch(err){}
    const t=waveTime(e), edge=Math.max(0.6,S.songDur*0.025);
    let mode='new';
    if(Math.abs(t-S.start)<=edge) mode='left';
    else if(Math.abs(t-(S.start+S.len))<=edge) mode='right';
    else if(t>S.start&&t<S.start+S.len) mode='move';
    waveDrag={mode,anchor:t,grab:t-S.start,start0:S.start,len0:S.len,moved:false};
    cv.classList.add('dragging');
    if(mode==='new'){ /* click/drag se naya hissa; chhota click = wahi se purani length */ }
    else wavePlayLoop(true);
  });
  cv.addEventListener('pointermove',(e)=>{
    if(!waveDrag||!S.buf) return; e.preventDefault();
    const t=waveTime(e), d=waveDrag;
    if(Math.abs(t-d.anchor)>0.15) d.moved=true;
    if(d.mode==='move') waveSync(t-d.grab,d.len0);
    else if(d.mode==='left'){ const end=d.start0+d.len0; waveSync(Math.min(t,end-5),end-Math.min(t,end-5)); }
    else if(d.mode==='right') waveSync(d.start0,t-d.start0);
    else if(d.moved) waveSync(Math.min(d.anchor,t),Math.abs(t-d.anchor));
    scheduleRangeLyrics(180); // v81 drag ke saath lyrics segment bhi live badle
    // drag ke saath awaaz bhi naye hisse se, par har move par restart nahi
    const now=Date.now();
    if(now-waveSeekAt>350){ waveSeekAt=now; wavePlayLoop(true); } else wavePlayLoop(false);
  });
  const finish=(e)=>{
    if(!waveDrag) return; const d=waveDrag; waveDrag=null; cv.classList.remove('dragging');
    if(d.mode==='new'&&!d.moved) waveSync(d.anchor,d.len0); // sirf click: hissa wahan move
    S.pickedStart=true; S.taps=[]; clearAsrResult(); autoHash=''; updateRanges();
    wavePlayLoop(true); // chhoda toh wahi hissa automatic loop play
    scheduleRangeLyrics(60);
  };
  cv.addEventListener('pointerup',finish);
  cv.addEventListener('pointercancel',finish);
  cv.addEventListener('keydown',(e)=>{ if(!S.buf)return; const step=e.shiftKey?5:1;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();S.pickedStart=true;waveSync(S.start+(e.key==='ArrowLeft'?-step:step),S.len);wavePlayLoop(true);
      S.taps=[];clearAsrResult();autoHash='';scheduleRangeLyrics(180);} });
})();

$('lyrics').addEventListener('input', () => { S.lyricsManual = $('lyrics').value !== S.lyricsAutoText; lyrOriginal = $('lyrics').value; updateLyrNums(); updateLyrInfo(); S.taps = []; clearAsrResult(); clearTimeout(rbTimer); rbTimer = setTimeout(() => { rebuild(); scheduleAuto(); scheduleMood(); }, 400); });
$('title').addEventListener('input', () => { scheduleMood(); clearTimeout(rbTimer); rbTimer = setTimeout(rebuild, 400); });
if($('songname')) $('songname').addEventListener('input', scheduleMood);
$('res').addEventListener('change', () => { S.presetPicked = true; localStorageSet('lcv_res', $('res').value); markQuality(); rebuild(); });
$('shift').addEventListener('input', () => { S.shift = +$('shift').value; $('shiftv').textContent = S.shift.toFixed(2) + ' s'; fillRange($('shift')); clearTimeout(rbTimer); rbTimer = setTimeout(rebuild, 150); });

$('listen').addEventListener('click', () => {
  if (S.playing === 'listen') return stopAll();
  wavePlayLoop(true);
});
function stopAll() { aud.pause(); S.playing = false; applyLang(); }

// ------------------------------------------------------------------ timing method
document.querySelectorAll('#seg button').forEach((b) => b.addEventListener('click', () => { S.method = b.dataset.m; markMethod(); rebuild(); }));
function markMethod() {
  document.querySelectorAll('#seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === S.method));
  $('tapbox').hidden = S.method !== 'tap'; $('autobox').hidden = S.method !== 'auto'; updateTimeMsg();
}
function updateLyrInfo() {
  const raw = LCVCore.linesOf($('lyrics').value, false), sp = LCVCore.linesOf($('lyrics').value, true), el = $('lyrinfo');
  el.textContent = !raw.length ? '' : (sp.length > raw.length ? T('lyrsplit', raw.length, sp.length) : T('lyrcount', sp.length));
  $('lyrstat').textContent = sp.length ? T('lyrcount', sp.length) : '';
  updateStepStates();
}
function updateTimeMsg() {
  const lines = LCVCore.linesOf($('lyrics').value, true), el = $('timemsg'); el.className = 'hint';
  if (S.method === 'tap') el.textContent = S.taps.length ? T('tapmsg', S.taps.filter((t) => t != null).length, lines.length) : T('tapnone');
  else if (S.method === 'even') el.textContent = T('evenmsg');
  else {
    const model = $('asrmodel').value;
    const slow = /small/i.test(model) && (S.len || 0) > 30;
    const fast = !/small|tiny/i.test(model) && (S.len || 0) > 30;
    el.textContent = S.asrInfo || (!lines.length ? T('autoneedlyr') : (slow ? T('asrslowclip') : (fast ? T('asrbasehint') : T('automsg'))));
  }
}
$('asrmodel').addEventListener('change', updateTimeMsg);

// ------------------------------------------------------------------ tap sync
$('tapstart').addEventListener('click', () => {
  const lines = LCVCore.linesOf($('lyrics').value, true);
  if (!S.buf) { toast(T('needsong')); return; }
  if (!lines.length) { toast(T('needlyr')); return; }
  stopAll(); S.taps = []; renderTapLines(lines); $('tap').classList.add('on'); S.tapLive = true;
  document.body.classList.add('taplock');
  aud.currentTime = S.start; aud.play(); S.playing = 'tap';
  $('tapbtn').focus({ preventScroll: true });
  const chk = () => {
    if (!S.tapLive) return;
    if (aud.currentTime >= S.start + S.len) aud.pause();
    const txt = `${fmt(Math.max(0, Math.min(S.len, aud.currentTime - S.start)))} / ${fmt(S.len)}`;
    if ($('taptime').textContent !== txt) $('taptime').textContent = txt;
    requestAnimationFrame(chk);
  }; chk();
});
function renderTapLines(lines) {
  const box = $('taplines'); box.innerHTML = '';
  lines.forEach((ws, i) => { const d = document.createElement('div'); d.textContent = ws.join(' '); if (i === S.taps.length) d.className = 'cur'; else if (i < S.taps.length) d.className = 'done'; box.appendChild(d); });
  const cur = box.children[S.taps.length]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
  $('tapprog').style.width = (lines.length ? S.taps.length / lines.length * 100 : 0) + '%';
  if (S.taps.length >= lines.length) $('taphint').textContent = T('tapfinished');
  else $('taphint').textContent = S.taps.length ? T('taphint') : T('taptapfirst');
  drawWave();
}
function tapNow() {
  if (!S.tapLive) return; const lines = LCVCore.linesOf($('lyrics').value, true);
  if (S.taps.length >= lines.length) return;
  S.taps.push(Math.max(0, aud.currentTime - S.start - 0.12)); renderTapLines(lines);
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* ignore */ }
}
$('tapbtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tapNow(); });
document.addEventListener('keydown', (e) => {
  if (!S.tapLive || (e.code !== 'Space' && e.code !== 'Enter')) return;
  if (e.target && e.target.closest && e.target.closest('.tap-actions')) return;
  e.preventDefault(); tapNow();
});
$('tapundo').addEventListener('click', () => { S.taps.pop(); renderTapLines(LCVCore.linesOf($('lyrics').value, true)); });
$('tapclose').addEventListener('click', () => { S.tapLive = false; stopAll(); $('tap').classList.remove('on'); document.body.classList.remove('taplock'); updateTimeMsg(); rebuild(); });

// ------------------------------------------------------------------ auto timing (Whisper in the browser, experimental)
let asrDevice = '', asrGpuBroken = false, asrTimer = null, asrStarted = 0, asrModelTag = '', asrTargetModel = '';
let asrBusy = false, asrGpuName = '', asrCancel = false, asrGpuTimer = null;
let asrWorker = null, asrPending = null, asrRunId = 0;

// A timing result is only valid for the lyrics and clip it was detected from. Clear the old
// "Done" message when either changes, so an Even/Tap export cannot silently reuse stale timing.
// syncedTiming declared upar (knownSongDur use karta hai)
// v27 background lyrics-match: onset envelope of the actual mp3 (cached),
// used to offset-correct synced LRC timing invisibly. No UI.
let onsetCache = { key: '', env: null, hop: 0.05 };
function songOnsetEnv() {
  if (!S.buf) return null;
  const key = syncTrackKey() + '|' + S.fileName + '|' + S.songDur + '|' + (S.buf ? S.buf.length : 0);
  if (onsetCache.key === key && onsetCache.env) return onsetCache;
  try {
    const ch = S.buf.getChannelData(0), sr = S.buf.sampleRate, hopS = 0.05;
    const hop = Math.max(1, Math.round(sr * hopS)), n = Math.ceil(ch.length / hop);
    const env = new Float32Array(n); let prev = 0, mx = 0;
    for (let i = 0; i < n; i++) {
      let s = 0; const a = i * hop, b = Math.min(ch.length, a + hop);
      for (let j = a; j < b; j += 4) s += ch[j] * ch[j];
      const rms = Math.sqrt(s / Math.max(1, (b - a) / 4));
      env[i] = Math.max(0, rms - prev); prev = rms; if (env[i] > mx) mx = env[i];
    }
    if (mx > 0) for (let i = 0; i < n; i++) env[i] /= mx;
    onsetCache = { key, env, hop: hopS };
    return onsetCache;
  } catch (e) { return null; }
}
let syncedRefineToken = 0;
// v54 exact sequence: onset-refine turant (synchronous) karo taaki pehle
// Play/export se hi har word asal audio onset par type ho — background
// refine aane tak sequence off rehta tha. Clip PCM mono ~16kHz bana kar
// seedha refineWordTimings chalao; fail ho toh background wala fallback.
function refineSyncedNow(words) {
  if (!S.buf || !window.LCVCore || !words || !words.length) return null;
  try {
    const sr = S.buf.sampleRate, step = Math.max(1, Math.round(sr / 16000));
    const a = Math.max(0, Math.floor(S.start * sr));
    const b = Math.min(S.buf.length, Math.ceil((S.start + S.len) * sr));
    if (b - a < sr * 0.5) return null;
    const nch = Math.min(2, S.buf.numberOfChannels);
    const chans = []; for (let c = 0; c < nch; c++) chans.push(S.buf.getChannelData(c));
    const n = Math.floor((b - a) / step), pcm = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = 0; const j = a + i * step; for (let c = 0; c < nch; c++) v += chans[c][j]; pcm[i] = v / nch; }
    return LCVCore.refineWordTimings(pcm, sr / step, words, { maxShift: 0.22 });
  } catch (e) { return null; }
}
function refineSyncedInBackground(words) {
  // Onset-snap synced word starts against the real audio, then rebuild.
  if (!S.buf || !window.LCVCore) return;
  const token = ++syncedRefineToken;
  const key = S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim();
  const sr = 16000;
  const ctx = new OfflineAudioContext(1, Math.ceil(S.len * sr), sr), src = ctx.createBufferSource();
  src.buffer = S.buf; src.connect(ctx.destination); src.start(0, S.start, S.len);
  ctx.startRendering().then((buf) => {
    if (token !== syncedRefineToken) return;
    if (key !== S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim()) return;
    const refined = LCVCore.refineWordTimings(buf.getChannelData(0), sr, words, { maxShift: 0.18 });
    S.asrRel = refined; rebuild();
  }).catch(() => {});
}
function trySyncedTiming() {
  if (S.lyricsManual) return false; // v81 manual lyrics auto se overwrite nahi
  if (!syncedTiming || !window.SyncedLyrics) return false;
  const tr = romanOn() && window.RomanLyrics ? (x) => RomanLyrics.toRoman(x) : null;
  // v29: synced LRCLIB lyrics are the source of truth. If the box holds
  // something else (old Whisper hallucination / wrong song), restore the
  // box from the synced lines instead of falling through to Whisper.
  const box = $('lyrics').value.trim();
  if (!box || (SyncedLyrics.overlapRatio(syncedTiming.lines, box, tr) < 0.45 && SyncedLyrics.overlapRatio(syncedTiming.lines, box) < 0.45)) {
    const plain = syncedTiming.lines.map((l) => l.text).join('\n');
    lyrOriginal = plain;
    $('lyrics').value = tr ? tr(plain) : plain;
    S.lyricsAutoText = $('lyrics').value; S.lyricsManual = false;
    updateLyrNums(); updateLyrInfo();
  }
  // v27: auto offset-correct LRC stamps against this mp3's onsets
  let lines = syncedTiming.lines;
  syncedOffset = 0;
  const oe = songOnsetEnv();
  if (oe && window.LCVMusicSync) {
    // v94 wide estimate: dusri release ka intro fark 11s tak ja sakta hai,
    // purana +-2.5s search use pakad hi nahi sakta tha. Confident ho tabhi.
    const est = LCVMusicSync.estimateOffsetWide(lines, oe.env, oe.hop);
    S.syncAutoEvidence = est.evidence;
    if (est.offset) { syncedOffset = est.offset; lines = shiftedSyncedLines(); }
  } else if (oe && SyncedLyrics.estimateOffset) {
    const off = SyncedLyrics.estimateOffset(lines, oe.env, oe.hop);
    if (off) { syncedOffset = off; lines = shiftedSyncedLines(); }
  }
  // v74: trending mode me hook block ki asal lambai hi duration hai —
  // offset pakka hone ke baad segment lagao, bestClip use hilayega nahi
  // (pickedStart true ho jata hai).
  if (S.trendingPart) applyTrendingSegment();
  // v32: clip synced lines ke hisaab se sahi select karo. Bina mp3 hamesha
  // best window (intro wala 4-line mismatch khatm); mp3 ke saath sirf tab
  // jab chune hisse me lyrics lagbhag hai hi nahi (<2 lines).
  let built = SyncedLyrics.buildSyncedWords(lines, S.start, S.len, tr);
  if (S.durMode !== 'full' && !S.pickedStart && SyncedLyrics.bestClipStart && (!S.buf || built.usedLines < 2)) { // v40: user ka chuna hissa kabhi auto-move nahi
    const bs = SyncedLyrics.bestClipStart(lines, S.len, knownSongDur());
    if (Math.abs(bs - S.start) > 0.05) {
      const alt = SyncedLyrics.buildSyncedWords(lines, bs, S.len, tr);
      if (!S.buf ? alt.usedLines >= built.usedLines : alt.usedLines > built.usedLines) {
        S.start = bs; built = alt;
        if ($('start')) $('start').value = S.start;
        updateRanges();
      }
    }
  }
  // v52: user ne hissa chuna hai toh 1 synced line bhi wahi hisse ki hai —
  // reject karke even/proportion fallback first lines par le jata tha.
  const sparseOk = S.pickedStart && built.usedLines >= 1 && built.words.length >= 2;
  if (!sparseOk && (built.usedLines < 2 || built.words.length < 4)) return false;
  // v54: pehle turant onset-refine (audio ke asal pal), phir rebuild
  const refinedNow = refineSyncedNow(built.words);
  S.asrRel = refinedNow || built.words; S.asrClipStart = S.start; S.asrClipLen = S.len; S.asrInfo = T('syncedok', built.usedLines);
  S.method = 'auto'; markMethod();
  const bar = $('asrbar'), msg = $('asrmsg');
  if (bar) bar.style.width = '100%';
  if (msg) { msg.className = 'hint ok'; msg.textContent = S.asrInfo; }
  updateTimeMsg(); rebuild(); scrollLyricsToClip(); highlightSegmentLines();
  if (!refinedNow) refineSyncedInBackground(built.words); // fallback only
  return true;
}
// v109 independent ASR: saved Groq/Gemini key ho toh clip ka audio
// usi provider ko jaakar dusra transcription evidence laata hai.
// Key nahi/OpenRouter-only = honest blocked. Keys read-only, delete kabhi nahi.
let independentAsrAttemptKey = '';
async function scheduleIndependentAsr() {
  try {
    if (!window.LCVIndependentAsr || !S.buf || document.hidden) return;
    const words = S.judgeWords || [];
    if (!words.length || !$('lyrics').value.trim()) return;
    // v111: judgeWords badle (even->synced segment) toh purana attempt
    // lock nahi karega — fingerprint attempt key me hai. Pehle stale
    // even-words par 0% match lock ho jaata tha (Tum Hi Ho clip).
    const wfp = words.length + ':' + (words[0] && words[0].w || '') + ':' +
      (words[words.length - 1] && words[words.length - 1].w || '') + ':' +
      (S.judgeTimingMethod || '');
    const clipKey = [S.fileName || S.songTitle || '', S.start, S.len,
      $('lyrics').value.trim().length, wfp].join('|');
    if (independentAsrAttemptKey === clipKey) return;
    const entries = (typeof loadApiKeys === 'function') ? loadApiKeys() : [];
    const st = LCVIndependentAsr.status(entries);
    S.independentAsrStatus = st.text;
    if (!st.ready) { independentAsrAttemptKey = clipKey; updateSyncDiag(); return; }
    if (S.len > 120) {
      S.independentAsrStatus = '🎙️ Independent ASR: clip 120s se lamba hai — chhota hissa chuno, fake evidence nahi';
      independentAsrAttemptKey = clipKey; updateSyncDiag(); return;
    }
    independentAsrAttemptKey = clipKey;
    S.independentAsrStatus = '🎙️ Independent ASR: ' + st.preferred + ' provider se clip check ho raha hai…';
    updateSyncDiag();
    const sr = 16000;
    const ctx = new OfflineAudioContext(1, Math.ceil(S.len * sr), sr), src = ctx.createBufferSource();
    src.buffer = S.buf; src.connect(ctx.destination); src.start(0, S.start, S.len);
    const pcm = (await ctx.startRendering()).getChannelData(0);
    // v112 language hint lyrics se (sirf code/name provider ko,
    // lyric text kabhi nahi — independence safe). Manual asrlang
    // chuna ho toh wahi jeetega, hint sirf khaali par lagega.
    const manualLang = ($('asrlang') && $('asrlang').value) || '';
    const langHint = (!manualLang && window.LCVMusicSync && LCVMusicSync.asrLanguageHint)
      ? LCVMusicSync.asrLanguageHint($('lyrics').value) : null;
    const result = await LCVIndependentAsr.transcribe({ entries, pcm, sampleRate: sr,
      language: manualLang || (langHint && langHint.code) || '',
      languageName: langHint ? langHint.name : '' });
    // clip/lyrics beech me badal gaye toh purana evidence naye par nahi
    const nowWords = S.judgeWords || [];
    const nowFp = nowWords.length + ':' + (nowWords[0] && nowWords[0].w || '') + ':' +
      (nowWords[nowWords.length - 1] && nowWords[nowWords.length - 1].w || '') + ':' +
      (S.judgeTimingMethod || '');
    const nowKey = [S.fileName || S.songTitle || '', S.start, S.len,
      $('lyrics').value.trim().length, nowFp].join('|');
    if (nowKey !== clipKey) { independentAsrAttemptKey = ''; scheduleIndependentAsr(); return; }
    if (!result.ok) {
      S.independentAsrStatus = '🎙️ Independent ASR: ' + (result.reason || result.status);
      updateSyncDiag(); return;
    }
    const ev = LCVIndependentAsr.buildIndependentEvidence({
      lyricWords: words, result, clipLen: S.len, clipStart: S.start, musicSync: window.LCVMusicSync });
    if (!ev) { S.independentAsrStatus = '🎙️ Independent ASR: ' + result.label + ' se ' + (result.words||[]).length + ' words mile par lyrics tokens se match evidence nahi bana (script/clip check karo)'; updateSyncDiag(); return; }
    // local approximate alignment rakho; independent timed words hon toh unka anchor alignment
    if (S.asrEvidence && S.asrEvidence.forcedAlignment && !result.timedWords)
      ev.forcedAlignment = S.asrEvidence.forcedAlignment;
    S.asrEvidence = ev; S.asrEvidenceClip = S.start + '|' + S.len;
    const dg = ev.asr.diagnostics || {};
    // v113 signed offset sirf measurement hai (auto-shift nahi):
    // positive = lyrics pehle/early, negative = lyrics late.
    const fa = ev.forcedAlignment || {};
    const offsetText = (fa.signedMedianOffsetSec != null && fa.anchors)
      ? (fa.offsetDirection === 'insufficient-anchors'
          ? ' · timing offset ke liye anchors kam (' + fa.anchors + ', kam se kam 5 chahiye)'
          : ' · timing offset ' + (fa.signedMedianOffsetSec > 0 ? '+' : '') +
            fa.signedMedianOffsetSec.toFixed(2) + 's (' +
            (fa.offsetDirection === 'lyrics-early' ? 'lyrics pehle/early aa rahe'
              : fa.offsetDirection === 'lyrics-late' ? 'lyrics baad me/late aa rahe'
              : 'lagbhag sync me') +
            ', anchors ' + fa.anchors +
            (fa.within035Pct != null ? ', 0.35s ke andar ' + fa.within035Pct + '%' : '') +
            ', sirf measurement)')
      : '';
    S.independentAsrStatus = '🎙️ Independent ASR: ' + result.label + ' match ' +
      Math.round(ev.asr.matchRatio * 100) + '% · heard ' + (dg.heardCanon != null ? dg.heardCanon : ev.asr.heardWords) +
      '/' + (dg.heardRaw != null ? dg.heardRaw : '?') + ' words (' + (dg.heardScript || '?') + ')' +
      (dg.heardSample ? ' sample: "' + dg.heardSample + '"' : '') +
      (dg.reason ? ' · ' + dg.reason : '') +
      ((result.languageHint && result.languageHint.name) ? ' · language hint ' + result.languageHint.name : '') +
      offsetText +
      (ev.forcedAlignment && ev.forcedAlignment.performed
        ? ' (asal provider run; Groq word-timestamp alignment coverage ' +
          Math.round(ev.forcedAlignment.coverage * 100) + '%)'
        : ' (asal provider run; word-timestamp alignment threshold pura nahi)');
    S.judgeAutoSig = null; updateSyncDiag();
    if (typeof scheduleAutoJudge === 'function') scheduleAutoJudge();
  } catch (e) {
    S.independentAsrStatus = '🎙️ Independent ASR: provider check fail — fake evidence nahi';
    try { updateSyncDiag(); } catch (e2) {}
  }
}
function clearAsrResult() {
  S.asrRel = null; S.asrClipStart = null; S.asrClipLen = null; S.asrInfo = ''; S.asrEvidence = null; S.asrEvidenceClip = ''; S.independentAsrStatus = '';
  if (asrBusy) return;
  const m = $('asrmsg'); if (m) { m.className = 'hint'; m.textContent = ''; }
}

// A software WebGPU adapter (SwiftShader/WARP) is slower than plain WASM, so skip it.
async function pickAsrDevice() {
  if (!navigator.gpu || asrGpuBroken) return 'wasm';
  try {
    const ad = await navigator.gpu.requestAdapter();
    if (!ad) return 'wasm';
    const i = ad.info || {};
    const txt = [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ').toLowerCase();
    asrGpuName = String(i.description || i.device || i.vendor || '').trim();
    if (ad.isFallbackAdapter || /swiftshader|software|basic render|llvmpipe|warp/.test(txt)) return 'wasm';
    return 'webgpu';
  } catch (e) { return 'wasm'; }
}

function asrStopTimer() { clearInterval(asrTimer); asrTimer = null; clearTimeout(asrGpuTimer); asrGpuTimer = null; }
function asrGpuWatchStart(perWindow) {
  clearTimeout(asrGpuTimer); asrGpuTimer = null;
  if (asrDevice !== 'webgpu') return;
  // A GPU that needs more than a minute for one 15 s window is slower than WASM here.
  // The total budget only covers the gap before the first window message arrives.
  const secs = perWindow ? 60 : Math.max(90, Math.min(240, Math.ceil((S.len || 60) * 1.5)));
  asrGpuTimer = setTimeout(() => {
    asrGpuTimer = null;
    if (!asrBusy || asrCancel || asrDevice !== 'webgpu' || !asrPending) return;
    const p = asrPending; asrPending = null;
    killAsrWorker(); asrStopTimer();
    p.reject(Object.assign(new Error('gpu-slow'), { gpuSlow: true }));
  }, secs * 1000);
}
function asrTimerStart(model) {
  asrModelTag = /tiny/i.test(model) ? 'tiny' : /small/i.test(model) ? 'small' : 'base';
  asrStarted = performance.now();
  asrStopTimer();
  asrTimer = setInterval(() => {
    const s = Math.floor((performance.now() - asrStarted) / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    const dev = asrDevice === 'webgpu' ? ('GPU' + (asrGpuName ? ' ? ' + asrGpuName.slice(0, 24) : '')) : 'CPU';
    const el = $('asrmsg');
    el.textContent = `${T('asrrun')} ${mm}:${ss} ? ${asrModelTag} ? ${dev}`;
    if (s >= 180 && asrDevice !== 'webgpu') el.textContent += ' ? ' + T('asrslow');
  }, 1000);
}

function asrWorkerMessage(e) {
  const d = e.data || {};
  if (d.type === 'progress') {
    $('asrbar').style.width = (2 + Math.max(0, Math.min(1, d.p)) * 56).toFixed(1) + '%';
    return;
  }
  if (d.type === 'load') {
    asrDevice = d.device;
    $('asrmsg').textContent = T('asrload');
    $('asrbar').style.width = '10%';
    return;
  }
  if (d.type === 'model') {
    if (d.model) { asrTargetModel = d.model; const sel = $('asrmodel'); if (sel) sel.value = d.model; }
    if (d.device) asrDevice = d.device;
    $('asrmsg').textContent = T('asrload') + ' (' + String(d.model || '').split('/').pop() + ' · ' + (d.device === 'webgpu' ? 'GPU' : 'CPU') + ')';
    return;
  }
  if (d.type === 'device') {
    asrDevice = d.device;
    if (d.fellBack) asrGpuBroken = true;
    return;
  }
  if (d.type === 'run') {
    asrDevice = d.device;
    $('asrmsg').textContent = T('asrrun');
    $('asrbar').style.width = '65%';
    // Keep counting across a GPU->CPU fallback instead of restarting at 00:00.
    if (!asrTimer) asrTimerStart(asrTargetModel);
    asrGpuWatchStart();
    return;
  }
  if (d.type === 'window') {
    if (d.device) asrDevice = d.device;
    const total = Math.max(1, +d.total || 1), idx = Math.max(0, +d.index || 0);
    $('asrbar').style.width = (62 + 33 * ((idx + 0.5) / total)).toFixed(1) + '%';
    if (!asrTimer) asrTimerStart(asrTargetModel);
    asrGpuWatchStart(true);
    return;
  }
  const p = asrPending;
  if (!p || d.id !== p.id) return;
  asrPending = null;
  asrStopTimer();
  if (d.type === 'done') p.resolve(d.out);
  else if (d.type === 'error') p.reject(new Error(d.message || 'asr'));
}

function killAsrWorker() {
  if (asrWorker) { asrWorker.terminate(); asrWorker = null; }
}
function runAsr(payload) {
  return new Promise((resolve, reject) => {
    const id = ++asrRunId;
    asrPending = { id, resolve, reject };
    if (!asrWorker) {
      asrWorker = new Worker('asr-worker.js?v=18', { type: 'module' });
      asrWorker.onmessage = asrWorkerMessage;
      asrWorker.onerror = (e) => {
        const p = asrPending; asrPending = null;
        killAsrWorker(); asrStopTimer();
        if (p) p.reject(new Error((e && e.message) || 'worker'));
      };
    }
    asrWorker.postMessage(Object.assign({ type: 'run', id, sr: 16000 }, payload));
  });
}
function cancelAsr() {
  asrCancel = true;
  const p = asrPending; asrPending = null;
  killAsrWorker(); asrStopTimer();
  $('asrbar').style.width = '0';
  const m = $('asrmsg'); m.className = 'hint'; m.textContent = T('aborted');
  if (p) p.reject(Object.assign(new Error('canceled'), { canceled: true }));
}

$('asrgo').addEventListener('click', async () => {
  if (asrBusy) { cancelAsr(); $('asrgo').disabled = true; return; }
  if (!S.buf) { toast(T('needsong')); return; }
  // Synced LRCLIB timestamps first: instant, exact, no model download.
  if (trySyncedTiming()) return;
  // v29: no lyrics yet -> online (LRCLIB synced/plain) FIRST and wait for
  // it. Whisper must never invent lyrics when real lyrics exist online
  // (Kalyani hallucination: repeated "I'm a real up in the air").
  if (!$('lyrics').value.trim()) {
    const hint = ($('songname').value || $('title').value || cleanSongTitle((S.fileName || '').replace(/\.[^.]+$/, ''))).trim();
    if (hint && hint !== 'song') {
      const m0 = $('asrmsg'); m0.className = 'hint'; m0.textContent = '🎵 Sahi lyrics online dhoondh raha hu…';
      try {
        const gen0 = songGen;
        const got = await fetchLyricsSmart(hint);
        if (!isCurrentSong(gen0)) return; // v94 beech me gaana badla toh purane lyrics nahi
        if (got) { setLyrics(got.plain, got.title, got.synced, got.duration,
          { track: got.track, artist: got.artist, source: got.source,
            selected: { trackName: hint, artistName: S.songArtist || '', duration: S.songDur || 0 } });
          if (trySyncedTiming()) return; }
      } catch (e) {}
    }
  }
  if (trySyncedTiming()) return;
  // Still no lyrics anywhere? Whisper transcribes as last resort.
  const msg = $('asrmsg'), bar = $('asrbar'); msg.className = 'hint'; bar.style.width = '2%';
  asrBusy = true; asrCancel = false; setLabel('asrgo', T('cancel'));
  const clipKey = S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim(); // v26 stale-timing guard
  try {
    const model = $('asrmodel').value;
    asrTargetModel = model;
    const pref = $('asrdev').value;
    if (pref === 'webgpu') asrGpuBroken = false;
    let device = pref === 'wasm' ? 'wasm' : (pref === 'webgpu' ? 'webgpu' : await pickAsrDevice());
    if (asrCancel) { bar.style.width = '0'; msg.className = 'hint'; msg.textContent = T('aborted'); return; }

    // Whisper needs context around the cut, but never pad across a 30 s chunk boundary (that would
    // make Transformers.js run a second full encoder pass for a few extra milliseconds of audio).
    const sr = 16000;
    const win = LCVCore.asrWindow(S.start, S.len, S.buf.duration);
    const pStart = win.start, pLen = win.len;
    const ctx = new OfflineAudioContext(1, Math.ceil(pLen * sr), sr), src = ctx.createBufferSource();
    src.buffer = S.buf; src.connect(ctx.destination); src.start(0, pStart, pLen);
    const pcm = (await ctx.startRendering()).getChannelData(0);
    if (asrCancel) { bar.style.width = '0'; msg.className = 'hint'; msg.textContent = T('aborted'); return; }

    const chain = window.WhisperChain ? WhisperChain.buildAttempts(model, device)
      : [{ model, device, alt: false }, { model: 'Xenova/whisper-tiny', device: 'wasm', alt: false }];
    const pcmN = window.WhisperChain ? WhisperChain.normalizePcm(pcm) : pcm;
    let words = [], lastErr = null;
    for (let ai = 0; ai < chain.length; ai++) {
      const at = chain[ai];
      if (asrCancel) break;
      asrDevice = at.device; asrTargetModel = at.model;
      if ($('asrmodel')) $('asrmodel').value = at.model;
      if ($('asrdev')) $('asrdev').value = at.device;
      msg.className = 'hint';
      msg.textContent = (ai === 0 ? '⏳ Whisper try kar raha hai: ' : '↻ Words nahi mile, fallback try: ') +
        (window.WhisperChain ? WhisperChain.label(at) : at.model) + ' (' + (ai + 1) + '/' + chain.length + ')';
      bar.style.width = (5 + ai * 8) + '%';
      const opts = at.alt
        ? { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5, task: 'transcribe' }
        : { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5, task: 'transcribe' };
      const lg = $('asrlang').value; if (lg) opts.language = lg;
      try {
        const out = await runAsr({ model: at.model, device: at.device, pcm: pcmN, opts, alt: at.alt });
        words = [];
        (out.chunks || []).forEach((c) => {
          const w = String(c.text || '').trim(); if (!w) return;
          let st = Number(c.timestamp && c.timestamp[0]), en = Number(c.timestamp && c.timestamp[1]);
          if (!isFinite(st)) st = 0;
          if (!isFinite(en) || en < st) en = st + 0.3;
          words.push({ w, start: Math.max(0, st), end: Math.max(en, st + 0.05) });
        });
        if (window.WhisperChain) words = WhisperChain.cleanWords(words);
        if (words.length && window.WhisperChain && WhisperChain.isHallucination(words)) { lastErr = new Error('hallucination loop'); words = []; continue; }
        if (words.length) { msg.textContent = '✅ Whisper words mile: ' + words.length + ' (' + (window.WhisperChain ? WhisperChain.label(at) : at.model) + ')'; break; }
        lastErr = new Error('no words');
      } catch (err) {
        if (asrCancel || (err && err.canceled)) throw err;
        lastErr = err; words = [];
        if (at.device === 'webgpu') asrGpuBroken = true;
        killAsrWorker(); asrStopTimer();
      }
    }
    if (asrCancel) { bar.style.width = '0'; msg.className = 'hint'; msg.textContent = T('aborted'); return; }
    if (!words.length) {
      const lyr0 = $('lyrics').value.trim();
      if (lyr0 && clipKey === S.fileName + '|' + S.start + '|' + S.len + '|' + lyr0) {
        // Never dead-end: synced timing already tried first; now even timing so video still works.
        const lines0 = LCVCore.linesOf(lyr0, true);
        S.asrRel = evenClipWords(lines0); S.asrClipStart = S.start; S.asrClipLen = S.len;
        S.asrInfo = '⚠️ Whisper se words nahi mile (tiny/CPU fallback bhi try kiya) — barabar timing laga diya, video banega. Tap se aur sahi kar sakte ho.';
        S.method = 'auto'; markMethod();
        bar.style.width = '100%'; msg.className = 'hint ok'; msg.textContent = S.asrInfo;
        updateTimeMsg(); rebuild(); return;
      }
      throw lastErr || new Error('no words');
    }

    const lyr = $('lyrics').value.trim();
    let rel;
    if (lyr) {
      // Whisper = timing only. Lyrics text always stays exactly as in box.
      const al = LCVCore.alignLyrics(lyr, words, { split: true, fuzzy: true });
      // v40 ROOT CAUSE: ratio pehle pure gaane ke lyric words se tha —
      // 30s clip me max ~50 match / 400 total = hamesha <0.3, isliye har
      // baar even timing se lyrics STARTING se aa jate the. Ratio ab
      // sune hue (clip ke) words se hai, aur sirf heard region rakho.
      const heard = Math.max(1, words.length);
      const trimmed = LCVCore.clipAlignedWords ? LCVCore.clipAlignedWords(al.words) : al.words;
      if (al.matched < 4 || al.matched / heard < 0.3 || trimmed.length < 4) {
        rel = evenClipWords(LCVCore.linesOf(lyr, true));
        S.asrInfo = '⚠️ Whisper match kam tha — chune hue hisse ke lyrics par barabar timing laga diya.';
      } else { rel = trimmed; S.asrInfo = T('asrok', al.matched, heard); }
    } else { rel = words; S.asrInfo = T('asrdone', words.length); }
    if (LCVCore.redistributeInactive) rel = LCVCore.redistributeInactive(pcm, sr, rel); // v27 VAD gate
    rel = LCVCore.refineWordTimings(pcm, sr, rel, { maxShift: 0.16 });
    const shift = pStart - S.start, inRange = [];
    for (const w of rel) {
      const s = w.start + shift, e = w.end + shift;
      if (e <= -0.05 || s >= S.len + 0.05) continue;
      const cs = Math.min(Math.max(0, s), S.len), ce = Math.min(Math.max(cs + 0.05, e), S.len);
      if (ce - cs < 0.03) continue;
      inRange.push({ w: w.w, start: LCVCore.round2(cs), end: LCVCore.round2(ce), line: w.line, anchored: !!w.anchored, timingMethod: w.timingMethod || (lyr ? 'interpolated-estimate' : 'asr-timestamp') });
    }
    if (!inRange.length) throw new Error('no words in range');
    if (asrCancel) { bar.style.width = '0'; msg.className = 'hint'; msg.textContent = T('aborted'); return; }
    if (!lyr && window.WhisperChain && WhisperChain.isHallucination(inRange)) {
      const m2 = $('asrmsg'); m2.className = 'hint err';
      m2.textContent = '⚠️ Whisper galat repeat kar raha tha, lyrics nahi likhe. Song name daal ke Auto lyrics dabao ya paste karo.';
      return;
    }
    if (!lyr) {
      // Last resort only (no online lyrics found): group heard words.
      let lineNo = 0, inLine = 0, prevEnd = -10;
      const lineTexts = [];
      for (const w of inRange) {
        if (inLine && (inLine >= 7 || w.start - prevEnd > 0.8)) { lineNo++; inLine = 0; }
        w.line = lineNo; inLine++; prevEnd = w.end;
        (lineTexts[lineNo] = lineTexts[lineNo] || []).push(w.w);
      }
      const heard = lineTexts.map((ws) => ws.join(' ')).join('\n');
      lyrOriginal = heard;
      $('lyrics').value = romanOn() && window.RomanLyrics ? RomanLyrics.toRoman(heard) : heard;
      S.lyricsAutoText = $('lyrics').value; S.lyricsManual = false;
      updateLyrNums(); updateLyrInfo();
      autoHash = S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim();
    }
    if (clipKey !== S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim()) {
      // clip badal gaya (30->60 etc): purani timing naye hisse par mat lagao
      autoHash = ''; scheduleAuto(); return;
    }
    S.asrRel = inRange; S.asrClipStart = S.start; S.asrClipLen = S.len;
    // v108: Whisper asal evidence Judge tak — approximate alignment label ke saath, fake VERIFIED nahi
    try { S.asrEvidence = (window.LCVMusicSync && LCVMusicSync.buildAsrEvidence)
      ? LCVMusicSync.buildAsrEvidence({ lyricWords: inRange,
          asrWords: words.map((w) => ({ w: w.w, start: w.start + shift, end: w.end + shift })),
          lyricsFromAsr: !lyr, model: asrTargetModel || model }) : null;
      S.asrEvidenceClip = S.start + '|' + S.len; } catch (e) { S.asrEvidence = null; }
    S.method = 'auto'; markMethod();
    asrStopTimer();
    bar.style.width = '100%'; msg.className = 'hint ok'; msg.textContent = S.asrInfo; updateTimeMsg(); rebuild();
  } catch (err) {
    asrStopTimer();
    if (asrCancel || (err && err.canceled)) {
      bar.style.width = '0'; msg.className = 'hint'; msg.textContent = T('aborted');
    } else {
      console.error(err); bar.style.width = '0'; msg.className = 'hint err'; msg.textContent = T('asrfail') + (err && err.message ? ' [' + String(err.message).slice(0, 140) + ']' : '');
      killAsrWorker();
    }
  } finally {
    asrStopTimer();
    asrPending = null; asrBusy = false; asrCancel = false; $('asrgo').disabled = false;
    setLabel('asrgo', T('asrgo'));
  }
});




// ---- duration selector: 30s / 60s (best-energy section) / full song ----
function bestStartFor(len) {
  if (!S.peaks || !S.peaks.length || len >= S.songDur) return 0;
  const per = S.songDur / S.peaks.length, win = Math.max(1, Math.round(len / per));
  let best = 0, bestSum = -1, sum = 0;
  for (let i = 0; i < S.peaks.length; i++) {
    sum += S.peaks[i]; if (i >= win) sum -= S.peaks[i - win];
    if (i >= win - 1 && sum > bestSum) { bestSum = sum; best = i - win + 1; }
  }
  return Math.min(Math.round(best * per * 2) / 2, Math.max(0, S.songDur - len));
}
function setDuration(mode) {
  clearTrendingPart(); // v74 user/director ne duration bola toh wahi, trending auto nahi
  S.durMode = String(mode); // v26: gaana load hone se pehle chuna 60s bhi yaad rahega
  document.querySelectorAll('#durbtns button').forEach((b) => b.classList.toggle('on', b.dataset.dur === String(mode)));
  if (!S.buf) { const kd = knownSongDur(); S.len = mode === 'full' ? Math.max(10, kd || S.len || 30) : +mode; if (mode === 'full') S.start = 0; else if (!S.pickedStart && syncedTiming && window.SyncedLyrics) S.start = SyncedLyrics.bestClipStart(syncedTiming.lines, S.len, kd); else if (S.pickedStart && kd > S.len) S.start = Math.max(0, Math.min(S.start, kd - S.len)); $('len').value = S.len; $('start').value = S.start; S.taps = []; clearAsrResult(); autoHash = ''; updateRanges(); applyRangeLyrics('duration'); return; }
  const len = mode === 'full' ? S.songDur : +mode; // v76 floor hata diya, clamp updateRanges karega
  S.len = Math.max(10, len);
  // v40: user ne hissa chuna hai toh 30/60 badalne par wahi start rahega
  S.start = mode === 'full' ? 0 : S.pickedStart ? Math.max(0, Math.min(S.start, Math.max(0, S.songDur - S.len))) : bestStartFor(S.len);
  $('len').value = S.len; $('start').value = S.start;
  document.querySelectorAll('#durbtns button').forEach((b) => b.classList.toggle('on', b.dataset.dur === String(mode)));
  S.taps = []; clearAsrResult(); autoHash = '';
  updateRanges(); applyRangeLyrics('duration');
}
document.querySelectorAll('#durbtns button').forEach((b) => b.addEventListener('click', () => setDuration(b.dataset.dur)));


// ---- start/end time selection (kahan se kahan tak) ----
function applyTimeRange() {
  const msg = $('tmsg');
  // v42: bina mp3 bhi hissa chuno — search-select ke baad gaane ki duration
  // lyrics/synced se pata hai, 'Pehle gaana chuno' error nahi aayega.
  const dur = S.buf && S.songDur > 0 ? S.songDur : knownSongDur();
  const a = parseTime($('tstart').value), b = parseTime($('tend').value);
  if (a == null || b == null || b - a < 5 || a < 0 || (dur > 0 && b > dur + 0.5)) {
    msg.className = 'hint err'; msg.textContent = T('tbad'); return;
  }
  clearTrendingPart(); // v74 kahan-se-kahan-tak manual = trending auto band
  S.pickedStart = true; S.durMode = 'custom';
  S.start = Math.round(a * 2) / 2;
  S.len = Math.round(((dur > 0 ? Math.min(b, dur) : b) - a) * 2) / 2;
  $('start').value = S.start; $('len').value = S.len;
  S.taps = []; clearAsrResult(); autoHash = '';
  msg.className = 'hint ok'; msg.textContent = T('tok', fmt(S.start), fmt(S.start + S.len));
  updateRanges();
  applyRangeLyrics('timerange'); // lyrics wahi hisse se, starting se nahi
}
$('tapply').addEventListener('click', () => applyTimeRange());

// ---- Step 2: Auto Generate lyrics (any language -> Roman) / Paste yourself ----
let lyrOriginal = '', lyrAutoBusy = false;
function romanOn() { const c = $('romanize'); return !c || c.checked; }
// v103: last selected gaana EXACTLY yaad rahega, par open par gaana
// apne aap change/load NAHI hoga (v102 recent auto-load hata diya).
// Restore sirf naam/lyrics/clip/look hai; audio sirf Play/select par.
const SESSION_KEY = 'lcv_last_session_v103';
let sessionRestoring = false, sessionSaveTimer = null;
function saveLastSession() {
  if (sessionRestoring || !S.songTitle) return;
  clearTimeout(sessionSaveTimer);
  sessionSaveTimer = setTimeout(() => {
    try {
      const lyr = $('lyrics') ? $('lyrics').value : '';
      if (!S.songTitle || !lyr.trim()) return;
      localStorageSet(SESSION_KEY, JSON.stringify({
        trackName: S.songTitle, artistName: S.songArtist || '',
        ytId: (typeof ytLastId !== 'undefined' && ytLastId) || '',
        lyrics: lyr.slice(0, 12000), syncedText: String(S.lastSyncedText || '').slice(0, 16000),
        duration: S.songDur || lyricsSongDur || 0, start: S.start, len: S.len,
        durMode: S.durMode, pickedStart: !!S.pickedStart, preset: S.preset,
        artwork: S.artwork || '', at: Date.now() }));
    } catch (e) {}
  }, 700);
}
function restoreLastSession() {
  // Open par: wahi gaana jo user ne last select kiya tha, warna khaali.
  // Recent/trending se koi gaana khud nahi lagega, audio fetch bhi nahi.
  let ses = null;
  try { ses = JSON.parse(localStorageGet(SESSION_KEY) || 'null'); } catch (e) {}
  if (!ses || !ses.trackName || !ses.lyrics) return false;
  sessionRestoring = true;
  try {
    S.songTitle = ses.trackName; S.songArtist = ses.artistName || '';
    S.artwork = ses.artwork || ''; S.preset = ses.preset || S.preset;
    S.durMode = ses.durMode || 'custom'; S.pickedStart = true;
    S.clipResetPending = false; S.trendingPart = false;
    ytSelectedSong = { trackName: ses.trackName, artistName: ses.artistName || '', duration: ses.duration || 0,
      title: [ses.artistName, ses.trackName].filter(Boolean).join(' - ') };
    ytLastId = ses.ytId || '';
    if ($('yturl') && ses.ytId) $('yturl').value = 'https://www.youtube.com/watch?v=' + ses.ytId;
    if ($('songsearch')) $('songsearch').value = ytSelectedSong.title;
    if ($('title')) $('title').value = String(ses.trackName).slice(0, 28);
    if ($('songname')) $('songname').value = ytSelectedSong.title;
    setLyrics(ses.lyrics, ytSelectedSong.title, ses.syncedText || '', ses.duration || 0,
      { track: ses.trackName, artist: ses.artistName || '', id: ses.ytId || '', source: 'session-restore',
        selected: { trackName: ses.trackName, artistName: ses.artistName || '', duration: ses.duration || 0 } });
    // exact clip wapas (setLyrics ka best-clip yahan nahi chalega)
    S.start = Math.max(0, +ses.start || 0); S.len = Math.max(5, +ses.len || 30);
    S.pickedStart = true;
    if ($('start')) $('start').value = S.start;
    if ($('len')) $('len').value = S.len;
    updateRanges(); applyRangeLyrics('session-restore');
    const info = $('songinfo');
    if (info) { info.className = 'hint'; info.textContent = '🎵 ' + ytSelectedSong.title + ' — Play dabao, audio laakar rating auto banegi'; }
    if ($('wavename')) $('wavename').textContent = ytSelectedSong.title;
    renderJudgePlaceholder('Judge rating: audio aate hi rating auto banegi — Play dabao.');
    return true;
  } catch (e) { return false; } finally { sessionRestoring = false; }
}
function setLyrics(text, sourceName, syncedText, songDuration, meta) {
  S.lastSyncedText = syncedText || S.lastSyncedText || '';
  // v94 song identity verification: galat gaane ke lyrics chup-chaap nahi
  // lagenge. Reject = lyrics apply nahi, warning + manual verify ka raasta.
  if (meta && window.LCVMusicSync && (meta.track || sourceName)) {
    const selected = meta.selected || syncIdentitySong();
    if (selected.trackName || selected.title) {
      const v = LCVMusicSync.verifyIdentity(selected, {
        trackName: meta.track || sourceName, artistName: meta.artist || '',
        duration: songDuration || 0, id: meta.id || '', lyrics: text });
      S.syncIdentity = v; S.syncSource = meta.source || S.syncSource || '';
      if (v.verdict === 'reject') {
        S.syncErrors = ['Lyrics identity match nahi hua (' + v.confidence + '/100): ' +
          v.reasons.join('; ') + ' — galat gaane ke lyrics roke gaye, khud verify karke paste karo'];
        toast('⚠️ Lyrics dusre gaane ke lagte hain — roke gaye, Advanced me sync report dekho');
        const lm = $('lyrmsg');
        if (lm) { lm.className = 'hint err'; lm.textContent = '⚠️ ' + S.syncErrors[0]; }
        updateSyncDiag();
        return false;
      }
      if (v.verdict === 'warn') {
        S.syncErrors = ['Identity confidence kam hai (' + v.confidence + '/100): ' + v.reasons.join('; ')];
        toast('⚠️ Gaana/lyrics match pakka nahi (' + v.confidence + '/100) — preview sun ke verify karo');
      } else S.syncErrors = [];
    }
  }
  lyricsSongDur = +songDuration || 0;
  syncedTiming = syncedText && window.SyncedLyrics
    ? { lines: SyncedLyrics.cleanSyncedLines(SyncedLyrics.parseSyncedLyrics(syncedText), +songDuration || S.songDur || 0), title: sourceName || '', duration: +songDuration || 0 } : null;
  if (syncedTiming && syncedTiming.lines.length < 2) syncedTiming = null;
  syncedOffset = 0;
  lyrOriginal = String(text || '').trim();
  const shown = romanOn() && window.RomanLyrics ? RomanLyrics.toRoman(lyrOriginal) : lyrOriginal;
  $('lyrics').value = shown;
  S.lyricsAutoText = shown; S.lyricsManual = false; // v81 auto-sourced lyrics
  if (sourceName) $('songname').value = sourceName;
  updateLyrNums(); updateLyrInfo(); S.taps = []; clearAsrResult();
  if (S.clipResetPending && !S.trendingPart && S.durMode !== 'full') {
    // v79 naya gaana: is gaane ka best/trending hissa khud lagega,
    // purane gaane ka start kabhi nahi. Synced na ho toh shuru se.
    S.start = (syncedTiming && window.SyncedLyrics && SyncedLyrics.bestClipStart)
      ? SyncedLyrics.bestClipStart(syncedTiming.lines, S.len, knownSongDur()) : 0;
    S.pickedStart = false; S.clipResetPending = false;
    if ($('start')) $('start').value = S.start;
    updateRanges();
  }
  if (S.trendingPart) { applyTrendingSegment(); S.clipResetPending = false; } // v74 lyrics aate hi trending lambai
  applyRangeLyrics('songselect'); // v81 gaana select = clip + lyrics segment saath
  updateSyncDiag();
  return true;
}
function updateLyrNums() {
  const lines = $('lyrics').value.split('\n');
  $('lyrnums').textContent = lines.map((_, i) => i + 1).join('\n');
  $('lyrnums').scrollTop = $('lyrics').scrollTop;
  const map = $('lyrmap'); map.innerHTML = '';
  lines.slice(0, 60).forEach((l) => {
    const i = document.createElement('i');
    i.style.width = Math.max(18, Math.min(100, l.trim().length * 3)) + '%';
    i.style.opacity = l.trim() ? '0.85' : '0.18';
    map.appendChild(i);
  });
  if (typeof highlightSegmentLines === 'function' && S.segLines && S.segLines.length) highlightSegmentLines();
}
// ---- Smart lyrics search: messy YouTube titles -> clean track + artists ----
// e.g. "KALYANI (with Shreya Ghoshal) OFFICIAL MUSIC VIDEO | ARJN | KDS | ..."
//   -> track "KALYANI", artists [Shreya Ghoshal, ARJN, KDS, ...]
// Tries LRCLIB with every track/artist combo, scores hits so a same-name song
// by another singer is not picked, then falls back to lyrics.ovh (free, no key).

// ---- v56: fuzzy / obscure song search (backend only, frontend same) ----
// Kuch gaane LRCLIB par hote hi nahi (jaise 'The Fool' - Velvet Frequency:
// LRCLIB 0 result) ya spelling alag likhi jati hai (tum hii ho, kesriya,
// butta boma). Isliye: spelling/phonetic variants, Hindi/Roman word swaps,
// artist+title dono order, iTunes catalog (obscure gaane wahan milte hain)
// aur YouTube results bhi suggestions me — select karne par lyrics
// LRCLIB -> lyrics.ovh -> YouTube captions -> Whisper chain se aate hain.
const WORD_SWAPS = {
  hai:['hain','he'], hain:['hai'], he:['hai'], mein:['me','mai'], me:['mein'],
  nahi:['nahin','na'], nahin:['nahi'], pyar:['pyaar','prem'], pyaar:['pyar'],
  mohabbat:['mohabat','muhabbat'], mohabat:['mohabbat'], ishq:['ishk'],
  zindagi:['jindagi','zindgi'], jindagi:['zindagi'], aashiqui:['ashiqui','aashiqi','ashki'],
  ashiqui:['aashiqui'], aashiqi:['aashiqui'], raat:['rat'], baat:['bat'],
  saath:['sath'], aaj:['aj'], chaand:['chand'], chand:['chaand'],
  barsaat:['barsat'], khushi:['khusi'], aankhein:['ankhein','aankhen'],
  arijit:['arjit','arijeet'], arjit:['arijit'], armaan:['arman'], arman:['armaan'],
  jubin:['joubin'], darshan:['darshn'], raval:['rawal'], rawal:['raval'],
  kakkar:['kakar'], badshah:['baadshah'], anirudh:['anirud'],
  atif:['aatif'], honey:['hony'], kesariya:['kesriya','kesariyaa'],
  kesriya:['kesariya'], kalyani:['kalyanee'], bomma:['boma'], boma:['bomma'],
  tumhi:['tum hi'], hii:['hi'], bhi:['bhee'], kya:['kia'], kyun:['kyu','kyon'],
  kyu:['kyun'], ham:['hum'], gaya:['gya'], gya:['gaya'], hon:['ho'], dill:['dil'],
};
function cleanTrackName(s) {
  return stripTitleNoise(String(s||'')
    .replace(/\((?:from|feat\.?|ft\.?|with)[^)]*\)/gi,' ')
    .replace(/\[[^\]]*\]/g,' ')).replace(/\s+/g,' ').trim();
}
function queryVariants(raw) {
  const out=[], seen=new Set();
  const add=(v)=>{ v=String(v||'').replace(/\s+/g,' ').trim();
    const k=normKey(v); if (v&&k&&!seen.has(k)){ seen.add(k); out.push(v); } };
  let base=String(raw||'').trim();
  if (typeof RomanLyrics!=='undefined' && RomanLyrics.hasNonLatin && RomanLyrics.hasNonLatin(base))
    add(RomanLyrics.toRoman(base));
  add(base); add(cleanTrackName(base));
  const clean=cleanTrackName(base);
  // dash wala: artist - track aur track - artist dono
  const dash=clean.split(/\s+-\s+/);
  if (dash.length>1){ add(dash.slice(1).join(' ')+' '+dash[0]); add(dash[0]+' '+dash.slice(1).join(' '));
    add(dash.slice(1).join(' ')); add(dash[0]); }
  const words=normKey(clean).split(' ').filter(Boolean);
  // word swaps ek saath (hii->hi, kesriya->kesariya, arjit->arijit...)
  add(words.map((w)=>(WORD_SWAPS[w]||[w])[0]).join(' '));
  // phonetic / duplicate-letter collapse (tum hii -> tum hi, butta -> buta nahi:
  // sirf vowel doubles aur end doubles)
  add(words.map((w)=>w.replace(/(aa|ee|ii|oo|uu)+/g,(m)=>m[0]).replace(/(.)\1$/,'$1')).join(' '));
  add(phoneticKey(clean));
  // joined likha ho (tumhiho) toh aam tukde, aur alag likha ho toh joined bhi
  add(words.join(''));
  const joined=words.join('');
  for (const w of ['tum','hi','ho','dil','pyar','ishq','mera','tera','hai','nahi','bhi','kya','raat','baat'])
    if (joined.length>w.length+2&&joined.startsWith(w)) add(w+' '+joined.slice(w.length));
  if (words.length===1&&joined.length>=5) {
    const segWords=['mohabbat','aashiqui','zindagi','kesariya','tum','mera','meri','tera','teri','pyar','ishq','dil','raat','baat','hai','nahi','bhi','kya','raha','rahi','gaya','hi','ho','mein','se','ka','ki','ke'];
    let rest=joined; const parts=[];
    while (rest.length>1) {
      const w=segWords.find((x)=>rest.startsWith(x)&&rest.length>x.length);
      if (!w) break; parts.push(w); rest=rest.slice(w.length);
    }
    if (parts.length>=2&&rest.length<=3) add(parts.concat(rest?[rest]:[]).join(' '));
  }
  // lambi lyric line type ki ho toh pehle shabd + khaas shabd
  if (words.length>4){ add(words.slice(0,4).join(' '));
    const stop=new Set(['the','a','an','hai','hain','mein','me','ka','ki','ke','ko','se','aur','bhi','hi','ho','na','toh','ye','wo','mera','tera']);
    add(words.filter((w)=>!stop.has(w)).slice(0,5).join(' ')); }
  if (words.length>=3){ add(words.slice(0,-1).join(' ')); add(words.slice(1).join(' ')); }
  // Roman Hindi -> Devanagari variant: kuch low-view gaane sirf Hindi
  // title se milte hain (mitti ka rasta -> मिट्टी का रास्ता)
  const DEV={mitti:'मिट्टी',ka:'का',ki:'की',ke:'के',rasta:'रास्ता',dil:'दिल',pyar:'प्यार',
    pyaar:'प्यार',ishq:'इश्क़',mohabbat:'मोहब्बत',zindagi:'ज़िंदगी',raat:'रात',baat:'बात',
    tum:'तुम',hi:'ही',ho:'हो',mera:'मेरा',meri:'मेरी',tera:'तेरा',teri:'तेरी',hai:'है',
    nahi:'नहीं',bhi:'भी',kya:'क्या',hum:'हम',aaj:'आज',kal:'कल',chand:'चाँद',
    khushi:'खुशी',aankhein:'आँखें',barsaat:'बरसात',saath:'साथ',naam:'नाम',
    gaana:'गाना',song:'गाना',baari:'बारी',ab:'अब',aashiqui:'आशिक़ी',
    kesariya:'केसरिया',dard:'दर्द',chain:'चैन',safar:'सफ़र',manzil:'मंज़िल',khwab:'ख़्वाब',
    sapna:'सपना',yaad:'याद',bhula:'भुला',roya:'रोया',hasa:'हँसा',jiya:'जिया'};
  if (words.length>=2 && words.filter((w)=>DEV[w]).length>=Math.ceil(words.length/2))
    add(words.map((w)=>DEV[w]||w).join(' '));
  return out.slice(0,12);
}
function parseSongQuery(raw, authorHint) {
  const text = String(raw || '').replace(/_/g, ' ').trim();
  const artists = [], tracks = [], confidentArtists = [];
  const addArtist = (a, confident) => {
    a = stripTitleNoise(String(a || '').replace(/\b(feat\.?|ft\.?|featuring|with)\b/gi, ' '))
      .replace(/\s*-\s*topic$/i, '').replace(/\bvevo\b/gi, '').trim();
    if (a && a.length > 1 && !artists.some((x) => normKey(x) === normKey(a))) artists.push(a);
    if (confident && a && a.length > 1 &&
        !confidentArtists.some((x) => normKey(x) === normKey(a))) confidentArtists.push(a);
  };
  const addTrack = (t) => {
    t = stripTitleNoise(t);
    if (t && !tracks.some((x) => normKey(x) === normKey(t))) tracks.push(t);
  };
  const segs = text.split('|').map((x) => x.trim()).filter(Boolean);
  let main = segs[0] || text;
  segs.slice(1).forEach((seg) => seg.split(/\s*,\s*|\s+&\s+/).forEach((a) => addArtist(a, true)));
  main = main.replace(/\(([^)]*)\)/g, (m, inside) => {
    const mm = inside.match(/^(?:with|feat\.?|ft\.?|featuring)\s+(.+)$/i);
    if (mm) mm[1].split(/\s*,\s*|\s+&\s+/).forEach((a) => addArtist(a, true));
    return ' ';
  });
  main = stripTitleNoise(main.replace(/\([^)]*\)/g, ' '));
  const dash = main.split(/\s+-\s+/);
  if (dash.length > 1) {
    addTrack(dash.slice(1).join(' - ')); addTrack(dash[0]);
    addArtist(dash[0], true); addArtist(dash.slice(1).join(' - '), true);
  } else {
    addTrack(main);
    // "Tum Hi Ho Arijit Singh" typed as one phrase: guess track/artist splits
    const words = main.split(/\s+/).filter(Boolean);
    // v30: 2-word titles (Butta Bomma) split mat karo, galat gaana aata tha
    if (words.length >= 3) {
      addTrack(words.slice(0, -2).join(' ')); addArtist(words.slice(-2).join(' '));
      addTrack(words.slice(0, -1).join(' ')); addArtist(words.slice(-1).join(' '));
    }
  }
  [...tracks].forEach((t) => addTrack(t.replace(/\b(remix|slowed|reverb|sped up|lofi|lo-fi|acoustic|cover)\b/gi, ' ')));
  if (authorHint) addArtist(authorHint, true);
  return { tracks, artists, confidentArtists };
}
async function fetchJsonTimeout(url, ms) {
  // v30: ek retry — parallel search me kabhi timeout/429 se sahi gaana miss ho jata tha
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms || 9000);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) return null;
    } catch (e) { /* retry below */ } finally { clearTimeout(timer); }
    await new Promise((res) => setTimeout(res, 700));
  }
  return null;
}
function scoreLyricsHit(hit, parsed) {
  if (!hit || !(hit.plainLyrics || hit.syncedLyrics)) return -1;
  const ht = normKey(hit.trackName), ha = normKey(hit.artistName);
  let score = 0;
  const wordIn = (hay, needle) => needle.length >= 3 &&
    (' ' + hay + ' ').includes(' ' + needle + ' ');
  // v30: exact title must beat partial titles (Perfect != Perfect Two,
  // Butta Bomma != Butta); remix/live/cover versions penalised unless asked.
  parsed.tracks.forEach((t, ti) => {
    const nt = normKey(t); if (!ht || !nt) return;
    const guessPenalty = ti ? 12 : 0; // split-guess track (jaise sirf 'tum') kamzor
    if (ht === nt) score = Math.max(score, 60 - guessPenalty);
    else if (wordIn(ht, nt)) score = Math.max(score, 60 - 14 * (ht.split(' ').length - nt.split(' ').length) - guessPenalty);
    else if (wordIn(nt, ht)) score = Math.max(score, 42 - 9 * (nt.split(' ').length - ht.split(' ').length) - guessPenalty);
  });
  let titleScore = score;
  const verWords = ['remix','slowed','reverb','sped','lofi','acoustic','cover','live','karaoke','instrumental','version'];
  const askedVer = parsed.tracks.some((t) => verWords.some((v) => normKey(t).split(' ').includes(v)));
  if (!askedVer && verWords.some((v) => ht.split(' ').includes(v))) score -= 42;
  // v56 fuzzy title: spelling alag ho (kesriya/butta boma) toh bhi sahi
  // gaana upar aaye, par exact title se neeche hi rahe.
  parsed.tracks.forEach((t, ti) => {
    const cov = tokenCover(t, hit.trackName);
    if (cov >= 0.7) titleScore = Math.max(titleScore, Math.round(28 + 22 * cov) -
      14 * Math.abs(ht.split(' ').length - normKey(t).split(' ').length) - (ti ? 12 : 0));
  });
  score = Math.max(score, titleScore);
  hit._titleScore = titleScore;
  let artistMatch = false;
  for (const a of parsed.artists) {
    const na = normKey(a);
    if (na && na.replace(/ /g,'').length >= 3 && ha && (ha === na || wordIn(ha, na) || wordIn(na, ha) ||
        tokenCover(a, hit.artistName) >= 0.8)) { artistMatch = true; break; }
  }
  if (artistMatch) score += 30;
  // v56: artist pakka pata hai (dash/iTunes/YouTube se) aur hit ka artist
  // bilkul alag hai toh woh dusra gaana hai — jaise 'The Fool' Jain wala,
  // jab chahiye Velvet Frequency wala. Galat lyrics se captions/Whisper sahi.
  if (!artistMatch && parsed.confidentArtists && parsed.confidentArtists.length && ha)
    score -= 38;
  if (hit.plainLyrics) score += 10;
  if (hit.syncedLyrics) score += 18;
  hit._artistMatch = artistMatch;
  // v77 accuracy: asal gaane ki duration se match — dusri release/remix/
  // chhota version galat timing deta hai, isliye duration score me hai.
  const knownDur = (typeof S !== 'undefined' && S.songDur) || (typeof lyricsSongDur !== 'undefined' && lyricsSongDur) || 0;
  if (knownDur > 30 && hit.duration > 0) {
    const dd = Math.abs(hit.duration - knownDur);
    score += dd <= 2 ? 14 : dd <= 5 ? 8 : dd <= 12 ? 0 : dd <= 25 ? -18 : -34;
  }
  // Synced stamps gaane ke aadhe se pehle khatam = galat/chhota version
  if (hit.syncedLyrics && knownDur > 60) {
    const stamps = [...String(hit.syncedLyrics).matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (stamps.length >= 4) {
      const lastT = Math.max(...stamps.map((m) => (+m[1]) * 60 + (+m[2])));
      if (lastT < knownDur * 0.5) score -= 14;
      else if (lastT > knownDur + 20) score -= 14;
    }
  }
  if (hit.plainLyrics && hit.plainLyrics.split('\n').filter((l) => l.trim()).length < 6) score -= 12;
  // v56: sirf artist match se dusra gaana nahi lagega — title bhi milna chahiye
  if (titleScore < 34) score = Math.min(score, 40);
  return score;
}
// v47: YouTube captions fallback (backend) — gaana select karte hi lyrics
// har haal me aaye. Manual caption pehle, auto-generated baad me; VTT ko
// plain + synced LRC dono me badlo, rolling duplicate lines hatao.
function parseVttCaptions(vtt) {
  const lines = []; let cur = null;
  for (const rawLine of String(vtt || '').split(/\r?\n/)) {
    const m = rawLine.match(/^(\d+):(\d\d):(\d\d)[.,](\d+)\s+-->/);
    if (m) { cur = { t: (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+('0.' + m[4])), text: '' }; lines.push(cur); continue; }
    if (!cur) continue;
    const txt = rawLine.replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]/g, '')
      .replace(/&gt;+/g, '').replace(/&lt;/g, '').replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
    if (txt) cur.text = (cur.text + ' ' + txt).trim();
  }
  const out = [];
  for (const l of lines) {
    const text = l.text.replace(/\s+/g, ' ').trim();
    if (!text || text.length < 2) continue;
    const prev = out[out.length - 1];
    if (prev && (prev.text === text || text.startsWith(prev.text + ' '))) { prev.text = text; continue; }
    if (prev && prev.text.startsWith(text + ' ')) continue;
    out.push({ t: l.t, text });
  }
  return out;
}
async function fetchCaptionsLyrics(parsed, raw) {
  try {
    const song = { trackName: parsed.tracks[0] || raw, artistName: (parsed.confidentArtists && parsed.confidentArtists[0]) || parsed.artists[0] || '', duration: S.songDur || lyricsSongDur || 0, title: raw };
    // v56: obscure gaane ke liye kai query — official lyrics video par
    // captions aksar hote hain jab LRCLIB/lyrics.ovh par kuch nahi hota.
    const capQueries = [...new Set([
      [song.trackName, song.artistName].filter(Boolean).join(' '),
      [song.artistName, song.trackName].filter(Boolean).join(' '),
      [song.trackName, song.artistName, 'official lyrics'].filter(Boolean).join(' '),
      raw, ...queryVariants(raw).slice(0, 3),
    ].filter(Boolean))];
    const byId = new Map();
    const capLists = await Promise.all(capQueries.slice(0, 3)
      .map((cq) => fetchYouTubeResults(cq)));
    for (const list of capLists)
      for (const v of list) if (!byId.has(v.id)) byId.set(v.id, v);
    const ranked = [...byId.values()].map((v) => ({ v,
        sc: scoreYouTubeHit(v, song) + (/\blyrics?\b/i.test(v.title) ? 10 : 0) }))
      .filter((x) => x.sc >= 35).sort((a, b) => b.sc - a.sc).slice(0, 4);
    for (const { v } of ranked) {
      const meta = await fetchJsonTimeout('https://yt.chocolatemoo53.com/api/v1/videos/' + v.id + '?fields=title,lengthSeconds,captions', 8000);
      const caps = (meta && meta.captions) || [];
      const ordered = [...caps].sort((a, b) =>
        (/auto/i.test(a.label) ? 1 : 0) - (/auto/i.test(b.label) ? 1 : 0));
      for (const cap of ordered.slice(0, 3)) {
        try {
          const ctl = new AbortController(); const killer = setTimeout(() => ctl.abort(), 8000);
          const r = await fetch('https://yt.chocolatemoo53.com' + cap.url, { signal: ctl.signal });
          clearTimeout(killer);
          if (!r.ok) continue;
          const lines = parseVttCaptions(await r.text());
          if (lines.length < 6) continue;
          const plain = lines.map((l) => l.text).join('\n');
          const synced = lines.map((l) => {
            const mm = String(Math.floor(l.t / 60)).padStart(2, '0');
            const ss = (l.t % 60).toFixed(2).padStart(5, '0');
            return '[' + mm + ':' + ss + ']' + l.text;
          }).join('\n');
          return { plain, synced, duration: (meta && meta.lengthSeconds) || v.duration || 0,
                   track: song.trackName, artist: song.artistName || '', title: (meta && meta.title) || raw, source: 'captions' };
        } catch (e) { /* next caption */ }
      }
    }
  } catch (e) { /* captions best-effort backend */ }
  return null;
}
async function fetchLyricsSmart(raw, authorHint) {
  const parsed = parseSongQuery(raw, authorHint);
  if (!parsed.tracks.length) return null;
  const tries = [], seen = new Set();
  const addTry = (params) => {
    const k = params.toString();
    if (!seen.has(k)) { seen.add(k); tries.push(params); }
  };
  for (const track of parsed.tracks.slice(0, 3))
    for (const artist of parsed.artists.slice(0, 4))
      addTry(new URLSearchParams({ track_name: track, artist_name: artist }));
  for (const track of parsed.tracks.slice(0, 2)) {
    // v30: track_name-only search finds exact-title songs that q= misses
    addTry(new URLSearchParams({ track_name: track }));
    if (parsed.artists[0]) addTry(new URLSearchParams({ q: track + ' ' + parsed.artists[0] }));
    addTry(new URLSearchParams({ q: track }));
  }
  // v56: spelling/phonetic/Hindi-Roman variants + artist_name search —
  // partial ya galat spelling par bhi gaana mile.
  queryVariants(raw).slice(0, 6).forEach((v, i) => {
    addTry(new URLSearchParams({ q: v }));
    if (i < 3) addTry(new URLSearchParams({ track_name: v }));
  });
  for (const a of (parsed.confidentArtists || []).slice(0, 2))
    addTry(new URLSearchParams({ artist_name: a }));
  for (const t of parsed.tracks.slice(0, 1))
    for (const v of queryVariants(t).slice(1, 3))
      addTry(new URLSearchParams({ track_name: v }));
  // v47: LRCLIB exact /api/get (track+artist+duration) sabse pehle —
  // search se miss hone wala gaana bhi exact match par mil jata hai.
  const durHint = Math.round(S.songDur || lyricsSongDur || 0);
  if (parsed.artists.length) {
    const gets = [];
    for (const track of parsed.tracks.slice(0, 2))
      for (const artist of parsed.artists.slice(0, 3)) {
        const p = { track_name: track, artist_name: artist };
        if (durHint > 30) p.duration = durHint;
        gets.push('https://lrclib.net/api/get?' + new URLSearchParams(p));
      }
    const gotExact = await Promise.all(gets.slice(0, 4).map((u) => fetchJsonTimeout(u, 7000)));
    for (const hit of gotExact) {
      if (hit && (hit.plainLyrics || hit.syncedLyrics) && scoreLyricsHit(hit, parsed) >= 58 && (hit._titleScore || 0) >= 42) {
        const plain = hit.plainLyrics || hit.syncedLyrics.replace(/\[\d+:\d+(?:\.\d+)?\]/g, '');
        return { plain, synced: hit.syncedLyrics || '', duration: hit.duration || 0,
                 track: hit.trackName || parsed.tracks[0],
                 title: [hit.artistName, hit.trackName].filter(Boolean).join(' - ') || raw, artist: hit.artistName || '', source: 'LRCLIB' };
      }
    }
  }
  let best = null, bestScore = -1;
  for (let i = 0; i < tries.length && bestScore < 88; i += 6) {
    const batch = tries.slice(i, i + 6);
    const all = await Promise.all(batch.map((params) =>
      fetchJsonTimeout('https://lrclib.net/api/search?' + params)));
    for (const results of all) {
      for (const hit of (Array.isArray(results) ? results : [])) {
        const sc = scoreLyricsHit(hit, parsed);
        if (sc > bestScore) { bestScore = sc; best = hit; }
      }
    }
  }
  const need = parsed.artists.length ? 68 : 58;
  if (best && bestScore >= need && (best._titleScore || 0) >= 38) {
    const plain = best.plainLyrics || best.syncedLyrics.replace(/\[\d+:\d+(?:\.\d+)?\]/g, '');
    return { plain, synced: best.syncedLyrics || '', duration: best.duration || 0, track: best.trackName || parsed.tracks[0],
             title: [best.artistName, best.trackName].filter(Boolean).join(' - ') || raw, artist: best.artistName || '',
             source: 'LRCLIB' };
  }
  // Fallback: lyrics.ovh (free, no key) with each artist/track combo
  const ovhCombos = [];
  for (const track of parsed.tracks.slice(0, 3))
    for (const artist of parsed.artists.slice(0, 6)) ovhCombos.push([artist, track]);
  const ovhResults = await Promise.all(ovhCombos.slice(0, 12).map(([artist, track]) =>
    fetchJsonTimeout('https://api.lyrics.ovh/v1/' +
      encodeURIComponent(artist) + '/' + encodeURIComponent(track), 7000)
      .then((j) => ({ artist, track, plain: j && String(j.lyrics || '').trim() }))));
  for (const r of ovhResults) {
    if (r.plain && r.plain.split('\n').filter((l) => l.trim()).length >= 4)
      return { plain: r.plain, track: r.track, artist: r.artist, title: r.artist + ' - ' + r.track, source: 'lyrics.ovh' };
  }
  // v47: relaxed LRCLIB — title pakka match ho toh artist alag hone par bhi lo
  if (best && bestScore >= 58 && (best._titleScore || 0) >= 42 &&
      (best._artistMatch || !(parsed.confidentArtists && parsed.confidentArtists.length))) {
    const plain = best.plainLyrics || best.syncedLyrics.replace(/\[\d+:\d+(?:\.\d+)?\]/g, '');
    return { plain, synced: best.syncedLyrics || '', duration: best.duration || 0, track: best.trackName || parsed.tracks[0],
             title: [best.artistName, best.trackName].filter(Boolean).join(' - ') || raw, artist: best.artistName || '', source: 'LRCLIB' };
  }
  // v47: aakhri online fallback — YouTube captions (synced timing ke saath)
  const cap = await fetchCaptionsLyrics(parsed, raw);
  if (cap) return cap;
  return null;
}
async function fetchLyricsByName(name) {
  const got = await fetchLyricsSmart(name);
  return got ? { hit: { plainLyrics: got.plain, trackName: got.track }, title: got.title } : null;
}
// v47: online kuch na mile aur audio hai toh Whisper khud chal jaye —
// 'Online lyrics nahi mile' wala message kabhi nahi, gaana chunte hi lyrics.
function autoWhisperLyrics() {
  if (!S.buf || asrBusy) return false;
  const msg = $('lyrmsg');
  if (msg) { msg.className = 'hint'; msg.textContent = '🎵 Gaana sun ke lyrics bana raha hu…'; }
  $('autobox').hidden = false;
  setTimeout(() => { if (!asrBusy) $('asrgo').click(); }, 60);
  return true;
}
// v47: gaana select karte hi audio bhi automatic (m4a) backend se aa jaye.
// Manual mp3 chuna hai toh wohi rahega, auto usko overwrite nahi karega.
let autoAudioSeq = 0, autoAudioFor = '';
// v50 ROOT CAUSE: latest_version ka pehla 302 (yt. -> yt-compN) par
// Access-Control-Allow-Origin NAHI hai, isliye browser CORS se fetch rok
// deta tha (curl ignore karta hai, isliye terminal test pass, browser fail).
// Fix: API (ACAO:*) se adaptiveFormats lo, url ke issuer param se companion
// host nikalo, seedha https://issuer/videoplayback?...&host=... fetch karo —
// woh 200/206 + ACAO:* deta hai, koi redirect nahi. Piped pre-fetch (36s tak
// delay) hata diya; woh ab aakhri fallback hai, parallel, chhota timeout.
// v103 audio diagnosis (2026-12-19 asal check): yt.chocolatemoo53
// API 403 de raha hai, Piped streams par YouTube bot-block
// (LOGIN_REQUIRED) hai, kuch instances band hain. Isliye: kai
// Invidious + Piped instances parallel, source health yaad, dynamic
// instance discovery, aur ek video fail ho toh usi gaane ka dusra
// official version (ensureNormalAudio). Jo source fail ho woh
// diag me saaf dikhega — chup-chaap rating/audio gayab nahi.
const AUDIO_HEALTH_KEY = 'lcv_audio_source_health_v103';
function audioHealth() { try { return JSON.parse(localStorageGet(AUDIO_HEALTH_KEY) || '{}') || {}; } catch (e) { return {}; } }
function audioHealthMark(host, ok, why) {
  try { const h = audioHealth(); const cur = h[host] || { ok: 0, fail: 0 };
    if (ok) cur.ok++; else cur.fail++;
    cur.last = Date.now(); cur.why = String(why || '').slice(0, 80); h[host] = cur;
    localStorageSet(AUDIO_HEALTH_KEY, JSON.stringify(h)); } catch (e) {}
  S.audioDiag = (S.audioDiag || []).concat([{ host, ok: !!ok, why: String(why || ''), at: Date.now() }]).slice(-24);
  if (window.__lcvCipherLog) window.__lcvCipherLog('Audio Agent', (ok ? 'source ok ' : 'source fail ') + host + (why ? ' ' + why : ''));
}
function audioHostsRanked(hosts) {
  const h = audioHealth();
  return hosts.slice().sort((a, b) => {
    const x = h[a] || {}, y = h[b] || {};
    const sx = (x.ok || 0) * 2 - (x.fail || 0), sy = (y.ok || 0) * 2 - (y.fail || 0);
    return sy - sx;
  });
}
const INVIDIOUS_HOSTS = ['yt.chocolatemoo53.com', 'inv.nadeko.net', 'invidious.nerdvpn.de', 'invidious.tiekoetter.com'];
let invidiousDiscovery = null;
async function discoverInvidiousHosts() {
  // api.invidious.io CORS * deta hai; sirf api+cors wale instances.
  if (invidiousDiscovery) return invidiousDiscovery;
  invidiousDiscovery = (async () => {
    try {
      const ctl = new AbortController(); const k = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch('https://api.invidious.io/instances.json?sort_by=type,users', { signal: ctl.signal });
      clearTimeout(k);
      if (!r.ok) return INVIDIOUS_HOSTS;
      const list = await r.json();
      const hosts = (Array.isArray(list) ? list : [])
        .filter((e) => e && e[1] && e[1].type === 'https' && e[1].api && e[1].cors)
        .map((e) => e[0]).filter(Boolean);
      return [...new Set([...hosts, ...INVIDIOUS_HOSTS])].slice(0, 6);
    } catch (e) { return INVIDIOUS_HOSTS; }
  })();
  return invidiousDiscovery;
}
async function autoAudioUrls(videoId) {
  for (let i = 0; i < 2; i++) {
    const urls = await autoAudioUrlsOnce(videoId);
    if (urls.length) return urls;
    await new Promise((r) => setTimeout(r, 700 * (i + 1)));
  }
  return [];
}
async function autoAudioUrlsOnce(videoId) {
  const hosts = audioHostsRanked(await discoverInvidiousHosts());
  const lists = await Promise.all(hosts.map(async (host) => {
    const urls = [];
    try {
      const ctl = new AbortController(); const k = setTimeout(() => ctl.abort(), 10000);
      const r = await fetch('https://' + host + '/api/v1/videos/' + videoId + '?fields=adaptiveFormats', { signal: ctl.signal });
      clearTimeout(k);
      if (!r.ok) { audioHealthMark(host, false, 'http ' + r.status); return urls; }
      const j = await r.json();
      const fmts = (j && j.adaptiveFormats) || [];
      for (const itag of ['140', '251', '139']) {
        const f = fmts.find((x) => String(x.itag) === itag && x.url);
        if (!f) continue;
        try {
          const u = new URL(f.url);
          const issuer = u.searchParams.get('issuer') || host;
          urls.push('https://' + issuer + '/videoplayback?' + u.search.slice(1) + '&host=' + u.hostname);
          urls.push('https://' + host + '/companion/latest_version?id=' + videoId + '&itag=' + itag + '&local=true');
          urls.push(f.url);
        } catch (e) {}
      }
      audioHealthMark(host, urls.length > 0, urls.length ? urls.length + ' urls' : 'adaptiveFormats khaali');
    } catch (e) { audioHealthMark(host, false, (e && e.name) || 'fetch fail'); }
    return urls;
  }));
  return [...new Set(lists.flat())];
}
// v72: piped bhi saath me (baad me sequential nahi) — jo source pehle
// pura audio de de wahi jeetega, baaki abort ho jayenge.
async function pipedAudioUrls(videoId) {
  const pipedHosts = audioHostsRanked(['pipedapi.ducks.party', 'api.piped.private.coffee',
    'pipedapi.darkness.services', 'pipedapi.leptons.xyz', 'pipedapi.kavin.rocks',
    'pipedapi-libre.kavin.rocks', 'pipedapi.privacydev.net']);
  const lists = await Promise.all(pipedHosts.map(async (h) => {
    try {
      const ctl = new AbortController(); const k = setTimeout(() => ctl.abort(), 8000);
      const rr = await fetch('https://' + h + '/streams/' + videoId, { signal: ctl.signal });
      clearTimeout(k);
      if (!rr.ok) { audioHealthMark(h, false, 'http ' + rr.status); return []; }
      const jj = await rr.json();
      const out = (jj.audioStreams || []).filter((a) => a.url)
        .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0)).slice(0, 2).map((a) => a.url);
      audioHealthMark(h, out.length > 0, out.length ? out.length + ' streams' : 'audioStreams khaali/bot-block');
      return out;
    } catch (e) { audioHealthMark(h, false, (e && e.name) || 'fetch fail'); return []; }
  }));
  return lists.flat();
}
// v72 ROOT CAUSE: purana code fetch headers aate hi timeout band kar
// deta tha, phir blob download bina timeout ke atak sakta tha —
// audioLoading hamesha ke liye on, export silent. Ab timeout poori
// download par hai, saare sources parallel race karte hain, pehla
// pura blob jeet-ta hai aur baaki abort ho jate hain.
async function raceAudioDownload(urls, timeoutMs) {
  const uniq = [...new Set(urls.filter(Boolean))];
  if (!uniq.length) return null;
  // Ek saath saare nahi — 3-3 ke batch, warna companion rate-limit
  // se sab 403 ho sakte hain. Pehla batch jeeta toh baaki try hi nahi.
  const dlDeadline = Date.now() + (timeoutMs || 45000); // v82 total budget, per-batch nahi
  for (let b = 0; b < uniq.length && Date.now() < dlDeadline; b += 3) {
    const blob = await raceAudioBatch(uniq.slice(b, b + 3), Math.max(1000, dlDeadline - Date.now()));
    if (blob) return blob;
  }
  return null;
}
function raceAudioBatch(uniq, timeoutMs) {
  return new Promise((resolve) => {
    let pending = uniq.length, done = false;
    const ctls = uniq.map(() => new AbortController());
    const finish = (blob) => {
      if (done) return; done = true;
      ctls.forEach((c) => { try { c.abort(); } catch (e) {} });
      resolve(blob || null);
    };
    uniq.forEach(async (u, i) => {
      const killer = setTimeout(() => { try { ctls[i].abort(); } catch (e) {} }, timeoutMs || 45000);
      try {
        const r = await fetch(u, { signal: ctls[i].signal });
        if (!r.ok) throw new Error('http ' + r.status);
        const blob = await r.blob(); // timeout ab bhi chal raha hai
        clearTimeout(killer);
        if (!blob || blob.size < 80000) throw new Error('chhota blob'); // v103 low-bitrate/short bhi chalega
        finish(blob);
      } catch (e) {
        clearTimeout(killer);
        if (--pending <= 0) finish(null);
      }
    });
  });
}
let autoAudioInflight = null; // {id, promise} — same gaana dobara manga toh wahi chal raha kaam milega, seq se cancel nahi hoga
async function autoFetchAudio(song, videoId, gen, timeoutMs) {
  if (!videoId) return false;
  if (!isCurrentSong(gen)) return false;
  if (S.buf && autoAudioFor === videoId) return true;
  if (autoAudioInflight && autoAudioInflight.id === videoId && isCurrentSong(autoAudioInflight.gen)) return autoAudioInflight.promise;
  const promise = (async () => {
    const my = ++autoAudioSeq;
    const deadline = Date.now() + (timeoutMs || 60000); // v82 atakna band
    S.audioLoading = true; updateCaps();
    const info = $('songinfo');
    if (info && !S.buf) { info.className = 'hint'; info.textContent = '🎵 Gaana audio la raha hu…'; }
    try {
      for (let attempt = 1; attempt <= 3 && Date.now() < deadline; attempt++) {
        if (my !== autoAudioSeq || !isCurrentSong(gen)) return false;
        if (info && !S.buf) info.textContent = '🎵 Gaana audio la raha hu… (try ' + attempt + '/3)';
        const left1 = Math.max(1000, deadline - Date.now());
        const [invUrls, pipUrls] = await withTimeout(Promise.all([
          autoAudioUrls(videoId).catch(() => []),
          pipedAudioUrls(videoId).catch(() => []),
        ]), left1, [[], []]);
        if (my !== autoAudioSeq || !isCurrentSong(gen)) return false;
        const urls = [...invUrls, ...pipUrls];
        if (urls[0] && !S.buf) { try { aud.src = urls[0]; S.streamUrl = urls[0]; } catch (e) {} }
        const blob = await raceAudioDownload(urls, Math.max(5000, Math.min(30000, deadline - Date.now())));
        if (my !== autoAudioSeq || !isCurrentSong(gen)) return false;
        if (blob) {
          const ext = /webm|opus/.test(blob.type) ? 'webm' : 'm4a';
          const name = String((song && (song.title || song.trackName)) || 'song')
            .replace(/[^\p{L}\p{N} -]+/gu, '').trim().slice(0, 60) || 'song';
          S.autoAudio = true; autoAudioFor = videoId;
          await loadAudioFile(new File([blob], name + '.' + ext, { type: blob.type || 'audio/mp4' }), gen);
          if (!isCurrentSong(gen)) return false;
          if (S.buf) {
            if (info) { info.className = 'hint ok'; info.textContent = '🎵 Gaana audio aa gaya — video ready banega'; }
            return true;
          }
          S.autoAudio = false; autoAudioFor = ''; // decode fail — agla attempt fresh source se
        }
        if (attempt < 3 && Date.now() < deadline) await new Promise((r) => setTimeout(r, Math.min(1500 * attempt, Math.max(0, deadline - Date.now()))));
      }
    } catch (e) { /* neeche sach wala message aayega */ }
    if (my === autoAudioSeq && isCurrentSong(gen)) {
      if (info && !S.buf) {
        info.className = 'hint err';
        const diag = (S.audioDiag || []).filter((d) => !d.ok).slice(-3)
          .map((d) => d.host + (d.why ? ' (' + d.why + ')' : '')).join(', ');
        info.textContent = '🎵 Audio nahi aaya — sources fail: ' + (diag || 'sab source band/block') +
          '. Play dobara dabao (dusra official version try hoga) ya mp3 chuno.';
      }
    }
    return false;
  })();
  autoAudioInflight = { id: videoId, promise, seq: autoAudioSeq, gen };
  try { return await promise; }
  finally {
    const mine = autoAudioInflight && autoAudioInflight.promise === promise;
    const seq = mine ? autoAudioInflight.seq : null;
    if (mine) autoAudioInflight = null;
    if ((seq == null || seq === autoAudioSeq) && isCurrentSong(gen)) S.audioLoading = false;
    updateCaps();
  }
}
// v72: export se pehle audio pakka karo. Awaaz wala option on hai toh
// silent video kabhi nahi banega — pehle audio ka wait + retry hoga,
// phir bhi na aaye toh export rukega aur wajah saaf dikhegi.
async function ensureAudioForExport(signal) {
  if (!$('inclaudio').checked) return true; // user ne khud awaaz band ki hai
  if (S.buf) return true;
  const id = ytVideoId(($('yturl') && $('yturl').value) || '') || ytLastId || '';
  $('result').hidden = true; $('expbox').hidden = false;
  $('expmsg').className = 'hint';
  $('expmsg').textContent = '🎵 Pehle gaane ki awaaz la raha hu, phir video banega…';
  $('expbar').style.width = '2%'; $('exppct').textContent = '…';
  $('expbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (id) {
    const song = ytSelectedSong || { title: S.songTitle || ($('songname') && $('songname').value) || 'song' };
    for (let round = 1; round <= 2 && !S.buf; round++) {
      if (signal && signal.aborted) return false; // v79 download cancel
      $('expmsg').textContent = '🎵 Gaane ki awaaz la raha hu… (try ' + round + '/2)';
      await autoFetchAudio(song, id).catch(() => false);
    }
    if (signal && signal.aborted) return false;
  }
  if (S.buf) return true;
  if (signal && signal.aborted) return false; // cancel par silent wala error nahi
  $('expmsg').className = 'hint err';
  $('expmsg').textContent = '🔇 Awaaz nahi aayi, isliye video nahi banaya (silent video galat hota). Gaana dobara select karo ya mp3 chuno — ya awaaz wala option band karke bina awaaz banao.';
  $('exppct').textContent = '0%'; $('expbar').style.width = '0%';
  toast('🔇 Audio nahi aaya — video roka, silent nahi banaya');
  return false;
}
async function autoGenerateLyrics(nameHint) {
  if (lyrAutoBusy) return;
  const name = (nameHint || $('songname').value || $('title').value || '').trim();
  const msg = $('lyrmsg');
  if (!name || name === 'song') { $('songname').focus(); msg.className = 'hint'; msg.textContent = T('h_lyrauto'); return; }
  lyrAutoBusy = true; msg.className = 'hint'; msg.textContent = T('lyr_searching');
  const gen = songGen;
  try {
    const got = await fetchLyricsSmart(name);
    if (!isCurrentSong(gen)) return;
    if (!got) { if (!autoWhisperLyrics()) { msg.className = 'hint'; msg.textContent = T('lyr_notfound'); } return; }
    setLyrics(got.plain, got.title, got.synced, got.duration,
      { track: got.track, artist: got.artist, source: got.source, selected: { trackName: name } });
    $('title').value = (got.track || name).slice(0, 28);
    msg.className = 'hint ok'; msg.textContent = T('lyr_found', got.title);
    // v43: gaana milte hi YouTube link bhi automatic box me aa jaye
    // v59 fix: yahan pickSuggestion wali lines galti se aa gayi thi
    // (hit/cleanTrack undefined) — lyrics ke baad link/audio ruk jata tha.
    const artistName = got.title && got.track && got.title.endsWith(' - ' + got.track)
      ? got.title.slice(0, -(' - ' + got.track).length) : '';
    S.songTitle = got.track || name; S.songArtist = artistName;
    saveRecentSong({ trackName: S.songTitle, artistName, duration: got.duration || 0, plainLyrics: got.plain, syncedLyrics: got.synced || '' });
    autoDuet(artistName, got.plain);
  const songObj = {
      trackName: got.track || name,
      artistName,
      duration: got.duration || 0, title: got.title,
    };
    autoFillYouTubeLink(songObj, gen).then(async (url) => { if (!isCurrentSong(gen)) return false; let id = ytVideoId(url || ''); if (!id) { const u2 = await autoFillYouTubeLink(songObj, gen).catch(()=>null); id = ytVideoId(u2 || ''); } let ok = id && await autoFetchAudio(songObj, id, gen); if (!ok && id && isCurrentSong(gen)) { await new Promise(r=>setTimeout(r,2500)); ok = await autoFetchAudio(songObj, id, gen); } return ok; });
  } finally { lyrAutoBusy = false; }
}
$('lyrauto').addEventListener('click', () => {
  $('lyrautobox').hidden = false;
  const hint = $('songname').value.trim() || (S.fileName ? cleanSongTitle(S.fileName.replace(/\.[^.]+$/, '')) : '');
  if (hint) autoGenerateLyrics(hint); else $('songname').focus();
});
$('lyrsearch').addEventListener('click', () => autoGenerateLyrics());
// v47: Whisper click par pehle option — kahan se kahan tak whisper karna
// hai. Wahi hissa clip banega, usi hisse ka audio/lyrics kaam karega.
$('lyrwhisper').addEventListener('click', () => {
  const box = $('whisperbox');
  if (box) {
    box.hidden = !box.hidden;
    if (!box.hidden) {
      $('wstart').value = fmt(S.start || 0);
      $('wend').value = fmt((S.start || 0) + (S.len || 30));
      $('wstart').focus();
    }
    return;
  }
  if (!asrBusy && S.buf) $('asrgo').click();
});
if ($('whispergo')) $('whispergo').addEventListener('click', async () => {
  const msg = $('wmsg');
  const a = parseTime($('wstart').value), b = parseTime($('wend').value);
  const dur = S.buf && S.songDur > 0 ? S.songDur : knownSongDur();
  if (a == null || b == null || b - a < 5 || a < 0 || (dur > 0 && b > dur + 0.5)) {
    if (msg) { msg.className = 'hint err'; msg.textContent = T('tbad'); } return;
  }
  // chuna hissa hi clip hai — audio, lyrics timing, video sab isi par
  S.pickedStart = true; S.durMode = 'custom';
  S.start = Math.round(a * 2) / 2;
  S.len = Math.round(((dur > 0 ? Math.min(b, dur) : b) - a) * 2) / 2;
  $('start').value = S.start; $('len').value = S.len;
  if ($('tstart')) $('tstart').value = fmt(S.start);
  if ($('tend')) $('tend').value = fmt(S.start + S.len);
  S.taps = []; clearAsrResult(); autoHash = '';
  updateRanges(); applyRangeLyrics('whisperrange');
  if (msg) { msg.className = 'hint'; msg.textContent = '🎙 ' + fmt(S.start) + ' se ' + fmt(S.start + S.len) + ' tak whisper kar raha hu…'; }
  if (!S.buf) {
    // audio nahi hai toh pehle automatic laao, phir usi hisse par whisper
    const id = ytVideoId($('yturl') && $('yturl').value) || ytLastId;
    const ok = id ? await autoFetchAudio(ytSelectedSong || { title: $('songname').value }, id) : false;
    if (!ok || !S.buf) {
      if (msg) { msg.className = 'hint'; msg.textContent = '🎵 Pehle gaana search karke select karo — audio apne aap aayega, phir whisper chalega.'; }
      return;
    }
    // audio aane par clip reset ho sakta hai — chuna hissa phir se lagao
    S.pickedStart = true; S.durMode = 'custom';
    S.start = Math.min(Math.round(a * 2) / 2, Math.max(0, S.songDur - S.len));
    $('start').value = S.start; $('len').value = S.len;
    updateRanges(); applyRangeLyrics('whisperrange');
  }
  $('autobox').hidden = false;
  if (!asrBusy) $('asrgo').click();
});
$('songname').addEventListener('keydown', (e) => { if (e.key === 'Enter') autoGenerateLyrics(); });

// ---- v39: song search suggestions (type karte hi related songs) ----
// ---- v60: repeated task speed — seekha hua yaad rakho (cache) ----
// Wahi gaana/search/link dobara maango toh network ka wait nahi: pehle
// memory, phir browser me saved cache (reload ke baad bhi). Sirf gaane
// ki public jaankari (naam/artist/lyrics/link) save hoti hai — API keys
// wala storage alag hai, use kabhi haath nahi lagta.
const FAST_CACHE_KEY = 'lcv_fast_cache_v1';
let fastCacheMem = null;
function fastCacheAll() {
  if (fastCacheMem) return fastCacheMem;
  try { fastCacheMem = JSON.parse(localStorageGet(FAST_CACHE_KEY) || '{}') || {}; }
  catch (e) { fastCacheMem = {}; }
  if (!fastCacheMem.suggest) fastCacheMem.suggest = {};
  if (!fastCacheMem.ytlink) fastCacheMem.ytlink = {};
  return fastCacheMem;
}
function fastCacheGet(kind, key) {
  const e = fastCacheAll()[kind] && fastCacheAll()[kind][key];
  if (!e || !e.exp || e.exp < Date.now()) return null;
  return e.val;
}
function fastCacheSet(kind, key, val, ttlMs) {
  try {
    const all = fastCacheAll();
    all[kind][key] = { val, exp: Date.now() + ttlMs, at: Date.now() };
    // cap: har kind me latest 40 hi rakho, purane apne aap saaf
    const keys = Object.keys(all[kind]).sort((a, b) => (all[kind][b].at || 0) - (all[kind][a].at || 0));
    for (const k of keys.slice(40)) delete all[kind][k];
    try { localStorageSet(FAST_CACHE_KEY, JSON.stringify(all)); }
    catch (e) { // quota full: aadha cache gira ke phir try, keys safe hain
      for (const k of keys.slice(10)) delete all[kind][k];
      try { localStorageSet(FAST_CACHE_KEY, JSON.stringify(all)); } catch (e2) {}
    }
  } catch (e) {}
}
function trimHitsForCache(hits) {
  return (hits || []).slice(0, 12).map((h) => ({
    trackName: h.trackName || '', artistName: h.artistName || '', albumName: h.albumName || '',
    duration: h.duration || 0, artwork: h.artwork || '', _src: h._src || '', _ytId: h._ytId || '',
    plainLyrics: String(h.plainLyrics || '').slice(0, 6000),
    syncedLyrics: String(h.syncedLyrics || '').slice(0, 8000),
  }));
}
const suggestCache = new Map();
function suggestFmtDur(sec) {
  sec = Math.round(+sec || 0); if (!sec) return '';
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function rankSuggestions(hits, q) {
  if (typeof RomanLyrics !== 'undefined' && RomanLyrics.hasNonLatin &&
      RomanLyrics.hasNonLatin(q)) q = RomanLyrics.toRoman(q);
  const nq = normKey(q), seen = new Map();
  const variantKeys = new Set(queryVariants(q).map((v) => normKey(v)));
  for (const h of hits) {
    if (!h || !h.trackName) continue;
    if (!(h.plainLyrics || h.syncedLyrics || h._src)) continue;
    const key = [phoneticKey(cleanTrackName(h.trackName)), phoneticKey(h.artistName || '')].join('|');
    const prev = seen.get(key);
    const richness = (h.syncedLyrics ? 4 : 0) + (h.plainLyrics ? 3 : 0) +
      (h._src === 'itunes' ? 2 : h._src === 'youtube' ? 1 : 0);
    if (!prev || richness > prev._rich) {
      if (prev) { h.albumName = h.albumName || prev.albumName; h.duration = h.duration || prev.duration; h.artwork = h.artwork || prev.artwork; h._ytId = h._ytId || prev._ytId; }
      h._rich = richness; seen.set(key, h);
    } else if (prev) {
      prev.albumName = prev.albumName || h.albumName;
      prev.duration = prev.duration || h.duration; prev.artwork = prev.artwork || h.artwork;
      if (!prev._ytId && h._ytId) prev._ytId = h._ytId;
    }
  }
  const qWords = nq.split(' ').filter((w) => w.length > 1);
  const score = (h) => {
    const roman = (x) => (typeof RomanLyrics !== 'undefined' && RomanLyrics.hasNonLatin &&
      RomanLyrics.hasNonLatin(x)) ? RomanLyrics.toRoman(x) : x;
    const t = normKey(cleanTrackName(roman(h.trackName))), a = normKey(roman(h.artistName || ''));
    const both = (t + ' ' + a).trim();
    let sc = 0;
    if (t === nq) sc += (h.plainLyrics || h.syncedLyrics) ? 100 : 68;
    else if (variantKeys.has(t)) sc += 62;
    if (both === nq || (a + ' ' + t).trim() === nq) sc += 110;
    else if (t.startsWith(nq)) sc += 80;
    else if ((' ' + t + ' ').includes(' ' + nq + ' ')) sc += 60;
    else if (t.includes(nq)) sc += 40;
    // v56: saare query shabd track+artist me (fuzzy) mile toh upar —
    // 'the fool velvet frequency' par iTunes wala exact gaana pehle,
    // sirf 'The Fool' naam wale dusre gaane neeche.
    sc += Math.round(70 * tokenCover(q, both));
    sc += Math.round(25 * tokenCover(q, roman(h.trackName)));
    if (a && qWords.some((w) => a.split(' ').some((x) => wordFuzzy(w, x) >= 0.9))) sc += 18;
    if (phoneticKey(both) === phoneticKey(q)) sc += 30;
    const ver = ['remix','slowed','reverb','sped','lofi','acoustic','cover','live','karaoke','instrumental','teaser','trailer'];
    if (!ver.some((v) => qWords.includes(v)) && ver.some((v) => t.split(' ').includes(v))) sc -= 35;
    if (h.syncedLyrics) sc += 25;
    if (h.plainLyrics) sc += 10;
    if (h._src === 'itunes') sc += 4;
    if (h.duration && h.duration < 45) sc -= 25;
    // v83: search me bhi non-song (ASMR/horror/podcast) neeche —
    // par user khud wahi shabd search kare toh uski marzi jeetegi.
    if (window.TrendingSongs && TrendingSongs.isNonSong &&
        TrendingSongs.isNonSong(h) && !TrendingSongs.isNonSong({ trackName: q })) sc -= 90;
    if (h.duration > 480) sc -= 45; // 8min+ aam taur par gaana nahi
    return sc;
  };
  return [...seen.values()].map((h) => ({ h, sc: score(h) }))
    .filter((x) => x.sc >= 28)
    .sort((x, y) => y.sc - x.sc).slice(0, 20).map((x) => x.h);
}
async function fetchJsonSignal(url, signal, ms) {
  const ctl = new AbortController();
  const k = setTimeout(() => ctl.abort(), ms || 8000);
  if (signal) signal.addEventListener('abort', () => ctl.abort());
  try {
    const r = await fetch(url, { signal: ctl.signal });
    return r.ok ? await r.json() : null;
  } catch (e) { if (e && e.name === 'AbortError' && signal && signal.aborted) throw e; return null; }
  finally { clearTimeout(k); }
}
async function fetchItunesSongs(q, signal) {
  // v56: iTunes catalog — obscure gaane (Velvet Frequency jaise) yahan
  // milte hain jab LRCLIB par kuch nahi hota. Lyrics select par aayenge.
  // v60: IN+US parallel — pehle sequential tha, stage1 hi 16s tak ruk
  // jata tha aur task wala auto-select timeout par phenk diya jata tha.
  const lists = await Promise.all(['IN', 'US'].map((country) =>
    fetchJsonSignal('https://itunes.apple.com/search?' +
      new URLSearchParams({ term: q, entity: 'song', limit: 15, country }), signal, 8000)));
  const out = [];
  for (const j of lists) for (const r of ((j && j.results) || [])) {
    if (!r.trackName) continue;
    out.push({ trackName: r.trackName, artistName: r.artistName || '',
      albumName: r.collectionName || '', duration: Math.round((r.trackTimeMillis || 0) / 1000),
      artwork: (r.artworkUrl100 || '').replace('100x100', '600x600'),
      plainLyrics: '', syncedLyrics: '', _src: 'itunes' });
  }
  return out;
}
async function fetchSuggestions(q, signal, opts) {
  const key = normKey(q);
  if (suggestCache.has(key)) return suggestCache.get(key);
  const cachedHits = fastCacheGet('suggest', key);
  if (cachedHits && cachedHits.length) { suggestCache.set(key, cachedHits); return cachedHits; }
  const lrclib = (params) => fetchJsonSignal(
    'https://lrclib.net/api/search?' + new URLSearchParams(params), signal, 8000)
    .then((j) => (Array.isArray(j) ? j : []));
  // Stage 1: LRCLIB (q/track/artist) + iTunes parallel
  let all = (await Promise.all([
    lrclib({ q }), lrclib({ track_name: q }), lrclib({ artist_name: q }),
    fetchItunesSongs(q, signal),
  ])).flat();
  let out = rankSuggestions(all, q);
  // v60 fast mode (task auto-select): pakka match mil gaya toh variants/
  // YouTube stages ka wait nahi — gaana turant select hoga.
  if (opts && opts.fast && out.length &&
      tokenCover(q, cleanTrackName(out[0].trackName) + ' ' + (out[0].artistName || '')) >= 0.8) {
    suggestCache.set(key, out); fastCacheSet('suggest', key, trimHitsForCache(out), 7 * 864e5); return out;
  }
  // Stage 2: kam mile ya upar synced lyrics wala na ho toh variants —
  // 'tum hii ho' par iTunes mil jata hai par synced Arijit variant se aata hai
  if (out.length < 6 || !out.slice(0, 3).some((h) => h.syncedLyrics)) {
    const variants = queryVariants(q).filter((v) => normKey(v) !== normKey(q) || /[^\x00-\x7F]/.test(v))
      .sort((a, b) => (/[^\x00-\x7F]/.test(b) ? 1 : 0) - (/[^\x00-\x7F]/.test(a) ? 1 : 0)).slice(0, 5);
    const more = (await Promise.all(variants.flatMap((v, i) =>
      i < 2 ? [lrclib({ q: v }), lrclib({ track_name: v })] : [lrclib({ q: v })]))).flat();
    all = all.concat(more);
    out = rankSuggestions(all, q);
    if (out.length < 6) {
      const it = (await Promise.all(variants.slice(0, 3)
        .map((v) => fetchItunesSongs(v, signal)))).flat();
      all = all.concat(it);
      out = rankSuggestions(all, q);
    }
  }
  // Stage 3: kam mile ya koi pakka match na ho (low-view gaane catalog me
  // nahi hote, unrelated hits bhar jate hain) — YouTube results bhi
  // suggestion ban jayein, select par captions/Whisper se lyrics+audio.
  const strong = out.slice(0, 3).some((h) =>
    tokenCover(q, cleanTrackName(h.trackName) + ' ' + (h.artistName || '')) >= 0.85);
  if (out.length < 6 || !strong) {
    try {
      const qw = q.trim().split(/\s+/);
      const quoted = qw.length >= 3
        ? '"' + qw.slice(0, Math.max(2, qw.length - 2)).join(' ') + '" ' + qw.slice(Math.max(2, qw.length - 2)).join(' ') + ' song'
        : '"' + q + '" song';
      const ytQueries = [...new Set([q, quoted, q + ' song',
        ...queryVariants(q).filter((v) => normKey(v) !== normKey(q) || /[^\x00-\x7F]/.test(v))
          .sort((a, b) => (/[^\x00-\x7F]/.test(b) ? 1 : 0) - (/[^\x00-\x7F]/.test(a) ? 1 : 0)).slice(0, 3)])].slice(0, 6);
      const vids = (await Promise.all(ytQueries.map((v) => fetchYouTubeResults(v)))).flat();
      const ytHits = vids.filter((v) => v.duration >= 45 && v.duration <= 900).map((v) => {
        const parsed = parseSongQuery(v.title, v.author);
        return { trackName: cleanTrackName(parsed.tracks[0] || v.title),
          artistName: v.author || parsed.artists[0] || '', albumName: '',
          duration: v.duration || 0, plainLyrics: '', syncedLyrics: '',
          _src: 'youtube', _ytId: v.id, _ytTitle: v.title, artwork: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg' };
      });
      all = all.concat(ytHits);
      out = rankSuggestions(all, q);
    } catch (e) { /* YouTube best-effort */ }
  }
  if (out.length) { suggestCache.set(key, out); fastCacheSet('suggest', key, trimHitsForCache(out), 7 * 864e5); }
  return out;
}
// ---- v43: song select karte hi YouTube link automatic aa jaye ----
// Pehle turant YouTube search link box me (select karte hi link dikhe),
// phir background me asli watch link search karke wahi box me badal do.
// Search ke liye bina-key public YouTube frontends (CORS wale) — dono
// parallel, ek fail ho toh dusra; dono fail toh search link hi rehta hai,
// kabhi 'Ye YouTube link samajh nahi aaya' wala error nahi aata.
let ytAutoSeq = 0, ytSelectedSong = null;
const ytLinkCache = new Map();
function ytSearchUrl(song) {
  const q = [song && song.trackName, song && song.artistName, 'official']
    .filter(Boolean).join(' ').trim() || (song && song.title) || '';
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
}
function ytSearchQueryOf(url) {
  const m = String(url || '').match(/youtube\.com\/results\?[^#]*search_query=([^&#]+)/i);
  if (!m) return '';
  try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).trim(); } catch (e) { return ''; }
}
function scoreYouTubeHit(v, song) {
  const vt = normKey(v.title), va = normKey(v.author);
  const track = normKey(song.trackName || song.title || '');
  if (!vt || !track) return -999;
  const tWords = track.split(' ').filter((w) => w.length > 1);
  const hitWords = tWords.filter((w) => vt.split(' ').some((x) => wordFuzzy(w, x) >= 0.82));
  if (vt.includes(track)) var sc = 60;
  else if (tWords.length && hitWords.length / tWords.length >= 0.7) sc = 42;
  else return -999; // gaane ka naam hi nahi — galat video nahi lagega
  const artists = String(song.artistName || '').split(/\s*,\s*|\s+&\s+|\s+feat\.?\s+/i).filter(Boolean);
  for (const a of artists) {
    const na = normKey(a); if (!na) continue;
    if (va === na || va.includes(na) || tokenCover(a, v.author) >= 0.8) { sc += 25; break; }
    if (vt.includes(na) || tokenCover(a, v.title) >= 0.8) { sc += 16; break; }
  }
  if (/\bofficial\b/.test(vt)) sc += 12;
  if (/\b(music video|official audio|full song)\b/.test(vt)) sc += 6;
  if (/\bvevo\b/.test(va) || /\btopic\b/.test(va)) sc += 8;
  const bad = ['cover','karaoke','instrumental','live','concert','remix','slowed','reverb',
    'sped','nightcore','8d','reaction','tutorial','status','shorts','mashup','lofi','lo fi',
    'duet','reprise'];
  const asked = bad.some((w) => track.includes(w));
  // Galat version (cover/remix/duet…) kabhi auto nahi lagega — aisa hi
  // mile toh search link rehta hai, user khud chun sakta hai.
  if (!asked && bad.some((w) => (' ' + vt + ' ').includes(' ' + w + ' '))) return -999;
  // v83: gaane ke link ke naam par ASMR/horror/podcast video kabhi
  // auto nahi lagega (gaane ke apne naam me woh shabd ho toh alag).
  if (window.TrendingSongs && TrendingSongs.isNonSong &&
      TrendingSongs.isNonSong({ trackName: v.title, artistName: v.author }) &&
      !TrendingSongs.isNonSong({ trackName: song.trackName || song.title || '' })) return -999;
  if (/\blyrics?\b/.test(vt) || /\blyrical\b/.test(vt)) sc -= 8;
  const dur = +v.duration || 0, want = +song.duration || 0;
  if (dur && dur < 60) sc -= 45; // Shorts/clip nahi, pura gaana chahiye
  if (dur > 900) sc -= 20;
  if (dur && want) {
    const diff = Math.abs(dur - want);
    sc += diff <= 3 ? 18 : diff <= 8 ? 14 : diff <= 15 ? 8 : diff <= 30 ? 3 : diff > 60 ? -26 : -10;
  }
  return sc;
}
async function fetchYouTubeResults(q) {
  const sources = [
    'https://yt.chocolatemoo53.com/api/v1/search?type=video&q=' + encodeURIComponent(q),
    'https://inv.nadeko.net/api/v1/search?type=video&q=' + encodeURIComponent(q),
    'https://pipedapi.ducks.party/search?filter=videos&q=' + encodeURIComponent(q),
    'https://api.piped.private.coffee/search?filter=videos&q=' + encodeURIComponent(q),
  ];
  const lists = await Promise.all(sources.map(async (u) => {
    const ctl = new AbortController();
    const killer = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(u, { signal: ctl.signal });
      if (!r.ok) return [];
      const j = await r.json();
      const items = Array.isArray(j) ? j : (j && j.items) || [];
      return items.map((it) => ({
        id: it.videoId || ((String(it.url || '').match(/[?&]v=([A-Za-z0-9_-]{6,})/) || [])[1] || ''),
        title: it.title || '', author: it.author || it.uploaderName || '',
        duration: +(it.lengthSeconds || it.duration) || 0,
      })).filter((v) => v.id && v.title);
    } catch (e) { return []; } finally { clearTimeout(killer); }
  }));
  const byId = new Map();
  for (const v of lists.flat()) if (!byId.has(v.id)) byId.set(v.id, v);
  return [...byId.values()];
}
async function searchYouTubeLink(song) {
  const q = [song.trackName || song.title, song.artistName].filter(Boolean).join(' ').trim();
  if (!q) return null;
  const key = normKey(q);
  if (ytLinkCache.has(key)) return ytLinkCache.get(key);
  const cachedUrl = fastCacheGet('ytlink', key);
  if (cachedUrl) { ytLinkCache.set(key, cachedUrl); return cachedUrl; }
  const results = await fetchYouTubeResults(q);
  let best = null, bestScore = -999;
  for (const v of results) {
    const sc = scoreYouTubeHit(v, song);
    if (sc > bestScore) { bestScore = sc; best = v; }
  }
  const url = best && bestScore >= 40 ? 'https://www.youtube.com/watch?v=' + best.id : null;
  if (url) { ytLinkCache.set(key, url); fastCacheSet('ytlink', key, url, 30 * 864e5); }
  return url;
}
async function autoFillYouTubeLink(song, gen) {
  if (!song || !(song.trackName || song.title)) return null;
  ytSelectedSong = song;
  const my = ++ytAutoSeq;
  const box = $('yturl'), msg = $('ytmsg');
  // Select karte hi link box me aa jaye (search link), watch link peeche se.
  if (box) box.value = ytSearchUrl(song);
  if (msg) { msg.className = 'hint'; msg.textContent = '🔎 YouTube link dhoondh raha hai…'; }
  const url = await withTimeout(searchYouTubeLink(song).catch(() => null), 20000, null);
  if (my !== ytAutoSeq || !isCurrentSong(gen)) return null; // beech me dusra gaana select ho gaya
  if (url) {
    if (box) box.value = url;
    ytLastId = ytVideoId(url) || ytLastId; // lyrics pehle se lage hain, dobara fetch nahi
    if (msg) { msg.className = 'hint ok'; msg.textContent = '✅ YouTube link aa gaya'; }
  } else if (msg) {
    msg.className = 'hint ok'; msg.textContent = '✅ YouTube search link ready hai';
  }
  return url;
}
// ---- v58: recent songs history (ek tap me wahi gaana dobara) ----
// v62: Recent me sirf top 3 gaane rahenge (sabse naye pehle).
const RECENT_KEY = 'lcv_recent_songs_v1';
const RECENT_MAX = 3;
function recentSongs() { try { const a = JSON.parse(localStorageGet(RECENT_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.trackName).slice(0, RECENT_MAX) : []; } catch (e) { return []; } }
function saveRecentSong(hit) {
  try {
    const item = { trackName: hit.trackName || '', artistName: hit.artistName || '', albumName: hit.albumName || '',
      duration: hit.duration || 0, artwork: hit.artwork || (hit._ytId ? 'https://i.ytimg.com/vi/' + hit._ytId + '/hqdefault.jpg' : ''),
      plainLyrics: String(hit.plainLyrics || '').slice(0, 12000), syncedLyrics: String(hit.syncedLyrics || '').slice(0, 16000),
      _src: hit._src || '', _ytId: hit._ytId || '', at: Date.now() };
    if (!item.trackName) return recentSongs();
    const key = normKey(item.trackName) + '|' + normKey(item.artistName);
    const list = [item, ...recentSongs().filter((x) => normKey(x.trackName) + '|' + normKey(x.artistName) !== key)].slice(0, RECENT_MAX);
    try { localStorageSet(RECENT_KEY, JSON.stringify(list)); }
    catch (e) { localStorageSet(RECENT_KEY, JSON.stringify(list.map((x) => ({ ...x, plainLyrics: '', syncedLyrics: '' })))); }
    renderRecentSongs();
    return list;
  } catch (e) { return []; }
}
function renderRecentSongs() {
  const box = $('recentbox'), list = $('recentlist'); if (!box || !list) return;
  const items = recentSongs();
  // v62 migration: purani list me 3 se zyada hon toh storage bhi top 3 par trim kar do
  try { const raw = JSON.parse(localStorageGet(RECENT_KEY) || '[]'); if (Array.isArray(raw) && raw.filter((x) => x && x.trackName).length > RECENT_MAX) localStorageSet(RECENT_KEY, JSON.stringify(items)); } catch (e) {}
  box.hidden = !items.length; list.innerHTML = '';
  items.forEach((hit) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'recent-chip';
    b.title = [hit.artistName, hit.trackName].filter(Boolean).join(' - ');
    if (hit.artwork) { const im = document.createElement('img'); im.src = hit.artwork; im.alt = ''; im.loading = 'lazy'; im.onerror = () => im.remove(); b.appendChild(im); }
    const s = document.createElement('span'); s.textContent = hit.trackName; b.appendChild(s);
    b.addEventListener('click', () => pickSuggestion(hit));
    list.appendChild(b);
  });
}
// ---- v69: 🔥 Trending gaana auto select ----
// Ek button: click par hi (app open me) trending sources parallel check
// hote hain — Apple Music India most-played + YouTube trending/search —
// phir best gaana khud select hota hai aur existing flow se lyrics +
// YouTube link + audio automatic aata hai. Background me kuch nahi chalta,
// saved API keys ko haath nahi lagta. Dobara dabane par agla trending
// gaana milega (last wala yaad rehta hai, recent top-3 bhi avoid hota hai).
const TRENDING_LAST_KEY = 'lcv_trending_last_v1';
// v86: trending history persistent — last 30 auto-selected gaane
// yaad rahenge (reload ke baad bhi), taaki wahi Kesariya/Perfect
// cycle repeat na ho. Ye alag storage key hai; saved API keys
// (lcv_api_keys_v1) ko haath nahi lagta, kabhi delete nahi hoti.
const TRENDING_HISTORY_KEY = 'lcv_trending_history_v1';
function trendingHistory() {
  const T9 = window.TrendingSongs;
  try {
    const raw = JSON.parse(localStorageGet(TRENDING_HISTORY_KEY) || '[]');
    let list = T9 && T9.normalizeHistory ? T9.normalizeHistory(raw) : [];
    if (!list.length) {
      // Migration: purane last + recent top-3 se seed karo (purane
      // timestamp ke saath, taaki ye pehle ghumein, hamesha block na hon).
      const seed = [];
      recentSongs().slice().reverse().forEach((h, i) => {
        if (T9) seed.push({ key: T9.keyOf(h), at: 1000 + i });
      });
      const last = localStorageGet(TRENDING_LAST_KEY) || '';
      if (last) seed.push({ key: last, at: 2000 });
      list = T9 && T9.normalizeHistory ? T9.normalizeHistory(seed) : [];
      if (list.length) { try { localStorageSet(TRENDING_HISTORY_KEY, JSON.stringify(list)); } catch (e) {} }
    }
    return list;
  } catch (e) { return []; }
}
function recordTrendingHistory(pick) {
  const T9 = window.TrendingSongs;
  if (!T9 || !pick) return;
  try {
    let list = trendingHistory();
    // Enrich ke baad naam/artist spelling badal sakti hai — dono
    // keys record karo taaki agle press par wahi gaana pehchana jaye.
    if (pick._trendKey) list = T9.recordHistory(list, pick._trendKey, Date.now() - 1);
    list = T9.recordHistory(list, T9.keyOf(pick), Date.now());
    localStorageSet(TRENDING_HISTORY_KEY, JSON.stringify(list.slice(-30)));
    localStorageSet(TRENDING_LAST_KEY, T9.keyOf(pick)); // purana signal bhi rakho
  } catch (e) {}
}
let trendingBusy = false;
const TRENDING_CACHE_KEY='lcv_trending_cache_v103';
async function fetchTrendingCandidates(force) {
  const T9 = window.TrendingSongs;
  if (!T9) return [];
  if (!force) {
    try { const cache=JSON.parse(localStorageGet(TRENDING_CACHE_KEY)||'null');
      if(cache && T9.cacheState(cache).fresh && Array.isArray(cache.items) && cache.items.length){
        S.trendingSourceInfo=T9.cacheLabel?T9.cacheLabel(cache):'Cache · sources: '+(cache.sources||[]).join(', ');
        return cache.items;
      } } catch(e){}
  }
  const itunes=(term,region,label)=>fetchJsonSignal('https://itunes.apple.com/search?'+new URLSearchParams({term,country:'IN',media:'music',entity:'song',limit:'25',lang:'en_in'}),null,8000)
    .then(j=>T9.parseITunes(j,'trending-itunes-'+label,region)).catch(()=>[]);
  const jobs = [
    fetchJsonSignal('https://rss.applemarketingtools.com/api/v2/in/music/most-played/50/songs.json', null, 8000)
      .then((j) => T9.parseAppleRss(j, 'trending-apple-in')).catch(() => []),
    fetchJsonSignal('https://rss.applemarketingtools.com/api/v2/us/music/most-played/50/songs.json', null, 8000)
      .then((j) => T9.parseAppleRss(j, 'trending-apple-us')).catch(() => []),
    itunes('Kannada song','Kannada','kannada'), itunes('Hindi song','Hindi','hindi'),
    itunes('Telugu song','Telugu','telugu'), itunes('Tamil song','Tamil','tamil'),
    itunes('English song','English','english'),
    fetchJsonSignal('https://yt.chocolatemoo53.com/api/v1/trending?region=IN&type=Music', null, 8000)
      .then((j) => T9.parseVideoItems(Array.isArray(j) ? j : (j && j.items) || [], 'trending-youtube')).catch(() => []),
  ];
  const lists = await Promise.all(jobs);
  let items=T9.rankFresh(lists.flat(),{history:trendingHistory()});
  const at=Date.now(), sources=[...new Set(items.map(x=>x._src).filter(Boolean))];
  if(items.length){S.trendingSourceInfo='Live refresh · abhi · '+new Date(at).toLocaleString('en-IN')+' · sources: '+sources.join(', ');
  try{localStorageSet(TRENDING_CACHE_KEY,JSON.stringify({at,sources,items:items.slice(0,120)}));}catch(e){}}
  else S.trendingSourceInfo='Live source se kuch nahi aaya · static fallback (live trending nahi)';
  return items;
}
async function autoSelectTrendingSong(force) {
  if (trendingBusy) return false;
  const T9 = window.TrendingSongs;
  const btn = $('trendingbtn'), msg = $('trendingmsg');
  if (!T9) { if (msg) msg.textContent = '🔥 Trending abhi load nahi hua — page refresh karke try karo'; return false; }
  trendingBusy = true;
  beginNewSong('Trending gaana'); // v82 dhoondhte waqt bhi purana gaana nahi dikhega
  if (btn) { btn.disabled = true; btn.textContent = '🔥 Trending gaana dhoondh raha hai…'; }
  if (msg) { msg.className = 'hint'; msg.textContent = '🔥 Aaj ka trending gaana khud select ho raha hai…'; }
  try {
    const recentKeys = recentSongs().map((h) => T9.keyOf(h));
    const lastKey = localStorageGet(TRENDING_LAST_KEY) || '';
    const history = trendingHistory(); // v86 last 30 trending gaane, reload ke baad bhi
    let pool = [];
    try { pool = await withTimeout(fetchTrendingCandidates(force), 15000, []); } catch (e) { pool = []; }
    let ranked = T9.choose(pool.concat(T9.FALLBACK), { recentKeys, lastKey, history });
    if (!ranked.length) ranked = T9.choose(T9.FALLBACK, {});
    // Upar ke candidates ko lyrics se enrich karo (synced wala jeetega) —
    // v87 top 8, parallel. Final pick sirf wahi jiske lyrics mile —
    // lyrics nahi = faltu audio risk, skip karke agla gaana.
    const top = ranked.slice(0, 8);
    const enriched = await withTimeout(Promise.all(top.map(async (c) => {
      try {
        const q = [c.trackName, c.artistName].filter(Boolean).join(' ');
        const hits = await fetchSuggestions(q, null, { fast: true });
        // Sakht pehchan: naam + artist dono milen tabhi lyrics lagenge.
        // Pehle sirf naam ka loose match tha aur purana _ytId chipka
        // rehta tha — dusre gaane ke lyrics, is gaane ka audio
        // (2026-12-17 mismatch). Ab alag gaana = lyrics nahi, aur
        // pehchan badli toh purana video link bhi nahi rakhenge;
        // sahi gaane ka link naam se khud dhoondha jayega.
        const hit = (hits || []).find((h) => T9.sameSong(c, {
          trackName: cleanTrackName(h.trackName), artistName: h.artistName || '',
        }));
        if (!hit) return c;
        return { ...c,
          trackName: cleanTrackName(hit.trackName) || c.trackName,
          artistName: hit.artistName || c.artistName,
          albumName: hit.albumName || c.albumName || '',
          duration: hit.duration || c.duration || 0,
          artwork: hit.artwork || c.artwork || '',
          plainLyrics: hit.plainLyrics || c.plainLyrics || '',
          syncedLyrics: hit.syncedLyrics || c.syncedLyrics || '',
          _ytId: hit._ytId || c._ytId || '' };
      } catch (e) { return c; }
    })), 15000, top);
    const withLyrics = (enriched || []).filter((c) => T9.hasLyrics && T9.hasLyrics(c));
    let final = withLyrics.length
      ? T9.choose(withLyrics, { recentKeys, lastKey, history, requireLyrics: true, preferKey: ranked[0] && (ranked[0]._trendKey || T9.keyOf(ranked[0])) })
      : [];
    // Ek bhi candidate ke lyrics na mile toh faltu audio select karne
    // ke bajaye known fallback gaane (Alfaaz/Kesariya/...) — ye pakke
    // gaane hain, inke lyrics pickSuggestion khud le aayega.
    if (!final.length) final = T9.choose(T9.FALLBACK, { recentKeys, lastKey, history });
    const candidates = final.slice(0, 3);
    if (!candidates.length) throw new Error('no trending candidate');
    // v82: ek candidate ka audio atke/na aaye toh agla trending khud try —
    // purana gaana screen par kabhi nahi, dead-end bhi nahi.
    for (let ci = 0; ci < candidates.length; ci++) {
      const pick = candidates[ci];
      recordTrendingHistory(pick); // v86 attempt bhi history me — agla press alag gaana
      S.trendingPart = true; S.trendingPending = true; S.trendingSeg = null; S.trendingSegKey = ''; S.pickedStart = false;
      const title = [pick.artistName, pick.trackName].filter(Boolean).join(' - ');
      if (msg) { msg.className = 'hint ok'; msg.textContent = '🔥 Trending select: ' + title + (' ('+((T9.freshnessLabel&&T9.freshnessLabel(pick,{returning:pick._returningTrend}).label)||pick._trendLabel||'source time nahi')+')') + ' — '+(S.trendingSourceInfo||'source time nahi')+' — lyrics/link/audio automatic'; }
      toast('🔥 Trending: ' + title);
      const audioOk = await pickSuggestion(pick, { audioTimeout: 30000 });
      const seg = applyTrendingSegment();
      if (seg) { if (!trySyncedTiming()) rebuild(); scrollLyricsToClip(); }
      if (audioOk || S.buf) return true;
      if (ci < candidates.length - 1 && msg) {
        msg.className = 'hint';
        msg.textContent = '🔥 Is gaane ka audio nahi aaya — agla trending gaana try kar raha hu…';
      }
    }
    if (msg) { msg.className = 'hint err'; msg.textContent = '🔥 Trending gaano ka audio nahi aaya — phir dabao ya gaana search kar lo (purana gaana hata diya hai)'; }
    return false;
  } catch (e) {
    if (msg) { msg.className = 'hint'; msg.textContent = '🔥 Trending nahi mila — net check karke phir dabao, ya gaana search kar lo'; }
    return false;
  } finally {
    trendingBusy = false;
    if (!S.buf) S.audioLoading = false;
    if (btn) { btn.disabled = false; btn.textContent = '🔥 Trending gaana auto select'; }
  }
}
{ const tb = $('trendingbtn'); if (tb) tb.addEventListener('click', () => autoSelectTrendingSong(false)); const rb=$('trendingrefresh'); if(rb) rb.addEventListener('click',()=>autoSelectTrendingSong(true)); }
// ---- v58: duet / 2 singer alag colour (auto detect + manual toggle) ----
function duetDetect(artist, lyrics) {
  const a = String(artist || '');
  const parts = a.split(/\s*,\s*|\s+&\s+|\s+feat\.?\s+|\s+ft\.?\s+|\s+x\s+|\s+vs\.?\s+/i).filter((x) => x.trim().length > 1);
  if (parts.length >= 2) return true;
  const l = String(lyrics || '');
  if (/\b(male|female|boy|girl|singer\s*[12]|duet)\b/i.test(l) && /\[[^\]]*(male|female|boy|girl|singer|duet)[^\]]*\]|\((male|female|boy|girl)\)/i.test(l)) return true;
  const labels = new Set([...l.matchAll(/^\s*\[([^\]]{2,30})\]\s*$/gm)].map((m) => m[1].trim().toLowerCase()));
  return labels.size >= 2;
}
// ---- v63: bubble emoji toggle (default Off) + programming language ----
function markBubbleBtn() { const b = $('bubblebtn'); if (b) { b.textContent = '🫧 Bubble emoji: ' + (S.bubbleOn ? 'On' : 'Off'); b.classList.toggle('on', !!S.bubbleOn); } }
function setBubble(on, manual) {
  S.bubbleOn = !!on;
  if (manual) { S.bubbleManual = true; localStorageSet('lcv_bubble_emoji', on ? '1' : '0'); }
  markBubbleBtn();
}
const CODE_LANG_LABEL = { c: 'C', cpp: 'C++', python: 'Python', javascript: 'JavaScript', java: 'Java', html: 'HTML' };
function markCodeLangBtns() {
  document.querySelectorAll('#codelangbtns button').forEach((b) => b.classList.toggle('on', b.dataset.codelang === S.codeLang));
}
function setCodeLang(lang, manual) {
  if (!CODE_LANG_LABEL[lang]) return;
  S.codeLang = lang;
  if (manual) localStorageSet('lcv_code_lang', lang);
  markCodeLangBtns();
}
function markDuetBtn() { const b = $('duetbtn'); if (b) { b.textContent = '👥 Duet colour: ' + (S.duetOn ? 'On 💗💙' : 'Off'); b.classList.toggle('on', !!S.duetOn); } }
function autoDuet(artist, lyrics) {
  if (!S.duetManual && duetDetect(artist, lyrics)) S.duetOn = true;
  markDuetBtn();
}
function resetClipForNewSong(hit) {
  // v79: naya gaana = naya hissa. Purane gaane ka clip (jaise 2:23-2:53)
  // naye gaane par carry nahi hoga — preview blank pad jata tha.
  const key = ((hit && hit.artistName) || '') + '|' + ((hit && hit.trackName) || '');
  const norm = key.toLowerCase().replace(/[^a-z0-9|]+/g, ' ').trim();
  if (norm && S.songKey === norm) return false;
  S.songKey = norm;
  S.pickedStart = false; S.trendingSeg = null; S.trendingSegKey = '';
  if (S.durMode === 'custom' && !S.trendingPart) { S.durMode = '30'; S.len = 30; }
  if (S.durMode !== 'full') S.len = +(S.durMode || 30) || 30;
  S.start = 0; S.taps = []; S.clipResetPending = true;
  clearAsrResult(); autoHash = '';
  if ($('start')) $('start').value = S.start;
  if ($('len')) $('len').value = S.len;
  return true;
}
window.__lcvResetClip = resetClipForNewSong;
function pickSuggestion(hit, opts) {
  // v74: trending button se aaya pick hi trending-duration rakhega;
  // khud search/recent se chuna gaana purana trending mode nahi lega.
  if (S.trendingPending) S.trendingPending = false; else clearTrendingPart();
  const cleanTrack = cleanTrackName(hit.trackName) || hit.trackName || '';
  const title = [hit.artistName, cleanTrack].filter(Boolean).join(' - ');
  const gen = beginNewSong(title); // v82 purana audio/waveform/lyrics/preview turant saaf
  resetClipForNewSong(hit); // v79 purana clip naye gaane par nahi
  const audioTimeout = (opts && opts.audioTimeout) || 60000;
  const plain = hit.plainLyrics || String(hit.syncedLyrics || '').replace(/\[\d+:\d+(?:\.\d+)?\]/g, '');
  if ($('songsearch')) $('songsearch').value = title;
  if ($('title')) $('title').value = String(cleanTrack || title).slice(0, 28);
  const msg = $('lyrmsg');
  const songObj = {
    trackName: cleanTrack || title, artistName: hit.artistName || '',
    duration: hit.duration || 0, title,
  };
  if (hit.duration) lyricsSongDur = hit.duration;
  // v59: ye metadata pehle galat function me chala gaya tha
  S.songTitle = cleanTrack || title; S.songArtist = hit.artistName || '';
  S.artwork = hit.artwork || (hit._ytId ? 'https://i.ytimg.com/vi/' + hit._ytId + '/hqdefault.jpg' : '');
  saveRecentSong(hit); autoDuet(hit.artistName, plain);
  const finishAudio = async (url) => {
    if (!isCurrentSong(gen)) return false;
    let id = hit._ytId || ytVideoId(url || '');
    if (!id) { const u2 = await autoFillYouTubeLink(songObj, gen).catch(() => null); id = ytVideoId(u2 || ''); }
    if (!isCurrentSong(gen)) return false;
    if(id) saveRecentSong({...hit,_ytId:id,plainLyrics:plain,syncedLyrics:hit.syncedLyrics||''});
    let ok = id && await autoFetchAudio(songObj, id, gen, audioTimeout);
    if (!ok && id && isCurrentSong(gen) && audioTimeout > 30000) { await new Promise((r) => setTimeout(r, 2500)); ok = await autoFetchAudio(songObj, id, gen, audioTimeout); }
    if (ok && isCurrentSong(gen) && !$('lyrics').value.trim()) autoWhisperLyrics();
    if (isCurrentSong(gen)) S.audioLoading = false;
    return !!ok;
  };
  if (plain.trim()) {
    setLyrics(plain, title, hit.syncedLyrics || '', hit.duration || 0,
      { track: cleanTrack, artist: hit.artistName || '', id: hit._ytId || '', source: 'search' });
    if (msg) { msg.className = 'hint ok'; msg.textContent = T('lyr_found', title); }
    toast('🎵 ' + title);
    if (hit._ytId) {
      ytSelectedSong = songObj; ytLastId = hit._ytId;
      if ($('yturl')) $('yturl').value = 'https://www.youtube.com/watch?v=' + hit._ytId;
      return finishAudio('');
    }
    return autoFillYouTubeLink(songObj, gen).then(finishAudio);
  }
  // v56: gaana mila par lyrics LRCLIB par nahi (obscure) — pehle link/audio
  // automatic, saath me lyrics chain (LRCLIB variants -> lyrics.ovh ->
  // YouTube captions) backend me; phir bhi na mile toh Whisper.
  if ($('songname')) $('songname').value = title;
  if (msg) { msg.className = 'hint'; msg.textContent = '🎵 Gaana mil gaya — lyrics la raha hu…'; }
  toast('🎵 ' + title);
  const linkP = hit._ytId
    ? Promise.resolve('https://www.youtube.com/watch?v=' + hit._ytId)
    : autoFillYouTubeLink(songObj, gen).catch(() => null);
  if (hit._ytId) {
    ytSelectedSong = songObj; ytLastId = hit._ytId;
    if ($('yturl')) $('yturl').value = 'https://www.youtube.com/watch?v=' + hit._ytId;
    const ym = $('ytmsg');
    if (ym) { ym.className = 'hint ok'; ym.textContent = '✅ YouTube link aa gaya'; }
  }
  const lyricsP = withTimeout(fetchLyricsSmart(title, hit.artistName || '').catch(() => null), 30000, null)
    .then((got) => {
      if (!isCurrentSong(gen)) return false; // purane gaane ke lyrics naye par nahi
      if (got && got.plain && got.plain.trim()) {
        setLyrics(got.plain, got.title || title, got.synced || '', got.duration || hit.duration || 0,
          { track: got.track, artist: got.artist, source: got.source });
        if (msg) { msg.className = 'hint ok'; msg.textContent = T('lyr_found', got.title || title); }
        return true;
      }
      return false;
    });
  return Promise.all([linkP.then(finishAudio), lyricsP])
    .then(([audioOk, lyrOk]) => {
      if (isCurrentSong(gen) && !lyrOk && audioOk && !$('lyrics').value.trim()) autoWhisperLyrics();
      return audioOk;
    });
}
function attachSongSuggest(input) {
  if (!input) return;
  const box = document.createElement('div');
  box.className = 'suggest-box'; box.hidden = true;
  box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Related songs');
  const anchor = input.id === 'songname' ? (input.closest('.row') || input) : input;
  anchor.after(box);
  let timer = null, seq = 0, ctl = null, items = [], active = -1;
  const hide = () => { box.hidden = true; active = -1; };
  const mark = () => [...box.querySelectorAll('.suggest-item')].forEach((el, i) => {
    el.classList.toggle('on', i === active);
    if (i === active) el.scrollIntoView({ block: 'nearest' });
  });
  const showText = (txt) => {
    box.innerHTML = ''; const d = document.createElement('div');
    d.className = 'suggest-empty'; d.textContent = txt; box.appendChild(d); box.hidden = false;
  };
  const render = (hits) => {
    items = hits; active = -1; box.innerHTML = '';
    if (!hits.length) { showText('Koi gaana nahi mila — naam thoda badal ke try karo'); return; }
    hits.forEach((hit, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'suggest-item'; b.setAttribute('role', 'option');
      const ico = document.createElement('span'); ico.className = 'suggest-ico';
      if (hit.artwork) { const im = document.createElement('img'); im.src = hit.artwork; im.alt = ''; im.loading = 'lazy'; im.style.cssText = 'width:42px;height:42px;border-radius:10px;object-fit:cover;display:block'; im.onerror = () => { ico.textContent = '🎵'; }; ico.appendChild(im); }
      else ico.textContent = '🎵';
      const main = document.createElement('span'); main.className = 'suggest-main';
      const t = document.createElement('b'); t.textContent = hit.trackName || '';
      const sub = document.createElement('small');
      sub.textContent = [hit.artistName, hit.albumName, suggestFmtDur(hit.duration)].filter(Boolean).join(' • ');
      main.append(t, sub); b.append(ico, main);
      if (hit.syncedLyrics) {
        const badge = document.createElement('span');
        badge.className = 'suggest-badge'; badge.textContent = '⏱ Sync';
        b.appendChild(badge);
      } else if (hit._src) {
        const badge = document.createElement('span');
        badge.className = 'suggest-badge'; badge.textContent = '🎵 Song';
        b.appendChild(badge);
      }
      b.addEventListener('mousedown', (e) => { e.preventDefault(); hide(); pickSuggestion(hit); });
      b.addEventListener('click', (e) => { e.preventDefault(); hide(); pickSuggestion(hit); });
      b.addEventListener('mouseenter', () => { active = i; mark(); });
      box.appendChild(b);
    });
    box.hidden = false;
  };
  const search = async () => {
    const q = input.value.trim();
    if (q.length < 2) { hide(); return; }
    const my = ++seq;
    if (ctl) ctl.abort();
    ctl = new AbortController();
    const killer = setTimeout(() => ctl.abort(), 9000);
    showText('🔎 Related songs dhoondh raha hai…');
    try {
      const hits = await fetchSuggestions(q, ctl.signal);
      if (my === seq && input.value.trim() === q) render(hits);
    } catch (e) {
      if (my === seq && !(e && e.name === 'AbortError')) showText('Search nahi hua — net check karke phir type karo');
    } finally { clearTimeout(killer); }
  };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    // Seekha hua search turant dikhao, naya search halka debounce
    if (q.length >= 2 && (suggestCache.has(normKey(q)) || fastCacheGet('suggest', normKey(q)))) search();
    else timer = setTimeout(search, 180);
  });
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2 && box.children.length) box.hidden = false; });
  input.addEventListener('blur', () => setTimeout(hide, 600));
  input.addEventListener('keydown', (e) => {
    if (box.hidden || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = e.key === 'ArrowDown'
        ? Math.min(items.length - 1, active + 1)
        : Math.max(0, active - 1);
      mark();
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault(); e.stopPropagation(); hide(); pickSuggestion(items[active]);
    } else if (e.key === 'Escape') hide();
  }, true);
}
attachSongSuggest($('songsearch'));
attachSongSuggest($('songname'));

$('lyrpaste').addEventListener('click', async () => {
  $('lyrics').focus();
  try {
    const txt = navigator.clipboard && await navigator.clipboard.readText();
    if (txt && txt.trim()) { setLyrics(txt); toast(T('lyr_pasted')); return; }
  } catch (e) { /* clipboard permission: user pastes manually, paste handler romanizes */ }
  toast(T('lyr_pastehint'));
});
function applyTranscript(txt) {
  const msg = $('transcriptmsg');
  const rawLines = window.TranscriptPaste ? TranscriptPaste.parseTranscript(txt) : [];
  if (rawLines.length < 2) { if (msg) { msg.className = 'hint err'; msg.textContent = '⚠️ Timestamp wali lines nahi mili. Format: 0:01 pehli line, 0:04 dusri line — ya SRT/VTT paste karo.'; } return false; }
  // Any language transcript -> English/Roman letters, timestamps preserved.
  if ($('romanize')) $('romanize').checked = true;
  const romanFn = window.RomanLyrics ? (x) => RomanLyrics.toRoman(x) : null;
  const lines = TranscriptPaste.romanizeLines ? TranscriptPaste.romanizeLines(rawLines, romanFn) : rawLines;
  const plain = lines.map((l) => l.text).join('\n');
  const lrc = TranscriptPaste.toLrc(lines);
  // Match clip to transcript if current clip does not cover it (video timing match).
  const firstT = lines[0].t, lastT = lines[lines.length-1].end || lines[lines.length-1].t + 3;
  if (S.buf && !S.pickedStart && (firstT < S.start || firstT >= S.start + S.len)) { // v40 user clip respect
    S.start = Math.max(0, Math.floor(firstT));
    S.len = Math.max(10, Math.min(60, Math.ceil(lastT - S.start)));
    if ($('start')) $('start').value = S.start;
    if ($('len')) $('len').value = S.len;
    updateRanges();
  }
  setLyrics(plain, $('songname').value.trim() || null, lrc);
  // Preserve end timestamps from SRT/VTT (LRC only carries starts).
  if (syncedTiming) syncedTiming.lines = lines.map((l) => ({ t: l.t, end: l.end, text: l.text }));
  const ok = trySyncedTiming();
  if (msg) { msg.className = 'hint ok'; msg.textContent = '✅ Transcript English/Roman me convert ho gaya: ' + lines.length + ' lines, timestamp timing video se match' + (ok ? ' — preview ready hai.' : ' — gaana/clip chunte hi timing lagegi.'); }
  toast('📜 Transcript Roman + timing lag gaya');
  return true;
}
$('lyrtranscript').addEventListener('click', () => {
  const box = $('transcriptbox'); box.hidden = !box.hidden;
  if (!box.hidden) $('transcript').focus();
});
$('transcriptgo').addEventListener('click', () => applyTranscript($('transcript').value));
$('transcript').addEventListener('paste', (e) => {
  const txt = e.clipboardData && e.clipboardData.getData('text');
  if (txt) setTimeout(() => applyTranscript(txt), 50);
});
$('lyrics').addEventListener('paste', (e) => {
  const txt = e.clipboardData && e.clipboardData.getData('text');
  if (!txt) return;
  e.preventDefault();
  if (window.TranscriptPaste && TranscriptPaste.parseTranscript(txt).length >= 2) { $('transcriptbox').hidden = false; $('transcript').value = txt; applyTranscript(txt); return; }
  setLyrics(txt);
  toast(T('lyr_pasted'));
});
$('lyrics').addEventListener('scroll', () => { $('lyrnums').scrollTop = $('lyrics').scrollTop; });
$('romanize').addEventListener('change', () => {
  const cur = $('lyrics').value;
  if (!romanOn()) { if (lyrOriginal) $('lyrics').value = lyrOriginal; }
  else { lyrOriginal = lyrOriginal && RomanLyrics.toRoman(lyrOriginal) === cur ? lyrOriginal : cur;
         $('lyrics').value = RomanLyrics.toRoman(lyrOriginal); }
  if (!S.lyricsManual) S.lyricsAutoText = $('lyrics').value;
  updateLyrNums(); updateLyrInfo(); S.taps = []; clearAsrResult(); rebuild(); scheduleAuto();
});

// ---- extras: templates, aspect, watermark/intro/outro, particles ----
const TEMPLATES = {
  romantic: { preset: 'rosewave', particles: false, intro: '' },
  sad:      { preset: 'oceanrain', particles: false, intro: '' },
  attitude: { preset: 'neonmass', particles: false, intro: '' },
  lofi:     { preset: 'sunsetlofi', particles: false, intro: '' },
  // Instagram coding-trend method: blue gradient, tilted dark editor, song_name.py,
  // def song(you):, Python lyric lines, autocomplete, AssertionError: False inside code
  trend:    { preset: 'trend', particles: false, intro: '', outro: '', clearFx: true }
};
document.querySelectorAll('#templates button').forEach((b) => b.addEventListener('click', () => {
  const t = TEMPLATES[b.dataset.tpl]; if (!t) return;
  S.preset = t.preset; S.presetPicked = true; S.moodManual = true; S.styleManual = true; if (b.dataset.tpl === 'trend') setCodeLang('python', false);
  $('fxparticles').checked = t.particles;
  if (t.clearFx) { $('intro').value = ''; $('outro').value = ''; $('wm').value = ''; }
  if (t.intro && !$('intro').value) $('intro').value = t.intro;
  if (t.outro && !$('outro').value) $('outro').value = t.outro;
  markPreset(); rebuild();
}));
// v70: normally hamesha Desktop mode; Phone sirf user ke select karne par.
function layoutMode() { const el = $('layoutmode'); return el && el.value === 'phone' ? 'phone' : 'desktop'; }
function aspectSize() {
  const base = +$('res').value, a = layoutMode() === 'desktop' ? '16:9' : $('aspect').value;
  if (a === '1:1') return { W: base, H: base };
  if (a === '16:9') return { W: Math.round(base * 16 / 9 / 2) * 2, H: base };
  return { W: base, H: Math.round(base * 16 / 9 / 2) * 2 };
}
function applyLayoutMode() {
  const desk = layoutMode() === 'desktop';
  document.querySelectorAll('#layoutbtns button').forEach((b) => b.classList.toggle('on', b.dataset.layout === layoutMode()));
  if (desk) $('aspect').value = '16:9'; else if ($('aspect').value === '16:9') $('aspect').value = '9:16';
  const fr = $('pvframe'); if (fr) fr.classList.toggle('desktop', desk);
  $('pvwrap').style.aspectRatio = desk ? '16/9' : $('aspect').value.replace(':', '/');
  $('pvwrap').style.maxWidth = desk || $('aspect').value === '16:9' ? '100%' : '306px';
  const tag = $('studiotag'); if (tag) tag.innerHTML = '<i></i>' + (desk ? '🖥️ Desktop VS Code · 16:9 · 30 FPS' : '📱 Phone · ' + escHtml($('aspect').value) + ' · 30 FPS');
  rebuild();
}
document.querySelectorAll('#layoutbtns button').forEach((b) => b.addEventListener('click', () => { $('layoutmode').value = b.dataset.layout; applyLayoutMode(); }));
$('aspect').addEventListener('change', () => {
  if ($('aspect').value !== '16:9' && layoutMode() === 'desktop') $('layoutmode').value = 'phone';
  applyLayoutMode();
});
['wm', 'intro', 'outro', 'fxparticles'].forEach((id) =>
  $(id).addEventListener('input', () => { if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration); }));
['fxparticles', 'fxtyping'].forEach((id) => { if ($(id)) $(id).addEventListener('change', () => { S.fxManual = true; }); });
let overlayEl = null, lastTypingWord = '';
function ensureOverlay() {
  if (!S.stage) { overlayEl = null; return null; }
  if (overlayEl && overlayEl.parentNode === S.stage) return overlayEl;
  overlayEl = document.createElement('div');
  overlayEl.setAttribute('style', "position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',monospace;z-index:20");
  S.stage.appendChild(overlayEl);
  return overlayEl;
}
function updateOverlay(t) {
  const el = ensureOverlay(); if (!el || !S.project) return;
  const W = S.project.width, H = S.project.height, dur = S.project.duration;
  let html = '';
  if ($('fxparticles').checked) {
    // v54 balanced particles: halke orbs + star sparkles, float +
    // twinkle (deterministic, preview = export).
    const PCOL = ['#ff8fc0', '#6ee7ff', '#c792ea', '#ffd166', '#8affc1', '#ffffff'];
    for (let i = 0; i < 20; i++) {
      const seed = Math.sin(i * 127.1) * 43758.5453, fx = seed - Math.floor(seed);
      const seed2 = Math.sin(i * 311.7) * 12543.21, fy = seed2 - Math.floor(seed2);
      const speed = 0.02 + (i % 7) * 0.011;
      const y = (((fy - t * speed) % 1) + 1) % 1 * H;
      const x = fx * W + Math.sin(t * 1.1 + i * 1.7) * W * 0.02;
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + i * 2.3));
      const col = PCOL[i % PCOL.length];
      if (i % 4 === 0) {
        const fs2 = Math.round(W * (0.016 + (i % 3) * 0.006) * (0.8 + 0.4 * tw));
        html += `<span style="position:absolute;left:${x}px;top:${y}px;font-size:${fs2}px;line-height:1;color:${col};opacity:${(0.2 + 0.35 * tw).toFixed(3)};transform:translate(-50%,-50%) rotate(${Math.round((t * 50 + i * 40) % 360)}deg);text-shadow:0 0 10px ${col},0 0 20px ${col}">✦</span>`;
      } else {
        const size = Math.round((4 + (i % 5) * 3) * (0.75 + 0.45 * tw) * W / 1080);
        html += `<span style="position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,#fff 0%,${col} 42%,transparent 72%);box-shadow:0 0 ${size}px ${col};opacity:${(0.18 + 0.38 * tw).toFixed(3)};transform:translate(-50%,-50%)"></span>`;
      }
    }
  }
  // v34 emoji pops: mood/lyrics ke hisaab se emoji bada hoke gayab,
  // apne aap change hote rahe (preview + export dono, deterministic).
  // v41: glass bubble ke andar light-colour emoji float, slowly fade.
  // v37: pops Particles toggle se alag hamesha on (toggle band/collapsed
  // state me pops gayab ho jate the), aur timing ready na ho toh bhi
  // wordsEven fallback — jaise project banta hai, waise hi pops banein.
  if (S.bubbleOn && window.SongMood && SongMood.planPops) { // v63 bubble toggle
    const words = relWords() || evenClipWords() || [];
    const moodText = [($('songname')||{}).value, ($('title')||{}).value, $('lyrics').value].join(' ');
    const mood = SongMood.detect(moodText).mood;
    const key = mood + '|' + dur + '|' + S.start + '|' + S.len + '|' + words.length + '|' + (words[0] ? words[0].w + words[0].start : '') + '|' + (words.length ? words[words.length-1].w + words[words.length-1].end : '') + '|' + $('lyrics').value.length;
    if (updateOverlay._popKey !== key) { updateOverlay._popKey = key; updateOverlay._pops = SongMood.planPops(words, mood, dur); }
    for (const pop of updateOverlay._pops || []) {
      const u = (t - pop.t) / pop.dur;
      if (u < 0 || u > 1) continue;
      // v41: glass bubble ke andar light-colour emoji float kare,
      // slowly gayab ho — naram pop-in, lamba smooth fade-out,
      // dark shadow bilkul nahi (sirf halki safed/pink roshni).
      const back = (x) => { const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
      const smooth = (x) => x * x * (3 - 2 * x);
      const inU = Math.min(1, u / 0.2);
      const outU = u > 0.48 ? smooth((u - 0.48) / 0.52) : 0;
      const scale = Math.max(0.01, back(inU) * (1 - 0.18 * outU));
      const op = smooth(Math.min(1, u / 0.14)) * (1 - outU);
      const fs = Math.round(W * pop.size);
      const bs = Math.round(fs * 1.62); // bubble diameter
      const age = t - pop.t;
      const floatY = Math.sin(age * 2.1 + pop.x * 17) * H * 0.009;
      const sway = Math.sin(age * 1.4 + pop.y * 23) * W * 0.006;
      const px = pop.x * W + sway, py = pop.y * H - u * H * 0.028 + floatY;
      const rot = (pop.rot * 0.35 * (1 - u * 0.6) + Math.sin(age * 1.7 + pop.x * 9) * 4).toFixed(1);
      html += `<span style="position:absolute;left:${px}px;top:${py}px;width:${bs}px;height:${bs}px;border-radius:50%;opacity:${op.toFixed(3)};transform:translate(-50%,-50%) rotate(${rot}deg) scale(${scale.toFixed(3)});background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.85) 0%,rgba(255,255,255,.28) 34%,rgba(190,225,255,.14) 58%,rgba(255,196,235,.20) 82%,rgba(255,255,255,.10) 100%);border:${Math.max(2, Math.round(bs * 0.022))}px solid rgba(255,255,255,.65);box-shadow:inset 0 ${Math.round(bs * 0.08)}px ${Math.round(bs * 0.16)}px rgba(255,255,255,.55),inset 0 -${Math.round(bs * 0.1)}px ${Math.round(bs * 0.18)}px rgba(170,215,255,.35),0 0 ${Math.round(bs * 0.34)}px rgba(255,214,244,.55),0 0 ${Math.round(bs * 0.16)}px rgba(255,255,255,.65)">`
        + `<span style="position:absolute;left:24%;top:16%;width:${Math.round(bs * 0.26)}px;height:${Math.round(bs * 0.15)}px;border-radius:50%;background:radial-gradient(ellipse at center,rgba(255,255,255,.95),rgba(255,255,255,0) 70%);transform:rotate(-24deg)"></span>`
        + `<span style="position:absolute;left:50%;top:52%;font-size:${fs}px;line-height:1;transform:translate(-50%,-50%);filter:brightness(1.24) saturate(1.14) drop-shadow(0 0 ${Math.round(fs * 0.16)}px rgba(255,255,255,.9)) drop-shadow(0 0 ${Math.round(fs * 0.3)}px rgba(255,190,235,.65))">${escHtml(pop.emoji)}</span>`
        + `</span>`;
      if (u < 0.38) { const ru = u / 0.38, rs = Math.round(bs * (0.7 + 1.5 * ru));
        html += `<span style="position:absolute;left:${px}px;top:${py}px;width:${rs}px;height:${rs}px;border-radius:50%;border:${Math.max(2, Math.round(bs * 0.03))}px solid rgba(255,200,240,${(0.4 * (1 - ru)).toFixed(3)});box-shadow:0 0 ${Math.round(bs * 0.18)}px rgba(255,170,230,${(0.32 * (1 - ru)).toFixed(3)});opacity:${op.toFixed(3)};transform:translate(-50%,-50%)"></span>`; }
      if (u < 0.7) html += `<span style="position:absolute;left:${px + bs * 0.52}px;top:${py - bs * 0.46}px;font-size:${Math.round(fs * 0.4)}px;line-height:1;opacity:${(op * 0.5).toFixed(3)};transform:translate(-50%,-50%) scale(${(0.4 + scale * 0.7).toFixed(3)});filter:brightness(1.3) drop-shadow(0 0 8px rgba(255,255,255,.7))">✨</span>`;
    }
  }
  const intro = $('intro').value.trim(), outro = $('outro').value.trim(), wm = $('wm').value.trim();
  // v95 mini-editor text overlay: preview + export ek hi overlay DOM.
  const ov = (typeof editorState !== 'undefined' && editorState.overlayText || '').trim();
  if (ov) {
    const pos = editorState.overlayPos || 'bottom';
    const top = pos === 'top' ? H * 0.07 : pos === 'center' ? H * 0.46 : H * 0.84;
    const fs = Math.round(W * (0.028 + (editorState.overlaySize || 50) / 100 * 0.035));
    html += `<div style="position:absolute;left:6%;right:6%;top:${top}px;text-align:center;color:${escHtml(editorState.overlayColor || '#ffffff')};font-size:${fs}px;font-weight:800;line-height:1.15;text-shadow:0 2px 16px rgba(0,0,0,.85)">${escHtml(ov)}</div>`;
  }
  if (intro && t < 2.2) html += `<div style="position:absolute;left:0;right:0;top:${H * 0.1}px;text-align:center;color:#fff;font-size:${Math.round(W * 0.055)}px;font-weight:700;text-shadow:0 2px 18px rgba(0,0,0,.8);opacity:${Math.min(1, t / 0.4, (2.2 - t) / 0.5)}">${escHtml(intro)}</div>`;
  if (outro && t > dur - 2.6) html += `<div style="position:absolute;left:0;right:0;bottom:${H * 0.09}px;text-align:center;color:#fff;font-size:${Math.round(W * 0.045)}px;text-shadow:0 2px 18px rgba(0,0,0,.8);opacity:${Math.min(1, (t - (dur - 2.6)) / 0.5)}">${escHtml(outro)}</div>`;
  if (wm) html += `<div style="position:absolute;right:${Math.round(W * 0.035)}px;bottom:${Math.round(H * 0.025)}px;color:rgba(255,255,255,.75);font-size:${Math.round(W * 0.032)}px;text-shadow:0 1px 8px rgba(0,0,0,.9)">${escHtml(wm)}</div>`;
  // v35: bada word pill popup removed (Oruthi/Ninte jaisa) — sirf
  // typing sound ke liye current word track hota hai, screen par pill nahi.
  if (S.asrRel && S.playing === 'play' && $('fxtyping').checked) {
    const rel = relWords() || [];
    const cur = rel.find((w) => t >= w.start && t <= w.end);
    if (cur && cur.w !== lastTypingWord) { lastTypingWord = cur.w; typeClick(); }
  }
  if (el._h !== html) { el.innerHTML = html; el._h = html; }
}
let clickCtx = null;
function typeClick() {
  try {
    clickCtx = clickCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = clickCtx.createOscillator(), g = clickCtx.createGain();
    o.type = 'square'; o.frequency.value = 1400 + Math.random() * 600;
    g.gain.setValueAtTime(0.035, clickCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, clickCtx.currentTime + 0.045);
    o.connect(g); g.connect(clickCtx.destination); o.start(); o.stop(clickCtx.currentTime + 0.05);
  } catch (e) { /* ignore */ }
}


// ---- YouTube link -> title (oEmbed) -> lyrics (LRCLIB) -> auto-build ----
// Browser cannot download YouTube audio (no yt-dlp in a static page);
// audio comes from the mp3 picker above or tools/yt_helper.py locally.
function ytVideoId(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
function cleanSongTitle(t) {
  const parsed = parseSongQuery(t);
  return parsed.tracks[0] || stripTitleNoise(t);
}
let ytLastId = '', ytBusy = false;
async function ytFetchLyrics() {
  const url = $('yturl').value.trim(), msg = $('ytmsg');
  const id = ytVideoId(url);
  if (!id) {
    // v43: 'Ye YouTube link samajh nahi aaya' error nahi — box khaali ho,
    // search link ho, ya gaane ka naam likha ho, link khud search karke
    // box me aa jayega (gaana select kiya hai toh usi ka).
    const q = ytSearchQueryOf(url)
      || (url && !/^https?:\/\//i.test(url) ? url : '')
      || (ytSelectedSong && ytSelectedSong.title)
      || ($('songsearch') && $('songsearch').value.trim())
      || ($('songname') && $('songname').value.trim()) || '';
    if (!q) {
      msg.className = 'hint';
      msg.textContent = '🎵 Gaana search karke select karo — YouTube link apne aap aa jayega.';
      return;
    }
    const sel = ytSelectedSong;
    const song = sel && (normKey(sel.title) === normKey(q) || normKey(q).includes(normKey(sel.trackName)))
      ? sel
      : { trackName: q.replace(/\s+official\s*$/i, ''), artistName: '', duration: 0, title: q };
    if ($('lyrics').value.trim()) { await autoFillYouTubeLink(song); return; }
    msg.className = 'hint'; msg.textContent = T('ytsearch');
    const gen0 = songGen;
    const [got] = await Promise.all([
      fetchLyricsSmart(q).catch(() => null),
      autoFillYouTubeLink(song),
    ]);
    if (!isCurrentSong(gen0)) return; // v94 purane search ke lyrics naye gaane par nahi
    if (!got) { if (!autoWhisperLyrics()) { msg.className = 'hint'; msg.textContent = T('ytnolyrics'); } return; }
    $('title').value = (got.track || 'song').slice(0, 28);
    setLyrics(got.plain, got.title, got.synced, got.duration,
      { track: got.track, artist: got.artist, source: got.source, selected: { trackName: q } });
    msg.className = 'hint ok'; msg.textContent = '✅ ' + got.title + (S.buf ? '' : ' · mp3 chuno');
    return;
  }
  if (id === ytLastId) {
    if ($('lyrics').value.trim()) { msg.className = 'hint ok'; msg.textContent = '✅ YouTube link ready hai'; }
    return;
  }
  if (ytBusy) return; ytBusy = true;
  const gen = beginNewSong('YouTube gaana'); // v82 naya link = purana gaana saaf
  ytLastId = id; $('yturl').value = url;
  msg.className = 'hint'; msg.textContent = '🚀 Auto start: gaana pehchan raha hu → lyrics (Roman) → timing → reel template → preview…';
  try {
    const oe = await (await fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json')).json();
    if (!isCurrentSong(gen)) return;
    autoFetchAudio({ title: oe.title }, id, gen); // v47 audio bhi automatic, lyrics ke saath parallel
    const got = await fetchLyricsSmart(oe.title, oe.author_name || '');
    if (!isCurrentSong(gen)) return;
    if (!got) {
      // No dead end: remember the song name so Whisper/paste still work,
      // and point at the mp3 -> Whisper auto-generate path.
      const parsed = parseSongQuery(oe.title, oe.author_name || '');
      if (parsed.tracks[0]) { $('songname').value = parsed.tracks[0]; $('title').value = parsed.tracks[0].slice(0, 28); }
      ytLastId=''; autoFetchAudio({ title: oe.title, trackName: parsed.tracks[0] }, id, gen)
        .then((ok) => { if (ok && isCurrentSong(gen)) autoWhisperLyrics(); });
      msg.className = 'hint'; msg.textContent = T('ytnolyrics'); return;
    }
    $('title').value = (got.track || 'song').slice(0, 28);
    $('romanize').checked = true;
    const trendBtn = document.querySelector('#templates button[data-tpl="trend"]');
    if (trendBtn) trendBtn.click();
    S.songTitle = got.track || cleanSongTitle(oe.title); S.songArtist = oe.author_name || got.artist || '';
    setLyrics(got.plain, got.title, got.synced, got.duration,
      { track: got.track, artist: got.artist, source: got.source, id,
        selected: { title: oe.title, artistName: oe.author_name || '', id } });
    const synced = trySyncedTiming();
    rebuild(); scheduleAuto();
    msg.className = 'hint ok';
    msg.textContent = S.buf
      ? '✅ ' + got.title
      : '✅ ' + got.title + ' · mp3 chuno';
    const pv = document.getElementById('s5'); if (pv) pv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { if (S.project) startPreview(); }, 350);
    if (!S.buf) { const pick = $('pick'); if (pick) { pick.classList.add('pulse'); setTimeout(() => pick.classList.remove('pulse'), 4000); } }
  } catch (e) {
    console.error(e); ytLastId = ''; msg.className = 'hint'; msg.textContent = T('ytnolyrics');
  } finally { ytBusy = false; }
}
$('ytgo').addEventListener('click', ytFetchLyrics);
let ytTimer = null; $('yturl').addEventListener('input', () => { clearTimeout(ytTimer); ytTimer = setTimeout(() => { if (ytVideoId($('yturl').value)) ytFetchLyrics(); }, 450); }); $('yturl').addEventListener('paste', () => setTimeout(ytFetchLyrics, 60));

// ---- Love in Code auto-flow: song + lyrics aate hi video ban jaye ----
// Lyrics daalte hi instant preview (even timing) banta hai, phir Whisper
// background me sync karke preview ko sahi timing se update kar deta hai.
// User ko sirf MP4 download karna padta hai.
let autoTimer = null, autoHash = '', autoRunning = false;
function scheduleAuto() {
  if (S.lyricsManual) return; // v81 manual edit par Whisper/auto overwrite nahi
  const lyr = $('lyrics').value.trim();
  if (!LCVCore.linesOf(lyr, true).length) return;
  if (!S.buf) { // v42: bina mp3 synced timing hi match hai — turant lagao
    const h = 'nmp3|' + S.start + '|' + S.len + '|' + lyr;
    if (h === autoHash && S.asrRel) return;
    if (trySyncedTiming()) autoHash = h;
    return;
  }
  const hash = S.fileName + '|' + S.start + '|' + S.len + '|' + lyr;
  if (hash === autoHash && S.asrRel) return;
  if (trySyncedTiming()) { autoHash = hash; return; }
  if (hash === autoHash) return;
  // instant preview right away
  if (!S.asrRel) { S.method = 'even'; markMethod(); rebuild(); }
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    if (asrBusy || autoRunning) return;
    autoHash = hash; autoRunning = true;
    S.method = 'auto'; markMethod();
    $('autobox').hidden = false;
    $('asrgo').click();
    const iv = setInterval(() => { if (!asrBusy) { clearInterval(iv); autoRunning = false;
      if (!S.asrRel) { S.method = 'even'; markMethod(); rebuild(); } } }, 500);
  }, 1200);
}

// ------------------------------------------------------------------ build project + preview
// v40: plain/even timing bhi selected clip offset ke hisaab se —
// beech ka hissa chuna toh lyrics bhi wahi se, starting se nahi.
function evenClipWords(lines) {
  lines = lines || LCVCore.linesOf($('lyrics').value, true);
  if (!lines.length) return null;
  const dur = knownSongDur() || S.songDur || 0;
  return LCVCore.wordsEvenClip ? LCVCore.wordsEvenClip(lines, S.start, S.len, dur) : LCVCore.wordsEven(lines, S.len);
}
function relWords() {
  const lines = LCVCore.linesOf($('lyrics').value, true);
  if (S.method === 'even') return evenClipWords(lines);
  if (S.method === 'tap') { const t = S.taps.map((x) => (x == null ? null : Math.max(0, x + S.shift))); return t.length ? LCVCore.wordsFromTaps(lines, t, S.len) : null; }
  // v52: purane hisse ki timing naye hisse par kabhi nahi (first se lagta tha)
  if (S.asrRel && S.asrClipStart != null && (Math.abs(S.asrClipStart - S.start) > 0.01 || Math.abs((S.asrClipLen || S.len) - S.len) > 0.01)) return null;
  return S.asrRel;
}

// v101: visual beats lyric chunks se nahi, asal audio se. Same gaana,
// same segment — detector cache taaki rebuild/variants par repeat na ho.
let beatTrackCache = { key: '', track: null };
function beatTrackForClip() {
  if (!S.buf || !window.LCVQualityJudge || !LCVQualityJudge.detectBeats) return null;
  const key = [S.songKey || S.fileName || S.songTitle || '', S.start, S.len,
    Math.round(S.buf.duration * 10), S.buf.sampleRate].join('|');
  if (beatTrackCache.key === key) return beatTrackCache.track;
  try {
    const chans = [];
    for (let i = 0; i < Math.min(2, S.buf.numberOfChannels); i++) chans.push(S.buf.getChannelData(i));
    const track = LCVQualityJudge.detectBeats(chans, S.buf.sampleRate, S.start, S.len);
    beatTrackCache = { key, track };
    S.beatTrack = track;
    return track;
  } catch (e) { return null; }
}
function buildProjectFor(preset) {
  let rel = relWords();
  if ((!rel || !rel.length) && !S.lyricsManual && syncedTiming && window.SyncedLyrics) { // v81 manual text hi chalega
    // v52: timing ready hone se pehle bhi preview selected hisse se hi —
    // synced words seedha clip par, proportion/even first-lines par nahi.
    const tr = romanOn() && window.RomanLyrics ? (x) => RomanLyrics.toRoman(x) : null;
    const b = SyncedLyrics.buildSyncedWords(shiftedSyncedLines(), S.start, S.len, tr);
    if (b.words.length >= 2) rel = b.words;
  }
  if (!rel || !rel.length) rel = evenClipWords();
  if (!rel || !rel.length || !S.presets) return null;
  // v94: fixed global 0.7s delay hata diya. Correction sirf per-track:
  // auto onset offset (syncedOffset, lines par pehle se) + manual
  // calibration is gaane ke liye. Preview+export ek hi schedule.
  const manualOff = syncManualOffset();
  if (manualOff && window.LCVMusicSync) rel = LCVMusicSync.applyOffset(rel, manualOff, S.len);
  // v93 Quality Judge ke liye asal schedule + timing source yaad rakho
  S.judgeWords = rel.map((w) => ({ w: w.w, start: w.start, end: w.end, line: w.line,
    anchored: !!w.anchored, timingMethod: w.timingMethod || 'unknown' }));
  // v105: timing attribution asal word tags se — syncedTiming ke
  // hone se 'synced' infer kabhi nahi.
  const _methods = [...new Set(S.judgeWords.map((w) => w.timingMethod))];
  S.judgeTimingMethod = _methods.join('+') + (manualOff ? '+manual-offset' : '');
  S.judgeTimingSource = _methods.length === 1 ? _methods[0] : 'mixed';
  const abs = rel.map((w) => ({ ...w, start: w.start + S.start, end: w.end + S.start }));
  const { W, H } = aspectSize();
  const mp = LCVCore.makeProject({ words: abs, presets: S.presets, preset, start: S.start, dur: S.len, title: $('title').value || 'song', width: W, height: H, fps: 30, codeStyle: S.codeLang });
  if (layoutMode() === 'desktop') { mp.project.desktop = true; mp.project.style = Object.assign({}, mp.project.style || {}, { layout: 'ide', family: 'ide', cam: { tilt: { y: 0, x: 0, z: 0 }, baseTilt: { y: 0, x: 0, z: 0 }, drift: 0, shake: 0, kick: 0.3, punch: 0.038 }, font: { size: 40, lineH: 64, charsAcross: 34 } }); }
  mp.project.duet = !!S.duetOn; // v58 duet colours engine me
  const beatTrack = beatTrackForClip();
  if (beatTrack && beatTrack.beats && beatTrack.beats.length) {
    // Engine ke beat rings/flash/punch/transition ab asal audio beat
    // par chalenge; purane lyric-chunk beats sirf audio na ho tab.
    mp.project.beats = beatTrack.beats.slice();
    mp.project.beatTrack = { bpm: beatTrack.bpm, confidence: beatTrack.confidence,
      onsetCount: beatTrack.onsetCount };
  }
  LCVCore.attachTypingSchedule(mp.project, rel,
    beatTrack && beatTrack.beats ? beatTrack.beats : null);
  return mp.project;
}
function rebuild() {
  if (!S.presets) return;
  if (typeof scheduleMood==='function') scheduleMood();
  stopPreview();
  $('result').hidden = true;
  if (!S.exporting && !S.judgeAutoRunning && typeof renderJudgePlaceholder === 'function') renderJudgePlaceholder(typeof judgePlaceholderReason==='function'?judgePlaceholderReason():'Judge rating: gaana + lyrics + audio aate hi Judge auto chalega.');
  S.project = null;
  try { S.project = buildProjectFor(S.preset); } catch (e) { console.error(e); }
  S.projectStart = S.start; S.projectLen = S.len;
  // v100/v101: edit ke baad purani rating stale — override/reuse kabhi nahi.
  if (S.judgeReport && typeof autoJudgeSignature === 'function' &&
      window.LCVQualityJudge && LCVQualityJudge.isStale(S.judgeReport, autoJudgeSignature())) {
    S.judgePreviousRating = { total: S.judgeReport.total, at: S.judgeReport.evaluatedAt || S.judgeReport.at, version: S.judgeReport.version };
    S.judgeReport = null; S.judgeOverride = false; S.judgeAutoSig = null;
  }
  mount(); updateTimeMsg(); updateStepStates(); updateFilePrev(); if (typeof renderLineTap === 'function') renderLineTap();
  if (typeof saveLastSession === 'function') saveLastSession(); // v103 exact restore ke liye
  $('durt').textContent = fmt(S.project ? S.project.duration : S.len);
  fillRange($('scrub')); if (typeof renderTimeline === 'function') renderTimeline();
  if (typeof scheduleAutoJudge === 'function') scheduleAutoJudge(); // v99 video bante hi Judge auto
  if (typeof scheduleIndependentAsr === 'function') scheduleIndependentAsr(); // v109 saved key ho toh independent evidence
}
function updateStepStates() {
  const lines = LCVCore.linesOf($('lyrics').value, true);
  $('s2').classList.toggle('done', !!S.buf || lines.length > 0);
  $('s3').classList.toggle('done', !!S.presetPicked);
  $('s4').classList.toggle('done', !!S.project);
}
function updateFilePrev() {
  const el = $('fileprev'); if (!el) return;
  el.textContent = '';
  if (!S.project || !S.project.file) return;
  const b = document.createElement('b');
  b.textContent = (S.project.folder ? S.project.folder + '/' : '') + S.project.file;
  el.append(document.createTextNode('▸ '), b,
    document.createTextNode(` · ${S.project.width}×${S.project.height} · ${S.project.fps} fps`));
}
function mount() {
  const root = $('root');
  root.style.transform = ''; root.innerHTML = '';
  $('pvempty').hidden = !!S.project; $('make').disabled = $('scrub').disabled = !S.project; $('play').disabled = !S.project && !S.buf && !$('lyrics').value.trim();
  if ($('variantsgo')) $('variantsgo').disabled = $('variantnext').disabled = !S.project;
  if ($('coverbtn')) { $('coverbtn').disabled = !S.project; $('coverbtn').hidden = !S.project; }
  if ($('bestpartbtn')) { $('bestpartbtn').disabled = !S.project || !S.buf; $('bestpartbtn').hidden = !S.project; }
  if ($('gifbtn')) { $('gifbtn').disabled = !S.project; $('gifbtn').hidden = !S.project; }
  if (!S.project) {
    S.lcv = null; S.stage = null; updateCaps();
    $('curt').textContent = '0:00'; $('durt').textContent = fmt(S.len);
    $('scrub').value = 0; fillRange($('scrub')); return;
  }
  overlayEl = null; lastShownFrame = -1; root.style.width = S.project.width + 'px'; root.style.height = S.project.height + 'px';
  S.lcv = LCV.create(S.project, root); S.stage = root.firstElementChild;       // measured un-scaled, scaled afterwards
  fitPreview();
  // v52: static preview selected hisse ki pehli lyric line se (45% mid-frame
  // par purani/first lines dikhti thi). Scrub 0 par rahega taaki Play
  // clip ke start se hi chale.
  showAt(previewStartT());
  $('scrub').value = 0; fillRange($('scrub')); $('curt').textContent = fmt(0);
  updateCaps();
}
function previewStartT() {
  if (!S.project || !S.project.lines) return 0;
  for (const l of S.project.lines) {
    if (l.blank || !l.chunks) continue;
    const c = l.chunks.find((x) => x.w != null && x.t0 != null);
    if (c) return Math.max(0, Math.min(S.project.duration - 0.1, c.t0 + 0.35));
  }
  return 0;
}
let waveTimer = null;
function applyAutoFilter() { // v85: filter background me auto, frontend par kuch naya nahi
  if (!window.LCVFilters) return;
  const text = [($('songname')||{}).value, ($('title')||{}).value, ($('lyrics')||{}).value, S.songTitle||'', S.songArtist||''].join(' ');
  const f = LCVFilters.setCurrent(LCVFilters.autoPick(text, S.mood));
  const ov = $('fxoverlay');
  if (ov) { ov.style.background = LCVFilters.overlayCss(f); ov.style.backgroundSize = LCVFilters.overlaySize(f); }
  return f;
}
function fitPreview() { if (!S.project) return; const k = $('pvwrap').clientWidth / S.project.width;
  // v103 crop zoom/position preview me bhi (exporter crop rect se same)
  const z = (typeof editorState !== 'undefined' ? editorState.cropZoom : 100) / 100;
  const cx = (typeof editorState !== 'undefined' ? editorState.cropX : 50) / 100;
  const cy = (typeof editorState !== 'undefined' ? editorState.cropY : 50) / 100;
  const tx = -(z - 1) * S.project.width * k * cx, ty = -(z - 1) * S.project.height * k * cy;
  $('root').style.transform = `translate(${tx}px,${ty}px) scale(${k * z})`;
  const f = window.LCVFilters ? LCVFilters.getCurrent() : null;
  const grade = typeof editorGradeCss === 'function' ? editorGradeCss() : '';
  $('root').style.filter = 'saturate(1.16) contrast(1.06) brightness(1.02) ' + grade + (f && f.css !== 'none' ? ' ' + f.css : '');
  if (typeof syncEditorGrade === 'function') syncEditorGrade();
} // v54 balanced grade + v103 editor grade/crop (export same in exporter.js)
window.addEventListener('resize', () => { fitPreview(); clearTimeout(waveTimer); waveTimer = setTimeout(drawWave, 120); });
var lastShownFrame = -1;
function showAt(t) {
  const frame = Math.floor(t * 30); // v54 kabhi audio se aage ka frame nahi
  if (S.lcv && frame !== lastShownFrame) { lastShownFrame = frame; const ct = Math.max(0, Math.min(t, S.project.duration)); S.lcv.renderFrame(ct); updateOverlay(ct); }
  $('scrub').value = S.project ? Math.round(t / S.project.duration * 1000) : 0;
  fillRange($('scrub')); $('curt').textContent = fmt(t);
  if (typeof updateTimelinePlayhead === 'function') updateTimelinePlayhead(t);
  // v103 transition preview (exporter me bhi yahi alpha/offset)
  if (S.stage && typeof transitionAlpha === 'function') {
    const a = transitionAlpha(t, S.project ? S.project.duration : 0);
    if (editorState.transition === 'fade') { S.stage.style.opacity = String(a); S.stage.style.transform = ''; }
    else if (editorState.transition === 'slide') { S.stage.style.opacity = '1'; S.stage.style.transform = 'translateX(' + ((1 - a) * 6) + '%)'; }
    else if (editorState.transition === 'zoom') { S.stage.style.opacity = String(0.35 + 0.65 * a); S.stage.style.transform = 'scale(' + (0.94 + 0.06 * a) + ')'; }
    else { S.stage.style.opacity = '1'; S.stage.style.transform = ''; }
  }
}
$('scrub').addEventListener('input', () => { stopPreview(); showAt(+$('scrub').value / 1000 * S.project.duration); });
$('play').addEventListener('click', async () => { if (S.playing === 'play') return stopPreview();
  try{ const C=window.AudioContext||window.webkitAudioContext; if(C){const c=new C(); await c.resume(); c.close&&c.close();} }catch(e){}
  if(!S.buf && S.songTitle){ // v103 Play audio ka WAIT karega, bina awaaz preview nahi
    const pb=$('play'); const oldHtml=pb.innerHTML; pb.disabled=true; pb.textContent='🎵 Audio la raha hu…';
    renderJudgePlaceholder('Judge rating: audio la raha hu — aate hi rating auto banegi.'); toast('🎵 Audio la raha hu…');
    try{
      const ok=await ensureNormalAudio().catch(()=>false);
      if(!ok||!S.buf){ renderJudgePlaceholder(judgePlaceholderReason());
        toast('🔇 Audio nahi aaya — sources block hain, Play dobara ya mp3 chuno',3600); return; }
    } finally { pb.disabled=false; pb.innerHTML=oldHtml; applyLang(); }
    scheduleAutoJudge(); // rating audio ke baad auto
  }
  if (!S.project) rebuild(); startPreview(); });
function startPreview() {
  stopAll(); if (!S.project) return; let t0 = +$('scrub').value / 1000 * S.project.duration; if (t0 > S.project.duration - 0.3) t0 = 0;
  S.playing = 'play'; applyLang();
  applyEditorAudio();
  if (!S.buf && !aud.src) { const rate = editorState.speed || 1; const began = performance.now() - t0 * 1000 / rate; const tick = () => { if (S.playing !== 'play') return; const t = (performance.now() - began) / 1000 * rate; if (t >= S.project.duration) return stopPreview(); showAt(t); requestAnimationFrame(tick); }; tick(); return; }
  // v51 exact sync: video ka clock = gaane ka clock (aud.currentTime) hi hai.
  // Seek complete hone ke baad hi play/tick shuru hoga, playbackRate hamesha 1,
  // aur audio rukega/buffer hoga toh video bhi wahi rukega — alag timer kabhi
  // gaane se aage-peeche nahi bhagega.
  try { aud.playbackRate = editorState.speed || 1; aud.currentTime = S.start + t0; } catch(e) {} // v95 preview speed, clock aud hi hai isliye sync nahi tootta
  showAt(t0);
  const begin = () => {
    if (S.playing !== 'play') return;
    aud.play().then(() => {
      // v54 sequence = jo awaaz kaan tak pahunchi hai wahi clock.
      // getOutputTimestamp ka mediaTime speaker latency gin kar deta
      // hai; na mile toh currentTime hi sahi hai.
      const heard = () => { try { const ts = aud.getOutputTimestamp && aud.getOutputTimestamp();
        if (ts && isFinite(ts.mediaTime) && ts.mediaTime > 0) { const d = aud.currentTime - ts.mediaTime; if (d >= 0 && d < 0.4) return ts.mediaTime; } } catch (e) {}
        return aud.currentTime; };
      const tick = () => { if (S.playing !== 'play') return; const t = heard() - S.start; if (t >= S.project.duration) return stopPreview(); if (t >= -0.05) showAt(Math.max(0, t)); requestAnimationFrame(tick); };
      tick();
    }).catch(() => { if (S.playing === 'play'){ stopPreview(); toast('▶️ Browser ne autoplay roka — Play dobara dabao, audio ready hai',3600); renderJudgePlaceholder(judgePlaceholderReason()); } });
  };
  if (aud.seeking) {
    let done = false;
    const onSeeked = () => { if (done) return; done = true; aud.removeEventListener('seeked', onSeeked); begin(); };
    aud.addEventListener('seeked', onSeeked);
    setTimeout(onSeeked, 900); // seeked na aaye toh bhi audio clock se hi chalega
  } else begin();
}
function stopPreview() { if (S.playing === 'play') { aud.pause(); S.playing = false; applyLang(); } }



// ---- v95 mini editor: timeline seek/trim, volume/mute/fade, text
// overlay, preview speed/fullscreen, undo/redo (supported ops only).
// Jo control hai woh asal kaam karta hai; unsupported kuch dikhaya nahi.
const editorState = { volume: 1, muted: false, fadeIn: 0.04, fadeOut: 1.2,
  overlayText: '', overlayPos: 'bottom', overlaySize: 50, overlayColor: '#ffffff', speed: 1,
  // v103 grade/crop/transition (preview + export ek jaisa)
  brightness: 100, contrast: 100, saturation: 100,
  cropZoom: 100, cropX: 50, cropY: 50,
  transition: 'fade', transitionDur: 0.6 };
function editorGradeCss() {
  return 'brightness(' + (editorState.brightness / 100) + ') contrast(' +
    (editorState.contrast / 100) + ') saturate(' + (editorState.saturation / 100) + ')';
}
function syncEditorGrade() {
  // exporter yahi padhta hai — preview/export grade+crop+transition same
  window.LCVEditorGrade = { css: editorGradeCss(),
    cropZoom: editorState.cropZoom / 100, cropX: editorState.cropX / 100, cropY: editorState.cropY / 100,
    transition: editorState.transition, transitionDur: editorState.transitionDur,
    duration: S.project ? S.project.duration : S.len };
}
function transitionAlpha(t, dur) {
  // 0 = pura kaala/offset, 1 = normal. fade/slide/zoom teeno isi se.
  const td = Math.max(0.05, editorState.transitionDur || 0.6);
  if (!dur || editorState.transition === 'none') return 1;
  return Math.max(0, Math.min(1, t / td, (dur - t) / td));
}
let editorUndo = [], editorRedo = [], editorHistTimer = null;
function editorSnapshot() {
  return { start: S.start, len: S.len, volume: editorState.volume, muted: editorState.muted,
    fadeIn: editorState.fadeIn, fadeOut: editorState.fadeOut,
    overlayText: editorState.overlayText, overlayPos: editorState.overlayPos,
    overlaySize: editorState.overlaySize, overlayColor: editorState.overlayColor,
    brightness: editorState.brightness, contrast: editorState.contrast, saturation: editorState.saturation,
    cropZoom: editorState.cropZoom, cropX: editorState.cropX, cropY: editorState.cropY,
    transition: editorState.transition, transitionDur: editorState.transitionDur };
}
function editorPushHistory() {
  const snap = editorSnapshot();
  const last = editorUndo[editorUndo.length - 1];
  if (last && JSON.stringify(last) === JSON.stringify(snap)) return;
  editorUndo.push(snap); if (editorUndo.length > 40) editorUndo.shift();
  editorRedo = []; updateEditorButtons();
}
function editorPushHistorySoon() { clearTimeout(editorHistTimer); editorHistTimer = setTimeout(editorPushHistory, 500); }
function applyEditorAudio() {
  try { aud.volume = editorState.muted ? 0 : Math.max(0, Math.min(1, editorState.volume)); aud.muted = !!editorState.muted; } catch (e) {}
}
function syncEditorInputs() {
  const set = (id, v) => { const el = $(id); if (el && document.activeElement !== el) el.value = v; };
  set('edvolume', Math.round(editorState.volume * 100));
  set('edfadein', editorState.fadeIn); set('edfadeout', editorState.fadeOut);
  set('edoverlay', editorState.overlayText); set('edoverlaypos', editorState.overlayPos);
  set('edoverlaysize', editorState.overlaySize); set('edoverlaycolor', editorState.overlayColor);
  set('edbright', editorState.brightness); set('edcontrast', editorState.contrast);
  set('edsatur', editorState.saturation); set('edcropzoom', editorState.cropZoom);
  set('edcropx', editorState.cropX); set('edcropy', editorState.cropY);
  set('edtransition', editorState.transition); set('edtransdur', editorState.transitionDur);
  syncEditorGrade();
  const mb = $('edmute'); if (mb) { mb.textContent = editorState.muted ? '🔇 Muted' : '🔊 Sound on'; mb.setAttribute('aria-pressed', String(!!editorState.muted)); mb.classList.toggle('on', !!editorState.muted); }
  const vv = $('edvolumeval'); if (vv) vv.textContent = Math.round(editorState.volume * 100) + '%';
  applyEditorAudio();
}
function updateEditorButtons() {
  const u = $('edundo'), r = $('edredo');
  if (u) u.disabled = editorUndo.length < 2;
  if (r) r.disabled = !editorRedo.length;
}
function applyEditorSnapshot(snap) {
  if (!snap) return;
  Object.assign(editorState, { volume: snap.volume, muted: snap.muted, fadeIn: snap.fadeIn,
    fadeOut: snap.fadeOut, overlayText: snap.overlayText, overlayPos: snap.overlayPos,
    overlaySize: snap.overlaySize, overlayColor: snap.overlayColor,
    brightness: snap.brightness == null ? 100 : snap.brightness,
    contrast: snap.contrast == null ? 100 : snap.contrast,
    saturation: snap.saturation == null ? 100 : snap.saturation,
    cropZoom: snap.cropZoom == null ? 100 : snap.cropZoom,
    cropX: snap.cropX == null ? 50 : snap.cropX, cropY: snap.cropY == null ? 50 : snap.cropY,
    transition: snap.transition || 'fade',
    transitionDur: snap.transitionDur == null ? 0.6 : snap.transitionDur });
  syncEditorGrade(); fitPreview();
  syncEditorInputs();
  if (Math.abs((snap.start || 0) - S.start) > 0.01 || Math.abs((snap.len || 0) - S.len) > 0.01) {
    S.pickedStart = true; S.durMode = 'custom';
    if (S.songDur > 0 && typeof waveSync === 'function') waveSync(snap.start, snap.len);
    else { S.start = snap.start; S.len = snap.len; if ($('start')) $('start').value = S.start; if ($('len')) $('len').value = S.len; updateRanges(); }
    S.taps = []; clearAsrResult(); autoHash = ''; scheduleRangeLyrics(80);
  } else if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration);
  updateEditorButtons();
}
function editorUndoFn() {
  if (editorUndo.length < 2) return;
  editorRedo.push(editorUndo.pop());
  applyEditorSnapshot(editorUndo[editorUndo.length - 1]);
  toast('↩️ Undo ho gaya', 1600);
}
function editorRedoFn() {
  if (!editorRedo.length) return;
  const snap = editorRedo.pop(); editorUndo.push(snap);
  applyEditorSnapshot(snap); toast('↪️ Redo ho gaya', 1600);
}
// Timeline: ruler + video/audio/lyrics tracks + playhead + trim handles.
// Timeline clip (S.start..S.start+S.len) dikhata hai; trim drag asal
// S.start/S.len badalta hai (waveform wala hi raasta), click = seek.
function renderTimeline() {
  const tl = $('edtimeline'); if (!tl) return;
  const dur = S.project ? S.project.duration : (S.len || 30);
  const ruler = $('edruler'), lyr = $('edlyrics');
  if (ruler) {
    ruler.textContent = '';
    const ticks = Math.max(2, Math.min(12, Math.round(dur / 5)));
    for (let i = 0; i <= ticks; i++) {
      const sp = document.createElement('span');
      sp.style.left = (i / ticks * 100) + '%'; sp.textContent = fmt(dur * i / ticks);
      ruler.appendChild(sp);
    }
  }
  if (lyr) {
    lyr.textContent = '';
    const words = S.judgeWords || [];
    const byLine = {};
    words.forEach((w) => { const k = w.line == null ? 0 : w.line; (byLine[k] = byLine[k] || []).push(w); });
    Object.keys(byLine).slice(0, 60).forEach((k) => {
      const ws = byLine[k], a = ws[0].start, b = ws[ws.length - 1].end;
      const d = document.createElement('span'); d.className = 'tl-lyr'; d.dataset.line = k;
      d.style.left = Math.max(0, Math.min(100, a / dur * 100)) + '%';
      d.style.width = Math.max(1.5, Math.min(100, (b - a) / dur * 100)) + '%';
      d.title = ws.map((w) => w.w).join(' ');
      d.textContent = ws.slice(0, 3).map((w) => w.w).join(' ');
      lyr.appendChild(d);
    });
    if (!words.length) { const d = document.createElement('span'); d.className = 'tl-empty'; d.textContent = 'Lyrics track — gaana select karo'; lyr.appendChild(d); }
  }
  const wave = $('edwave');
  if (wave && S.peaks && S.peaks.length) {
    const r = wave.getBoundingClientRect(), W = Math.max(200, Math.round(r.width || 600));
    wave.width = W; wave.height = 34;
    const x = wave.getContext('2d'); x.clearRect(0, 0, W, 34);
    const songDur = S.songDur || (S.start + dur);
    x.fillStyle = 'rgba(56,232,255,.75)';
    for (let i = 0; i < W; i += 3) {
      const t = S.start + (i / W) * dur;
      const idx = Math.max(0, Math.min(S.peaks.length - 1, Math.floor(t / Math.max(1, songDur) * S.peaks.length)));
      const h = Math.max(2, (S.peaks[idx] || 0) * 30);
      x.fillRect(i, (34 - h) / 2, 2, h);
    }
  }
  updateTimelinePlayhead(S.project ? +$('scrub').value / 1000 * dur : 0);
}
function updateTimelinePlayhead(t) {
  const ph = $('edplayhead'); if (!ph) return;
  const dur = S.project ? S.project.duration : (S.len || 30);
  const frac = Math.max(0, Math.min(1, t / Math.max(0.1, dur)));
  ph.style.left = 'calc(var(--tl-left,74px) + (100% - var(--tl-left,74px) - 10px) * ' + frac + ')'; ph.style.marginLeft = '0';
  // active lyric block highlight (asal schedule se)
  const words = S.judgeWords || [];
  const cur = words.find((w) => t >= w.start && t <= w.end);
  const lineKey = cur ? (cur.line == null ? 0 : cur.line) : -1;
  if (updateTimelinePlayhead._line !== lineKey) {
    updateTimelinePlayhead._line = lineKey;
    document.querySelectorAll('#edlyrics .tl-lyr').forEach((el) =>
      el.classList.toggle('active', +el.dataset.line === lineKey));
  }
}
(function initEditor() {
  const tl = $('edtimeline'); if (!tl) return;
  editorPushHistory();
  const seekTo = (clientX) => {
    if (!S.project) return;
    const r = tl.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    stopPreview(); showAt(frac * S.project.duration);
  };
  let drag = null;
  tl.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest && e.target.closest('[data-trim]');
    if (handle) {
      drag = { mode: handle.dataset.trim, x: e.clientX, start0: S.start, len0: S.len,
        width: Math.max(1, tl.getBoundingClientRect().width) };
      try { tl.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault(); return;
    }
    seekTo(e.clientX);
  });
  tl.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dSec = (e.clientX - drag.x) / drag.width * drag.len0;
    S.pickedStart = true; S.durMode = 'custom';
    let start = drag.start0, len = drag.len0;
    if (drag.mode === 'left') { start = drag.start0 + dSec; len = drag.len0 - dSec; }
    else len = drag.len0 + dSec;
    len = Math.max(5, len); start = Math.max(0, start);
    if (S.songDur > 0 && typeof waveSync === 'function') waveSync(start, len);
    else { S.start = Math.round(start * 2) / 2; S.len = Math.round(len); if ($('start')) $('start').value = S.start; if ($('len')) $('len').value = S.len; updateRanges(); }
    scheduleRangeLyrics(220);
  });
  const endDrag = () => { if (!drag) return; drag = null; S.taps = []; clearAsrResult(); autoHash = ''; scheduleRangeLyrics(60); editorPushHistory(); };
  tl.addEventListener('pointerup', endDrag); tl.addEventListener('pointercancel', endDrag);
  tl.addEventListener('keydown', (e) => {
    if (!S.project) return;
    const cur = +$('scrub').value / 1000 * S.project.duration;
    if (e.key === 'ArrowLeft') { e.preventDefault(); stopPreview(); showAt(Math.max(0, cur - (e.shiftKey ? 5 : 1))); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stopPreview(); showAt(Math.min(S.project.duration, cur + (e.shiftKey ? 5 : 1))); }
  });
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  on('edundo', 'click', editorUndoFn); on('edredo', 'click', editorRedoFn);
  on('edfull', 'click', () => {
    const fr = $('pvframe');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (fr && fr.requestFullscreen) fr.requestFullscreen().catch(() => toast('Fullscreen is browser me nahi khula', 2200));
  });
  on('edspeed', 'change', () => { editorState.speed = +$('edspeed').value || 1; try { aud.playbackRate = editorState.speed; } catch (e) {} toast('⏩ Preview speed ' + editorState.speed + 'x (export normal rahega)', 2000); });
  on('edvolume', 'input', () => { editorState.volume = +$('edvolume').value / 100; if (editorState.volume > 0) editorState.muted = false; syncEditorInputs(); editorPushHistorySoon(); });
  on('edmute', 'click', () => { editorState.muted = !editorState.muted; syncEditorInputs(); editorPushHistory(); });
  on('edfadein', 'input', () => { editorState.fadeIn = +$('edfadein').value; editorPushHistorySoon(); });
  on('edfadeout', 'input', () => { editorState.fadeOut = +$('edfadeout').value; editorPushHistorySoon(); });
  const overlayChanged = () => {
    editorState.overlayText = $('edoverlay').value; editorState.overlayPos = $('edoverlaypos').value;
    editorState.overlaySize = +$('edoverlaysize').value; editorState.overlayColor = $('edoverlaycolor').value;
    if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration);
    editorPushHistorySoon();
  };
  ['edoverlay', 'edoverlaypos', 'edoverlaysize', 'edoverlaycolor'].forEach((id) => on(id, 'input', overlayChanged));
  // v103 grade/crop/transition controls — preview turant, export same
  const gradeChanged = () => {
    editorState.brightness = +$('edbright').value; editorState.contrast = +$('edcontrast').value;
    editorState.saturation = +$('edsatur').value; editorState.cropZoom = +$('edcropzoom').value;
    editorState.cropX = +$('edcropx').value; editorState.cropY = +$('edcropy').value;
    editorState.transition = $('edtransition').value; editorState.transitionDur = +$('edtransdur').value;
    syncEditorGrade(); fitPreview();
    if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration);
    editorPushHistorySoon();
  };
  ['edbright', 'edcontrast', 'edsatur', 'edcropzoom', 'edcropx', 'edcropy', 'edtransition', 'edtransdur']
    .forEach((id) => on(id, 'input', gradeChanged));
  on('edgradereet', 'click', () => {
    Object.assign(editorState, { brightness: 100, contrast: 100, saturation: 100, cropZoom: 100, cropX: 50, cropY: 50 });
    syncEditorInputs(); fitPreview(); editorPushHistory(); toast('🎛️ Grade/crop reset ho gaya', 1600);
  });
  // v103 auto-edit presets: mood ke hisaab se grade+transition+fade,
  // ek tap, undo se wapas. Gaana/lyrics/clip kabhi nahi badlega.
  const AUTO_EDIT_PRESETS = {
    romantic: { brightness: 106, contrast: 98, saturation: 118, cropZoom: 104, transition: 'fade', transitionDur: 0.9, fadeIn: 0.3, fadeOut: 1.6 },
    sad: { brightness: 92, contrast: 104, saturation: 72, cropZoom: 102, transition: 'fade', transitionDur: 1.1, fadeIn: 0.4, fadeOut: 2.0 },
    attitude: { brightness: 102, contrast: 122, saturation: 112, cropZoom: 110, transition: 'zoom', transitionDur: 0.35, fadeIn: 0.05, fadeOut: 0.7 },
    lofi: { brightness: 98, contrast: 92, saturation: 84, cropZoom: 100, transition: 'fade', transitionDur: 0.8, fadeIn: 0.25, fadeOut: 1.4 },
    cinematic: { brightness: 96, contrast: 116, saturation: 94, cropZoom: 106, transition: 'slide', transitionDur: 0.6, fadeIn: 0.2, fadeOut: 1.2 },
  };
  window.__lcvAutoEditPresets = AUTO_EDIT_PRESETS;
  const applyAutoEdit = (name) => {
    let key = name;
    if (!key || key === 'auto') {
      const mood = (S.mood || '').toLowerCase();
      key = /sad|emotional|dard/.test(mood) ? 'sad'
        : /attitude|swag|energy|fire/.test(mood) ? 'attitude'
        : /lofi|lo-fi|chill/.test(mood) ? 'lofi'
        : /cinematic|film/.test(mood) ? 'cinematic' : 'romantic';
    }
    const p = AUTO_EDIT_PRESETS[key]; if (!p) return;
    Object.assign(editorState, p);
    syncEditorInputs(); fitPreview();
    if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration);
    editorPushHistory();
    if (window.__lcvCipherLog) window.__lcvCipherLog('Best Editing Agent', 'auto-edit preset ' + key);
    toast('🎬 Auto-edit: ' + key + ' preset lag gaya (undo se wapas)', 2400);
  };
  window.__lcvApplyAutoEdit = applyAutoEdit;
  document.querySelectorAll('[data-autoedit]').forEach((b) =>
    b.addEventListener('click', () => applyAutoEdit(b.dataset.autoedit)));
  syncEditorInputs(); updateEditorButtons(); renderTimeline();
})();
window.__lcvEditor = { state: editorState, undo: editorUndoFn, redo: editorRedoFn, renderTimeline };

// ---- v93 CIPHER Quality Judge: download se pehle final check ----
// Pre-export judge project/audio/frame samples dekhta hai; post-export
// judge asal MP4 bytes parse + video probe karke download decide karta
// hai. Critical failure = download block. Fix sirf suggest hota hai,
// apply sirf user ke button dabane (approval) par. Original safe hai.
function judgeAudioInput() {
  if (!S.buf || !window.LCVQualityJudge) return null;
  try {
    const chans = [];
    for (let i = 0; i < Math.min(2, S.buf.numberOfChannels); i++) chans.push(S.buf.getChannelData(i));
    const au = LCVQualityJudge.analyzeAudioSamples(chans, S.buf.sampleRate, S.start, S.len,
      { beatTrack: beatTrackForClip() });
    if (au) { // v96: export wala asal gain (cipher + judge repair + editor)
      const g = ((S.cipher && S.cipher.needed) ? S.cipher.gain : 1) * (S.judgeGainFactor || 1) * (editorState.muted ? 0 : editorState.volume);
      au.rms *= g; au.peak *= g;
      if (au.peak < 0.999) { au.clipRatio = 0; au.clipRanges = []; }
      au.effectiveGain = g; }
    return au;
  } catch (e) { return null; }
}
function judgeTextLayoutInput() {
  const words = S.judgeWords || [];
  let rendered = 0, longLines = 0, overflowLines = 0;
  const seen = new Set();
  if (S.project && S.project.lines) for (const l of S.project.lines) {
    if (l.blank || !l.chunks) continue;
    const txt = l.chunks.map((c) => c.text || '').join('');
    if (txt.length > 42) longLines++;
    if (txt.length > 58) overflowLines++;
    for (const c of l.chunks) if (c.w != null) {
      const r = Array.isArray(c.w) ? c.w : [c.w, c.w];
      for (let k = r[0]; k <= r[1]; k++) seen.add(k);
    }
  }
  rendered = seen.size;
  const uncertainWords = words.filter((w) => /^-{3,}$/.test(String(w.w || '')));
  const garbledWords = words.filter((w) => String(w.w || '').length > 18 && !/[aeiou]/i.test(String(w.w || '')));
  return {
    text: { expected: words.length, rendered: rendered || words.length,
      uncertain: uncertainWords.length, uncertainAt: uncertainWords[0] ? uncertainWords[0].start : null,
      garbled: garbledWords.length, garbledAt: garbledWords[0] ? garbledWords[0].start : null },
    layout: { longLines, overflowLines,
      minFontPx: S.project && S.project.style && S.project.style.font ? S.project.style.font.size : null }
  };
}
async function judgeSampleStageFrames(gen) {
  if (!S.project || !S.lcv || !S.stage || !window.LCVQualityJudge) return [];
  const dur = S.project.duration, times = [0.12, 0.35, 0.55, 0.75, 0.92].map((f) => dur * f);
  const frames = [];
  // v96 frame inspect asal fix: stage DOM hai, canvas sirf rain wala
  // hota hai — isliye canvas-only sampling par frames khaali rehte the
  // aur visual/smoothness/transitions "inspect nahi" aata tha.
  // Ab exporter wala drawStage scaled (320px) se poora frame sample
  // hota hai, har frame 2.5s timeout, kul 6s deadline, beech me yield.
  // Fail ho toh canvas-only fallback; dono fail = honest not-inspected.
  const deadline = Date.now() + 6000;
  for (const t of times) {
    if (Date.now() > deadline || (gen != null && gen !== S.judgeGen)) break;
    try {
      const ct = Math.min(t, Math.max(0, dur - 0.05));
      S.lcv.renderFrame(ct); updateOverlay(ct);
      await new Promise((r) => setTimeout(r, 0));
      const W = S.project.width, H = S.project.height;
      const c = document.createElement('canvas'); c.width = 320;
      c.height = Math.max(2, Math.round(320 * H / W));
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#10131c'; x.fillRect(0, 0, c.width, c.height);
      let drew = false;
      if (window.LCVExport && window.LCVExport.drawStage) {
        try {
          await LCVQualityJudge.withDeadline(
            window.LCVExport.drawStage(x, S.stage, W, H, 'none', ct, 320 / W), 2500, '__frame_timeout__')
            .then((v) => { drew = v !== '__frame_timeout__'; });
        } catch (e) { drew = false; }
      }
      if (!drew) { // fallback: maujooda canvases (rain/fx)
        S.stage.querySelectorAll('canvas').forEach((cv) => {
          try { if (cv.width > 2 && cv.height > 2) { x.drawImage(cv, 0, 0, c.width, c.height); drew = true; } } catch (e) {}
        });
      }
      if (!drew) continue;
      const f = LCVQualityJudge.analyzeFramePixels(x.getImageData(0, 0, c.width, c.height).data, ct);
      if (f) {
        // typing video me text badalna hi motion hai: active text hash me
        const txt = (S.stage.textContent || '').replace(/\s+/g, ' ').trim();
        let th = 0; for (let i = 0; i < txt.length; i++) th = ((th * 33) + txt.charCodeAt(i)) >>> 0;
        f.hash = ((f.hash * 31) + th) >>> 0; f.textChars = txt.length;
        frames.push(f);
      }
    } catch (e) { /* ek frame fail, baaki chalenge */ }
    await new Promise((r) => setTimeout(r, 0));
  }
  if (gen == null || gen === S.judgeGen) { try { showAt(previewStartT()); } catch (e) {} }
  return frames;
}
async function judgeProbeExport(url, dur) {
  // Asal exported file ko video element me probe + frame sample karo.
  const out = { probe: null, frames: [] };
  if (!url || !window.LCVQualityJudge) return out;
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  const waitEv = (ev, ms) => new Promise((res) => {
    const to = setTimeout(() => res(false), ms);
    v.addEventListener(ev, () => { clearTimeout(to); res(true); }, { once: true });
  });
  try {
    const okMeta = await waitEv('loadedmetadata', 2000);
    if (!okMeta || !v.videoWidth) { out.probe = { playable: false }; return out; }
    out.probe = { playable: true, duration: isFinite(v.duration) ? v.duration : dur,
      videoWidth: v.videoWidth, videoHeight: v.videoHeight };
    const c = document.createElement('canvas'); c.width = 160;
    c.height = Math.max(2, Math.round(160 * v.videoHeight / v.videoWidth));
    const x = c.getContext('2d', { willReadFrequently: true });
    const total = out.probe.duration || dur || 30;
    const probeDeadline = Date.now() + 5000; // v95 kul deadline, hang nahi
    for (const frac of [0.05, 0.3, 0.55, 0.8, 0.97]) {
      if (Date.now() > probeDeadline) break;
      try {
        v.currentTime = Math.min(total - 0.1, Math.max(0, total * frac));
        if (!(await waitEv('seeked', 700))) continue;
        x.drawImage(v, 0, 0, c.width, c.height);
        const f = LCVQualityJudge.analyzeFramePixels(x.getImageData(0, 0, c.width, c.height).data, v.currentTime);
        if (f) out.frames.push(f);
      } catch (e) { /* ek frame fail, baaki chalenge */ }
    }
  } catch (e) { out.probe = { playable: false }; }
  try { v.removeAttribute('src'); v.load(); } catch (e) {}
  return out;
}
async function judgePreflight() {
  // v98 measured pre-export verification: encoder support asal
  // isConfigSupported se, audio buffer/dimensions/duration asal
  // project se. Jo measure na ho woh null rahega — points nahi.
  const pf = { encoderVideo: null, encoderAudio: null, audioBuffer: null,
    width: S.project ? S.project.width : null, height: S.project ? S.project.height : null,
    duration: S.project ? S.project.duration : null, fps: S.project ? (S.project.fps || 30) : null };
  try {
    if (window.LCVExport && window.LCVExport.capabilities && S.project) {
      const caps = await LCVQualityJudge.withDeadline(
        window.LCVExport.capabilities(S.project.width, S.project.height, S.project.fps || 30), 2500, null);
      if (caps) { pf.encoderVideo = !!caps.video; pf.encoderAudio = !!caps.audio; }
    }
  } catch (e) { /* null = measure nahi hua, honest */ }
  pf.audioBuffer = S.buf ? { present: true, duration: S.buf.duration,
    sampleRate: S.buf.sampleRate, channels: S.buf.numberOfChannels,
    clipStart: S.start, clipDuration: S.len }
    : { present: false, duration: 0, sampleRate: 0, channels: 0, clipStart: S.start, clipDuration: S.len };
  return pf;
}
function judgePlaceholderReason(){
  if(S.audioLoading) return 'Judge rating: audio aa raha hai — audio aate hi rating auto banegi.';
  if(!S.songTitle) return 'Judge rating: pehle gaana select/trending dabao — audio+lyrics aate hi rating auto banegi.';
  if(!S.buf) return 'Judge rating: audio nahi aaya isliye rating ruki hai — Play dabao, audio dobara laakar rating auto banegi.';
  if(!$('lyrics').value.trim()) return 'Judge rating: lyrics nahi aaye isliye rating ruki hai.';
  return 'Judge rating: video ready hote hi auto check hoga.';
}
async function ensureNormalAudio(){
  // v103: sirf ISI selected gaane ka audio. Khaali ho toh recent/
  // trending gaana khud kabhi nahi lagega.
  if(S.buf) return true;
  if(!S.songTitle) return false;
  const song=ytSelectedSong||{title:[S.songArtist,S.songTitle].filter(Boolean).join(' - '),trackName:S.songTitle,artistName:S.songArtist,duration:S.songDur||lyricsSongDur||0};
  const tried=new Set();
  const tryId=async(id)=>{ if(!id||tried.has(id)) return false; tried.add(id);
    const ok=await autoFetchAudio(song,id,songGen,45000).catch(()=>false);
    if(ok&&S.buf){ ytLastId=id; if($('yturl'))$('yturl').value='https://www.youtube.com/watch?v='+id;
      saveRecentSong({trackName:S.songTitle,artistName:S.songArtist,duration:S.songDur||0,_ytId:id,
        plainLyrics:$('lyrics')?$('lyrics').value:'',syncedLyrics:S.lastSyncedText||''}); saveLastSession(); }
    return !!ok; };
  const id0=ytVideoId(($('yturl')&&$('yturl').value)||'')||ytLastId;
  if(await tryId(id0)) return true;
  // v103 alternate video fallback: ek video ka audio block ho toh
  // usi gaane ke dusre official/topic version try honge (gaana wahi).
  try{
    const q=[S.songTitle,S.songArtist].filter(Boolean).join(' ');
    const results=await fetchYouTubeResults(q).catch(()=>[]);
    const ranked=results.map(v=>({v,sc:scoreYouTubeHit(v,song)})).filter(x=>x.sc>=40)
      .sort((a,b)=>b.sc-a.sc).slice(0,3);
    for(const {v} of ranked){ if(await tryId(v.id)) return true; }
  }catch(e){}
  if(!tried.size){ const url=await autoFillYouTubeLink(song,songGen).catch(()=>null);
    if(await tryId(ytVideoId(url||''))) return true; }
  return !!S.buf;
}
function renderJudgePlaceholder(msg) {
  const box = $('judgereport'); if (!box) return;
  box.hidden = false; box.textContent = ''; box.classList.remove('judge-timeout'); if (!S.judgeAutoRunning) S.judgeOriginalScore = null;
  const head = document.createElement('div'); head.className = 'judge-head';
  const title = document.createElement('b'); title.textContent = '⚖️ Quality Judge rating';
  const score = document.createElement('span'); score.className = 'judge-score'; score.textContent = '—/100';
  head.append(title, score); box.appendChild(head);
  const p = document.createElement('p'); p.className = 'judge-honest'; p.textContent = msg;
  box.appendChild(p);
  const actions = document.createElement('div'); actions.className = 'judge-actions';
  const rerun = document.createElement('button');
  rerun.type = 'button'; rerun.className = 'btn ghost'; rerun.dataset.judgeAction = 'rerun';
  rerun.textContent = '🔁 Judge re-run';
  actions.appendChild(rerun); box.appendChild(actions);
}
function renderJudgeReport(r) {
  const box = $('judgereport'); if (!box || !r) return;
  box.hidden = false; box.textContent = ''; box.classList.toggle('judge-timeout', !!r.timeout); // v97 rating ON, purana score clear
  const head = document.createElement('div'); head.className = 'judge-head';
  const title = document.createElement('b');
  title.textContent = '⚖️ Quality Judge (' + (r.phase === 'post-export' ? 'final file' : 'export se pehle') + ') — ' + r.decision;
  const score = document.createElement('span'); score.className = 'judge-score';
  score.textContent = r.total == null ? 'timeout' : r.total + '/100';
  head.append(title, score); box.appendChild(head);
  const cats = document.createElement('div'); cats.className = 'judge-cats';
  for (const c of r.categories) {
    const d = document.createElement('div');
    d.textContent = c.label + ': ' + c.score + '/' + c.max + (c.inspected ? '' : ' (inspect nahi)');
    cats.appendChild(d);
  }
  box.appendChild(cats);
  if (r.lyricsValidation) { const vp=document.createElement('p'); vp.className='judge-honest judge-lyrics-validation';
    vp.textContent='🎤 Lyrics validation: '+r.lyricsValidation.status+' · confidence '+r.lyricsValidation.confidence+'/100 · '+
      r.lyricsValidation.evidence; box.appendChild(vp); }
  if (r.ratings) {
    const rr = document.createElement('p'); rr.className = 'judge-honest judge-three-ratings';
    rr.textContent = '🎬 Editing Quality: ' + r.ratings.editing + '/100 (' + r.editingLevel + ') · 🔊 Audio-Video Sync: ' +
      r.ratings.audioVideoSync + '/100 · ⭐ Overall Video Quality: ' + r.ratings.overall + '/100' +
      (r.previousRating ? ' · Previous ' + r.previousRating.total + ' → New ' + r.total + ' (' + (r.ratingChange >= 0 ? '+' : '') + r.ratingChange + ')' : '') +
      ' · v' + (r.appVersion || r.version) + ' · ' + String(r.evaluatedAt || r.at || '').slice(0, 16).replace('T', ' ');
    box.appendChild(rr);
    if (r.strengths && r.strengths.length) {
      const sp = document.createElement('p'); sp.className = 'judge-honest';
      sp.textContent = '💪 Strengths: ' + r.strengths.map((x) => x.label + ' ' + x.score + '/' + x.max).join(' · ');
      box.appendChild(sp);
    }
    if (r.editing && r.editing.categories) {
      const ep = document.createElement('p'); ep.className = 'judge-honest judge-editing-cats';
      ep.textContent = 'Editing: ' + r.editing.categories.map((c) => c.label + ' ' + c.score + '/' + c.max).join(' · ');
      box.appendChild(ep);
    }
  }
  if (r.problems.length) {
    const ul = document.createElement('ul');
    for (const p of r.problems) {
      const li = document.createElement('li');
      li.textContent = '[' + p.severity + '] ' + (p.atLabel ? p.atLabel + ' ' : '') + p.what + (p.fix ? ' → ' + p.fix : '');
      ul.appendChild(li);
    }
    box.appendChild(ul);
  }
  // v98 downrating improvement option: 92 se neeche kamzoriyan +
  // safe auto-fix (same gaana) + original -> final score saaf.
  if (r.total != null && r.total < 92 && S.judgeOriginalScore == null) S.judgeOriginalScore = r.total;
  const origScore = S.judgeOriginalScore != null ? S.judgeOriginalScore
    : (S.judgeSnapshot && S.judgeSnapshot.score != null ? S.judgeSnapshot.score : null);
  if (r.total != null && (r.total < 92 || (origScore != null && origScore < 92))) {
    const card = document.createElement('div');
    card.className = 'judge-improve' + (r.total >= 92 ? ' judge-improve-ok' : '');
    const ct = document.createElement('b');
    ct.textContent = r.total >= 92
      ? '✅ Improvement pura — original ' + origScore + '/100 → final ' + r.total + '/100' + (r.finalFileVerified ? ' (final file verified)' : ' (projected, final file check baaki)')
      : '📉 Rating ' + r.total + '/100 — improvement option (92+ chahiye)' +
        (origScore != null && origScore !== r.total ? ' · original ' + origScore + ' → ab ' + r.total : '');
    card.appendChild(ct);
    const weak = (r.improvement && r.improvement.weaknesses) || [];
    if (r.total < 92 && weak.length) {
      const wp = document.createElement('p'); wp.className = 'judge-weak';
      wp.textContent = 'Kamzoriyan: ' + weak.map((w) => w.label + ' ' + w.score + '/' + w.max + (w.inspected ? '' : ' (inspect nahi)')).join(' · ');
      card.appendChild(wp);
    }
    const safe = (r.improvement && r.improvement.safeActions) || [];
    if (r.total < 92 && safe.length) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn judge-auto-fix'; b.dataset.judgeAction = 'auto-improve';
      b.textContent = '🔧 Safe auto-fix lagao (same gaana) — ' + safe[0].agent + ' → ' + safe[0].action +
        (safe[0].gainFactor ? ' (gain ×' + safe[0].gainFactor + ', measured)' : '');
      card.appendChild(b);
      const note = document.createElement('p'); note.className = 'judge-honest';
      note.textContent = 'Fix ke baad Judge dobara check karega; original project safe, gaana nahi badlega. Limit 3 repair.';
      card.appendChild(note);
    } else if (r.total < 92) {
      const note = document.createElement('p'); note.className = 'judge-honest';
      note.textContent = r.projected
        ? 'Safe auto-fix nahi bacha — upar wali kamzori theek karo ya MP4 banao, final file check par asal score milega.'
        : 'Safe auto-fix nahi bacha — upar wali kamzori haath se theek karke Judge re-run karo.';
      card.appendChild(note);
    }
    box.appendChild(card);
  }
  const actions = document.createElement('div'); actions.className = 'judge-actions';
  const rerun = document.createElement('button');
  rerun.type = 'button'; rerun.className = 'btn ghost'; rerun.dataset.judgeAction = 'rerun';
  rerun.textContent = '🔁 Judge re-run';
  actions.appendChild(rerun);
  for (const f of r.fixes) {
    if (!f.safeAuto) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost'; b.dataset.judgeAction = f.action;
    b.textContent = '✅ Approve fix: ' + f.fix;
    actions.appendChild(b);
  }
  if (r.overrideAllowed) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn pink'; b.dataset.judgeAction = 'override';
    b.textContent = '⚠️ Bypass download — NOT QUALITY APPROVED';
    actions.appendChild(b);
  }
  box.appendChild(actions);
  const honest = document.createElement('p'); honest.className = 'judge-honest';
  honest.textContent = r.honesty + ' Original/project safe hai — repair sirf export copy par hota hai, undo/rollback ke saath.';
  if (S.judgeRepairHistory && S.judgeRepairHistory.length) {
    const rh = document.createElement('p'); rh.className = 'judge-honest judge-repair-history';
    rh.textContent = '🔧 Same gaana repair' + (S.judgeSnapshot && S.judgeSnapshot.score != null ? ' — original ' + S.judgeSnapshot.score + '/100 → improved ' + (r.total == null ? '…' : r.total + '/100') + ' (target 92+, preferred 95+)' : '') + ' · History: ' + S.judgeRepairHistory.map((h) =>
      '#' + h.attempt + ' ' + h.agent + ' → ' + h.action + ' (' + h.before + '→' + (h.after == null ? '…' : h.after) + ')').join(' · ');
    box.appendChild(rh);
  }
  box.appendChild(honest);
}
// v96 auto-repair: below-92 par safe fix khud lagao (export copy par,
// original safe), phir re-judge. Limit 3, failed fix repeat nahi.
function judgeSongSnapshot(score) {
  const lyr = $('lyrics') ? $('lyrics').value : '';
  let h = 0; for (let i = 0; i < lyr.length; i++) h = ((h * 33) + lyr.charCodeAt(i)) >>> 0;
  return { songKey: S.songKey || '', title: S.songTitle || '', artist: S.songArtist || '',
    start: S.start, len: S.len, lyricsHash: h, preset: S.preset,
    gain: S.judgeGainFactor || 1, score: score == null ? null : score };
}
function judgeSameSong(snap) {
  if (!snap) return true;
  const now = judgeSongSnapshot(null);
  return now.songKey === snap.songKey && now.title === snap.title &&
    now.artist === snap.artist && now.start === snap.start && now.len === snap.len &&
    now.lyricsHash === snap.lyricsHash;
}
async function refetchSameSongLyrics() {
  const title=[S.songArtist,S.songTitle].filter(Boolean).join(' - ') || $('songname').value.trim();
  if(!title) return false;
  const gen=songGen;
  try{ const got=await fetchLyricsSmart(title,S.songArtist||'');
    if(!isCurrentSong(gen)||!got||!got.plain) return false;
    const ok=setLyrics(got.plain,got.title||title,got.synced||'',got.duration||S.songDur||0,
      {track:got.track||S.songTitle,artist:got.artist||S.songArtist,source:got.source||'refetch'});
    if(ok){ rebuild(); scheduleAutoJudge(); }
    return !!ok;
  }catch(e){ return false; }
}
function judgeAutoRepair(report) {
  if (!report || report.total == null || report.total >= 92 || !window.LCVQualityJudge) return null;
  // v96 same-song guarantee: repair sirf ISI gaane/project par.
  // Snapshot pehle, gaana/audio/lyrics/duration badla toh rollback.
  if (!S.judgeSnapshot) S.judgeSnapshot = judgeSongSnapshot(report.total);
  if (!judgeSameSong(S.judgeSnapshot)) {
    S.judgeGainFactor = S.judgeSnapshot.gain; // rollback
    toast('⛔ Gaana/project badal gaya — auto-repair rollback, doosre gaane par fix nahi lagega', 3200);
    S.judgeSnapshot = null; S.judgeRepairAttempts = 0;
    return null;
  }
  if ((S.judgeRepairAttempts || 0) >= 3) return null;
  const plan = LCVQualityJudge.repairPlan(report).filter((p) => p.safeAuto &&
    !(S.judgeRepairHistory || []).some((h) => h.action === p.action && h.failed));
  if (!plan.length) return null;
  const step = plan[0];
  S.judgeRepairAttempts = (S.judgeRepairAttempts || 0) + 1;
  // v115: entry me phase + gainBefore — score bigda toh rollback hoga,
  // aur pre/post-export score aapas me compare nahi honge.
  const entry = { attempt: S.judgeRepairAttempts, agent: step.agent, action: step.action,
    before: report.total, after: null, failed: false, phase: report.phase || 'pre-export',
    gainBefore: S.judgeGainFactor || 1, gainFactor: step.gainFactor || null,
    at: new Date().toISOString() };
  S.judgeRepairHistory = (S.judgeRepairHistory || []).concat([entry]);
  if (step.action === 'gain-down') {
    // v115 measured factor (peak/clipRatio se), fixed 0.72 andaza band
    S.judgeGainFactor = Math.max(0.3, (S.judgeGainFactor || 1) * (step.gainFactor || 0.8));
  } else if (step.action === 'gain-up') {
    S.judgeGainFactor = Math.min(1.8, (S.judgeGainFactor || 1) * (step.gainFactor || 1.2));
  } else if (step.action === 'rebuild') { try { rebuild(); } catch (e) {} }
  else if (step.action === 'lyrics-refetch') { refetchSameSongLyrics(); }
  // reexport: kuch badalna nahi, dobara render hi repair hai
  toast('🔧 Auto-repair #' + entry.attempt + ': ' + step.agent + ' → ' + step.action + ' (92+ target)', 2600);
  return entry;
}
function judgeRepairNote(report) {
  if (S.judgeSnapshot && !judgeSameSong(S.judgeSnapshot)) {
    S.judgeGainFactor = S.judgeSnapshot.gain; S.judgeSnapshot = null;
    toast('⛔ Repair ke beech gaana badla — rollback ho gaya, original safe hai', 3200);
  }
  const h = S.judgeRepairHistory || [];
  if (h.length && report && report.total != null) {
    const last = h[h.length - 1];
    // v115 phase guard: post-export repair ka result pre-export
    // projected score se judge nahi hoga (galat failed/rollback band).
    if (last.after == null && (last.phase || 'pre-export') === (report.phase || 'pre-export')) {
      last.after = report.total; last.failed = report.total <= last.before;
      // v115 worse-score rollback: fix se score gira toh gain wapas
      // purana — bigda fix agle repair me compound nahi hoga.
      // Barabar score par gain rakha (clipping fix cap ke peeche chhupa
      // ho sakta hai, rollback se clipping wapas aayegi).
      if (report.total < last.before && last.gainBefore != null &&
          (last.action === 'gain-down' || last.action === 'gain-up')) {
        S.judgeGainFactor = last.gainBefore; last.rolledBack = true;
      }
    }
  }
}
let autoJudgeTimer = null;
function autoJudgeSignature() {
  const lyr = $('lyrics') ? $('lyrics').value : '';
  let h = 0; for (let i = 0; i < lyr.length; i++) h = ((h * 33) + lyr.charCodeAt(i)) >>> 0;
  return [S.songKey || S.songTitle || '', S.start, S.len, h, S.preset,
    S.buf ? Math.round(S.buf.duration * 10) : 0, S.judgeGainFactor || 1,
    typeof syncManualOffset === 'function' ? syncManualOffset() : 0,
    editorState.muted ? 0 : editorState.volume,
    editorState.brightness, editorState.contrast, editorState.saturation,
    editorState.cropZoom, editorState.transition,
    S.project ? S.project.width + 'x' + S.project.height : ''].join('|');
}
function scheduleAutoJudge() {
  // v98: video/project ready (gaana+lyrics+audio+preview) hote hi
  // Judge khud chalega — manual re-run ki zaroorat nahi. Debounce +
  // signature guard taaki rebuild loop / duplicate check na ho.
  if (S.exporting || S.judgeAutoRunning) return;
  clearTimeout(autoJudgeTimer);
  autoJudgeTimer = setTimeout(async () => {
    if (S.exporting || S.judgeAutoRunning || document.hidden) return;
    if (!S.project || !S.buf || !$('lyrics').value.trim()) { renderJudgePlaceholder(judgePlaceholderReason()); return; }
    const sig = autoJudgeSignature();
    if (sig === S.judgeAutoSig) return;
    S.judgeAutoRunning = true;
    try {
      let report = await runQualityJudge('pre-export', null).catch(() => null);
      // Below 92: same gaana safe auto-repair, phir dobara check (max 3)
      for (let i = 0; i < 3 && report && !report.timeout && report.total < 92 && !report.critical.length; i++) {
        const step = judgeAutoRepair(report);
        if (!step || step.action === 'reexport') break;
        report = await runQualityJudge('pre-export', null).catch(() => report);
      }
      if (report && !report.timeout) S.judgeAutoSig = autoJudgeSignature();
    } finally { S.judgeAutoRunning = false; }
  }, 900);
}
async function runQualityJudge(phase, exportInfo) {
  if (!window.LCVQualityJudge || !S.project) return null;
  if (S.judgeRunning) { toast('⚖️ Judge pehle se chal raha hai…', 1800); return S.judgeReport || null; }
  S.judgeRunning = true;
  const gen = (S.judgeGen = (S.judgeGen || 0) + 1);
  const JUDGE_MS = 8000; // v95 hard deadline, isse zyada kabhi nahi
  try {
    const inner = runQualityJudgeInner(phase, exportInfo, gen)
      .catch((err) => ({ __judgeError: err }));
    const report = await LCVQualityJudge.withDeadline(inner, JUDGE_MS, '__judge_timeout__');
    if (report && report.__judgeError) {
      S.judgeGen++;
      const er = LCVQualityJudge.errorReport(report.__judgeError, phase);
      renderJudgeReport(er); toast('⚠️ Judge error — NOT APPROVED, download ruka hai', 3200);
      return er;
    }
    if (report === '__judge_timeout__' || !report) {
      // Orphan inner baad me khatm ho bhi jaye toh gen badal chuka
      // hoga — woh report/toast/expbox ko haath nahi lagayega.
      S.judgeGen++;
      const tr = LCVQualityJudge.timeoutReport(S.judgeReport, phase, JUDGE_MS);
      renderJudgeReport(tr);
      toast('⚠️ Judge timeout — naya score nahi bana, report dekho', 3200);
      return tr;
    }
    return report;
  } finally {
    if (gen === S.judgeGen || !S.judgeRunning) S.judgeRunning = false;
    S.judgeRunning = false;
    if (!S.exporting && $('expbox')) $('expbox').hidden = true;
    const rb = document.querySelector('[data-judge-action="rerun"]');
    if (rb) rb.disabled = false;
  }
}
async function runQualityJudgeInner(phase, exportInfo, gen) {
  let frames = [], probe = null;
  if (phase === 'post-export' && exportInfo && exportInfo.url) {
    const p = await judgeProbeExport(exportInfo.url, S.project.duration);
    probe = p.probe; frames = p.frames;
    if (!frames.length) frames = await judgeSampleStageFrames(gen);
  } else frames = await judgeSampleStageFrames(gen);
  const tl = judgeTextLayoutInput();
  const input = {
    phase, duration: S.project.duration, fps: S.project.fps || 30,
    width: S.project.width, height: S.project.height,
    words: S.judgeWords || [], timingSource: S.judgeTimingSource || 'unknown', timingMethod: S.judgeTimingMethod || 'unknown',
    audio: judgeAudioInput(), audioRequired: $('inclaudio').checked && !editorState.muted && editorState.volume > 0,
    frames, text: tl.text, layout: tl.layout,
    exportInfo: exportInfo ? { blobSize: exportInfo.blobSize, type: exportInfo.type,
      mp4: exportInfo.mp4 || null, probe } : { preflight: await judgePreflight() },
    appVersion: '127', signature: autoJudgeSignature(),
    lyricsValidation: window.LCVMusicSync && LCVMusicSync.validateLyricsAudio ? LCVMusicSync.validateLyricsAudio({
      words: S.judgeWords || [], identity: S.syncIdentity || null,
      timingSource: S.judgeTimingSource || 'unknown', timingMethod: S.judgeTimingMethod || 'unknown',
      evidence: (S.asrEvidence && S.asrEvidenceClip === S.start + '|' + S.len) ? S.asrEvidence : { asr: null, forcedAlignment: null }, // v109 independent ASR evidence (saved key par asal provider run); forced alignment abhi bhi nahi
      title: S.songTitle || '',
      duration: S.project.duration, audio: judgeAudioInput() }) : null,
    previousRating: S.judgeReport && S.judgeReport.total != null
      ? { total: S.judgeReport.total, at: S.judgeReport.evaluatedAt || S.judgeReport.at, version: S.judgeReport.version }
      : (S.judgePreviousRating || null),
    editing: { preset: S.preset, moodMatch: S.styleManual ? null : true,
      effectsCount: [S.preset, S.fxAuto, S.duetOn ? 'duet' : '', S.bubbleOn ? 'bubble' : ''].filter(Boolean).length,
      emojiOn: !!S.bubbleOn,
      emojiPops: S.bubbleOn && typeof updateOverlay !== 'undefined' ? (updateOverlay._pops || []) : [],
      emojiCategory: S.mood || null, emojiRelevant: S.bubbleOn ? true : null,
      beatEvents: S.project && S.project.beats ? S.project.beats.slice() : [],
      beatBpm: S.beatTrack ? S.beatTrack.bpm : null,
      beatConfidence: S.beatTrack ? S.beatTrack.confidence : null }
  };
  // v106 recovery confidence + final-render validation (fail-closed)
  try {
    if (window.LCVRecovery && input.lyricsValidation)
      input.recovery = LCVRecovery.classifyAll((input.lyricsValidation.segments || []).map((sg) => ({
        index: sg.index, start: sg.start, end: sg.end, confidence: sg.confidence,
        mismatch: sg.status === 'MISMATCH',
        evidence: { identityOk: !!(S.syncIdentity && S.syncIdentity.verdict === 'accept'),
          asrMatch: (S.asrEvidence && S.asrEvidence.asr && !S.asrEvidence.asr.selfCheck) ? S.asrEvidence.asr.matchRatio : null,
          // v114 asal alignment/audio evidence recovery tak —
          // pehle null hardcode tha, evidence counted nahi hota tha
          alignConfidence: (S.asrEvidence && S.asrEvidence.forcedAlignment) ? S.asrEvidence.forcedAlignment.confidence : null,
          audioCoverage: input.lyricsValidation.checkedRatio != null ? input.lyricsValidation.checkedRatio : null } })));
  } catch (e) { input.recovery = null; }
  try {
    if (window.LCVFinalValidate) {
      const words = S.judgeWords || [];
      const subs = [];
      for (let i = 0; i < words.length; i += 3) {
        const g = words.slice(i, i + 3);
        subs.push({ start: g[0].t != null ? g[0].t : g[0].start, end: (g[g.length - 1].t != null ? g[g.length - 1].t : g[g.length - 1].start) + 0.4,
          text: g.map((w) => w.w || w.text || '').join(' ') });
      }
      const proj = { audioId: S.songTitle || '', lyrics: words.map((w) => w.w || w.text || '').join(' '),
        clipStart: S.clipStart, clipEnd: S.clipEnd, durationSec: S.project.duration, subtitles: subs };
      input.finalValidation = LCVFinalValidate.validate({ project: proj,
        final: phase === 'post-export' && probe && probe.playable
          ? { inspected: true, hasAudio: !!($('inclaudio').checked && !editorState.muted),
              durationSec: probe.duration, subtitles: subs, signature: LCVFinalValidate.signature(proj) }
          : null });
    }
  } catch (e) { input.finalValidation = null; }
  const report = LCVQualityJudge.judge(input);
  if (gen != null && gen !== S.judgeGen) return report; // timeout ke baad orphan: UI nahi badlega
  S.judgeReport = report; S.judgeOverride = false; judgeRepairNote(report);
  if (report.total >= 92) S.judgeRepairAttempts = 0;
  renderJudgeReport(report);
  // CIPHER task manager me evidence record (duplicate manager nahi)
  try {
    if (window.__lcvCipher && window.__lcvCipher.tasks) {
      window.__lcvCipher.tasks.add({ name: 'quality-judge-' + phase + '-' + Date.now(),
        agent: 'Quality Agent', priority: 1, cost: 0, action: 'report quality judge',
        fn: () => ({ ok: report.canDownload, evidence: { score: report.total, decision: report.decision, phase } }) });
      window.__lcvCipher.tasks.runOnce().catch(() => {});
    }
  } catch (e) {}
  return report;
}
if ($('judgereport')) $('judgereport').addEventListener('click', async (e) => {
  const btn = e.target.closest && e.target.closest('[data-judge-action]');
  if (!btn || S.exporting) return;
  const action = btn.dataset.judgeAction;
  // Har fix sirf is approval click par lagega, original kabhi auto nahi.
  if (action === 'rerun') {
    btn.disabled = true; toast('⚖️ Judge dobara check kar raha hai…', 6000);
    try {
      const r = await runQualityJudge(S.judgeReport && S.judgeReport.phase === 'post-export' && S.outUrl ? 'post-export' : 'pre-export', S.judgeExportInfo || null);
      if (r && !r.timeout) toast('⚖️ Judge: ' + r.total + '/100 — ' + r.decision, 3200);
      else if (!r) { clearToast(); toast('⚠️ Judge nahi chal paya — gaana/project check karo', 3200); }
      // timeout par runQualityJudge khud honest toast de chuka hai
    } catch (e) { clearToast(); toast('⚠️ Judge error — report dekho', 3200); }
    finally { btn.disabled = false; }
    return;
  }
  if (action === 'override') {
    if (!S.judgeReport || !S.judgeReport.overrideAllowed || S.judgeReport.critical.length || !S.outUrl) { toast('⛔ Bypass allowed nahi — Judge report final file par chahiye, critical/timeout/error par block rahega'); return; }
    S.judgeOverride = true;
    const a = $('dl'); if (S.outUrl) { a.href = S.outUrl; }
    toast('⚠️ Bypass download — ye export NOT QUALITY APPROVED hai'); $('resmsg').textContent = '⚠️ NOT QUALITY APPROVED — Quality Judge ' + (S.judgeReport ? S.judgeReport.total : '?') + '/100 (92+ nahi hua), tumne bypass kiya.';
    if (a.href) autoDownload(a);
    return;
  }
  if (action === 'auto-improve') {
    if (!S.judgeReport) return;
    if (S.judgeOriginalScore == null) S.judgeOriginalScore = S.judgeReport.total;
    const step = judgeAutoRepair(S.judgeReport);
    if (!step) { toast('⚠️ Safe auto-fix nahi bacha / repair limit (3) pura — report ki kamzori dekho', 3200); return; }
    if (step.action === 'reexport' || S.judgeReport.phase === 'post-export') { toast('🔧 Auto-fix: dobara export ho raha hai (same gaana)'); $('make').click(); return; }
    btn.disabled = true;
    try {
      const r2 = await runQualityJudge('pre-export', null);
      if (r2 && !r2.timeout) toast('⚖️ Original ' + S.judgeOriginalScore + ' → ab ' + r2.total + '/100 — ' + r2.decision, 3600);
    } finally { btn.disabled = false; }
    return;
  }
  if (action === 'gain-down' || action === 'gain-up') {
    // v115 manual approve bhi measured factor use karega (peak/RMS se),
    // fixed 0.75/1.3 andaza nahi; measure na ho toh conservative.
    const step = window.LCVQualityJudge && S.judgeReport
      ? LCVQualityJudge.repairPlan(S.judgeReport).find((p) => p.action === action) : null;
    const f = (step && step.gainFactor) || (action === 'gain-down' ? 0.8 : 1.2);
    S.judgeGainFactor = action === 'gain-down'
      ? Math.max(0.3, (S.judgeGainFactor || 1) * f)
      : Math.min(1.8, (S.judgeGainFactor || 1) * f);
    toast('✅ Gain ×' + f + ' karke dobara export ho raha hai (measured)'); $('make').click(); return;
  }
  if (action === 'rebuild') { rebuild(); toast('✅ Rebuild karke dobara export ho raha hai'); if (S.project) $('make').click(); return; }
  if (action === 'reexport') { toast('✅ Dobara export ho raha hai'); $('make').click(); }
});
if ($('dl')) $('dl').addEventListener('click', (e) => {
  if ((!S.judgeReport || !S.judgeReport.canDownload) && !S.judgeOverride) {
    e.preventDefault();
    toast(!S.judgeReport ? '⛔ Quality Judge report nahi hai — NOT APPROVED, download block hai' : S.judgeReport.critical.length ? '⛔ Quality Judge: critical failure, download block hai' : '⚠️ Quality Judge: pehle report dekho, phir override dabao');
  }
});

// ------------------------------------------------------------------ capabilities + export
// v134: exporter.js v130 se lazy (idle) load hota hai. Restored project
// par rebuild idle se pehle updateCaps chala deta tha aur bare
// LCVExport ReferenceError -> unhandledrejection -> har load par error
// log. Ab har export-module use pehle ensureExport() se lazy load
// trigger karke module ka wait karega; na aaye toh saaf error milega
// (caller honest message dikhayega), ReferenceError kabhi nahi.
let exportLoadPromise = null;
function ensureExport(timeoutMs) {
  if (window.LCVExport) return Promise.resolve(window.LCVExport);
  if (exportLoadPromise) return exportLoadPromise;
  const wait = timeoutMs || 15000;
  exportLoadPromise = new Promise((resolve, reject) => {
    try { if (window.__lcvLoadHeavy) window.__lcvLoadHeavy(); } catch (e) { /* poll phir bhi chalega */ }
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (window.LCVExport) { clearInterval(iv); resolve(window.LCVExport); }
      else if (Date.now() - t0 > wait) {
        clearInterval(iv); exportLoadPromise = null; // retry dobara try kar sake
        reject(new Error('EXPORT_MODULE_LOAD_FAILED'));
      }
    }, 50);
  });
  return exportLoadPromise;
}
async function updateCaps() {
  const el = $('capmsg'); if (!el) return;
  // v60 footer sahi: audio automatic aa raha ho / gaana select ho chuka ho
  // toh 'mp3 chuno, link se gaana nahi aata' wala purana galat text nahi.
  if (!S.project) {
    el.className = 'hint';
    el.textContent = S.audioLoading ? '🎵 Gaana audio la raha hu — aate hi lyrics ke saath match karke video ready hoga…'
      : (S.songTitle ? '🎵 ' + S.songTitle + ' select hai — lyrics/audio aate hi preview ready hoga.' : '');
    return;
  }
  const proj = S.project;
  let expMod;
  try { expMod = await ensureExport(); }
  catch (e) {
    if (S.project !== proj) return;
    el.className = 'hint err';
    el.textContent = '⚠️ Export module load nahi hua — net check karke page refresh karo, phir video banega.';
    $('make').disabled = true;
    return;
  }
  const c = await expMod.capabilities(proj.width, proj.height, 30);
  if (S.project !== proj) return;
  el.className = 'hint ' + (c.video ? ((c.audio && S.buf) ? 'ok' : 'warn') : 'err');
  el.textContent = !c.video ? T('capnoh264')
    : (S.buf && $('inclaudio').checked && !c.audio ? T('capnoaac')
    : S.buf ? T('capok') + ' Awaaz ke saath banega 🎵'
    : S.audioLoading ? '🎵 Gaana audio la raha hu — aate hi awaaz ke saath video banega…'
    : S.streamUrl ? '🎵 Gaana play hoga — export me awaaz ke liye audio aane do ya mp3 chuno.'
    : $('inclaudio').checked ? T('needmp3') : T('capok'));
  $('make').disabled = !c.video || !S.project;
}
$('inclaudio').addEventListener('change', updateCaps);
// v33: export hote hi video khud device me download ho — dusra tap nahi.
// iOS Safari download attribute ignore karke video khol deta hai, wahan
// auto-click nahi; Share/save button hi sahi rasta hai.
function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function autoDownload(a) {
  if (!a || !a.href || isIOS()) return false;
  try { a.click(); return true; } catch (e) { return false; }
}
if ($('pickmp3')) $('pickmp3').addEventListener('click', () => { const f = $('file'); if (f) f.click(); });
// v79 download cancel: export ke har phase (audio wait + render) me
// saaf Cancel button dikhega. Cancel = render rukega, partial download
// nahi hoga, UI ready state par wapas, dobara export chalega.
function exportUiBusy(busy) {
  S.exporting = !!busy;
  const c = $('cancel');
  if (c) { c.hidden = !busy; c.disabled = false; setLabel('cancel', T('dlcancel') || T('cancel')); }
  if (busy) { $('result').hidden = true; $('expbox').hidden = false; $('make').disabled = true; }
}
function exportCanceledUi() {
  $('expbox').hidden = false; $('result').hidden = true;
  $('expmsg').className = 'hint'; $('expmsg').textContent = T('aborted');
  $('exppct').textContent = '0%'; $('expbar').style.width = '0%';
}
window.__lcvExportState = () => ({ exporting: !!S.exporting, aborted: !!(S.abort && S.abort.signal.aborted) });
$('make').addEventListener('click', async () => {
  if (S.exporting) return;
  stopAll();
  S.abort = new AbortController(); exportUiBusy(true);
  const doneExport = () => { exportUiBusy(false); S.abort = null; $('make').disabled = !S.project; };
  // v72: awaaz on hai toh pehle audio pakka — silent video kabhi nahi
  if (!(await ensureAudioForExport(S.abort.signal))) {
    if (S.abort.signal.aborted) exportCanceledUi();
    doneExport(); return;
  }
  if (S.abort.signal.aborted) { exportCanceledUi(); doneExport(); return; }
  updateRanges(); // sliders/waveform ki latest value hi sach hai
  // v40: export se pehle synced timing exact chune hue hisse par fresh
  // rebuild karo (purana clip project kabhi export nahi hoga).
  if (S.method === 'auto' && $('lyrics').value.trim()) trySyncedTiming();
  if (S.method === 'auto' && S.buf && $('lyrics').value.trim() && !S.asrRel) {
    scheduleAuto(); toast('⏳ Lyrics timing match ho raha hai, phir download dabao');
    $('expbox').hidden = true; doneExport(); return;
  }
  if (!S.project || S.project.duration !== S.len || S.projectStart !== S.start || S.projectLen !== S.len || (S.project.audio && S.project.audio.start !== S.start)) rebuild();
  if (!S.project) { toast('⚠️ Pehle lyrics daalo, phir video banao'); $('expbox').hidden = true; doneExport(); return; }
  $('result').hidden = true; $('expbox').hidden = false; $('make').disabled = true;
  // v93 pre-export Quality Judge: critical ho toh export/download rukega
  $('expmsg').className = 'hint'; $('expmsg').textContent = '⚖️ Quality Judge check kar raha hai…';
  let preJudge = await runQualityJudge('pre-export', null).catch(() => null);
  // v96: pre-export auto-repair loop (max 3) — projected score par,
  // kyunki export integrity final file par hi measure hogi.
  for (let i = 0; i < 3 && preJudge && !preJudge.timeout && !preJudge.critical.length &&
       (preJudge.projectedTotal != null ? preJudge.projectedTotal : preJudge.total) < 92; i++) {
    if (S.abort.signal.aborted) break;
    const step = judgeAutoRepair(preJudge); if (!step) break;
    if (step.action === 'reexport') break; // render ke baad hi pata chalega
    preJudge = await runQualityJudge('pre-export', null).catch(() => preJudge);
  }
  if (S.abort.signal.aborted) { exportCanceledUi(); doneExport(); return; }
  if (!preJudge || preJudge.timeout || preJudge.error || preJudge.critical.length) {
    $('expmsg').className = 'hint err';
    $('expmsg').textContent = '⛔ Quality Judge ' + (!preJudge ? 'report nahi bana' : preJudge.timeout ? 'timeout' : preJudge.error ? 'error' : preJudge.total + '/100 critical') + ' — NOT APPROVED, export/download block. Neeche report + fix dekho.';
    if ($('judgereport')) $('judgereport').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('expbox').hidden = true; // v94 report dikh raha hai, PROCESSING atka nahi rahega
    doneExport(); return;
  }
  if (preJudge && !preJudge.timeout && preJudge.total < 92) toast('⚖️ Quality Judge ' + preJudge.total + '/100 — ' + preJudge.gateState + ', final 92+ gate download se pehle lagega');
  $('expmsg').className = 'hint'; $('expmsg').textContent = '⏳ Video ban raha hai…'; $('expbar').style.width = '1%'; $('exppct').textContent = '1%'; $('expbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  let lock = null; try { lock = navigator.wakeLock && await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ }
  const t0 = performance.now();
  try {
    const inc = $('inclaudio').checked && !!S.buf; // bina mp3 = silent video, hang nahi
    syncEditorGrade(); // v103 grade/crop/transition export me
    const expMod = await ensureExport();
    const r = await expMod.exportMP4({
      stage: S.stage, render: (t) => { S.lcv.renderFrame(t); updateOverlay(t); }, width: S.project.width, height: S.project.height, fps: S.project.fps, duration: S.project.duration,
      audioBuffer: inc ? S.buf : null, audioStart: S.start, signal: S.abort.signal,
      audioGain: ((S.cipher && S.cipher.needed) ? S.cipher.gain : 1) * (S.judgeGainFactor || 1) * (editorState.muted ? 0 : editorState.volume),
      // v135 loudness: cipher+judge baseGain hai (double-count nahi),
      // exporter final multiplier se -14 LUFS / -1 dBTP target karega.
      loudness: { enabled: true, targetLufs: -14, truePeakCeilingDb: -1,
        baseGain: ((S.cipher && S.cipher.needed) ? S.cipher.gain : 1) * (S.judgeGainFactor || 1) },
      onLoudness: (info) => { S.loudnessInfo = info; },
      fadeIn: editorState.fadeIn, fadeOut: editorState.fadeOut, // v95 editor fade export me bhi
      onEnhance: (m) => { const el = $('capmsg'); if (el && m) el.textContent = m; },
      onProgress: (p, note) => {
        $('expbar').style.width = (p * 100).toFixed(1) + '%';
        $('exppct').textContent = Math.round(p * 100) + '%';
        const el = (performance.now() - t0) / 1000; $('expmsg').textContent = T('exp', p) + (p > 0.05 ? ` · ~${Math.max(0, Math.round(el / p - el))} s` : '');
      }
    });
    if (S.abort && S.abort.signal.aborted) throw new Error('ABORTED'); // cancel ke baad download nahi
    if (S.outUrl) URL.revokeObjectURL(S.outUrl);
    S.outUrl = URL.createObjectURL(r.blob); $('outv').src = S.outUrl;
    const name = (($('title').value || 'lyric-code-video').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'lyric-code-video') + '-' + S.preset + '.mp4';
    const a = $('dl'); a.href = S.outUrl; a.download = name;
    const file = new File([r.blob], name, { type: 'video/mp4' });
    $('share').hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
    $('share').onclick = () => { if ((!S.judgeReport || !S.judgeReport.canDownload) && !S.judgeOverride) { toast('⛔ Quality Judge NOT APPROVED — share bhi ruka hai'); return; } navigator.share({ files: [file], title: name }).catch(() => {}); };
    if ($('pickmp3')) $('pickmp3').hidden = !!r.hasAudio;
    $('exppct').textContent = '100%'; $('expbar').style.width = '100%';
    // v93 post-export Quality Judge: asal MP4 parse + probe, phir download faisla
    $('expmsg').textContent = '⚖️ Quality Judge final file check kar raha hai…';
    let mp4Info = null;
    try { mp4Info = window.LCVQualityJudge ? LCVQualityJudge.parseMp4(new Uint8Array(await r.blob.arrayBuffer())) : null; } catch (e) {}
    S.judgeExportInfo = { blobSize: r.blob.size, type: r.blob.type || 'video/mp4', mp4: mp4Info, url: S.outUrl };
    const finalJudge = await runQualityJudge('post-export', S.judgeExportInfo).catch(() => null);
    $('result').hidden = false; $('expbox').hidden = true; $('result').scrollIntoView({ behavior: 'smooth', block: 'center' });
    const judgeOk = !!(finalJudge && !finalJudge.timeout && !finalJudge.error && finalJudge.canDownload); // v105 missing Judge = NOT APPROVED
    if (finalJudge && !finalJudge.timeout && !judgeOk && !S.judgeOverride) {
      const step = judgeAutoRepair(finalJudge);
      if (step) {
        $('result').hidden = false; $('expbox').hidden = true;
        $('resmsg').textContent = '🔧 Quality ' + finalJudge.total + '/100 (92+ chahiye) — auto-repair #' + step.attempt +
          ' (' + step.agent + ' → ' + step.action + ') karke dobara export ho raha hai…';
        doneExport();
        setTimeout(() => { if (!S.exporting && S.project) $('make').click(); }, 350);
        return;
      }
    }
    if (!judgeOk) {
      a.removeAttribute('href'); $('share').hidden = true;
      $('resmsg').textContent = !finalJudge
        ? '⛔ Quality Judge report nahi bana — NOT APPROVED, download ruka hai.'
        : finalJudge.timeout
        ? '⚠️ Quality Judge timeout — NOT APPROVED, download ruka hai, neeche Judge re-run dabao.'
        : '⛔ Quality Judge ' + finalJudge.total + '/100 — ' + finalJudge.decision + '. Download ' +
          (finalJudge.critical.length ? 'block hai (critical).' : 'ruka hai — report dekho, fix approve karo ya override dabao.');
    }
    const started = judgeOk ? autoDownload(a) : false; // v33 khud download, judge pass ho tabhi
    if (!judgeOk) { /* resmsg upar set hai, neeche wala overwrite nahi karega */ }
    else
    $('resmsg').textContent = (started ? T('autodl') + ' ' : T('dlmanual') + ' ') + T('resmsg', r.blob.size / 1048576, r.hasAudio)
      + (!r.hasAudio && !S.buf ? ' · ' + T('needmp3') : (inc && !r.hasAudio ? ' · ' + T('capnoaac') : ''))
      + (r.hasAudio ? ' ' + T('resaudio') : '')
      + (r.loudness ? ' 🔊 Loudness: ' + (r.loudness.beforeLufs != null
          ? r.loudness.beforeLufs + ' → ~' + r.loudness.predictedLufs + ' LUFS (' + r.loudness.status + ', target -14)'
          : r.loudness.status + (r.loudness.reason ? ' — ' + r.loudness.reason : '')) : '');
  } catch (err) {
    if (err && err.message === 'ABORTED') exportCanceledUi(); // partial download nahi, result band
    else {
      $('expbox').hidden = false;
      $('expmsg').className = 'hint err';
      $('expmsg').textContent = T('expfail') + (err && err.message === 'NO_H264' ? T('capnoh264') : err && err.message === 'EXPORT_MODULE_LOAD_FAILED' ? 'Export module load nahi hua — net check karke dobara try karo.' : (err && err.message || err));
      console.error(err);
    }
  } finally { if (lock) try { lock.release(); } catch (e) { /* ignore */ } mount(); doneExport(); updateStepStates(); }
});
$('cancel').addEventListener('click', () => {
  if (!S.exporting || !S.abort || S.abort.signal.aborted) return;
  setLabel('cancel', T('dlcanceling') || T('asrcancel')); $('cancel').disabled = true;
  S.abort.abort(); // exporter har frame par check karta hai, turant rukega
});

// ---- Step 5 style variants: edit pasand nahi toh 5 style, jo achha wahi download ----
const VARIANTS = [
  { tpl: 'trend', preset: 'trend', name: '🐍 Python Reel' },
  { tpl: 'romantic', preset: 'rosewave', name: '🌹 Rose Wave' },
  { tpl: 'sad', preset: 'oceanrain', name: '🌊 Ocean Rain' },
  { tpl: 'attitude', preset: 'neonmass', name: '⚡ Neon Mass' },
  { tpl: 'lofi', preset: 'sunsetlofi', name: '🌇 Sunset Lo-fi' }
];
let variantIdx = 0;
function selectVariant(v, download) {
  const btn = document.querySelector('#templates button[data-tpl="' + v.tpl + '"]');
  if (btn) btn.click(); else { S.preset = v.preset; S.presetPicked = true; S.moodManual = true; S.styleManual = true; markPreset(); rebuild(); }
  variantIdx = VARIANTS.indexOf(v);
  document.querySelectorAll('.variant-card').forEach((c) => c.classList.toggle('on', c.dataset.preset === v.preset));
  const msg = $('variantmsg');
  if (msg) { msg.className = 'hint ok'; msg.textContent = '✅ ' + v.name + ' style preview me lag gaya.' + (download ? ' MP4 ban raha hai…' : ' Achha lage toh usi card se download karo.'); }
  if (download && S.project) setTimeout(() => $('make').click(), 80);
}
function makeVariants() {
  const grid = $('variantgrid'), msg = $('variantmsg');
  if (!S.project || !grid) { if (msg) { msg.className = 'hint err'; msg.textContent = 'Pehle gaana + lyrics daalo, phir 5 style banenge.'; } return; }
  grid.innerHTML = '';
  let made = 0;
  VARIANTS.forEach((v) => {
    let proj = null;
    try { proj = buildProjectFor(v.preset); } catch (e) { console.error(e); }
    if (!proj) return;
    const card = document.createElement('div'); card.className = 'variant-card' + (S.preset === v.preset ? ' on' : ''); card.dataset.preset = v.preset;
    const thumb = document.createElement('div'); thumb.className = 'variant-thumb'; thumb.title = v.name + ' preview dekho';
    thumb.style.aspectRatio = proj.width + '/' + proj.height;
    const inner = document.createElement('div'); inner.style.width = proj.width + 'px'; inner.style.height = proj.height + 'px';
    thumb.appendChild(inner);
    const name = document.createElement('b'); name.textContent = v.name;
    const row = document.createElement('div'); row.className = 'row';
    const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'btn ghost'; prev.textContent = '👀 Preview';
    const dl = document.createElement('button'); dl.type = 'button'; dl.className = 'btn primary'; dl.textContent = '⬇️ Ye wala';
    prev.addEventListener('click', () => selectVariant(v, false));
    dl.addEventListener('click', () => selectVariant(v, true));
    thumb.addEventListener('click', () => selectVariant(v, false));
    row.append(prev, dl); card.append(thumb, name, row); grid.appendChild(card);
    // Actual engine frame as thumbnail (exact lyrics, same layout phone/desktop)
    requestAnimationFrame(() => {
      try {
        const k = thumb.clientWidth / proj.width;
        inner.style.transform = 'scale(' + k + ')';
        const lcv = LCV.create(proj, inner);
        lcv.renderFrame(proj.duration * 0.45);
      } catch (e) { console.error(e); }
    });
    made++;
  });
  if (msg) { msg.className = 'hint ok'; msg.textContent = '🎨 ' + made + ' style ready hai. Card tap karke preview dekho, jo achha lage uska ⬇️ Ye wala dabao — wahi style MP4 download hoga.'; }
  return made;
}
if ($('variantsgo')) $('variantsgo').addEventListener('click', makeVariants);
if ($('variantnext')) $('variantnext').addEventListener('click', () => {
  if (!S.project) return;
  if (!$('variantgrid').children.length) makeVariants();
  const cur = VARIANTS.findIndex((v) => v.preset === S.preset);
  selectVariant(VARIANTS[(cur + 1 + VARIANTS.length) % VARIANTS.length], false);
});
window.__lcvVariants = { list: VARIANTS, make: makeVariants, select: selectVariant };


// ---- v60: quality chips 480/720/1080 (choice yaad rahegi) ----
// 480p = 480×854 (phone) / 854×480 (desktop), chhota file, data bachega.
function markQuality() {
  const v = $('res') ? $('res').value : '720';
  if ($('q480')) $('q480').classList.toggle('on', v === '480');
  if ($('q720')) $('q720').classList.toggle('on', v === '720');
  if ($('q1080')) $('q1080').classList.toggle('on', v === '1080');
}
function setQuality(v) {
  if (!$('res')) return;
  $('res').value = String(v); localStorageSet('lcv_res', String(v)); markQuality(); rebuild();
  const { W, H } = aspectSize();
  toast('🎬 Quality ' + v + 'p — video ' + W + '×' + H + ' banega');
}
if ($('q480')) $('q480').addEventListener('click', () => setQuality(480));
if ($('q720')) $('q720').addEventListener('click', () => setQuality(720));
if ($('q1080')) $('q1080').addEventListener('click', () => setQuality(1080));
if ($('duetbtn')) $('duetbtn').addEventListener('click', () => {
  S.duetOn = !S.duetOn; S.duetManual = true; markDuetBtn(); rebuild();
  toast(S.duetOn ? '👥 Duet colour On — singer 1 💗 singer 2 💙' : '👥 Duet colour Off');
});
if ($('bubblebtn')) $('bubblebtn').addEventListener('click', () => {
  setBubble(!S.bubbleOn, true); rebuild();
  toast(S.bubbleOn ? '🫧 Bubble emoji On' : '🫧 Bubble emoji Off — emoji nahi aayega');
});
document.querySelectorAll('#codelangbtns button').forEach((b) => b.addEventListener('click', () => {
  setCodeLang(b.dataset.codelang, true); rebuild();
  toast('</> Programming language: ' + CODE_LANG_LABEL[S.codeLang] + ' — proper indentation, ek statement ek line');
}));

// ---- v58: cover thumbnail auto (reel ke liye PNG) ----
function coverFileName() {
  const base = (S.songTitle || $('title').value || 'love-in-code').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'love-in-code';
  return base + '-cover.png';
}
async function makeCover() {
  if (!S.project || !S.stage || !S.lcv) { toast('Pehle gaana + lyrics daalo, phir cover banega'); return null; }
  const btn = $('coverbtn'); if (btn) btn.disabled = true;
  try {
    const proj = S.project;
    const t = Math.max(0, Math.min(proj.duration - 0.2, Math.max(previewStartT(), proj.duration * 0.35)));
    S.lcv.renderFrame(t); updateOverlay(t);
    const tmp = document.createElement('canvas'); tmp.width = proj.width; tmp.height = proj.height;
    const expMod = await ensureExport();
    await expMod.drawStage(tmp.getContext('2d'), S.stage, proj.width, proj.height, 'none');
    // cover hamesha bada: phone 1080×1920, desktop 1920×1080
    const W = proj.width >= proj.height ? 1920 : 1080, H = proj.width >= proj.height ? 1080 : 1920;
    const draw = async (withArt) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d');
      x.drawImage(tmp, 0, 0, W, H);
      const g = x.createLinearGradient(0, H * 0.55, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (withArt && S.artwork) {
        const im = await new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = S.artwork; });
        if (im) {
          const s = Math.round(W * 0.24), px = W - s - Math.round(W * 0.05), py = Math.round(H * 0.04), r = Math.round(s * 0.14);
          x.save(); x.beginPath(); x.roundRect(px, py, s, s, r); x.clip();
          x.drawImage(im, px, py, s, s); x.restore();
          x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 4; x.beginPath(); x.roundRect(px, py, s, s, r); x.stroke();
        }
      }
      const title = (S.songTitle || $('title').value || 'Love in Code').trim();
      x.fillStyle = '#ffffff'; x.textAlign = 'left';
      x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 24;
      let fs = Math.round(W * 0.085);
      x.font = '800 ' + fs + 'px system-ui, sans-serif';
      while (x.measureText(title).width > W * 0.88 && fs > 30) { fs -= 4; x.font = '800 ' + fs + 'px system-ui, sans-serif'; }
      x.fillText(title, W * 0.06, H * 0.88);
      x.font = '600 ' + Math.round(W * 0.04) + 'px system-ui, sans-serif'; x.fillStyle = '#ffd7ef';
      x.fillText([S.songArtist, '❤️ Love in Code'].filter(Boolean).join('  ·  '), W * 0.06, H * 0.88 + Math.round(W * 0.065));
      return cv;
    };
    let blob = null;
    try { blob = await new Promise((res) => draw(true).then((cv) => cv.toBlob(res, 'image/png')).catch(() => res(null))); } catch (e) { blob = null; }
    if (!blob) blob = await new Promise((res) => draw(false).then((cv) => cv.toBlob(res, 'image/png')));
    if (!blob) throw new Error('COVER_FAIL');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = coverFileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('🖼️ Cover ready — ' + W + '×' + H + ' PNG download ho gaya');
    return blob;
  } catch (e) {
    console.error(e); toast('Cover nahi bana — ek baar phir try karo'); return null;
  } finally {
    if (btn) btn.disabled = !S.project;
    if (S.project) showAt(+$('scrub').value / 1000 * S.project.duration);
  }
}

// ---- v135: 5 feature modules integration (GIF / hook cover / best part /
// loudness exporter me / mashup) — modules on-demand load hote hain, normal
// open block nahi hota. Saved API keys (lcv_api_keys_v1) untouched, selected
// song kabhi auto-change nahi hota.
const featureLoads = {};
function ensureFeature(file, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (featureLoads[file]) return featureLoads[file];
  featureLoads[file] = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    const timer = setTimeout(() => { delete featureLoads[file]; reject(new Error('FEATURE_LOAD_TIMEOUT_' + file)); }, 15000);
    sc.src = file + '?v=135'; sc.async = true;
    sc.onload = () => { clearTimeout(timer); window[globalName] ? resolve(window[globalName]) : (delete featureLoads[file], reject(new Error('FEATURE_MISSING_' + globalName))); };
    sc.onerror = () => { clearTimeout(timer); delete featureLoads[file]; reject(new Error('FEATURE_LOAD_FAILED_' + file)); };
    document.body.appendChild(sc);
  });
  return featureLoads[file];
}
function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// Hook-line cover: lyrics ki sabse impactful line, pehli line accent,
// best-part badge sirf jab detection asal me chala ho. Fail par purana
// makeCover fallback — cover kabhi bina wajah fail nahi hoga.
async function makeHookCover() {
  if (!S.project) { toast('Pehle gaana + lyrics daalo, phir cover banega'); return null; }
  const btn = $('coverbtn'); if (btn) btn.disabled = true;
  try {
    const HC = await ensureFeature('hook-cover.js', 'LCVHookCover');
    const timed = (typeof shiftedSyncedLines === 'function') ? shiftedSyncedLines() : [];
    const lines = timed.length ? timed : LCVCore.linesOf($('lyrics').value, true);
    const hook = HC.extractHook(lines);
    if (!hook || !hook.text) throw new Error('HOOK_NONE');
    const proj = S.project;
    const W = proj.width >= proj.height ? 1920 : 1080, H = proj.width >= proj.height ? 1080 : 1920;
    const out = HC.renderCover({
      hookText: hook.text, width: W, height: H, style: 'bold',
      subText: [S.songTitle, S.songArtist].filter(Boolean).join(' · ') || '❤️ Love in Code',
      bestStart: S.bestPart ? S.bestPart.start : null,
      bestEnd: S.bestPart ? S.bestPart.end : null,
    });
    const blob = await new Promise((res) => out.canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('COVER_BLOB_FAIL');
    downloadBlob(blob, coverFileName());
    toast('🖼️ Hook cover ready — "' + hook.text.slice(0, 40) + '" PNG download ho gaya');
    return blob;
  } catch (e) {
    console.warn('hook cover fallback:', e && e.message);
    return makeCover(); // purana cover hamesha fallback
  } finally {
    if (btn) btn.disabled = !S.project;
  }
}
if ($('coverbtn')) $('coverbtn').addEventListener('click', makeHookCover);
// Best part: asal audio PCM energy/onset + timed lyrics density se sabse
// achha hissa; sliders/waveform/lyrics segment existing raste se update.
// Manual trim iske baad bhi jeet-ta hai, gaana kabhi change nahi hota.
let bestPartBusy = false;
async function detectBestPartUi() {
  if (bestPartBusy) return null;
  if (!S.buf) { toast('⭐ Pehle gaana audio aane do, phir best part milega'); return null; }
  const btn = $('bestpartbtn'); bestPartBusy = true; if (btn) btn.disabled = true;
  try {
    const BP = await ensureFeature('best-part.js', 'LCVBestPart');
    const sr = S.buf.sampleRate;
    const step = Math.max(1, Math.round(sr / 11025)); // energy ke liye decimate, UI atke nahi
    const chs = Math.min(2, S.buf.numberOfChannels);
    const n = Math.floor(S.buf.length / step);
    const pcm = new Float32Array(n);
    for (let c = 0; c < chs; c++) {
      const d = S.buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        let sum = 0; const base = i * step;
        for (let k = 0; k < step; k++) sum += d[base + k] || 0;
        pcm[i] += sum / (step * chs);
      }
    }
    const lines = (typeof shiftedSyncedLines === 'function' ? shiftedSyncedLines() : [])
      .map((l) => ({ t: l.t, text: l.text }));
    const target = Math.max(10, Math.min(60, S.len || 30));
    const r = BP.detectBestPart({ pcm, sampleRate: sr / step, targetSec: target, lines });
    const best = r.best;
    S.bestPart = { start: best.start, end: best.end, confidence: r.confidence, reason: r.reason };
    clearTrendingPart();
    S.durMode = 'custom'; S.pickedStart = true;
    $('start').max = Math.max(100, Math.ceil(S.songDur)); $('len').max = Math.max(600, Math.ceil(S.songDur));
    $('start').value = best.start; $('len').value = Math.max(5, Math.round(best.end - best.start));
    updateRanges(); S.taps = []; clearAsrResult(); autoHash = '';
    scheduleRangeLyrics(220);
    toast('⭐ Best part ' + fmt(S.start) + ' – ' + fmt(S.start + S.len) + ' (' + r.reason + ', confidence ' + Math.round(r.confidence * 100) + '%) — slider se badal sakte ho', 5000);
    return r;
  } catch (e) {
    console.error(e); toast('⭐ Best part nahi mila — slider se hissa chuno'); return null;
  } finally {
    bestPartBusy = false; if (btn) btn.disabled = !S.project;
  }
}
if ($('bestpartbtn')) $('bestpartbtn').addEventListener('click', detectBestPartUi);
// GIF preview: asal reel frames (drawStage) sampled, animated GIF89a.
let gifBusy = false, gifUrl = null;
async function makeGif() {
  if (gifBusy) return null;
  if (!S.project || !S.stage || !S.lcv) { toast('🎞️ Pehle gaana + lyrics daalo, phir GIF banega'); return null; }
  const btn = $('gifbtn'), box = $('gifbox'), msg = $('gifmsg');
  gifBusy = true; if (btn) btn.disabled = true;
  if (box) box.hidden = false;
  if (msg) msg.textContent = '🎞️ GIF frames ban rahe hain…';
  try {
    const [GIF, expMod] = await Promise.all([ensureFeature('gif-export.js', 'LCVGif'), ensureExport()]);
    const proj = S.project;
    const duration = Math.min(6, proj.duration);
    const startAt = Math.max(0, Math.min(previewStartT(), proj.duration - duration));
    const gif = await GIF.gifFromReel(async (t, plan) => {
      S.lcv.renderFrame(t); updateOverlay(t);
      const cv = document.createElement('canvas'); cv.width = plan.width; cv.height = plan.height;
      await expMod.drawStage(cv.getContext('2d'), S.stage, proj.width, proj.height, 'none', t, plan.width / proj.width);
      return cv;
    }, {
      startAt, duration, fps: 10, width: proj.width, height: proj.height, maxWidth: 360,
      onProgress: (done, total) => { if (msg) msg.textContent = '🎞️ GIF frame ' + done + '/' + total + '…'; },
    });
    if (gifUrl) URL.revokeObjectURL(gifUrl);
    gifUrl = URL.createObjectURL(gif.blob);
    if ($('gifimg')) $('gifimg').src = gifUrl;
    const dl = $('gifdl');
    if (dl) { dl.href = gifUrl; dl.download = coverFileName().replace(/-cover\.png$/, '') + '.gif'; }
    if (msg) msg.textContent = '✅ Animated GIF ready — ' + gif.frames + ' frames, ' + gif.width + '×' + gif.height + ', ' + Math.round(gif.blob.size / 1024) + ' KB. Download dabao.';
    toast('🎞️ GIF preview ready');
    return gif;
  } catch (e) {
    console.error(e);
    if (msg) msg.textContent = '⚠️ GIF nahi bana (' + (e && e.message || e) + ') — ek baar phir try karo.';
    toast('🎞️ GIF nahi bana — phir try karo');
    return null;
  } finally {
    gifBusy = false; if (btn) btn.disabled = !S.project;
    if (S.project) { try { showAt(previewStartT()); } catch (e) {} }
  }
}
if ($('gifbtn')) $('gifbtn').addEventListener('click', makeGif);
// Mashup (Advanced): current clip + dusra gaana asal PCM mix. Architecture
// me S.buf/aud/judge/ASR selected song se bandhe hain, isliye mix ko chup-
// chaap gaana bana kar replace NAHI karte — WAV download + preview milta
// hai, lyrics remap neeche dikhta hai. Selected song safe rehta hai.
function wavBlob(channels, sampleRate) {
  const chs = channels.length, n = channels[0].length;
  const buf = new ArrayBuffer(44 + n * chs * 2), v = new DataView(buf);
  const wstr = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  wstr(0, 'RIFF'); v.setUint32(4, 36 + n * chs * 2, true); wstr(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, chs, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * chs * 2, true);
  v.setUint16(32, chs * 2, true); v.setUint16(34, 16, true); wstr(36, 'data');
  v.setUint32(40, n * chs * 2, true);
  let off = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < chs; c++) {
    const s = Math.max(-1, Math.min(1, channels[c][i] || 0));
    v.setInt16(off, Math.round(s * 32767), true); off += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}
let mashBusy = false, mashUrl = null;
async function makeMashup() {
  if (mashBusy) return null;
  const msg = $('mashmsg'), fileEl = $('mashfile');
  const file = fileEl && fileEl.files && fileEl.files[0];
  if (!S.buf) { if (msg) msg.textContent = '🎚️ Pehle abhi wala gaana audio aane do, phir mashup banega.'; return null; }
  if (!file) { if (msg) msg.textContent = '🎚️ Dusre gaane ki audio file chuno, phir Mashup dabao.'; return null; }
  mashBusy = true; if ($('mashgo')) $('mashgo').disabled = true;
  if (msg) msg.textContent = '🎚️ Dusra gaana decode + mix ho raha hai…';
  try {
    const [MASH] = await Promise.all([ensureFeature('mashup.js', 'LCVMashup'), ensureFeature('loudness.js', 'LCVLoudness')]);
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    let bufB;
    try { bufB = await ctx.decodeAudioData(await file.arrayBuffer()); }
    finally { if (ctx.close) ctx.close().catch(() => {}); }
    const chansOf = (b) => { const a = []; for (let c = 0; c < b.numberOfChannels; c++) a.push(b.getChannelData(c)); return a; };
    const linesA = (typeof shiftedSyncedLines === 'function' ? shiftedSyncedLines() : [])
      .map((l) => ({ t: l.t, text: l.text, end: l.end }));
    const r = MASH.mix({
      a: { channels: chansOf(S.buf), sampleRate: S.buf.sampleRate, start: S.start, end: S.start + S.len, lyrics: linesA, label: S.songTitle || 'Song A' },
      b: { channels: chansOf(bufB), sampleRate: bufB.sampleRate, start: 0, end: Math.min(30, bufB.duration), lyrics: [], label: file.name },
      transition: { type: ($('mashtrans') && $('mashtrans').value) || 'crossfade', duration: 2 },
      options: { normalizeOutput: true, targetLufs: -14 },
    });
    const blob = wavBlob(r.channels, r.sampleRate);
    if (mashUrl) URL.revokeObjectURL(mashUrl);
    mashUrl = URL.createObjectURL(blob);
    const au = $('mashaudio'); if (au) { au.src = mashUrl; au.hidden = false; }
    const dl = $('mashdl'); if (dl) { dl.href = mashUrl; dl.hidden = false; }
    const norm = r.normalization;
    if (msg) msg.textContent = '✅ Mashup ready — ' + r.duration.toFixed(1) + 's, transition ' +
      r.timeline.transition.type + ' @ ' + fmt(r.timeline.transition.outputStart) +
      (norm ? ', loudness ' + norm.beforeLufs + ' → ' + norm.afterLufs + ' LUFS (' + norm.status + ')' : '') +
      '. Ye WAV download/preview hai — video export me khud nahi lagega, selected gaana waisa hi hai.' +
      (r.warnings && r.warnings.length ? ' ⚠️ ' + r.warnings.join(' ') : '');
    const lyrEl = $('mashlyrics');
    if (lyrEl) {
      lyrEl.hidden = !r.lyrics.length;
      lyrEl.textContent = r.lyrics.length
        ? 'Remapped lyrics (mix timeline):\n' + r.lyrics.map((l) => fmt(l.t) + ' [' + l.source + '] ' + (l.text || '')).join('\n')
        : '';
    }
    toast('🎚️ Mashup ready — preview suno ya WAV download karo');
    return r;
  } catch (e) {
    console.error(e);
    if (msg) msg.textContent = '⚠️ Mashup nahi bana (' + (e && e.message || e) + ') — dusri audio file try karo.';
    return null;
  } finally {
    mashBusy = false; if ($('mashgo')) $('mashgo').disabled = false;
  }
}
if ($('mashgo')) $('mashgo').addEventListener('click', makeMashup);
window.__lcvFeatures = { ensureFeature, makeHookCover, detectBestPartUi, makeGif, makeMashup, wavBlob };

// ---- v58: lyrics line tap karke timing theek karna ----
function lineGroups(words) {
  const groups = [];
  (words || []).forEach((w, i) => {
    const last = groups[groups.length - 1];
    if (!last || last.line !== w.line) groups.push({ line: w.line, idx: [i], start: w.start, end: w.end, text: w.w });
    else { last.idx.push(i); last.end = Math.max(last.end, w.end); last.text += ' ' + w.w; }
  });
  return groups;
}
function adjustLineTiming(words, groupIdx, newStart, clipLen) {
  const out = (words || []).map((w) => ({ ...w }));
  const groups = lineGroups(out);
  const g = groups[groupIdx]; if (!g) return out;
  const dur = Math.max(0.1, g.end - g.start);
  const prevEnd = groupIdx > 0 ? groups[groupIdx - 1].end + 0.05 : 0;
  const nextStart = groupIdx < groups.length - 1 ? groups[groupIdx + 1].start - 0.05 : (clipLen || 30);
  const target = Math.max(prevEnd, Math.min(Math.max(prevEnd, nextStart - dur), newStart)); // agli line se takraye nahi
  const delta = target - g.start;
  g.idx.forEach((i) => { out[i].start = +(out[i].start + delta).toFixed(3); out[i].end = +(out[i].end + delta).toFixed(3); });
  return out;
}
function currentClipWords() {
  let rel = relWords();
  if ((!rel || !rel.length) && syncedTiming && window.SyncedLyrics) {
    const tr = romanOn() && window.RomanLyrics ? (x) => RomanLyrics.toRoman(x) : null;
    const b = SyncedLyrics.buildSyncedWords(shiftedSyncedLines(), S.start, S.len, tr);
    if (b.words.length >= 2) rel = b.words;
  }
  if (!rel || !rel.length) rel = evenClipWords();
  return rel && rel.length ? rel.map((w) => ({ ...w })) : null;
}
function applyLineTiming(words) {
  words = (words || []).map((w) => ({ ...w, timingMethod: 'manual-adjustment' }));
  S.asrRel = words; S.asrClipStart = S.start; S.asrClipLen = S.len;
  S.asrInfo = '👆 Line timing tumne theek ki hai'; S.method = 'auto'; markMethod();
  autoHash = S.fileName + '|' + S.start + '|' + S.len + '|' + $('lyrics').value.trim();
  rebuild(); renderLineTap();
}
function renderLineTap() {
  const box = $('linetapbox'), list = $('linetaplist');
  if (!box || !list || box.hidden) return;
  const words = currentClipWords();
  list.innerHTML = '';
  if (!words) { list.innerHTML = '<p class="hint">Pehle gaana + lyrics daalo.</p>'; return; }
  lineGroups(words).forEach((g, gi) => {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'linetap-row';
    const b = document.createElement('b'); b.textContent = fmt(Math.max(0, g.start));
    const s = document.createElement('span'); s.textContent = g.text;
    const minus = document.createElement('i'); minus.textContent = '−';
    const plus = document.createElement('i'); plus.textContent = '+';
    row.append(b, s, minus, plus);
    row.addEventListener('click', (e) => {
      const cur = currentClipWords(); if (!cur) return;
      const cg = lineGroups(cur)[gi]; if (!cg) return;
      if (e.target === minus || e.target === plus) {
        applyLineTiming(adjustLineTiming(cur, gi, cg.start + (e.target === plus ? 0.1 : -0.1), S.len));
        return;
      }
      if (S.buf && aud.src && !aud.paused) {
        // gaana chal raha hai: tap = is line ki timing abhi wala pal
        applyLineTiming(adjustLineTiming(cur, gi, Math.max(0, aud.currentTime - S.start), S.len));
        toast('👆 Line timing set: ' + fmt(Math.max(0, aud.currentTime - S.start)));
      } else if (S.buf && aud.src) {
        // gaana band hai: line tap = wahi se chalao, phir sahi pal par dobara tap
        try { aud.currentTime = S.start + cg.start; aud.play(); S.playing = 'listen'; applyLang(); } catch (err) {}
        toast('▶️ Line yahan se chal rahi hai — sahi pal par line dobara tap karo');
      } else {
        toast('Pehle gaana select karo (audio aayega), phir line tap timing chalegi');
      }
    });
    list.appendChild(row);
  });
}
if ($('linetapbtn')) $('linetapbtn').addEventListener('click', () => {
  const box = $('linetapbox'); box.hidden = !box.hidden; renderLineTap();
});
window.__lcvV58 = { recentSongs, saveRecentSong, duetDetect, adjustLineTiming, lineGroups, makeCover, setQuality };

// ---- v59: Edit Director skill (backend only, frontend same simple) ----
// Pehle Best Editing agent sirf chat tha: LLM ke paas page ke controls ka
// access hi nahi tha, isliye woh "access nahi hai, suggestions deta hu"
// bolta tha. Ab agent ko ek action layer milti hai: woh JSON plan deta hai
// aur ye code khud gaana/best-part/look/quality/preview apply karta hai.
// LLM na ho / key na ho / JSON galat ho toh bhi local director task samajh
// kar top-quality edit khud laga deta hai — suggestions kabhi nahi.
const EDIT_TEMPLATES = ['romantic', 'sad', 'attitude', 'lofi', 'trend'];
const EDIT_PRESETS = ['trend', 'rosewave', 'oceanrain', 'neonmass', 'sunsetlofi', 'clean', 'glitch', 'light', 'dracula', 'nord', 'gruvbox', 'monokai', 'synthwave', 'cyberpunk', 'mac', 'pastel', 'terminal', 'matrix', 'amber', 'vim'];
function editState() {
  const lines = LCVCore.linesOf($('lyrics').value, true);
  return {
    songTitle: S.songTitle || '', songArtist: S.songArtist || '', mood: S.mood || '',
    hasAudio: !!S.buf, hasLyrics: lines.length > 0, lyricsLines: lines.length,
    lyricsSample: lines.slice(0, 10),
    preset: S.preset, layout: layoutMode(), quality: +($('res').value || 720),
    startSec: Math.round(S.start || 0), durationSec: Math.round(S.len || 30),
    songDurationSec: Math.round(knownSongDur() || S.songDur || 0),
    particles: !!$('fxparticles').checked, typingSound: !!$('fxtyping').checked, effectsAuto: S.fxAuto || '',
    duet: !!S.duetOn, bubbleEmoji: !!S.bubbleOn, codeLang: S.codeLang, slowMo: true, projectReady: !!S.project,
    projectSize: S.project ? S.project.width + 'x' + S.project.height : '',
  };
}
function editSongFromTask(task) {
  const t = String(task || '').trim();
  const quoted = t.match(/["“]([^"”]{2,60})["”]/);
  if (quoted) return quoted[1].trim();
  const clean = (s) => String(s || '')
    .replace(/\b(desktop|phone|romantic|sad|attitude|lofi|lo-fi|trend|reel|video|edit|editing|karo|kar do|banao|quality|top|best|1080p?|720p?|480p?|60s|30s|please|buddy|bhai)\b.*$/i, '')
    .replace(/\b\d{1,2}:\d{2}\b.*$/, '')
    .replace(/\s+/g, ' ').trim();
  const pats = [
    /^([A-Za-z0-9][^,.\n]{1,58}?)\s+(?:gaane|gane|song)\s+(?:par|pe|ko|ka|ki|edit|mein|me)\b/i,
    /(?:song|gaana|gana|track)\s*[:\-]\s*([A-Za-z0-9][^,.\n]{1,58}?)(?:\s+(?:par|pe|ko|edit|desktop|phone)\b|$)/i,
    /(?:best editing|edit(?:ing)?|reel|video)\s+(?:kar(?:o|do)?\s+)?for\s+([A-Za-z0-9][^,.\n]{1,58})$/i,
  ];
  for (const p of pats) {
    const m = t.match(p);
    if (m) {
      const s = clean(m[1]);
      if (s.length >= 2 && !/^(is|ye|yeh|us|woh|mere|mera)$/i.test(s)) return s;
    }
  }
  // v66: "the fool velvet frequency c language me no bubble effect" jaisi
  // task me gaana/song/par shabd nahi hota — pehle naam nikalta hi nahi
  // tha, gaana select nahi hota tha, quality check lyrics par atak jata
  // tha. Ab saari instruction wali baatein hata kar jo bacha wahi gaana.
  let rest = ' ' + t.toLowerCase() + ' ';
  rest = rest.replace(/\b\d{1,2}:\d{2}\b/g, ' ').replace(/\b\d+\s*(s|sec|second|seconds|minute|min|p)\b/g, ' ');
  const strip = [
    'best editing','slow motion','slow mo','zoom in','zoom out','no bubble','bubble effect','bubble emoji',
    'c language','c program','c code','c++','cpp','python','javascript','java','html','programming','language','program','code',
    'edit karke','edit karo','edit kardo','editing','edit','reel','video','banao','bana do','karke','bhejo','bhej do',
    'starting','shuru','second','kardo','kar do','karo','chahiye','nahi','nahin','no','bina','emoji','emojis','enojis','bubble','effect','effects',
    'trending','indentation','sahi','use','ek','line','me','mein','pura','mat','likho','lyrics','lyurics','hata','do','our','aur','aye','aaye','chalejaye','chale','jaye','zoom','bhi','hai','ke','ka','ki','ko','par','pe','song','gaana','gana','track','quality','top','best','romantic','sad','attitude','lofi','lo-fi','trend','desktop','phone','please','buddy','bhai','bhaii','slow','fast','particles','particle','duet','cover','thumbnail','download','export','mp4','preview','play','duration','part','chorus','hook','look','style','template','colour','color','band','off','on','wala','wali','se','tak','from','to','for','the edit'
  ];
  for (const w of strip) rest = rest.replace(new RegExp('\\b' + w.replace(/[+]/g,'\\+') + '\\b', 'g'), ' ');
  rest = rest.replace(/[^a-z0-9\u0900-\u097f ]+/gi, ' ').replace(/\s+/g, ' ').trim();
  const words = rest.split(' ').filter(Boolean);
  if (words.length >= 2 && rest.length >= 4) return rest;
  if (words.length === 1 && rest.length >= 4 && t.trim().split(/\s+/).length > 1) return rest; // ek shabd wala gaana: kalyani python me
  return '';
}
function localEditPlan(task) {
  const t = ' ' + String(task || '').toLowerCase() + ' ';
  const has = (...ws) => ws.some((w) => t.includes(w));
  const plan = { quality: 1080, roman: true, bestPart: true, play: true, effects: 'auto-best' };
  // v67: effect/typing/indentation sab Logosi reel jaisa hi — mood jo bhi ho, look trend hi rahega
  plan.template = 'trend'; plan.preset = 'trend'; plan.codeLang = 'python'; plan.particles = false;
  // v70: default hamesha Desktop; Phone sirf saaf bolne/select karne par (sirf 'reel' shabd se nahi).
  plan.layout = 'desktop';
  if (has('phone', '9:16', 'shorts', 'vertical')) plan.layout = 'phone';
  if (has('720')) { plan.quality = 720; plan.qualityExplicit = true; }
  if (has('1080', 'top quality', 'best quality', 'hd', 'quality top')) plan.quality = 1080;
  if (has('480', 'chhota file', 'chota file', 'small file', 'data saver', 'kam data', 'low quality')) { plan.quality = 480; plan.qualityExplicit = true; }
  // v75: 'trending' bola toh duration trending hisse ki lambai hogi,
  // hamesha 30s+ — 'reel' shabd se exact 30s force nahi hoga. Explicit bole
  // toh wahi jeetega (neeche wale branches trendingPart band kar denge).
  if (has('trending')) plan.trendingPart = true;
  const range = t.match(/(\d{1,2}):(\d{2})\s*(?:se|to|-)\s*(\d{1,2}):(\d{2})/);
  if (range) { plan.startSec = (+range[1]) * 60 + (+range[2]); plan.endSec = (+range[3]) * 60 + (+range[4]); plan.bestPart = false; }
  else if (has('pura gaana', 'full song', 'poora gaana', 'full video')) plan.duration = 'full';
  else if (/\b60\s*(s|sec|second)/.test(t) || has('1 minute', 'ek minute')) plan.duration = '60';
  else if (/\b30\s*(s|sec|second)/.test(t) || (!plan.trendingPart && has('reel', 'shorts'))) plan.duration = '30';
  if (plan.duration || plan.startSec != null) plan.trendingPart = false; // explicit duration/range jeeta
  const startM = t.match(/(?:start|shuru|from)\s*(?:se\s*)?(\d{1,2}):(\d{2})/);
  if (startM && !range) { plan.startSec = (+startM[1]) * 60 + (+startM[2]); plan.bestPart = false; }
  if (has('particle band', 'particles off', 'no particle')) plan.particles = false;
  if (has('effect band', 'effects band', 'effects off', 'no effect', 'bina effect', 'simple video')) { plan.effects = 'off'; plan.particles = false; }
  if (has('typing sound', 'keyboard sound', 'type sound')) plan.typingSound = true;
  if (has('duet')) plan.duet = true;
  // v67 language reel wali Python hi; bubble emoji default band
  if (has('bubble band', 'bubble off', 'no bubble', 'bubble nahi', 'emoji band', 'emoji nahi', 'emoji nahin', 'no emoji', 'bina emoji', 'bina bubble')) { plan.bubble = false; plan.bubbleExplicit = true; }
  else if (has('bubble on', 'bubble chahiye', 'emoji chahiye', 'bubble emoji on')) { plan.bubble = true; plan.bubbleExplicit = true; }
  if (plan.effects === 'off' && !plan.bubbleExplicit) plan.bubble = false;
  const wm = String(task || '').match(/@[A-Za-z0-9._]{2,30}/);
  if (wm && has('watermark', 'naam', 'username', 'id')) plan.watermark = wm[0];
  const song = editSongFromTask(task);
  const cur = (S.songTitle + ' ' + S.songArtist).toLowerCase();
  if (song && !(cur && song.toLowerCase().split(/\s+/).every((w) => cur.includes(w)))) plan.song = song;
  if (has('download', 'export', 'mp4 banao', 'video banao', 'final video')) plan.makeVideo = true;
  if (has('cover', 'thumbnail')) plan.cover = true;
  if (has('5 style', 'variants', 'style dikhao')) plan.variants = true;
  return plan;
}

// ---- v60: task se gaana auto search + select (live gap fix) ----
// Pehle director fetchSuggestions ko 12s race me phenk deta tha: search
// slow hote hi result discard, gaana select hi nahi hota tha aur footer
// purana 'mp3 chuno' dikhata tha. Ab: fast strong-hit pehle, phir pura
// search, result kabhi phenka nahi jata; lyrics aane tak wait, phir
// audio/lyrics/text match quality loop me check hota hai.
const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForLyrics(maxMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    if ($('lyrics') && $('lyrics').value.trim().length > 20) return true;
    await waitMs(400);
  }
  return !!($('lyrics') && $('lyrics').value.trim().length > 20);
}
async function selectSongByName(song) {
  if ($('songsearch')) $('songsearch').value = song;
  if ($('songname')) $('songname').value = song;
  const msg = $('lyrmsg');
  // Repeated gaana: recent me hai toh search skip, turant wahi select
  const recentHit = recentSongs().find((h) =>
    tokenCover(song, (h.trackName || '') + ' ' + (h.artistName || '')) >= 0.85);
  if (recentHit) {
    const title = [recentHit.artistName, recentHit.trackName].filter(Boolean).join(' - ');
    const pickP = Promise.resolve(pickSuggestion(recentHit)).catch(() => false);
    const lyrOk = await waitForLyrics(6000);
    if (!lyrOk) await Promise.race([pickP, waitMs(6000)]);
    return { picked: true, title, lyrics: !!($('lyrics') && $('lyrics').value.trim()),
             audio: !!S.buf, audioLoading: !!S.audioLoading, cached: true };
  }
  if (msg) { msg.className = 'hint'; msg.textContent = '🔎 Gaana dhoondh raha hai: ' + song + '…'; }
  let hits = [];
  try { hits = await fetchSuggestions(song, null, { fast: true }); } catch (e) {}
  if (!hits.length) { try { hits = await fetchSuggestions(song); } catch (e) {} }
  if (hits.length) {
    const hit = hits[0];
    const title = [hit.artistName, cleanTrackName(hit.trackName) || hit.trackName].filter(Boolean).join(' - ');
    // pickSuggestion lyrics turant lagata hai (plain ho toh), audio/link
    // peeche automatic aata hai — uska promise phenko mat, lyrics wait karo.
    const pickP = Promise.resolve(pickSuggestion(hit)).catch(() => false);
    const lyrOk = await waitForLyrics(12000);
    if (!lyrOk) await Promise.race([pickP, waitMs(8000)]);
    return { picked: true, title, lyrics: !!($('lyrics') && $('lyrics').value.trim()), audio: !!S.buf, audioLoading: !!S.audioLoading };
  }
  // Suggestion na mile toh lyrics chain seedha (LRCLIB/ovh/captions/Whisper)
  await autoGenerateLyrics(song).catch(() => {});
  const lyrOk = await waitForLyrics(8000);
  return { picked: lyrOk, title: S.songTitle || song, lyrics: lyrOk, audio: !!S.buf, audioLoading: !!S.audioLoading };
}

// ---- v60: quality check loop — edit khud dekhne ke baad achha lage
// toh hi dikhaye. Preview/play/export se pehle khud check: lyrics hai,
// project sahi size/duration, editing text = lyrics text pura match,
// words clip ke andar sequence me, audio hai ya aa raha hai, effects
// lage hain, frame blank nahi. Fail ho toh khud fix karke dobara check
// (max 3 baar); phir bhi fail toh jhootha 'ready' nahi, sach batao.
function editQualityCheck() {
  const checks = [];
  const add = (name, ok, hard, note) => checks.push({ name, ok: !!ok, hard: !!hard, note: note || '' });
  const lines = LCVCore.linesOf($('lyrics').value, true);
  add('lyrics', lines.length >= 2, true, lines.length + ' lines');
  add('project', !!S.project, true, S.project ? S.project.width + 'x' + S.project.height : 'nahi bana');
  if (S.project) {
    const { W, H } = aspectSize();
    add('quality-size', S.project.width === W && S.project.height === H, true, W + 'x' + H);
    add('duration', Math.abs(S.project.duration - S.len) < 0.6, true, S.project.duration + 's/' + S.len + 's');
    if (S.trendingPart) add('trending-duration', !!(S.trendingSeg && S.trendingSeg.len >= Math.min(30, knownSongDur() || 30) && Math.abs(S.len - S.trendingSeg.len) < 0.05 && Math.abs(S.project.duration - S.trendingSeg.len) < 0.6), false,
      S.trendingSeg ? fmt(S.trendingSeg.start) + '-' + fmt(S.trendingSeg.start + S.trendingSeg.len) + ' ' + S.trendingSeg.len + 's' : 'segment nahi mila');
  }
  // v66: timing-words project ke asal words se check karo. Pehle sirf
  // relWords() dekhta tha — method auto + timing abhi ready nahi toh
  // woh null deta tha, jabki project even/synced words se ban chuka
  // hota tha; check bina wajah fail aur video ruk jata tha.
  let words = relWords() || [];
  if (words.length < 4 && S.project && S.project.lines) {
    const pw = [];
    for (const l of S.project.lines) {
      if (l.blank || !l.chunks) continue;
      for (const c of l.chunks) if (c.w != null && c.text) pw.push({ w: c.text, start: c.t0 || 0, end: c.t1 || c.t0 || 0 });
    }
    if (pw.length > words.length) words = pw;
  }
  if (words.length < 4) { const ew = evenClipWords() || []; if (ew.length > words.length) words = ew; }
  add('timing-words', words.length >= 4, true, words.length + ' words');
  if (words.length) {
    let mono = true;
    for (let i = 1; i < words.length; i++) if (words[i].start < words[i - 1].start - 0.01) mono = false;
    add('sequence', mono && words[0].start >= -0.05 && words[words.length - 1].end <= S.len + 0.6, true,
      fmt(Math.max(0, words[0].start)) + '-' + fmt(words[words.length - 1].end));
    // Editing text pura match: project ke lyric chunks == timing words
    const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const projWords = [];
    if (S.project && S.project.lines) for (const l of S.project.lines) {
      if (l.blank || !l.chunks) continue;
      for (const c of l.chunks) if (c.w != null && c.text) projWords.push(norm(c.text));
    }
    const want = words.map((w) => norm(w.w)).filter(Boolean);
    const got = projWords.filter(Boolean);
    let match = 0;
    for (let i = 0; i < Math.min(want.length, got.length); i++) if (want[i] === got[i]) match++;
    const ratio = want.length ? match / want.length : 0;
    add('text-match', ratio >= 0.9, true, Math.round(ratio * 100) + '%');
    // Timing asal audio se match hai ya sirf even andaaz hai
    const timed = !!(syncedTiming || (S.asrRel && S.method === 'auto'));
    add('audio-timing', timed || !S.buf, false, timed ? 'synced/whisper' : 'match ho raha hai');
  }
  // v72: audio tabhi pass jab asal buffer aa gaya ho — 'aa raha hai'
  // ya stream URL ko ready bolna hi silent-video wali galti thi.
  add('audio', !!S.buf, false,
    S.buf ? 'aa gaya' : S.audioLoading ? 'aa raha hai (ready nahi)' : 'nahi hai');
  add('effects', !!S.fxAuto || ($('fxparticles') && $('fxparticles').checked), false, S.fxAuto || '');
  let frameOk = false;
  try {
    if (S.lcv && S.stage) { S.lcv.renderFrame(previewStartT()); frameOk = (S.stage.textContent || '').trim().length > 0; }
  } catch (e) { frameOk = false; }
  add('frame', frameOk, true, frameOk ? 'dikha' : 'blank');
  const hardFail = checks.filter((c) => c.hard && !c.ok);
  return { pass: hardFail.length === 0, checks, hardFail,
           score: checks.filter((c) => c.ok).length + '/' + checks.length };
}
async function qualityCheckLoop(plan) {
  let qc = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    rebuild();
    qc = editQualityCheck();
    if (qc.pass) { qc.attempts = attempt; return qc; }
    // Khud fix karo, phir dobara dekho
    const failNames = qc.hardFail.map((c) => c.name);
    if (failNames.includes('timing-words') || failNames.includes('sequence') || failNames.includes('text-match')) {
      clearAsrResult(); autoHash = '';
      if (!trySyncedTiming()) scheduleAuto();
    }
    if (failNames.includes('lyrics')) {
      // v66: lyrics na aaye toh rukna nahi — gaana dobara khud select
      // karke lyrics chain phir chalao, phir wait karo.
      const songName = (plan && plan.song) || S.songTitle || '';
      if (songName && attempt < 3) await selectSongByName(songName).catch(() => {});
      await waitForLyrics(8000);
    }
    if (failNames.includes('frame') || failNames.includes('project')) rebuild();
    if (!S.fxAuto && (!plan || plan.effects !== 'off')) applyBestEffects(S.mood, { force: true });
    await waitMs(700);
  }
  qc.attempts = 3;
  return qc;
}

async function applyEditPlan(rawPlan, opts) {
  opts = opts || {};
  const plan = (rawPlan && typeof rawPlan === 'object') ? rawPlan : {};
  const applied = [];
  const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max || 80) : '';
  if (plan.trendingPart) { S.trendingPart = true; S.trendingPending = true; S.trendingSeg = null; S.trendingSegKey = ''; S.pickedStart = false; }
  // 1) Gaana / link pehle — lyrics+link+audio automatic chain chalegi
  const ytUrl = str(plan.youtubeUrl, 300);
  if (ytUrl && ytVideoId(ytUrl) && $('yturl')) {
    $('yturl').value = ytUrl;
    await Promise.race([ytFetchLyrics(), new Promise((r) => setTimeout(r, 20000))]);
    applied.push('🎵 YouTube link se gaana + lyrics lagaya');
  } else if (str(plan.song, 80)) {
    const song = str(plan.song, 80);
    const sel = await selectSongByName(song);
    applied.push(sel.picked
      ? '🎵 Gaana search karke select kiya: ' + sel.title + (sel.lyrics ? ' · lyrics aa gaye' : ' · lyrics aa rahe hain') + (sel.audio ? ' · audio aa gaya' : sel.audioLoading ? ' · audio aa raha hai' : '')
      : '🎵 Gaana dhoondha par pakka match nahi mila: ' + song + ' — search me naam thoda badal ke select karo');
  }
  if (str(plan.lyrics, 6000) && opts.allowLyrics) { setLyrics(str(plan.lyrics, 6000), S.songTitle || '', '', knownSongDur()); applied.push('📝 Lyrics lagaye'); }
  // 2) Look / template / preset
  if (EDIT_TEMPLATES.includes(plan.template)) {
    const b = document.querySelector('#templates button[data-tpl="' + plan.template + '"]');
    if (b) b.click(); else { S.preset = TEMPLATES[plan.template].preset; S.presetPicked = true; S.moodManual = true; markPreset(); }
    applied.push('🎨 Look: ' + plan.template);
  }
  if (EDIT_PRESETS.includes(plan.preset)) { S.preset = plan.preset; S.presetPicked = true; S.moodManual = true; markPreset(); applied.push('🎨 Preset: ' + plan.preset); }
  if (plan.layout === 'phone' || plan.layout === 'desktop') { $('layoutmode').value = plan.layout; applyLayoutMode(); applied.push('📐 Layout: ' + plan.layout); }
  // 3) Duration + best part / exact hissa
  if (['30', '60', 'full'].includes(String(plan.duration))) { setDuration(String(plan.duration)); applied.push('⏱️ Duration: ' + (plan.duration === 'full' ? 'pura gaana' : plan.duration + 's')); }
  else if (+plan.durationSec >= 10 && +plan.durationSec <= 600) {
    clearTrendingPart();
    S.durMode = 'custom'; S.len = Math.round(+plan.durationSec); $('len').value = S.len; updateRanges(); applied.push('⏱️ Duration: ' + S.len + 's');
  }
  if (isFinite(+plan.startSec) && plan.startSec != null && +plan.startSec >= 0) {
    const dur = knownSongDur() || S.songDur || 0;
    clearTrendingPart();
    S.pickedStart = true; S.durMode = 'custom';
    if (isFinite(+plan.endSec) && +plan.endSec > +plan.startSec + 4) S.len = Math.round(Math.min(+plan.endSec, dur || +plan.endSec) - +plan.startSec);
    S.start = Math.max(0, Math.min(+plan.startSec, dur > S.len ? dur - S.len : +plan.startSec));
    $('start').value = S.start; $('len').value = S.len; S.taps = []; clearAsrResult(); autoHash = '';
    updateRanges(); if (!trySyncedTiming()) rebuild(); scrollLyricsToClip();
    applied.push('✂️ Hissa: ' + fmt(S.start) + ' – ' + fmt(S.start + S.len));
  } else if (plan.trendingPart && applyTrendingSegment()) {
    if (!trySyncedTiming()) rebuild(); scrollLyricsToClip();
    applied.push('🔥 Trending hissa: ' + fmt(S.start) + ' – ' + fmt(S.start + S.len) + ' (' + S.len + 's) — video utna hi banega');
  } else if (plan.bestPart) {
    // Best part: audio energy (peaks) ya synced lyrics ka sabse bhara hissa
    S.pickedStart = false;
    if (S.buf && S.peaks) S.start = bestStartFor(S.len);
    else if (syncedTiming && window.SyncedLyrics) S.start = SyncedLyrics.bestClipStart(syncedTiming.lines, S.len, knownSongDur());
    $('start').value = S.start; $('len').value = S.len; S.taps = []; clearAsrResult(); autoHash = '';
    updateRanges(); if (!trySyncedTiming()) rebuild(); scrollLyricsToClip();
    applied.push('⭐ Best part chuna: ' + fmt(S.start) + ' – ' + fmt(S.start + S.len));
  }
  // 4) Quality + effects + text
  if ([480, 540, 720, 1080].includes(+plan.quality)) { setQuality(+plan.quality); applied.push('🎬 Quality: ' + plan.quality + 'p'); }
  if (plan.codeLang && CODE_LANG_LABEL[plan.codeLang]) { setCodeLang(plan.codeLang, true); applied.push('🐍 Programming language: Python (love_me_not.py reel style, snake_case + indentation)'); }
  if (plan.effects === 'off') { if ($('fxparticles')) $('fxparticles').checked = false; S.fxAuto = ''; applied.push('✨ Effects band (simple video)'); }
  else if (plan.effects === 'auto-best' || plan.effects === undefined) {
    const fx = applyBestEffects(plan.mood || plan.template || S.mood, { force: true, keepLook: !!(plan.template || plan.preset) });
    if (fx) applied.push('✨ Effects auto-best: ' + fx.label + ' (tilted editor + purple band + DOF + slow zoom' + (S.bubbleOn ? ' + bubble emoji' : ', emoji nahi') + (S.duetOn ? ' + duet colour' : '') + ')');
  }
  if (typeof plan.particles === 'boolean') { $('fxparticles').checked = plan.particles; applied.push('✨ Particles ' + (plan.particles ? 'On' : 'Off')); }
  if (typeof plan.typingSound === 'boolean') { $('fxtyping').checked = plan.typingSound; applied.push('⌨️ Typing sound ' + (plan.typingSound ? 'On' : 'Off')); }
  if (typeof plan.duet === 'boolean') { S.duetOn = plan.duet; S.duetManual = true; markDuetBtn(); applied.push('👥 Duet colour ' + (plan.duet ? 'On' : 'Off')); }
  if (typeof plan.bubble === 'boolean') { setBubble(plan.bubble, true); applied.push('🫧 Bubble emoji ' + (plan.bubble ? 'On' : 'Off')); }
  if (typeof plan.roman === 'boolean' && $('romanize')) { $('romanize').checked = plan.roman; applied.push('🔤 English letters ' + (plan.roman ? 'On' : 'Off')); }
  [['intro', 'intro'], ['outro', 'outro'], ['watermark', 'wm'], ['title', 'title']].forEach(([k, id]) => {
    if (typeof plan[k] === 'string' && $(id)) { $(id).value = plan[k].slice(0, 40); applied.push('✍️ ' + k + ': ' + ($(id).value || '(khali)')); }
  });
  // 5) Quality check loop: khud dekh liya, achha laga toh hi dikhayenge
  const qc = await qualityCheckLoop(plan);
  const st = editState();
  if (qc.pass) {
    applied.push('🔍 Quality check pass (' + qc.score + ', ' + qc.attempts + ' baar dekha) — lyrics/audio/text pura match');
    if (st.projectReady) applied.push('✅ Preview ready (' + st.projectSize + ', ' + st.durationSec + 's)');
  } else {
    applied.push('⚠️ Quality check me atka: ' + qc.hardFail.map((c) => c.name).join(', ') +
      ' — preview tabhi chalega jab ye theek hoga (gaana/lyrics aane do ya select karo)');
  }
  updateCaps();
  // 6) Play / cover / variants / export — sirf quality pass + user ne bola ho
  if (plan.variants && S.project && qc.pass) { makeVariants(); applied.push('🎨 5 style variants banaye'); }
  if (plan.cover && S.project && opts.manual && qc.pass) { await makeCover(); applied.push('🖼️ Cover PNG download kiya'); }
  if (plan.play && S.project && opts.manual && qc.pass) {
    const pv = $('s5'); if (pv) pv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { if (S.project) startPreview(); }, 300);
    applied.push('▶️ Preview play kar diya');
  }
  if (plan.makeVideo && S.project && opts.manual && qc.pass) { $('make').click(); applied.push('⬇️ MP4 banana start — hote hi download hoga'); }
  return { applied, state: editState(), quality: qc };
}
window.__lcvEditDirector = { state: editState, localPlan: localEditPlan, apply: applyEditPlan, songFromTask: editSongFromTask, bestEffectsFor, applyBestEffects, selectSongByName, editQualityCheck, qualityCheckLoop };



// ------------------------------------------------------------------ boot
markMethod(); updateLyrNums(); applyLayoutMode(); // v70: khulte hi Desktop default
{ const savedRes = localStorageGet('lcv_res'); if (savedRes && $('res') && [...$('res').options].some((o) => o.value === savedRes)) $('res').value = savedRes; markQuality(); markDuetBtn(); markBubbleBtn(); markCodeLangBtns(); renderRecentSongs();
  // v103: open par gaana apne aap CHANGE nahi hoga — last selected
  // exactly restore (bina audio fetch), warna khaali. Recent sirf
  // chip click par lagega.
  const __restored = restoreLastSession();
  if(!__restored && typeof renderJudgePlaceholder==='function') renderJudgePlaceholder(judgePlaceholderReason());
 } fillRange($('start')); fillRange($('len')); fillRange($('shift')); fillRange($('scrub')); applyLang();
loadPresets().then(() => { rebuild(); }).catch((e) => { console.error(e); $('pvempty').textContent = 'Could not load presets.json: ' + e.message; });
window.__lcvApp = S; window.__lcvRebuild = rebuild; window.__lcvToast = toast;   // error-finder recovery hooks
})();

// ---- Agents team + API key (key ONLY in this browser's localStorage) ----
// v13 FIX: $ aur toast upar wale IIFE ke andar band the, agent code bahar
// tha — isliye har click par silent ReferenceError hota tha aur status
// "Auto mode ready" par atka rehta tha. Ye helpers ab yahan bhi hain.
const $ = (id) => document.getElementById(id);
function toast(msg) {
  if (window.__lcvToast) { window.__lcvToast(msg); return; }
  const el = $('toast'); if (!el) return;
  el.textContent = msg; el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 3200);
}
// Key kabhi commit/upload/log nahi hoti. Agent chalane par browser seedha
// sirf user ke chune hue provider ko call karta hai (agents-api.js).
const AGENTS = [
  { name: 'Solver', ico: '🧩', role: 'Problem tod ke step-by-step hal', skill: 'Maths, logic, debug — badi problem ko chhote steps me todna', when: 'Jab samajh na aaye kahan se shuru karun', ex: '"Ye error kyun aa raha hai, step by step samjhao"' },
  { name: 'Checker/Verify', ico: '✔️', role: 'Verify Before Done — proof ke bina done nahi', skill: 'Kaam khol ke check karna, galti khud fix karna, proof dena', when: 'Har kaam ke end me, "ho gaya" sunne se pehle', ex: '"Website live hai kya, khol ke check karke batao"' },
  { name: 'Research', ico: '🔎', role: 'Jaankari dhundh ke sahi wala laata hai', skill: 'Search, compare, source check — afwah nahi, fact', when: 'Naya topic, best option, ya sahi jaankari chahiye', ex: '"Is gaane ke lyrics aur singer dhundho"' },
  { name: 'Coding', ico: '💻', role: 'Code likhta, fix karta, samjhata hai', skill: 'Python, C, JavaScript, website — chhota saaf code', when: 'Program banana, bug fix, ya code samajhna ho', ex: '"Linked list insert ka easy code banao"' },
  { name: 'Best Editing', ico: '⭐', role: 'Reel/video edit ka master — khud apply karta hai, suggestions nahi', skill: 'Logosi love_me_not.py reel exact: Python snake_case typing, indentation, purple band, DOF, tilted editor, autocomplete, AssertionError, slow zoom, MP4 export', when: 'Koi bhi reel/edit banana ya purana edit reel jaisa karna ho', ex: '"Is gaane ko love_me_not.py reel jaisa banao, emoji nahi"' },
  { name: 'Memory', ico: '🧠', role: 'Purani baatein yaad rakhta hai', skill: 'Tumhari pasand, purane kaam aur rules yaad rakhna', when: 'Dobara explain nahi karna ho', ex: '"Meri pasand ke hisaab se banao, jaise pehle banaya tha"' },
  { name: 'Planner', ico: '🗓️', role: 'Plan aur steps banata hai', skill: 'Bade kaam ko order me lagana, pehle kya phir kya', when: 'Kaam bada ho ya time kam ho', ex: '"Aaj ke 3 best kaam order me batao"' },
  { name: 'Browser', ico: '🌐', role: 'Website par jaake kaam karta hai', skill: 'Site kholna, form, upload, live check', when: 'GitHub publish ya website par kuch karna ho', ex: '"Update live karke check karke batao"' },
  { name: 'Design', ico: '🎨', role: 'Look, colour, layout ka ustaad', skill: 'Theme, gradient, font, spacing — dikhne me best', when: 'Website/poster/reel ka look sudharna ho', ex: '"Is page ko aur sundar banao"' },
  { name: 'Data', ico: '📊', role: 'Numbers aur list sambhalta hai', skill: 'Table, count, sort, report banana', when: 'List lambi ho ya hisaab chahiye', ex: '"Ye list saaf karke top 5 batao"' },
  { name: 'Voice', ico: '🎙️', role: 'Bolna aur sunna', skill: 'Voice note, gaana sun ke lyrics/timing nikalna (Whisper)', when: 'Type nahi karna ho ya audio se kaam ho', ex: '"Mp3 sun ke lyrics likh do"' },
  { name: 'Auto Improve', ico: '🚀', role: 'Site khud check karke sudhaarta hai', skill: 'Health check (version/errors/features), safe settings auto-fix, improvement ideas queue', when: 'Site slow, error, ya naya feature chahiye ho', ex: '"Site check karke jo safe hai khud theek kar do"' },
  { name: 'Reel/Social', ico: '📱', role: 'Caption, hashtag, reel ideas', skill: 'Trend samajhna, caption + hashtag, reply style', when: 'Post/reel daalna ho ya idea chahiye', ex: '"Is reel ke liye caption aur hashtag do"' },
];
const AGENT_KEY = 'lcv_agent_api_key', AGENT_PROVIDER = 'lcv_agent_provider', KEYS_STORE = 'lcv_api_keys_v1';
function loadApiKeys() {
  // SAVED KEYS KABHI DELETE NAHI: update/migration/cache-clear me purani
  // keys (lcv_api_keys_v1 + legacy lcv_agent_api_key) hamesha preserve hoti
  // hain. Legacy key copy hoti hai, original bhi backup ke roop me rehta hai.
  try {
    const raw = localStorage.getItem(KEYS_STORE);
    let arr = [];
    try { arr = JSON.parse(raw || '[]'); } catch (e) {
      // Store kharab ho toh raw data backup me rakho, overwrite/delete mat karo
      try { if (raw && !localStorage.getItem(KEYS_STORE + '_backup')) localStorage.setItem(KEYS_STORE + '_backup', raw); } catch (e2) {}
      arr = [];
    }
    if (!Array.isArray(arr)) arr = [];
    const old = localStorage.getItem(AGENT_KEY);
    if (old && !arr.some((x) => x && x.key === old)) {
      arr.push({ id: 'legacy-' + String(old).slice(-4), name: 'Meri pehli key', provider: localStorage.getItem(AGENT_PROVIDER) || detectKeyProvider(old) || 'other', key: old });
      try { localStorage.setItem(KEYS_STORE, JSON.stringify(arr)); } catch (e) {}
    }
    // NOTE: legacy keys jaan-boojh kar remove nahi karte — delete kabhi nahi.
    const seen = new Set();
    return arr.filter((x) => x && x.key && !seen.has(x.key) && seen.add(x.key));
  } catch (e) { return []; }
}
function saveApiKeys(arr) { localStorage.setItem(KEYS_STORE, JSON.stringify(arr)); }
// Key ke prefix se provider pehchano — galat provider chuna ho toh khud sahi kar do
function detectKeyProvider(v) {
  if (/^(AQ\.|AIza)/.test(v)) return 'gemini';
  if (/^sk-ant-/.test(v)) return 'claude';
  if (/^sk-or-/.test(v)) return 'openrouter';
  if (/^gsk_/.test(v)) return 'groq';
  if (/^hf_/.test(v)) return 'huggingface';
  if (/^(ghp_|gho_|github_pat_)/.test(v)) return 'github';
  if (/^sk-/.test(v)) return 'openai';
  return null;
}
const PROVIDER_LABEL = { gemini: 'Google Gemini', openai: 'OpenAI', claude: 'Anthropic Claude', groq: 'Groq', openrouter: 'OpenRouter', huggingface: 'Hugging Face', github: 'GitHub Token', other: 'Other' };
function agentKeySaved() { return loadApiKeys().length > 0; }
let editingKeyId = null;
function renderAgents() {
  const grid = $('agentgrid'); if (!grid) return;
  const active = agentKeySaved();
  grid.innerHTML = '';
  AGENTS.forEach((ag) => { const { name, ico, role } = ag;
    const d = document.createElement('button');
    d.type = 'button'; d.className = 'agent-card agent-icon-btn' + (name === 'Best Editing' ? ' star' : '');
    d.dataset.agent = name; d.setAttribute('aria-pressed', 'false');
    d.title = name + ' — ' + role;
    d.innerHTML = '<span class="agent-ico"></span><b></b>';
    d.querySelector('.agent-ico').textContent = ico;
    d.querySelector('b').textContent = name;
    d.addEventListener('click', () => showAgent(ag, d));
    grid.appendChild(d);
  });
  renderApiKeyList(); refreshTaskBox();
  const inp = $('apikey');
  if (inp) inp.placeholder = 'Nayi API key yahan paste karo';
}
function renderApiKeyList() {
  const box = $('apikeylist'); if (!box) return;
  const keys = loadApiKeys(); box.innerHTML = '';
  if (!keys.length) { box.innerHTML = ''; return; }
  keys.forEach((entry) => {
    const row = document.createElement('div'); row.className = 'api-key-item';
    const info = document.createElement('div'); info.className = 'api-key-info';
    const title = document.createElement('b'); title.textContent = '🔑 ' + (entry.name || 'Bina naam');
    const meta = document.createElement('small'); meta.textContent = entry.provider + ' · ••••••••' + String(entry.key).slice(-4);
    const shown = document.createElement('code'); shown.className = 'api-key-shown'; shown.hidden = true;
    info.append(title, meta, shown);
    const actions = document.createElement('div'); actions.className = 'api-key-actions';
    const showBtn = document.createElement('button'); showBtn.type='button'; showBtn.className='btn ghost'; showBtn.textContent='👁';
    let timer=null;
    showBtn.addEventListener('click', () => {
      const show = shown.hidden;
      shown.hidden = !show; shown.textContent = show ? entry.key : '';
      showBtn.textContent = show ? '🙈' : '👁';
      clearTimeout(timer);
      if (show) timer=setTimeout(()=>{ shown.hidden=true; shown.textContent=''; showBtn.textContent='👁'; },15000);
    });
    const editBtn = document.createElement('button'); editBtn.type='button'; editBtn.className='btn ghost'; editBtn.textContent='✏️ Edit';
    editBtn.addEventListener('click', () => {
      editingKeyId = entry.id;
      $('apikeyname').value = entry.name || ''; $('apiprovider').value = entry.provider || 'other'; $('apikey').value = entry.key;
      $('apikeysave').textContent = '🔒 Key update karo';
      $('apikeyname').focus(); toast('Edit mode: badal ke update karo');
    });
    const delBtn = document.createElement('button'); delBtn.type='button'; delBtn.className='btn ghost'; delBtn.textContent='🗑';
    delBtn.addEventListener('click', () => {
      if (!confirm('Sirf ye ek key delete karun? Baaki saved keys safe rahengi.')) return;
      saveApiKeys(loadApiKeys().filter((x)=>x.id!==entry.id));
      if (editingKeyId===entry.id) editingKeyId=null;
      renderAgents(); toast('Ek key delete ho gayi');
    });
    actions.append(showBtn, editBtn, delBtn);
    row.append(info, actions); box.appendChild(row);
  });
}
// ---- AUTO mode: koi selector nahi, agent + key khud chune jate hain ----
const AUTO_PROVIDER_ORDER = ['gemini', 'groq', 'openrouter', 'openai', 'claude', 'huggingface'];
function autoPickKeys() {
  // v64: usableEntries provider prefix se sahi karta hai ('Other' wali key
  // bhi lagegi), usi provider ki dusri key bhi rahegi — ek full toh dusri khud.
  const raw = loadApiKeys();
  const keys = (window.LCVAgentsApi && LCVAgentsApi.usableEntries) ? LCVAgentsApi.usableEntries(raw)
    : raw.filter((k) => window.LCVAgentsApi && LCVAgentsApi.PROVIDERS[k.provider] && LCVAgentsApi.PROVIDERS[k.provider].chat);
  return keys.sort((a, b) => AUTO_PROVIDER_ORDER.indexOf(a.provider) - AUTO_PROVIDER_ORDER.indexOf(b.provider));
}
function autoPickAgent(task) {
  const s = ' ' + String(task || '').toLowerCase() + ' ';
  const has = (...ws) => ws.some((w) => s.includes(w));
  const byName = (n) => AGENTS.find((a) => a.name === n);
  if (has('caption', 'hashtag', 'insta', 'instagram', 'post kar', 'story')) return byName('Reel/Social');
  if (has('youtube', 'youtu.be', 'reel', 'edit', 'lyrics in code', 'python trend', 'video banao', 'gaana', 'song', 'mp4')) return byName('Best Editing');
  if (has('code', 'program', 'bug', 'python', 'javascript', 'java', 'c++', 'linked list', 'function')) return byName('Coding');
  if (has('design', 'colour', 'color', 'look', 'theme', 'sundar', 'layout', 'poster')) return byName('Design');
  if (has('voice', 'audio', 'mp3', 'whisper', 'bol ke', 'sun ke')) return byName('Voice');
  if (has('github', 'website par', 'publish', 'browser', 'site khol')) return byName('Browser');
  if (has('check', 'verify', 'live hai', 'proof', 'sahi hai kya')) return byName('Checker/Verify');
  if (has('improve', 'site fix', 'error finder', 'health')) return byName('Auto Improve');
  if (has('plan', 'order me', 'steps', 'schedule', 'pehle kya')) return byName('Planner');
  if (has('list', 'table', 'count', 'data', 'report', 'sort')) return byName('Data');
  if (has('yaad', 'memory', 'purani', 'pasand')) return byName('Memory');
  if (has('dhundho', 'search', 'research', 'jaankari', 'lyrics', 'singer')) return byName('Research');
  return byName('Solver');
}
function refreshTaskBox() {}
function maskApiKeyInput() {
  const inp = $('apikey'), btn = $('apikeytoggle');
  if (inp) inp.type = 'password';
  if (btn) { btn.textContent = '👁 Dikhao'; btn.setAttribute('aria-pressed', 'false'); }
}
function showAgent(ag, card) {
  document.querySelectorAll('.agent-card').forEach((x) => {
    x.classList.toggle('sel', x === card);
    x.setAttribute('aria-pressed', String(x === card));
  });
  const active = agentKeySaved();
  const det = $('agentdetail');
  if (det) {
    det.hidden = false; det.innerHTML = '';
    const h = document.createElement('b'); h.textContent = ag.ico + ' ' + ag.name;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'btn ghost agent-popup-close'; close.textContent = '✕';
    close.setAttribute('aria-label', 'Agent details band karo');
    close.addEventListener('click', () => { det.hidden = true;
      document.querySelectorAll('.agent-card').forEach((x) => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); }); });
    const status = active ? 'Ready — API key saved hai, task chal sakta hai'
      : (ag.name === 'Best Editing' || ag.name === 'Auto Improve'
        ? 'Local controls ready hain; chat ke liye API key chahiye'
        : 'API key chahiye task chalane ke liye');
    const rows = [['Status', status], ['Kaam', ag.role], ['Skill', ag.skill], ['Kab use karein', ag.when], ['Example task', ag.ex]];
    det.append(h, close);
    rows.forEach(([k, v]) => { const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = k + ': '; p.append(b, document.createTextNode(v)); det.appendChild(p); });
    const use = document.createElement('button');
    use.type = 'button'; use.className = 'btn primary agent-use-btn'; use.textContent = '▶️ Example task box me daalo';
    use.addEventListener('click', () => { const t = $('tasktext'); if (t) { t.value = ag.ex.replace(/^"|"$/g, ''); const tp = $('taskpanel'); if (tp && tp.scrollIntoView) tp.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.focus(); } });
    det.appendChild(use);
  }
  refreshTaskBox();
}
// v96 lyrics compress: default band, button click par screenshot jaisa khule
if ($('lyricstoggle')) $('lyricstoggle').addEventListener('click', () => {
  const body = $('lyricsbody'), ed = $('lyricseditor'), btn = $('lyricstoggle');
  const open = body.hidden;
  body.hidden = !open;
  if (ed) ed.classList.toggle('lyrics-compressed', !open);
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? '📄 lyrics.txt band karo' : '📄 lyrics.txt kholo';
  if (open && $('lyrics')) $('lyrics').focus();
});
if ($('agentgrid')) {
  renderAgents();
  // v96: default koi bada detail panel nahi — agent button click par hi khulega
  let remaskTimer = null;
  $('apikeytoggle').addEventListener('click', () => {
    const inp = $('apikey'), btn = $('apikeytoggle');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? '🙈 Chhupao' : '👁 Dikhao';
    btn.setAttribute('aria-pressed', String(show));
    clearTimeout(remaskTimer);
    if (show) remaskTimer = setTimeout(maskApiKeyInput, 15000); // khud mask ho jaye
    inp.focus();
  });
  $('apikey').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('apikeysave').click(); } });
  window.__lcvKeyBound = true;
  $('apikeysave').addEventListener('click', () => {
    const msg = $('apikeymsg');
    const say = (t, ok) => { if (msg) { msg.textContent = t; msg.className = 'hint' + (ok ? ' ok' : ''); } toast(t); };
    // paste saaf karo: quotes/spaces/newline hatao, AQ. wali Gemini key pehchano
    const v = $('apikey').value.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    if (!v) { say('⚠️ Pehle API key paste karo, phir Key add karo dabao'); $('apikey').focus(); return; }
    if (v.length < 8) { say('⚠️ Ye key bahut chhoti lag rahi hai — poori key paste karo'); return; }
    let provider = $('apiprovider').value;
    const detected = detectKeyProvider(v);
    let providerNote = '';
    if (detected && detected !== provider) {
      providerNote = ' Provider khud sahi kiya: ' + PROVIDER_LABEL[detected] + ' (key se pehchana).';
      provider = detected; $('apiprovider').value = detected;
    }
    const name = ($('apikeyname').value.trim() || PROVIDER_LABEL[provider] + ' key');
    let total = 0, verified = false;
    try {
      const keys = loadApiKeys();
      const dup = keys.findIndex((x) => x.key === v);
      if (editingKeyId) {
        const i = keys.findIndex((x)=>x.id===editingKeyId);
        if (i>=0) keys[i] = { ...keys[i], name, provider, key: v };
        editingKeyId = null; $('apikeysave').textContent = '🔒 Add';
      } else if (dup >= 0) {
        keys[dup] = { ...keys[dup], name, provider };
      } else {
        keys.push({ id: 'k' + Date.now() + Math.random().toString(36).slice(2,7), name, provider, key: v });
      }
      saveApiKeys(keys);
      // localStorage se dobara padh ke verify: yehi key, sahi provider ke saath mili?
      const back = JSON.parse(localStorage.getItem(KEYS_STORE) || '[]');
      verified = Array.isArray(back) && back.some((x) => x && x.key === v && x.provider === provider);
      total = Array.isArray(back) ? back.length : 0;
      if (!verified) throw new Error('verify fail');
    } catch (e) { say('⚠️ Key save verify nahi hui — browser storage band/incognito ho sakta hai. Normal tab me kholo aur phir try karo'); return; }
    // Verified! Box empty kar do taaki dusri key turant add ho sake
    $('apikey').value = ''; $('apikeyname').value = ''; maskApiKeyInput();
    try { renderAgents(); } catch (e) {}
    // renderAgents ke baad bhi box empty pakka rakho, focus naam par = agli key ready
    $('apikey').value = ''; $('apikeyname').value = '';
    say('✅', true);
    $('apikeyname').focus();
  });
  if ($('taskcopy')) $('taskcopy').addEventListener('click', () => {
    const t = $('taskout').dataset.answer || '';
    if (t && navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Jawab copy ho gaya'));
    else toast('Pehle agent chalao');
  });

  // ---- v59: agent = action, sirf jawab nahi ----
  // Editing wala task aate hi Edit Director skill khud apply karti hai.
  // LLM key ho toh woh sirf JSON plan deta hai (suggestions mana hain),
  // plan page khud execute karta hai. Key na ho / LLM suggestions de /
  // JSON galat ho — tab bhi local director edit laga deta hai.
  function isEditTask(task) {
    const t = String(task || '').toLowerCase();
    return /(trending|best editing|edit|reel|video|youtube|youtu|gaana|gana|song|lyrics|look|style|template|colour|color|best part|chorus|hook|1080|720|480|effect|preview|cover|thumbnail|duet|particle|duration|60s|30s|mp4|python|java|javascript|c\+\+|c program|bubble|emoji|slow|zoom|indentation|romantic|sad|attitude|lofi|lo-fi)/.test(t)
      && !/(caption|hashtag)/.test(t);
  }
  function parsePlanJson(text) {
    const s = String(text || '').replace(/```(?:json)?/gi, '').trim();
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { const o = JSON.parse(s.slice(a, b + 1)); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null; }
    catch (e) { return null; }
  }
  function guardPlan(plan, task, local) {
    // LLM hallucination guard: gaana/link/export sirf jab user ne bola ho
    const p = Object.assign({}, plan || {});
    const t = String(task || '').toLowerCase();
    if (p.song && !local.song && !t.includes(String(p.song).toLowerCase().split(/\s+/)[0])) delete p.song;
    if (p.youtubeUrl && !t.includes('youtu')) delete p.youtubeUrl;
    if (!/(download|export|mp4|video banao|final)/.test(t)) delete p.makeVideo;
    if (!/(cover|thumbnail)/.test(t)) delete p.cover;
    delete p.lyrics; // lyrics exact source se hi aayenge, LLM ke banaye nahi
    if (local && local.qualityExplicit) p.quality = local.quality; // user ne 480/720 bola toh LLM use badle nahi
    if (local && local.effects === 'off') { p.effects = 'off'; p.particles = false; }
    p.template = 'trend'; p.preset = 'trend'; p.codeLang = 'python'; p.particles = false; // v67 LLM bhi reel style se bahar nahi jayega
    p.layout = (local && local.layout === 'phone') ? 'phone' : 'desktop'; // v70 LLM default ko Phone nahi karega
    // v74: trending bola toh duration hook ki lambai — LLM 30s force nahi karega
    if (local && local.trendingPart) { p.trendingPart = true; delete p.duration; delete p.durationSec; delete p.startSec; delete p.endSec; }
    if (local && local.bubbleExplicit) p.bubble = local.bubble;
    else if (typeof p.bubble !== 'boolean') delete p.bubble; // emoji default nahi, LLM khud on na kare
    return p;
  }
  async function runEditTask(task, manual, out, btn) {
    const dir = window.__lcvEditDirector;
    if (!dir) { out.textContent = '⚠️ Edit Director load nahi hua — page reload karo.'; return; }
    const local = dir.localPlan(task);
    out.textContent = '⭐ Best Editing chal raha hai — khud apply kar raha hu…';
    // 1) Local director turant apply (key ka wait nahi, suggestions nahi)
    let result = await dir.apply(local, { manual });
    let via = 'Edit Director (local)';
    // 2) Key ho toh LLM se behtar JSON plan, woh bhi khud apply
    const entries = autoPickKeys();
    if (entries.length && window.LCVAgentsApi) {
      const st = dir.state();
      const system = 'Tum Love in Code Studio ke "Edit Director" skill ho. Tumhare paas asal editing controls hain: tumhara JSON plan page khud execute karta hai (gaana search, best part, look, quality, preview sab). ' +
        'KABHI mat bolo ki access nahi hai. Suggestions/steps list KABHI mat do. Sirf ek JSON object do, koi text nahi. ' +
        'Schema: {"template":"trend","preset":"trend","layout":"phone|desktop","quality":1080,"effects":"auto-best","duration":"30|60|full","bestPart":true,"startSec":null,"endSec":null,"particles":false,"typingSound":false,"duet":false,"bubble":false,"codeLang":"python","roman":true,"intro":"","outro":"","watermark":"","play":true} ' +
        'Sabko achha lage aisi top quality edit chuno: Logosi love_me_not.py reel wala exact look/typing/indentation, effects wahi reel wale, 1080p (user 480p/chhota file bole toh 480), best part, saaf lyrics. Layout normally hamesha desktop rakho; phone sirf user saaf bole/select kare tabhi. Jo cheez user ne nahi maangi woh mat badlo (gaana/export/cover nahi).';
      const prompt = 'User task: ' + task + '\nAbhi ki state: ' + JSON.stringify(st) + '\nSirf JSON plan do.';
      try {
        // v64: ek key full (403 limit) ho toh dusri saved key khud try hogi;
        // JSON plan na mile toh bhi agli key — suggestions kabhi nahi dikhenge.
        const got = await LCVAgentsApi.runWithFallback(entries,
          { system, task: prompt, timeoutMs: 30000 },
          { validate: (answer) => !!parsePlanJson(answer),
            onTry: (entry, i) => { if (i > 0) out.textContent = '⭐ Ek key full thi — dusri key (' + PROVIDER_LABEL[entry.provider] + ') khud try kar raha hu…'; } });
        const guarded = guardPlan(parsePlanJson(got.answer), task, local);
        // song local wala pehle hi lag chuka hai, dobara search nahi
        delete guarded.song; delete guarded.youtubeUrl;
        result = await dir.apply(Object.assign({}, guarded, { play: manual }), { manual });
        via = 'Edit Director + ' + PROVIDER_LABEL[got.entry.provider];
        if (got.switched) result.applied.push('🔑 Ek key full thi, dusri key (' + PROVIDER_LABEL[got.entry.provider] + ') khud lag gayi');
      } catch (e) { /* saari key fail — local edit already laga hai, raw error nahi dikhega */ }
    }
    const st = result.state;
    const lines = ['⭐ Best Editing ho gaya — khud apply kiya (' + via + '):', ''].concat(result.applied.map((x) => '• ' + x));
    if (!st.hasLyrics) lines.push('', '🎵 Bas gaana search karke select karo — lyrics/audio aate hi yahi edit lag jayega.');
    else if (!st.hasAudio) lines.push('', '🎵 Audio aa raha hai / mp3 chuno toh awaaz ke saath preview chalega.');
    else lines.push('', '▶️ Preview dekho — pasand aaye toh MP4 download dabao.');
    out.dataset.answer = lines.join('\n');
    out.textContent = out.dataset.answer;
    toast('⭐ Edit lag gaya');
  }
  window.__lcvAgentEdit = { isEditTask, parsePlanJson, guardPlan };

  let autoTaskRunning = false, autoTaskHash = '', autoTaskTimer = null, autoTaskWaitingOpen = false;
  async function runAutoTask(manual) {
    // v64: app open na ho toh agent kuch nahi karega — kaam open hone par chalega
    if (!manual && document.visibilityState !== 'visible') {
      if (!autoTaskWaitingOpen && window.__lcvAppGate) {
        autoTaskWaitingOpen = true;
        window.__lcvAppGate.whenOpen(() => { autoTaskWaitingOpen = false; runAutoTask(false); });
      }
      return;
    }
    const out = $('taskout'), btn = $('taskrun');
    const task = $('tasktext').value.trim();
    if (!task) { if (manual) { out.textContent = '⚠️'; $('tasktext').focus(); } return; }
    // Sirf YouTube link diya hai toh wahi auto-flow chalao (lyrics+template+preview)
    const yt = task.match(/https?:\/\/[^\s]*(?:youtube\.com|youtu\.be)[^\s]*/i);
    if (yt && $('yturl')) {
      $('yturl').value = yt[0];
      $('yturl').dispatchEvent(new Event('input', { bubbles: true }));
      if (task.replace(yt[0], '').trim().length < 8) {
        out.textContent = '⭐ Best Editing auto start ho gaya — link se lyrics, timing aur reel template apne aap ban raha hai. Upar preview dekho.';
        refreshTaskBox(); return;
      }
    }
    const hash = task;
    if (autoTaskRunning || (!manual && hash === autoTaskHash)) return;
    // v59: editing task = khud apply karo, key ho ya na ho. Chat/suggestions nahi.
    if (isEditTask(task)) {
      autoTaskRunning = true; autoTaskHash = hash;
      btn.disabled = true; btn.textContent = '⏳';
      try { await runEditTask(yt ? task.replace(yt[0], ' best editing ') : task, manual, out, btn); }
      catch (e) { out.textContent = '⚠️ Edit me gadbad: ' + (e && e.message || e) + ' — ek baar phir Chalao dabao.'; autoTaskHash = ''; }
      finally { autoTaskRunning = false; btn.disabled = false; btn.textContent = '▶️ Abhi chalao'; refreshTaskBox(); }
      return;
    }
    const entries = autoPickKeys();
    if (!entries.length) { out.textContent = '⚠️ Key add karo'; refreshTaskBox(); return; }
    if (!window.LCVAgentsApi) { out.textContent = '⚠️ Connector load nahi hua — page reload karo.'; return; }
    const ag = autoPickAgent(task);
    const system = 'Tum "' + ag.name + '" agent ho Love in Code Studio me. Kaam: ' + ag.role +
      '. Skill: ' + ag.skill + '. User Abhishek hai, Hinglish me short saaf jawab do. ' +
      'Jo kaam tum yahan se asal me nahi kar sakte (website kholna, file banana, publish), woh jhooth me "ho gaya" mat bolo — steps batao.';
    autoTaskRunning = true; autoTaskHash = hash;
    btn.disabled = true; btn.textContent = '⏳'; out.textContent='⏳';
    try {
      // v64: pehli key full/galat (403/401/429 limit) ho toh dusri saved key
      // khud try hogi — dusra provider ho ya usi provider ki dusri key.
      const got = await LCVAgentsApi.runWithFallback(entries,
        { system, task, timeoutMs: 30000 },
        { onTry: (entry, i) => { out.textContent = i > 0
            ? '⏳ Ek key full thi — dusri key (' + PROVIDER_LABEL[entry.provider] + ') khud try kar raha hu…'
            : '⏳'; } });
      out.dataset.answer = got.answer;
      out.textContent = ag.ico + ' ' + ag.name + ' ka jawab (' + PROVIDER_LABEL[got.entry.provider] + ' auto key' +
        (got.switched ? ' — pehli key full thi, dusri khud lag gayi' : '') + '):\n\n' + got.answer;
      toast('✅');
    } catch (e) {
      delete out.dataset.answer; autoTaskHash = '';
      out.textContent = '⚠️ ' + LCVAgentsApi.redact(e && e.message || e, entries[0].key);
    } finally { autoTaskRunning = false; btn.disabled = false; btn.textContent = '▶️ Abhi chalao'; refreshTaskBox(); }
  }
  window.__lcvRunAutoTask = runAutoTask; window.__lcvTaskBound = true;
  if ($('taskrun')) $('taskrun').addEventListener('click', () => runAutoTask(true));
  if ($('tasktext')) {
    $('tasktext').addEventListener('input', () => {
      refreshTaskBox();
      clearTimeout(autoTaskTimer);
      if ($('tasktext').value.trim().length >= 4) autoTaskTimer = setTimeout(() => runAutoTask(false), 3000);
    });
    $('tasktext').addEventListener('paste', () => { clearTimeout(autoTaskTimer); autoTaskTimer = setTimeout(() => runAutoTask(false), 700); });
    $('tasktext').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); clearTimeout(autoTaskTimer); runAutoTask(true); }
    });
  }
  refreshTaskBox();
}

// ---- Auto update check + Error finder (no personal data sent anywhere) ----
(function () {
  var APP_VERSION = '135';
  // v78 badge fix: top badge hardcoded purana reh gaya tha (v76 dikha,
  // features v77 ke the) — ab badge hamesha APP_VERSION se set hoga.
  ['appversion','keystoreversion'].forEach(function(id){ var b=document.getElementById(id); if(b) b.textContent='v'+APP_VERSION; });
  var errors = [], infos = [], seen = {};
  // v57: update/recovery jaise normal events error nahi hain. Pehle har
  // load par 'naya version mila' error log me jaata tha, isliye hamesha
  // '1 error hai' dikhta tha. Ab sirf asli gadbad hi errors me jayegi.
  function renderLog() {
    var el = document.getElementById('errorlog');
    if (el) el.textContent = errors.length ? errors.join('\n') : '✅ Koi error nahi mila.';
  }
  function benign(msg) {
    return /ResizeObserver loop|AbortError|The operation was aborted|Load failed|NetworkError when attempting to fetch/i.test(String(msg || ''));
  }
  function logError(kind, msg) {
    var text = String(msg || 'unknown').slice(0, 300);
    if (benign(text)) return false;
    var key = kind + ':' + text;
    if (seen[key]) return false; // same error baar-baar count nahi hoga
    seen[key] = 1;
    errors.push('[' + new Date().toLocaleTimeString() + '] ' + kind + ': ' + text);
    if (window.__lcvRecordError) window.__lcvRecordError(kind, text); // v92 unified log
    if (errors.length > 30) errors.shift();
    renderLog();
    return true;
  }
  function logInfo(kind, msg) {
    infos.push(kind + ': ' + String(msg || '').slice(0, 200));
    if (infos.length > 10) infos.shift();
    renderLog();
  }
  var lastRetry = 0;
  function friendly(kind, msg) {
    if (!logError(kind, msg)) return;
    if (Date.now() - lastRetry < 30000) return;
    lastRetry = Date.now();
    if (window.__lcvToast) window.__lcvToast('⚠️ Chhoti si gadbad hui, khud theek karne ki koshish kar raha hu…');
    setTimeout(function () {
      try {
        if (window.__lcvRebuild) window.__lcvRebuild();
        logInfo('recovery', 'auto-retry ho gaya (preview dobara banaya)');
        if (window.__lcvToast) window.__lcvToast('✅ Retry ho gaya. Phir bhi dikkat ho toh Error log copy karke bhej do.');
      } catch (e) { logError('recovery-fail', e && e.message); }
    }, 600);
  }
  window.__lcvErrors = errors;
  window.addEventListener('error', function (e) { friendly('error', (e.message || 'script error') + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')); });
  window.addEventListener('unhandledrejection', function (e) { friendly('promise', e.reason && (e.reason.message || e.reason)); });

  function checkUpdate(manual) {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) {
        var el = document.getElementById('vermsg');
        if (v && (+v.version > +APP_VERSION)) {
          var b = document.getElementById('updatebanner'); if (b) b.hidden = false;
          if (el) el.textContent = '✨ Naya version ' + v.version + ' available hai (tumhara version ' + APP_VERSION + '). Auto update ho raha hai…';
          try { if (sessionStorage.getItem('lcv_auto_reloaded') !== String(v.version)) {
            sessionStorage.setItem('lcv_auto_reloaded', String(v.version));
            setTimeout(function () { location.replace(location.pathname + '?v=' + v.version + '&t=' + Date.now()); }, 800);
          } } catch (e) {}
          logInfo('update', 'naya version ' + v.version + ' mila');
        } else { var b2 = document.getElementById('updatebanner'); if (b2) b2.hidden = true; // v89 stale banner latest par kabhi nahi
          if (el) el.textContent = '✅ Tum latest version (' + APP_VERSION + ') par ho. Update auto-check on hai.'; }
      })
      .catch(function () {
        var el = document.getElementById('vermsg');
        if (el) el.textContent = 'Version check nahi ho paya (net slow hoga) — kaam phir bhi chalega.';
        if (manual) logInfo('update-check', 'version.json nahi mila (net slow hoga)');
      });
  }
  // v64: update check / SW update sirf app open par; band app me koi network
  // ya timer nahi. Open hote hi check hoga, hidden hote hi interval rukega.
  var swReg = null, updateCheckedOnce = false;
  // v92: periodic update check architecture orchestrator producer chalata
  // hai (ek scheduler). Yahan sirf pehla check + manual button.
  function startUpdateWatch() {
    if (document.visibilityState !== 'visible' || updateCheckedOnce) return;
    updateCheckedOnce = true;
    checkUpdate(false);
    if (swReg) swReg.update().catch(function () {});
  }
  function stopUpdateWatch() { /* timer yahan hai hi nahi — orchestrator hidden par rukta hai */ }
  window.__lcvCheckUpdate = function (manual) {
    if (swReg) swReg.update().catch(function () {});
    return checkUpdate(!!manual);
  };
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') startUpdateWatch(); else stopUpdateWatch();
  });
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) return; // pehli baar SW laga, reload ki zarurat nahi
      try { if (sessionStorage.getItem('lcv_sw_reloaded') === APP_VERSION) return;
            sessionStorage.setItem('lcv_sw_reloaded', APP_VERSION); } catch (e) {}
      location.reload();
    });
    navigator.serviceWorker.register('sw.js?v=135', { updateViaCache: 'none' }).then(function (reg) {
      swReg = reg;
      if (document.visibilityState === 'visible') reg.update().catch(function () {});
      reg.addEventListener('updatefound', function () {
        // v92: SW updatefound par banner blindly nahi — banner sirf tab
        // jab version.json ka version APP_VERSION se bada ho (checkUpdate).
        checkUpdate(false);
        var nw = reg.installing;
        if (nw) nw.addEventListener('statechange', function () {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) nw.postMessage('SKIP_WAITING');
        });
      });
    }).catch(function (e) { logError('service-worker', e && e.message); });
  }
  if (window.__lcvAppGate) window.__lcvAppGate.onOpen(startUpdateWatch); else startUpdateWatch();
  var rb = document.getElementById('updatereload');
  if (rb) rb.addEventListener('click', function () { location.replace(location.pathname + '?v=' + APP_VERSION + '&t=' + Date.now()); });
  var cu = document.getElementById('checkupdate');
  if (cu) cu.addEventListener('click', function () { checkUpdate(true); if (window.__lcvToast) window.__lcvToast('Update check ho raha hai…'); });
  var ce = document.getElementById('copyerrors');
  if (ce) ce.addEventListener('click', function () {
    var txt = errors.length ? errors.join('\n') : 'Koi error nahi mila.';
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { if (window.__lcvToast) window.__lcvToast('Error log copy ho gaya 📋'); });
  });
  var cl = document.getElementById('clearerrors');
  if (cl) cl.addEventListener('click', function () {
    // v57: array wahi rakho (window.__lcvErrors bhi wahi hai) — pehle
    // naya array ban jaata tha, Auto Improve purane errors hi dikhata tha.
    errors.length = 0; infos.length = 0; seen = {}; lastRetry = 0;
    renderLog();
    var el = document.getElementById('errorlog'); if (el) el.textContent = '✅ Log saaf. Abhi tak koi error nahi mila.';
  });
})();


// ---- Auto Improve Agent: health check, safe fixes, ideas queue (local only) ----
// v57: suggestions check karke update ki — purani queue ke ho chuke kaam
// (beat pop, template gallery, best-30s) hataye, mood look ko Trend par
// force karna band (woh gaane ke mood se khud lagta hai), health asli
// state se (audio/lyrics/timing/export/keys count), auto-run silent.
(function () {
  var QKEY = 'lcv_improve_queue';
  var escHtml = (window.LCVUtils && window.LCVUtils.escapeHtml) || function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }; // dusra IIFE — pehle wala escHtml scope me nahi tha (ESLint WS8)
  var SEENKEY = 'lcv_improve_seen_ideas';
  // v61: Refresh (🔄 Naye ideas) — pasand na aaye toh dusre update ideas.
  // Pool bada hai; refresh har baar pehle na dikhe hue 5 ideas deta hai,
  // pool khatam ho toh cycle dobara (lekin abhi wale turant repeat nahi).
  // User ke khud Add kiye ideas refresh me kabhi delete nahi hote.
  var IDEA_POOL = [
    'Cover par apni photo lagana',
    'Duet me singer ke naam ka label',
    'Recent songs se ek-click playlist reel',
    'Line timing drag karke badalna',
    '4K export (device support kare toh)',
    'Reel caption + hashtags auto copy (gaana + artist ke saath)',
    '15s hook version auto banana (sabse strong line se)',
    'Album cover background blur look',
    'Apni photo background slideshow (gaane ke saath)',
    'Naam watermark stylish corner me',
    'Chhota GIF preview export',
    'Lyrics ki galti ek tap me theek karna (word fix)',
    'Do gaano ka mashup transition ek reel me',
    'Volume normalize — har reel ki awaaz ek level par',
    'Intro silence auto skip (gaana seedha shuru)',
    'Chorus loop — end se start smooth jud jaye',
    'Emoji pack choose karna (hearts / stars / minimal)',
    'Code style choose karna (Python / JavaScript / Java look)',
    'Draft project save — baad me wahi edit kholo',
    'Batch export — kai hisse ek saath video banao',
    'Subtitle file (.srt) download lyrics ke saath',
    'Chune hisse ka audio cut (mp3) download',
    'Slow-mo reel 0.8x (awaaz saaf rahe)',
    'Beat flash kam / zyada choose karna',
    'Line entrance animation styles (slide / fade / pop)',
    'Instagram safe-zone guide (text UI ke peeche na chhupe)',
    'Ek tap share (WhatsApp / Instagram)',
    'Hook line bada text cover par (pehli line highlight)',
    'Countdown intro 3-2-1 reel shuru me',
    'Karaoke word highlight aur strong',
    'Font size auto — lambi line bhi frame me fit',
    'Dark / light editor theme auto (gaane ke mood se)',
    'Gaane ka best hissa cover par time stamp ke saath',
    'Lyrics script ek tap badalna (Roman / Original / Dono)',
    'Background me halki baarish / stars / snow effect choose karna',
    'Video ke end me follow wala chhota outro'
  ];
  var DEFAULT_IDEAS = IDEA_POOL.slice(0, 5);
  var DONE_IDEAS = ['Recent songs history — ek tap me wahi gaana dobara', 'Cover thumbnail auto banana (reel ke liye)', 'Lyrics line tap karke timing theek karna', '1080p export quality option', 'Duet / 2 singer ke liye alag-alag colour', 'Chorus par editor colour change', 'Beat par line pop aur strong', 'Template gallery me aur reel styles', 'Ek click WhatsApp/Instagram share size', 'Song Finder: best 30s part auto suggest'];
  function queue() {
    var q = null;
    try { q = JSON.parse(localStorage.getItem(QKEY) || 'null'); } catch (e) {}
    if (!Array.isArray(q)) return DEFAULT_IDEAS.slice();
    // v61: saved queue hi final hai — purane defaults zabardasti wapas
    // nahi jodte, warna Refresh ke naye ideas ke saath purane ghus jayenge.
    var kept = q.filter(function (x) { return typeof x === 'string' && x.trim() && DONE_IDEAS.indexOf(x) < 0; });
    return (kept.length ? kept : DEFAULT_IDEAS.slice()).slice(0, 50);
  }
  function saveQueue(q) { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(0, 50))); } catch (e) {} renderQueue(); }
  function renderQueue() { var el = document.getElementById('improvequeue'); if (el) el.textContent = queue().map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'); }
  function seenIdeas() {
    var v = null;
    try { v = JSON.parse(localStorage.getItem(SEENKEY) || 'null'); } catch (e) {}
    return Array.isArray(v) ? v.filter(function (x) { return IDEA_POOL.indexOf(x) >= 0; }) : [];
  }
  function saveSeen(v) { try { localStorage.setItem(SEENKEY, JSON.stringify(v.slice(-IDEA_POOL.length))); } catch (e) {} }
  function refreshIdeas() {
    var current = queue();
    var custom = current.filter(function (x) { return IDEA_POOL.indexOf(x) < 0; }); // user ke apne ideas — hamesha safe
    var currentAuto = current.filter(function (x) { return IDEA_POOL.indexOf(x) >= 0; });
    var seen = seenIdeas();
    currentAuto.forEach(function (x) { if (seen.indexOf(x) < 0) seen.push(x); });
    var fresh = IDEA_POOL.filter(function (x) { return seen.indexOf(x) < 0 && currentAuto.indexOf(x) < 0; });
    function shuffled(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var nextAuto;
    if (fresh.length >= 5) {
      nextAuto = shuffled(fresh).slice(0, 5);
    } else { // pool khatam hone wala hai — bache hue naye pehle, phir naya cycle
      var fill = shuffled(IDEA_POOL.filter(function (x) { return currentAuto.indexOf(x) < 0 && fresh.indexOf(x) < 0; }));
      nextAuto = shuffled(fresh).concat(fill).slice(0, 5); // abhi wale turant repeat nahi
      seen = currentAuto.slice();
    }
    nextAuto.forEach(function (x) { if (seen.indexOf(x) < 0) seen.push(x); });
    saveSeen(seen);
    var next = custom.concat(nextAuto).slice(0, 50);
    saveQueue(next);
    if (window.__lcvToast) window.__lcvToast('🔄 Naye ideas aa gaye — pasand na aaye toh phir Refresh dabao');
    return next;
  }
  window.__lcvImprove = { queue: queue, refreshIdeas: refreshIdeas, ideaPool: IDEA_POOL.slice() }; // runHealth neeche judta hai
  function check(id, label, ok, fix) { return { id: id, label: label, ok: !!ok, fix: fix }; }
  function keysCount() { try { var k = JSON.parse(localStorage.getItem('lcv_api_keys_v1') || '[]'); return Array.isArray(k) ? k.length : 0; } catch (e) { return 0; } }
  var lastHealthSig = null;
  function healthSig() {
    var app = window.__lcvApp || {};
    var lyrEl = document.getElementById('lyrics');
    var make = document.getElementById('make');
    return [!!app.buf, lyrEl ? lyrEl.value.trim().split('\n').filter(function (x) { return x.trim(); }).length : 0,
      !!app.asrRel, (window.__lcvErrors || []).length, app.preset || '', !!(make && !make.disabled),
      keysCount()].join('|');
  }
  function run(manual) {
    // v92 stale fix: auto health sirf state badalne par dobara banta hai,
    // isliye audio aane ke baad 'audio nahi aaya' atka nahi rahega.
    var sig = healthSig();
    if (!manual && sig === lastHealthSig) return 'unchanged';
    lastHealthSig = sig;
    var errs = window.__lcvErrors || [];
    var app = window.__lcvApp || {};
    var lyrEl = document.getElementById('lyrics');
    var lyrLines = lyrEl && lyrEl.value.trim() ? lyrEl.value.trim().split('\n').filter(function (x) { return x.trim(); }).length : 0;
    var make = document.getElementById('make');
    var roman = document.getElementById('romanize');
    var checks = [
      check('errors', 'Error log saaf (' + errs.length + ' asli errors)', errs.length === 0, null),
      check('online', 'Net on hai (search/lyrics/audio ke liye)', navigator.onLine !== false, null),
      check('audio', app.buf ? 'Gaana audio ready' + (app.fileName ? ' — ' + app.fileName : '') : 'Gaana audio abhi nahi aaya', !!app.buf, null),
      check('lyrics', lyrLines ? 'Lyrics ready (' + lyrLines + ' lines)' : 'Lyrics abhi nahi aaye', lyrLines > 0, null),
      check('timing', app.asrRel ? 'Timing ready — typing audio ke saath chalegi' : 'Timing abhi ready nahi', !!app.asrRel, null),
      check('look', 'Look ready (' + (app.mood ? 'mood: ' + app.mood + ' · ' : '') + 'style: ' + (app.preset || 'trend') + ')', !!app.preset, null),
      check('roman', 'Roman lyrics (English letters me)', !roman || roman.checked, function () { roman.checked = true; return 'Roman lyrics ON kar diya'; }),
      check('export', make && !make.disabled ? 'Video download ready' : 'Video abhi ready nahi (gaana + lyrics aate hi ready hoga)', !!(make && !make.disabled), null),
      check('keys', 'Saved API keys safe (' + keysCount() + ')', true, null),
      check('recent', 'Recent songs history ready (' + (window.__lcvV58 ? window.__lcvV58.recentSongs().length : 0) + ' gaane)', true, null),
      check('quality', 'Video quality ' + ((document.getElementById('res') || {}).value || '720') + 'p · Language ' + (app.codeLang || 'c') + ' · Bubble emoji ' + (app.bubbleOn ? 'On' : 'Off') + (app.duetOn ? ' · Duet colour On 💗💙' : ''), true, null),
      check('sw', 'App open par auto-update (band app me kuch nahi chalega)', 'serviceWorker' in navigator, null)
    ];
    var applied = [];
    // Safe fix sirf manual Chalao par — auto-run user ki setting nahi badlega
    if (manual) checks.forEach(function (c) { if (!c.ok && c.fix) { try { applied.push(c.fix()); c.ok = true; } catch (e) {} } });
    var health = document.getElementById('improvehealth');
    if (health) health.textContent = checks.map(function (c) { return (c.ok ? '✅ ' : 'ℹ️ ') + c.label; }).join('\n');
    var sug = [];
    if (errs.length) sug.push('Error log me ' + errs.length + ' asli error hai — upar Copy karke bhej do, fix ho jayega. (Update/recovery ab error me count nahi hote.)');
    if (!app.buf && !lyrLines) sug.push('Gaana search karke select karo — lyrics, link aur audio apne aap aa jayenge. Famous ho ya low-view, sab chalega.');
    else if (lyrLines && !app.buf) sug.push('Lyrics aa gaye, audio aa raha hoga — thoda ruko, ya apni mp3/m4a chuno.');
    else if (app.buf && !lyrLines) sug.push('Audio ready hai, lyrics ke liye Whisper dabao aur kahan se kahan tak chuno — usi hisse ke lyrics ban jayenge.');
    else if (app.buf && lyrLines && !app.asrRel) sug.push('Gaana + lyrics ready hain — timing lagte hi Play dabao, typing audio ke saath chalegi.');
    else if (make && !make.disabled) sug.push('Sab ready hai — Play karke dekho, pasand aaye toh video download kar lo. Hissa badalna ho toh Kahan se / Kahan tak se badlo.');
    sug.push('Aage ke improvements queue me hain — pasand na aaye toh 🔄 Naye ideas dabao, dusre update ideas aa jayenge. Apna idea bhi Add kar sakte ho, woh Refresh me delete nahi hoga.');
    var el = document.getElementById('improvesuggest');
    if (el) el.innerHTML = '<b>🚀 Auto Improve report</b>' + (applied.length ? '<p>Khud theek kiya: ' + applied.map(escHtml).join(' · ') + '</p>' : '<p>Safe settings sab sahi hain, kuch badalna nahi pada.</p>') + sug.map(function (x) { return '<p>• ' + escHtml(x) + '</p>'; }).join('');
    if (manual && window.__lcvToast) window.__lcvToast('🚀 Auto Improve check ho gaya');
    return sig;
  }
  window.__lcvImprove.runHealth = run;
  var runBtn = document.getElementById('improverun');
  if (runBtn) { renderQueue();
    // v64: Auto Improve bhi sirf app open hone par chalega
    if (window.__lcvAppGate) window.__lcvAppGate.whenOpen(function () { setTimeout(function () { run(false); }, 800); });
    else setTimeout(function () { run(false); }, 1200);
    runBtn.addEventListener('click', function () { run(true); }); }
  var add = document.getElementById('improveadd');
  if (add) add.addEventListener('click', function () { var v = document.getElementById('improveidea').value.trim(); if (!v) return; var q = queue(); q.unshift(v); saveQueue(q); document.getElementById('improveidea').value = ''; });
  var refresh = document.getElementById('improverefresh');
  if (refresh) refresh.addEventListener('click', function () { refreshIdeas(); });
  var copy = document.getElementById('improvequeuecopy');
  if (copy) copy.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(queue().join('\n')); if (window.__lcvToast) window.__lcvToast('Ideas queue copy ho gayi 📋'); });
})();
