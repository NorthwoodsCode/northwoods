import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {extname} from 'node:path';
import {validCall} from './site/lib/mechanics.js';

const root=fileURLToPath(new URL('site/',import.meta.url));
const types={'.gz':'application/gzip','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};

// Single-process, ephemeral room relay. A static host serves the same site
// without the marker, and the client uses BroadcastChannel instead.
export function northwoodsServer(services={}){
  const rooms=new Map();
  const send=(res,data)=>res.write('data: '+JSON.stringify(data)+'\n\n');
  const server=createServer(async(req,res)=>{
    const path=req.url.split('?')[0];
    const done=(code=204,body='')=>{res.writeHead(code);res.end(body);};
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    const key=/^\/pack\/([a-f0-9]{32})$/.exec(path)?.[1];
    if(key){
      res.setHeader('Cache-Control','no-store');
      if(req.headers['sec-fetch-site']==='cross-site')return done(403);
      const room=rooms.get(key);
      if(req.method==='GET'){
        const group=room||new Set();
        if((!room&&rooms.size>=64)||group.size>=8)return done(429);
        rooms.set(key,group);
        res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
        group.add(res);
        const count=()=>group.forEach(peer=>send(peer,{count:group.size}));
        count();
        const heartbeat=setInterval(()=>res.write(': ping\n\n'),18000);
        res.on('close',()=>{
          clearInterval(heartbeat);group.delete(res);
          if(group.size)count();else rooms.delete(key);
        });
        return;
      }
      if(!room)return done(404);
      if(req.method!=='POST'||req.headers['content-type']!=='application/json')return done(400);
      let body='';
      try{
        for await(const chunk of req){body+=chunk;if(body.length>512)return done(413);}
        const {id,call}=JSON.parse(body);
        if(typeof id!=='string'||!/^\d{1,10}-\d{1,10}$/.test(id)||!validCall(call))return done(400);
        const now=Date.now();
        if(now-(room.last||0)<100)return done(429);
        room.last=now;
        room.forEach(peer=>send(peer,{id,call}));return done();
      }catch{return done(400);}
    }
    if(!['GET','HEAD'].includes(req.method))return done(405);
    const file=path==='/'?'/index.html':path;
    if(!/^\/(?:assets\/|lib\/|vendor\/)?[a-zA-Z0-9][\w.-]*$/.test(file)||!types[extname(file)])return done(404);
    try{
      let data=await readFile(root+file.slice(1));
      if(file==='/index.html'){
        const feedback=services.feedbackURL?'<meta name="northwoods-feedback" content="'+services.feedbackURL+'">':'';
        data=data.toString().replace('<head>','<head><meta name="northwoods-relay" content="1">'+feedback);
      }
      res.setHeader('Content-Type',types[extname(file)]);done(200,data);
    }catch{done(404);}
  });
  return server;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const host=process.env.HOST||'127.0.0.1';
  const port=Number(process.env.PORT||4327);
  northwoodsServer().listen(port,host,()=>console.log('Northwoods  http://'+host+':'+port+'/'));
}
