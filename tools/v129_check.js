/* v129 parallel: frontend share/a11y + backend public-config validation. Dynamic version + behaviour. */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version,index=read('index.html'),app=read('app.js'),sw=read('sw.js'),css=read('studio.css');
t('version>=129 consistent',+V>=129&&index.includes('>v'+V+'<')&&app.includes("APP_VERSION = '"+V+"'")&&sw.includes('love-in-code-cache-v'+V));
t('no stale ?v refs',![...index.matchAll(/\?v=(\d+)/g)].some(m=>m[1]!==V));
t('og absolute+canonical+twitter',index.includes('og:image" content="https://abhi7849.github.io/love-in-code-studio/icon-512.png"')&&index.includes('rel="canonical" href="https://abhi7849.github.io/love-in-code-studio/"')&&index.includes('twitter:card" content="summary_large_image"')&&index.includes('og:url" content="https://abhi7849.github.io/love-in-code-studio/"'));
t('range focus-visible ring',/input\[type=range\]:focus-visible\{outline:2px/.test(css));
t('small text 12px',css.includes('.judge-honest{')&&/\.judge-honest\{[^}]*font-size:12px/.test(css)&&/\.agent-card small\{[^}]*font-size:12px/.test(css));
const {validatePublicSupabaseConfig,loadConfig,assertProductionConfig}=require(path.join(R,'backend/src/config.js'));
const ref='abcdefghijklmnopqrst',url='https://'+ref+'.supabase.co';
const jwt=p=>'h.'+Buffer.from(JSON.stringify(p)).toString('base64url')+'.s';
const anon=jwt({iss:'supabase',ref,role:'anon'}),svc=jwt({iss:'supabase',ref,role:'service_role'});
t('publishable ok',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:'sb_publishable_abcdefghijklmnop'}).ok===true);
t('legacy anon ok',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:anon}).ok===true);
t('service_role rejected',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:svc}).ok===false);
t('secret rejected',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:'sb_secret_abcdefghijklmnop'}).ok===false);
t('other project rejected',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:jwt({iss:'supabase',ref:'zzzzzzzzzzzzzzzzzzzz',role:'anon'})}).ok===false);
t('evil host rejected',validatePublicSupabaseConfig({supabaseUrl:'https://evil.example.com',supabaseAnonKey:anon}).ok===false);
t('equals service key rejected',validatePublicSupabaseConfig({supabaseUrl:url,supabaseAnonKey:anon,supabaseServiceRoleKey:anon}).ok===false);
let threw=false;try{assertProductionConfig(loadConfig({VERCEL:'1',SUPABASE_URL:url,SUPABASE_ANON_KEY:svc,SUPABASE_SERVICE_ROLE_KEY:'x',ENCRYPTION_KEY:Buffer.alloc(32).toString('base64')}));}catch(e){threw=/anon\/publishable/.test(e.message);}
t('production assert bad anon throws',threw);
t('keys preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
console.log(`v129_check: ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
