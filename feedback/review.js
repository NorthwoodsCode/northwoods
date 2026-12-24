import {createHash,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const [major,minor]=process.versions.node.split('.').map(Number);
const packages=['--yes','--package=wrangler@4.177.0'];
if(major<22||(major===22&&minor<19))packages.push('--package=node@24.24.0');

function wrangler(...args){
  const result=spawnSync('npx',[...packages,'wrangler',...args],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),
    stdio:['inherit','pipe','inherit'],encoding:'utf8',
    env:{...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false'}
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
  return result.stdout;
}

const who=()=>JSON.parse(wrangler('whoami','--json'));
let user=who();
if(!user.loggedIn){
  wrangler('login','--scopes','account:read','user:read','d1:write','workers_scripts:write');
  user=who();
}
if(!user.loggedIn||!user.email)throw Error('Sign in with the owner Cloudflare account using Wrangler.');
const hash=s=>createHash('sha256').update(s).digest('hex');
const code=randomBytes(32).toString('hex');
const sql=`INSERT INTO review_sessions (digest,owner,kind,expires)
  VALUES ('${hash(code)}','${hash(user.email)}','link',unixepoch()+300)`;
const rows=JSON.parse(wrangler('d1','execute','DB','--remote','--config','feedback/wrangler.jsonc','--command',sql,'--json'));
if(!rows[0]?.success||rows[0].meta.changes!==1)throw Error('Could not issue a link.');
console.log('Open this private link once within five minutes. Keep it to yourself.');
console.log('https://northwoods-feedback.northwoodscode.workers.dev/admin/login#'+code);
