import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {extname} from 'node:path';

const root=fileURLToPath(new URL('site/',import.meta.url));
const types={'.gz':'application/gzip','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};

export function northwoodsServer(services={}){
  const server=createServer(async(req,res)=>{
    const path=req.url.split('?')[0];
    const done=(code=204,body='')=>{res.writeHead(code);res.end(body);};
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(!['GET','HEAD'].includes(req.method))return done(405);
    const file=path==='/'?'/index.html':path;
    if(!/^\/(?:assets\/|lib\/(?:games\/)?|vendor\/)?[a-zA-Z0-9][\w.-]*$/.test(file)||!types[extname(file)])return done(404);
    try{
      let data=await readFile(root+file.slice(1));
      if(file==='/index.html'&&services.feedbackURL){
        data=data.toString().replace('<head>','<head><meta name="northwoods-feedback" content="'+services.feedbackURL+'">');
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
