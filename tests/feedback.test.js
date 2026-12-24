import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {preview} from '../feedback/local.js';
import {validReport,reportFields} from '../site/lib/feedback-data.js';

const origin='http://127.0.0.1:4327';
const report=(changes={})=>({id:randomBytes(16).toString('hex'),category:'General',rating:4,comment:'Great! 🐺\n+ snow = fun?',
  mode:'Explore',area:'Northern forest',build:'local',renderer:'Canvas',graphics:'Auto',controls:'Touch',...changes});

test('reports accept a rating or comment, require details on bugs and suggestions and exclude extra data',()=>{
  assert.deepEqual(Object.keys(report()).sort(),[...reportFields].sort());
  for(const rating of [1,2,3,4,5])assert.ok(validReport(report({rating,comment:''})));
  assert.ok(validReport(report({category:'Bug',rating:null,build:'fe14b11',comment:'🌲'.repeat(250)})));
  for(const change of [{id:5},{id:'bad'},{playerId:'x'},{email:'x'},{save:{}},{notes:''},{category:'Other'},
    {category:'Bug',comment:'  '},{category:'Suggestion',comment:''},{rating:null,comment:' '},{comment:'a'.repeat(501)},
    {comment:null},{rating:'5'},{rating:2.5},{rating:0},{rating:6},{graphics:'Bad'},{mode:'private'},
    {build:'some url'},{area:'a\nb'},{renderer:'bad'},{controls:'bad'}])assert.equal(validReport(report(change)),false);
});

async function service(t,options){
  const s=await preview(origin,options);
  t.after(()=>s.close());
  const send=(data,headers={})=>fetch(s.url+'/api/feedback',{method:'POST',
    headers:{'Content-Type':'application/json',Origin:origin,...headers},body:typeof data==='string'?data:JSON.stringify(data)});
  const auth={Authorization:'Basic '+Buffer.from('owner:'+s.password).toString('base64')};
  const read=()=>fetch(s.url+'/admin/reports',{headers:auth}).then(r=>r.json());
  const patch=(data,from=s.url)=>fetch(s.url+'/admin/reports',{method:'PATCH',
    headers:{...auth,Origin:from,'Content-Type':'application/json'},body:JSON.stringify(data)});
  return {...s,send,auth,read,patch};
}

test('public endpoint accepts only the game origin, limits payloads and throttles repeated requests',async t=>{
  const {send,url,read}=await service(t);
  const preflight=await fetch(url+'/api/feedback',{method:'OPTIONS',headers:{Origin:origin}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),origin);
  assert.equal((await fetch(url+'/api/feedback',{headers:{Origin:origin}})).status,405);
  const forbidden=await send(report(),{Origin:'https://example.org'});
  assert.equal(forbidden.status,403);
  assert.equal(forbidden.headers.get('Access-Control-Allow-Origin'),null);
  assert.equal((await send(report(),{'Content-Type':'text/plain'})).status,415);
  assert.equal((await send('{')).status,400);
  assert.equal((await send('🌲'.repeat(1700))).status,413);
  assert.equal((await send(report({status:'Fixed'}))).status,400);
  assert.equal((await read()).reports.length,0);
  let limited=false;
  for(let i=0;i<25;i++){
    const response=await send(report());
    if(response.status===429){limited=true;break;}
    assert.equal(response.status,201);
  }
  assert.ok(limited);
});

