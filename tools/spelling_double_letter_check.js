// v84 regression: English double letters must survive Roman correction,
// Hindi readable spelling must keep working. Run: node tools/spelling_double_letter_check.js
const R = require('../roman.js');
let fail = 0;
function eq(input, expected) {
  const got = R.toRoman(input);
  if (got !== expected) { fail++; console.log('FAIL', JSON.stringify(input), '->', JSON.stringify(got), 'expected', JSON.stringify(expected)); }
  else console.log('ok  ', JSON.stringify(got));
}
// English: double letters preserved exactly (gotta/fill/wanna/hello/miss...)
eq('I gotta fill this wanna hello miss you', 'I gotta fill this wanna hello miss you');
eq('Look I was gonna go easy on you not to hurt your feelings',
   'Look I was gonna go easy on you not to hurt your feelings');
eq('Something is wrong I can feel it just a feeling I have got',
   'Something is wrong I can feel it just a feeling I have got');
eq('I found a love for me darling just dive right in and follow my lead',
   'I found a love for me darling just dive right in and follow my lead');
eq('still looking at the speed of light all the small things',
   'still looking at the speed of light all the small things');
eq('hello miss fill wanna gotta gonna letter better little middle people yellow follow coffee book look door floor',
   'hello miss fill wanna gotta gonna letter better little middle people yellow follow coffee book look door floor');
// Hindi Roman: correct readable spelling, no English-rule damage
eq('tum hi ho ab tum hi ho zindagi ab tum hi ho', 'tum hi ho ab tum hi ho zindagi ab tum hi ho');
eq('daayein baayein ladki nahi kyunki zindagi', 'daayein baayein ladki nahi kyunki zindagi');
eq('mohabbat hai tumse dil se', 'mohabbat hai tumse dil se');
eq('ttashan zindagee lakee nahee kyoonkee', 'tashan zindagi ladki nahi kyunki');
// ERROR effect: uncertain/garbled word -> ------- with err flag (red wavy
// underline in engine), correct words untouched, indent/typing preserved.
const core = require('../lcv-core.js');
const presets = require('../presets.json');
const words = ['hello', 'gotta', 'fill', 'wanna', 'miss', 'ttashan', 'still']
  .map((w, i) => ({ w, start: i * 0.5, end: i * 0.5 + 0.4, line: 0 }));
const story = core.draftStory(words, { presets, preset: 'clean', start: 0, dur: 30, title: 'test', codeStyle: 'python' });
const chunks = story.lines.flatMap((l) => l.chunks || []);
const texts = chunks.map((c) => c.text).join('|');
for (const good of ['hello', 'gotta', 'fill', 'wanna', 'miss', 'still']) {
  if (!texts.includes(good)) { fail++; console.log('FAIL good word missing', good, texts); }
}
const dash = chunks.find((c) => c.text.includes('-------'));
if (!dash || !dash.err) { fail++; console.log('FAIL dash+err chunk missing', JSON.stringify(chunks)); }
else console.log('ok   ------- with err flag:', JSON.stringify(dash));
if (texts.includes('ttashan')) { fail++; console.log('FAIL garbled word shown', texts); }
console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
