// Real dashboard data generator — repo se asal numbers, fake counters nahi.
// Run: node agents/dashboard-data.js  -> agents/dashboard.json
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
const team=JSON.parse(fs.readFileSync(path.join(__dirname,'team.json'),'utf8'));
const suites=fs.readdirSync(path.join(root,'tools')).filter(f=>f.endsWith('_check.js'));
const known=fs.readFileSync(path.join(root,'KNOWN_ISSUES.md'),'utf8');
const issues=(known.match(/^- /gm)||[]).length;
const data={generatedAt:new Date().toISOString(),version:version.version,agents:team.workers.length+1,
  lead:team.lead.role,workers:team.workers.map(w=>({id:w.id,role:w.role,owns:w.owns})),
  testSuites:suites.length,knownIssueBullets:issues,
  ci:fs.existsSync(path.join(root,'.github/workflows/ci.yml'))?'configured':'missing',
  orchestrator:'muse-subagents (agent-swarm: docker unavailable, host below requirements)'};
fs.writeFileSync(path.join(__dirname,'dashboard.json'),JSON.stringify(data,null,2));
console.log(JSON.stringify(data,null,2));
