// Rebuild the town previews and transparent Canvas crew from the playable
// scenes. Run with node scripts/render-winter.js after npm ci.
import {writeFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
import {northwoodsServer} from '../server.js';

const server=northwoodsServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
server.unref();
const executablePath=process.env.CHROME_PATH||(existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1000,height:560}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/main.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const images=await page.evaluate(async()=>{
    const {createWorld}=await import('./lib/world.js');
    const {loadTextures}=await import('./lib/wilderness.js');
    const {winterScene}=await import('./lib/winter-scenes.js');
    const {outing,arrive,conoverStops}=await import('./lib/winter-lights.js');
    const T=await import('./vendor/three.module.min.js');
    await document.fonts.load('600 84px Barlow');
    const host=document.getElementById('world'),world=await createWorld(host,{offline:true});
    const results={};
    for(const id of ['conover','eagle-river']){
      const tour=outing(id);
      if(!tour.hill){arrive(tour);tour.lit=true;tour.light=1;}
      tour.rows=7;
      world.draw({time:0},false,0,false,true,null,{tour});
      results[id]=host.querySelector('canvas').toDataURL('image/webp',.89);
    }
    for(const stop of conoverStops){
      const landmark={stop,angle:stop.angle,zoom:1};
      if(!world.draw({time:0},false,0,false,true,null,{landmark}))throw Error('WebGL required');
      results[stop.id]=host.querySelector('canvas').toDataURL('image/webp',.91);
    }
    world.dispose();
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(640,442);
    const camera=new T.OrthographicCamera(-2.9,2.9,2,-2,.1,40);
    camera.position.set(-1.37,.58,34);camera.lookAt(-4.08,-.915,22);
    const {scene,crew}=winterScene(true,await loadTextures(true,true),true);
    for(const obj of scene.children)obj.visible=obj===crew||!!obj.isLight;
    renderer.render(scene,camera);
    results.crew=renderer.domElement.toDataURL('image/webp',.94);
    return results;
  });
  if(errors.length)throw Error(errors.join('\n'));
  for(const [id,data] of Object.entries(images)){
    if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP export failed');
    writeFileSync('site/assets/winter-'+id+'.webp',Buffer.from(data.split(',')[1],'base64'));
  }
}finally{await browser.close();server.close();}
