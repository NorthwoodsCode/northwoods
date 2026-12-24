import {validReport,reportFields} from '../site/lib/feedback-data.js';
import {authorize} from './owner.js';
import html from './dashboard.html';
import css from './dashboard.css';
import script from './dashboard.client.js';

const assets=new Map([
  ['/admin/',['text/html',html]],
  ['/admin/dashboard.css',['text/css',css]],
  ['/admin/dashboard.js',['text/javascript',script]]
]);
const statuses=['New','Investigating','Planned','Fixed','Dismissed'];
const cutoff="unixepoch('now','-180 days')";
const pageSize=100;

function reply(status,body,headers={}){
  return new Response(body===null?null:JSON.stringify(body),{status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...headers
  }});
}

// Enforce the byte limit for streamed bodies too, before parsing any JSON.
async function readJSON(request,limit){
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw 415;
  if(Number(request.headers.get('content-length'))>limit)throw 413;
  if(!request.body)throw 400;
  const reader=request.body.getReader(),bytes=new Uint8Array(limit);
  let used=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if(used+value.length>limit){await reader.cancel();throw 413;}
    bytes.set(value,used);used+=value.length;
  }
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,used)));}
  catch{throw 400;}
}

async function submit(request,env,headers){
  if(request.method==='OPTIONS')return reply(204,null,{...headers,
    'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});
  if(request.method!=='POST')return reply(405,null,headers);
  const {success}=await env.LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'});
  if(!success)return reply(429,null,{...headers,'Retry-After':'60'});
  const report=await readJSON(request,6144);
  if(!validReport(report))return reply(400,null,headers);
  const values=reportFields.map(key=>report[key]);
  const result=await env.DB.prepare(`INSERT INTO reports (${reportFields.join(',')})
    VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(...values).run();
  if(!result.success)throw 503;
  if(!result.meta.changes){
    // An acknowledgement can be lost after commit. An identical retry is safe.
    const prior=await env.DB.prepare('SELECT '+reportFields.join(',')+' FROM reports WHERE id=?').bind(report.id).first();
    if(!prior||reportFields.some(key=>prior[key]!==report[key]))return reply(409,null,headers);
  }
  return reply(result.meta.changes?201:200,{id:report.id},headers);
}

async function admin(request,url,env){
  const asset=assets.get(url.pathname);
  if(asset&&request.method==='GET')return new Response(asset[1],{headers:{
    'Content-Type':asset[0]+'; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  }});
  if(url.pathname!=='/admin/reports')return reply(404,null);
  if(request.method==='GET'){
    const before=Number(url.searchParams.get('before')??Number.MAX_SAFE_INTEGER);
    if(!Number.isSafeInteger(before)||before<1)return reply(400,null);
    const {results}=await env.DB.prepare(`SELECT * FROM reports WHERE seq<? AND submitted>${cutoff}
      ORDER BY seq DESC LIMIT ?`).bind(before,pageSize+1).all();
    const more=results.length>pageSize;
    if(more)results.pop();
    return reply(200,{reports:results,before:more?results.at(-1).seq:null,statuses});
  }
  if(request.method!=='PATCH')return reply(405,null);
  if(request.headers.get('Origin')!==url.origin)return reply(403,null);
  const {id,revision,status,issue,notes}=await readJSON(request,16384)??{};
  if(typeof id!=='string'||!/^[0-9a-f]{32}$/.test(id)||!Number.isSafeInteger(revision)||
    !statuses.includes(status)||typeof issue!=='string'||issue.length>80||typeof notes!=='string'||notes.length>2000)return reply(400,null);
  const updated=await env.DB.prepare(`UPDATE reports SET status=?,issue=?,notes=?,revision=revision+1
    WHERE id=? AND revision=? AND submitted>${cutoff} RETURNING *`).bind(status,issue.trim(),notes,id,revision).first();
  return updated?reply(200,updated):reply(409,null);
}

export async function handle(request,env,authorize){
  const url=new URL(request.url);
  const headers={Vary:'Origin'};
  try{
    if(url.pathname==='/api/feedback'){
      if(!env.GAME_ORIGIN||request.headers.get('Origin')!==env.GAME_ORIGIN)return reply(403,null,headers);
      headers['Access-Control-Allow-Origin']=env.GAME_ORIGIN;
      return await submit(request,env,headers);
    }
    if(!url.pathname.startsWith('/admin/'))return reply(404,null);
    const denied=await authorize();
    return denied||await admin(request,url,env);
  }catch(error){
    return reply([400,413,415].includes(error)?error:503,null,headers);
  }
}

export function purge(db){
  return db.batch([
    db.prepare(`DELETE FROM reports WHERE submitted<=${cutoff}`),
    db.prepare('DELETE FROM review_sessions WHERE expires<=unixepoch()')
  ]);
}

export default {
  fetch(request,env,ctx){
    return handle(request,env,()=>authorize(request,env,ctx,readJSON));
  },
  async scheduled(event,env){await purge(env.DB);}
};
