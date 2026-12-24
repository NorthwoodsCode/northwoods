// A Wrangler sign-in can issue a one-use link via private D1 write access.
// Neither the Cloudflare credential nor the raw link is stored in D1.
const cookie='__Host-northwoods-review';
const lifetime=8*60*60;
const valid=code=>/^[0-9a-f]{64}$/.test(code);
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const hash=async code=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))));
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const sessionCookie=(key,seconds)=>cookie+'='+key+'; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age='+seconds;
const response=(status,key)=>new Response(null,{status,headers:key===undefined?headers:{
  ...headers,'Set-Cookie':sessionCookie(key,key?lifetime:0)
}});

function signInPage(){
  const nonce=hex(crypto.getRandomValues(new Uint8Array(16)));
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Private review · Northwoods</title>
    <style nonce="${nonce}">body{margin:12vh auto;padding:1rem;max-width:34rem;background:#102d32;color:#f4faf9;font:18px/1.6 system-ui}b{color:#ace6dc;letter-spacing:.15em;font-size:14px}code{display:block;background:#082125;color:#ffce8d;padding:1rem;border-radius:10px;font-size:16px;user-select:all}</style>
    <b>NORTHWOODS</b><h1>Private review</h1><p id="info">To open your inbox, run this command in your Northwoods checkout and open the one-time link it prints.</p>
    <code>npm run feedback:review</code>
    <script nonce="${nonce}">
      const code=location.hash.slice(1);
      history.replaceState(null,'',location.pathname);
      const info=document.getElementById('info');
      if(code){
        info.textContent='Checking sign-in…';
        fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})})
          .then(r=>{
            if(r.ok)location.replace('/admin/');
            else info.textContent='This link is invalid or expired. Run the command again for a fresh link.';
          }).catch(()=>{info.textContent='Connection failed. Run the command again for a fresh link.'});
      }
    </script></html>`,{headers:{
      ...headers,'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':`default-src 'none'; frame-ancestors 'none'; connect-src 'self'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; base-uri 'none'`
    }});
}

export async function authorize(request,env,ctx,readJSON){
  const url=new URL(request.url);
  if(!env.OWNER_EMAIL||url.protocol!=='https:')return response(403);
  if(request.method==='GET'&&url.pathname==='/admin/login')return signInPage();
  const key=request.headers.get('Cookie')?.split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1);
  if(request.method==='POST'){
    if(request.headers.get('Origin')!==url.origin)return response(403);
    if(url.pathname==='/admin/logout'){
      if(valid(key))await env.DB.prepare('DELETE FROM review_sessions WHERE digest=?').bind(await hash(key)).run();
      return response(204,'');
    }
    if(url.pathname!=='/admin/login')return response(405);
    const limit=await env.LIMIT.limit({key:'login:'+request.headers.get('CF-Connecting-IP')});
    if(!limit.success)return response(429);
    const {code}=await readJSON(request,256)??{};
    if(typeof code!=='string'||!valid(code))return response(403);
    const link=await env.DB.prepare(`DELETE FROM review_sessions
      WHERE digest=? AND kind='link' AND owner=? AND expires>unixepoch() RETURNING owner`)
      .bind(await hash(code),await hash(env.OWNER_EMAIL)).first();
    if(!link)return response(403);
    const token=hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare(`INSERT INTO review_sessions (digest,owner,kind,expires)
      VALUES (?,?,'session',unixepoch()+?)`).bind(await hash(token),link.owner,lifetime).run();
    return response(204,token);
  }
  if(ctx.access&&(await ctx.access.getIdentity())?.email===env.OWNER_EMAIL)return;
  if(valid(key)&&await env.DB.prepare(`SELECT 1 FROM review_sessions
    WHERE digest=? AND kind='session' AND owner=? AND expires>unixepoch()`)
    .bind(await hash(key),await hash(env.OWNER_EMAIL)).first())return;
  if(url.pathname==='/admin/'&&request.method==='GET')return signInPage();
  return response(403);
}