test('local D1 commits once, acknowledges exact retries and keeps notes and status private',async t=>{
  const {send,read,patch,url,db,cleanup}=await service(t);
  for(const path of ['','dashboard.css','dashboard.js','reports']){
    const res=await fetch(url+'/admin/'+path,{headers:{'Cf-Access-Authenticated-User-Email':'pretend@example.com'}});
    assert.equal(res.status,401);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'),null);
  }
  const draft=report({category:'Bug',rating:null,comment:'"quotes" and 🍂\n<script>bad()</script>'});
  const receipts=await Promise.all([send(draft),send(draft)]);
  assert.deepEqual(receipts.map(r=>r.status).sort(),[200,201]);
  for(const response of receipts)assert.deepEqual(await response.json(),{id:draft.id});
  assert.equal((await send({...draft,comment:'changed'})).status,409);
  const {reports}=await read();
  assert.equal(reports.length,1);
  const row=reports[0];
  for(const key of reportFields)assert.equal(row[key],draft[key]);
  assert.equal(row.status,'New');
  assert.deepEqual(Object.keys(row).sort(),[...reportFields,'seq','submitted','status','notes','issue','revision'].sort());
  const update={id:draft.id,revision:0,status:'Investigating',issue:'Mobile controls',notes:'Internal review'};
  assert.equal((await patch(update,origin)).status,403);
  assert.equal((await patch({...update,notes:'x'.repeat(2001)})).status,400);
  assert.equal((await patch({...update,status:'bad'})).status,400);
  assert.equal((await patch(update)).status,200);
  assert.equal((await patch(update)).status,409);
  assert.deepEqual(await (await send(draft)).json(),{id:draft.id});
  assert.equal((await read()).reports[0].notes,update.notes);
  await db.prepare("UPDATE reports SET submitted=unixepoch('now','-181 days')").run();
  assert.equal((await read()).reports.length,0);
  await cleanup();
  assert.equal((await db.prepare('SELECT count(*) AS n FROM reports').first()).n,0);
  await db.prepare('DROP TABLE reports').run();
  assert.equal((await send(report())).status,503);
});

test('deployed entry point rejects local credentials and spoofed identity headers',async t=>{
  const {auth,url,send}=await service(t,{productionEntry:true});
  const res=await fetch(url+'/admin/reports',{headers:{...auth,'Cf-Access-Authenticated-User-Email':'pretend@example.com'}});
  assert.equal(res.status,403);
  assert.equal((await send(report())).status,201);
});

test('private review checks owner, expiry, same origin, one-time use and session revocation',async t=>{
  const {db,dispatch}=await service(t,{productionEntry:true});
  const app='https://review.example.invalid';
  const sha=text=>createHash('sha256').update(text).digest('hex');
  async function ticket(owner='test@example.invalid',lifetime=300){
    const code=randomBytes(32).toString('hex');
    await db.prepare("INSERT INTO review_sessions VALUES (?,?,'link',unixepoch()+?)")
      .bind(sha(code),sha(owner),lifetime).run();
    return code;
  }
  const claim=(code,from=app)=>dispatch(app+'/admin/login',{method:'POST',
    headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify({code})});
  assert.equal((await dispatch(app+'/admin/reports')).status,403);
  assert.equal((await claim(await ticket('someone@example.invalid'))).status,403);
  assert.equal((await claim(await ticket(undefined,-1))).status,403);
  const code=await ticket();
  assert.equal((await claim(code,origin)).status,403);
  const accepted=await claim(code);
  assert.equal(accepted.status,204);
  assert.equal((await claim(code)).status,403);
  const header=accepted.headers.get('Set-Cookie');
  assert.match(header,/Secure; HttpOnly; Path=\/; SameSite=Strict; Max-Age=28800/);
  const headers={Cookie:header.split(';')[0],Origin:app};
  assert.equal((await dispatch(app+'/admin/reports',{headers})).status,200);
  assert.equal((await dispatch(app+'/admin/logout',{method:'POST',headers})).status,204);
  assert.equal((await dispatch(app+'/admin/reports',{headers})).status,403);
});

test('preview restart keeps D1 reports, rotates credentials and pages through older builds',async t=>{
  const persist=await mkdtemp(join(tmpdir(),'nw-feedback-'));
  t.after(()=>rm(persist,{recursive:true,force:true}));
  const first=await preview(origin,{persist});
  try{
    await first.db.prepare(`WITH RECURSIVE numbers(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM numbers WHERE n<101)
      INSERT INTO reports (id,category,rating,comment,build,mode,area,renderer,graphics,controls)
      SELECT printf('%032x',n),'General',3,'',CASE WHEN n=1 THEN 'a123456' ELSE 'local' END,
        'Explore','Pack den','Canvas','Auto','Touch' FROM numbers`).run();
  }finally{await first.close();}
  const other=await preview(origin,{persist});
  try{
    const get=(password,suffix='')=>fetch(other.url+'/admin/reports'+suffix,{
      headers:{Authorization:'Basic '+Buffer.from('owner:'+password).toString('base64')}});
    assert.equal((await get(first.password)).status,401);
    const page=await (await get(other.password)).json();
    assert.equal(page.reports.length,100);
    const older=await (await get(other.password,'?before='+page.before)).json();
    assert.equal(older.before,null);
    assert.deepEqual(older.reports.map(r=>r.build),['a123456']);
  }finally{await other.close();}
});
