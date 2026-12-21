// Regenerate the self-hosted field guide / no WebGL illustrations.
import {northwoodsServer} from '../server.js';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
const server=northwoodsServer();
await new Promise(r=>server.listen(0,'127.0.0.1',r));server.unref();
const executablePath=process.env.CHROME_PATH||(existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:920,height:530}});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await page.route('**/main.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const ids=await page.evaluate(async()=>{
    await document.fonts.load('600 84px Barlow');
    const {createWorld}=await import('./lib/world.js');
    const {places,journey}=await import('./lib/journey.js');
    const host=document.getElementById('world'),world=await createWorld(host,{offline:true});
    window.card=(id,season,light,review=false)=>{
      const s=journey(id);
      s.season=season;s.light=light;s.effect=!review;s.time=3;s.age=2;
      if(review&&id==='mart'){s.yaw=-.35;s.z+=12;}
      if(review&&id==='hall'){s.yaw=Math.PI*.77;s.x-=13;}
      if(review)s.heading=s.yaw;
      if(!world.draw(null,false,3,false,true,null,{journey:s}))throw Error('WebGL required');
      return host.querySelector('canvas').toDataURL('image/webp',.84);
    };
    return places.map(p=>p.id);
  });
  const selected=process.argv.slice(2);
  if(selected[0]==='--review'){
    const dir='docs/tourism/conover-views';
    mkdirSync(dir,{recursive:true});
    for(const id of ['mart','hall','hill'])for(const season of [0,2]){
      const card=await page.evaluate(args=>window.card(...args),[id,season,0,true]);
      if(!card.startsWith('data:image/webp;base64,'))throw Error('Invalid image '+id);
      writeFileSync(dir+'/'+id+'-'+(season?'summer':'winter')+'.webp',Buffer.from(card.split(',')[1],'base64'));
    }
  }else for(const id of selected.length?selected:ids){
    if(!ids.includes(id))throw Error('Unknown stop '+id);
    const season=['phelps','boulder-junction','park'].includes(id)?2:['grade','center','three-lakes','minocqua'].includes(id)?3:id==='pioneer'?1:0;
    const light=['hill','eagle-river'].includes(id)?2:['hall','hardware','rhinelander','land-o-lakes'].includes(id)?1:0;
    const card=await page.evaluate(args=>window.card(...args),[id,season,light]);
    if(!card.startsWith('data:image/webp;base64,'))throw Error('Invalid image '+id);
    writeFileSync('site/assets/journey-'+id+'.webp',Buffer.from(card.split(',')[1],'base64'));
    console.log(id);
  }
}finally{await browser.close();server.close();}
