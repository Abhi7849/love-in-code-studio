// v85 filters: har filter render hota hai (css+overlay+canvas draw),
// auto-pick gaane ke type se badalta hai. node tools/filters_check.js
const F = require('../filters.js');
let fail = 0;
const ids = Object.keys(F.FILTERS).filter((i) => i !== 'none');
console.log('filters:', ids.length, 'groups:', F.GROUPS.map((g) => g[0] + '=' + g[1].length).join(', '));
if (ids.length < 31) { fail++; console.log('FAIL filter count', ids.length); }
// canvas mock: har overlay draw bina error, kuch na kuch draw ho
function mockCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  return { calls, canvas: {}, save() {}, restore() {}, fillRect(...a) { calls.push(['fillRect', ...a]); },
    drawImage(...a) { calls.push(['drawImage', a.length]); }, beginPath() {}, arc() {}, fill() { calls.push(['fill']); },
    createRadialGradient: () => grad, createLinearGradient: () => grad,
    set fillStyle(v) {}, set globalAlpha(v) {}, set globalCompositeOperation(v) {}, set filter(v) {} };
}
for (const id of ids) {
  const f = F.FILTERS[id];
  if (!f.css || f.css === 'none') { fail++; console.log('FAIL css', id); }
  const ov = F.overlayCss(f);
  if (f.overlay !== 'none' && (!ov || ov === 'none')) { fail++; console.log('FAIL overlayCss', id); }
  const ctx = mockCtx();
  F.drawOverlay(ctx, 360, 640, f, 1.25, { width: 360, height: 640 });
  if (f.overlay !== 'none' && !ctx.calls.length) { fail++; console.log('FAIL drawOverlay drew nothing', id); }
}
console.log('render ok:', ids.length);
// auto-pick alag gaane -> alag filter
const picks = {
  romantic: F.autoPick('tum hi ho pyaar dil jaan', 'romantic'),
  sad: F.autoPick('dard aansu judai tanha', 'sad'),
  rap: F.autoPick('rap god eminem fast', 'energetic'),
  old: F.autoPick('kishore kumar old classic purana', 'trend'),
  party: F.autoPick('party dance dj nacho', 'energetic'),
  lofi: F.autoPick('lofi chill raat coffee', 'lofi'),
  attitude: F.autoPick('attitude king boss swag', 'attitude'),
};
console.log('auto picks:', picks);
if (new Set(Object.values(picks)).size < 6) { fail++; console.log('FAIL auto picks not varied'); }
if (picks.romantic !== 'golden-hour' || picks.sad !== 'dark-moody' || picks.rap !== 'cyberpunk' || picks.old !== 'super8') {
  fail++; console.log('FAIL auto pick mapping');
}
console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
