import {randomBytes} from 'node:crypto';
import {mkdir,readFile,readdir} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {Miniflare,Log,LogLevel} from 'miniflare';
import {northwoodsServer} from '../server.js';

const root=fileURLToPath(new URL('../',import.meta.url));
export async function preview(gameOrigin,{port=0,persist=false,productionEntry=false}={}){
  const password=randomBytes(18).toString('base64url');
  const scripts=['feedback/worker.js','feedback/owner.js','site/lib/feedback-data.js','site/lib/quality.js'];
  if(!productionEntry)scripts.unshift('feedback/preview.js');
  const mf=new Miniflare({
    host:'127.0.0.1',port,cf:false,log:new Log(LogLevel.ERROR),compatibilityDate:'2026-04-01',
    modulesRoot:root,modules:[
      ...scripts.map(path=>({type:'ESModule',path:root+path})),
      ...['dashboard.html','dashboard.css','dashboard.client.js'].map(file=>({type:'Text',path:root+'feedback/'+file}))
    ],
    d1Databases:['DB'],d1Persist:persist,ratelimits:{LIMIT:{simple:{limit:12,period:60}}},
    bindings:{GAME_ORIGIN:gameOrigin,REVIEW_KEY:password,OWNER_EMAIL:'test@example.invalid'}
  });
  try{
    const db=await mf.getD1Database('DB');
    const migrations=new URL('migrations/',import.meta.url);
    for(const name of (await readdir(migrations)).filter(file=>file.endsWith('.sql')).sort()){
      const schema=await readFile(new URL(name,migrations),'utf8');
      await db.exec(schema.trim().replace(/\s+/g,' ').replaceAll('; ',';\n'));
    }
    const worker=await mf.getWorker();
    const cleanup=()=>worker.scheduled();
    await cleanup();
    const timer=setInterval(()=>cleanup().catch(()=>console.error('Feedback cleanup failed')),86400000);
    timer.unref();
    return {url:(await mf.ready).origin,db,password,cleanup,dispatch:(...args)=>mf.dispatchFetch(...args),
      close:()=>{clearInterval(timer);return mf.dispose();}};
  }catch(error){await mf.dispose();throw error;}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const host='127.0.0.1',port=Number(process.env.PORT||4327);
  const game='http://'+host+':'+port;
  const persist=root+'.feedback-data';
  await mkdir(persist,{recursive:true,mode:0o700});
  const service=await preview(game,{port:Number(process.env.FEEDBACK_PORT||8787),persist});
  const server=northwoodsServer({feedbackURL:service.url+'/api/feedback'});
  server.on('error',async error=>{await service.close();throw error;});
  server.listen(port,host,()=>{
    console.log('Northwoods   '+game+'/');
    console.log('Review       '+service.url+'/admin/');
    console.log('Local user   owner');
    console.log('Password     '+service.password+'  (changes on restart)');
  });
  for(const signal of ['SIGTERM','SIGINT'])process.once(signal,async()=>{
    server.close();
    server.closeAllConnections();
    await service.close();
  });
}
