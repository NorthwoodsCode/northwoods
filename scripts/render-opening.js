// Render at a fixed clock, independently of playback speed on the recording
// machine. The output lives in art/ and is never loaded by the game.
import {existsSync,mkdtempSync,renameSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import {northwoodsServer} from '../server.js';
import {openingLength,openingRate} from '../site/lib/motion.js';

const fps=24,frames=Math.ceil(fps*openingLength/openingRate);
const resume=process.argv[2];
const dir=resume||mkdtempSync(join(tmpdir(),'timber-'));
if(resume&&!existsSync(join(dir,'audio.pcm')))throw Error('Expected the temporary folder of a previous render');
const executablePath=process.env.CHROME_PATH||(existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
console.log('Rendering frames in',dir);
const server=northwoodsServer();server.unref();
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/main.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const pcm=await page.evaluate(async({fps,frames,openingRate})=>{
    const {createWorld}=await import('./lib/world.js');
    const {createAir}=await import('./lib/atmosphere.js');
    const {seedStream}=await import('./lib/moonlight.js');
    const {startRun}=await import('./lib/mechanics.js');
    const {soundscape}=await import('./lib/sound.js');
    const w=innerWidth,h=innerHeight,host=document.getElementById('world');
    // A restarted browser should keep the same foreground snow trajectories.
    const air=document.getElementById('air'),atmosphere=createAir(air,seedStream(2049)),run=startRun();
    run.wind=.52;
    const world=await createWorld(host,{offline:true});
    if(host.dataset.renderer!=='webgl')throw Error('Video export needs WebGL 2');
    const flat=document.createElement('canvas');flat.width=w;flat.height=h;
    const ctx=flat.getContext('2d');
    const vignette=ctx.createRadialGradient(w/2,h*.46,h*.25,w/2,h*.46,w*.61);
    vignette.addColorStop(0,'#02081200');vignette.addColorStop(1,'#020812b6');
    window.renderFrame=(frame,poseOnly)=>{
      const t=frame*openingRate/fps;
      world.draw(run,false,t,false,false,t,{poseOnly});
      if(poseOnly)return;
      atmosphere.frame(frame*1000/fps,'film',0,false,false,run.wind);world.effects(air,t);
      host.querySelectorAll('canvas').forEach(layer=>ctx.drawImage(layer,0,0,w,h));
      ctx.drawImage(air,0,0,w,h);
      ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='rgba(2,7,12,'+Math.max(0,1-Math.min(frame/6,(frames-1-frame)/10))+')';
      ctx.fillRect(0,0,w,h);
      return flat.toDataURL('image/jpeg',.96).split(',')[1];
    };
    const context=new OfflineAudioContext(2,Math.ceil(48000*frames/fps),48000);
    const offline={context,time:0},sound=soundscape(offline);sound.enable();sound.pulse();
    for(let n=1;n<=frames;n++){
      offline.time=n/fps;sound.awaken((n-1)*openingRate/fps,n*openingRate/fps);
    }
    const track=await context.startRendering();
    const l=track.getChannelData(0),r=track.getChannelData(1);
    const samples=new Int16Array(track.length*2);
    for(let i=0;i<track.length;i++){
      samples[i*2]=Math.tanh(l[i]*2.25)*32767;samples[i*2+1]=Math.tanh(r[i]*2.25)*32767;
    }
    const bytes=new Uint8Array(samples.buffer);let result='';
    for(let n=0;n<bytes.length;n+=24576)result+=btoa(String.fromCharCode(...bytes.subarray(n,n+24576)));
    return result;
  },{fps,frames,openingRate});
  if(!resume)writeFileSync(join(dir,'audio.pcm'),Buffer.from(pcm,'base64'));
  for(let i=0;i<frames;i++){
    // Replay just the poses for saved frames. Snow shaken off the coat
    // needs the position of the head at the instant of detachment.
    const file=join(dir,i+'.jpg'),saved=!!resume&&existsSync(file);
    const data=await page.evaluate(([n,skip])=>window.renderFrame(n,skip),[i,saved]);
    if(errors.length)throw Error(errors.join('\n'));
    if(saved)continue;
    writeFileSync(file+'.part',Buffer.from(data,'base64'));
    renameSync(file+'.part',file);
    if(i%fps===0)console.log(i,'/',frames);
  }
}finally{await browser.close();server.close();}
const result=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',join(dir,'%d.jpg'),
  '-f','s16le','-ar','48000','-ac','2','-i',join(dir,'audio.pcm'),'-c:v','libx264','-crf','16',
  '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-af','afade=t=out:st='+(frames/fps-.4)+':d=0.4',
  '-movflags','+faststart','art/awakening.mp4'],{stdio:'inherit'});
if(result.error||result.status!==0)throw result.error||Error('Video encoding failed');
console.log('Saved art/awakening.mp4');
