// Bake tileable data textures. No art input or browser canvas is needed.
// All channels are numerical values and must be sampled without sRGB decoding.
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
let state=5413;
const rand=()=>((state=state*16807%2147483647)/2147483647);
function tile(size){
  const data=new Uint8ClampedArray(size*size*3);
  const index=(x,y)=>((x&(size-1))+(y&(size-1))*size);
  function dab(channel,x,y,r,weight){
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
      const a=Math.max(0,1-Math.hypot(i-x,j-y)/r);
      const n=index(i,j)*3+channel;
      data[n]=Math.max(data[n],weight*a);
    }
  }
  function line(channel,x,y,dx,dy,r,w){
    const count=Math.ceil(Math.hypot(dx,dy)*1.45);
    for(let i=0;i<count;i++)dab(channel,x+dx*i/count,y+dy*i/count,r,w);
  }
  function save(name){
    const dir=mkdtempSync(tmpdir()+'/surface-'),path=dir+'/bake.rgb';
    writeFileSync(path,data);
    try{execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24',
      '-video_size',size+'x'+size,'-i',path,'-frames:v','1','-c:v','libwebp','-lossless','1',
      '-compression_level','3','site/assets/'+name+'.webp'],{timeout:20000});}
    finally{unlinkSync(path);rmdirSync(dir);}
    console.log('Baked',name);
  }
  return {data,dab,line,index,save};
}
function machining(n){
  const {data,index,line,dab,save}=tile(n);
  // Abrasion in the rolling direction with a few cross-grain scratches.
  for(let i=0;i<1500;i++){
    const a=i<1250?(rand()-.5)*.043:rand()*Math.PI;
    const length=2+rand()**4*125;
    line(2,rand()*n,rand()*n,Math.cos(a)*length,Math.sin(a)*length,
      .62+rand()**3*1.31,55+rand()**2*200);
  }
  for(let i=0;i<7300;i++)dab(2,rand()*n,rand()*n,.71+rand()**6*2.6,rand()*176);
  const heights=new Float32Array(n*n);
  for(let i=0;i<n*n;i++)heights[i]=rand()*5-data[3*i+2]*.31;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=index(x,y)*3;
    data[i]=128+heights[index(x-1,y)]-heights[index(x+1,y)];
    data[i+1]=128+heights[index(x,y-1)]-heights[index(x,y+1)];
    data[i+2]=Math.min(255,36+rand()*26+data[i+2]);
  }
  save('machining');
}

function inclusions(n){
  const {line,dab,save}=tile(n);
  function vein(x,y,a,length,width,depth){
    const bias=a;
    while(length>0){
      const step=Math.min(length,5+rand()*21);
      a+=(bias-a)*.26+(rand()-.5)*.79;
      const dx=step*Math.sin(a),dy=step*Math.cos(a);
      const r=width*(.75+rand()*.38);
      line(0,x,y,dx,dy,r,(depth?270:175)*(.65+rand()*.35));
      line(0,x,y,dx,dy,r*3.6,46*width);
      x+=dx;y+=dy;length-=step;
      if(depth&&rand()<.21)vein(x,y,a+Math.sign(rand()-.5)*(.32+rand()),length*.39,width*.61,depth-1);
    }
  }
  for(let k=0;k<18;k++)vein(rand()*n,rand()*n,rand()*Math.PI*2,100+rand()*592,.88+rand()*.74,2);
  // Nested, slightly displaced bubble trains at two optical depths.
  for(let k=0;k<450;k++){
    const x=rand()*n,y=rand()*n,r=.95+rand()**5*6.3;
    for(let j=0;j<15;j++){
      const u=x+rand()**2*51,v=y+rand()**2*26,b=r*(.32+rand()*.76);
      dab(1,u,v,b*1.4,157);dab(1,u-.21*b,v-.32*b,b*.71,244);
      dab(2,u+rand()*3,v+rand()*3,b*.81,rand()*211);
    }
  }
  for(let j=0;j<19500;j++)dab(2,rand()*n,rand()*n,.73+rand()**5*2.7,74+rand()*163);
  save('inclusions');
}
machining(512);
inclusions(1024);
