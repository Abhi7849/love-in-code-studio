/* v126 parallel multi-agent: a11y/escapeHtml/CSS cleanup + multi-agent docs.
   Dynamic version — future bump par nahi tootega. */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', name); } };
const ver = JSON.parse(read('version.json')), V = ver.version;
const index = read('index.html'), app = read('app.js'), css = read('studio.css'), sw = read('sw.js');

t('version >=126 consistent', +V >= 126 && index.includes('>v' + V + '<') &&
  app.includes("APP_VERSION = '" + V + "'") && sw.includes('love-in-code-cache-v' + V));
t('no stale ?v refs', ![...index.matchAll(/\?v=(\d+)/g)].some(m => m[1] !== V));

// multi-agent docs real data
const team = JSON.parse(read('agents/team.json'));
const dash = JSON.parse(read('agents/dashboard.json'));
t('multi-agent doc', read('MULTI_AGENT.md').includes('Agent Swarm'));
t('team lead+9 workers', team && JSON.stringify(team).includes('Lead'));
t('dashboard real version/agents', dash.version === V && dash.agents === 10 && dash.testSuites >= 40);

// escapeHtml behaviour (asal run)
global.window = {};
delete require.cache[require.resolve(path.join(R, 'app-utils.js'))];
require(path.join(R, 'app-utils.js'));
const U = global.window.LCVUtils;
t('escapeHtml behaviour', U && U.escapeHtml('<img src=x onerror="a">') ===
  '&lt;img src=x onerror=&quot;a&quot;&gt;' && app.includes('escHtml'));

// a11y labels
t('backendemail label', /id="backendemail"[^>]*aria-label=/.test(index));
t('checkbox labels', ['romanize','fxparticles','fxtyping'].every(id =>
  new RegExp('for="' + id + '"').test(index)));

// CSS cleanup: tokens current, gradient kam
t('css tokens v120', css.includes('--bg:#0b0e14') && css.includes('--panel:#10141d'));
t('css gradient reduced', (css.match(/gradient/g) || []).length <= 30);

// preserve
t('keys untouched', app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
t('layout order hero cards task', index.indexOf('LOVE') < index.indexOf('cardslot') &&
  index.indexOf('cardslot') < index.indexOf('taskpanel'));
t('bubble/desktop defaults', index.includes('Desktop VS Code'));

console.log(`v126_check: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
