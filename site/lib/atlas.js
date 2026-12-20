import {stops,closed,calling} from './district.js';
import {musky,poles,stranded} from './town-sites.js';
import {visibleAnimal} from './sightings.js';
import {barns} from './habitats.js';
import {patches,available} from './outfit.js';
import {blocks,city,ground,lake,mountain,places,radius,runDistance,shoreDistance,distance} from './region.js';
import {weakIce} from './travel.js';
import {destination} from './roam.js';
import {highways,marker,mountainBay} from './roads.js';
import {northRoute,bridges,deckHalf,pathX,liftLine,cabins,lakeHuts} from './waystations.js';
import {towns,northEdge,tracks,gates,cracks} from './lakeland.js';
import {finished} from './expeditions.js';

const gold='#ffc175',mint='#8ce6e1',chalk='#f0faff';
// North is always up. Cache the terrain once and crop a moving window for
// the compass and the overlapping Wausau and northern chart views.
export function mapLayer(){
  const base=document.createElement('canvas');
  base.width=radius;base.height=(radius-northEdge)/2;
  const c=base.getContext('2d'),image=c.createImageData(base.width,base.height);
  let k=0;
  for(let z=northEdge;z<radius;z+=2)for(let x=-radius;x<radius;x+=2){
    const edge=shoreDistance(x,z),h=ground(x,z,edge);
    if(edge<=0){
      const light=14*Math.exp(edge/12);
      image.data.set([26,84+light,114+light,255],k);
    }else{
      const light=Math.floor(h/6)*3+Math.min(20,4*(h-ground(x+3,z+3)))+
        (runDistance(x,z)<0?21:0)+(h%8<.41?9:0);
      image.data.set([11+light,40+light,52+light,255],k);
    }
    k+=4;
  }
  c.putImageData(image,0,0);
  c.translate(radius/2,-northEdge/2);c.scale(.5,.5);
  function line(points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(const p of points)c.lineTo(p.x,p.z);
    c.stroke();
  }
  for(const side of [-1,1]){
    const bank=[];
    for(let z=-405;z<=-299;z+=3)bank.push({x:pathX(z,side),z});
    line(bank,'#92c4b3',3);
  }
  line(liftLine,'#f3dab8',3);
  line([musky,...poles,stranded],'#ad9266',2.6);
  line(highways.west,'#f4ab68',6);
  line([highways.east[0],highways.east.at(-1)],'#f4ab68',6);
  line([mountainBay.start,mountainBay.end].map(x=>({x,z:mountainBay.z})),mint,3);
  line(northRoute,'#c0affc',5);
  for(const path of tracks)line(path.map(([x,z])=>({x,z})),'#d5a56f',3);
  line(gates,'#8ce6e1',3);
  c.fillStyle=chalk;
  for(const p of bridges)c.fillRect(p.x-deckHalf,p.z-3,deckHalf*2,6);
  c.fillStyle='#d7ac79';
  for(const p of cabins)c.fillRect(p.x-5,p.z-5,10,10);
  for(const p of [...lakeHuts,...barns])c.fillRect(p.x-p.w,p.z-p.d,p.w*2,p.d*2);
  for(const b of blocks)c.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2);
  c.fillStyle='#b5efff16';
  for(let i=-radius;i<radius;i+=100)c.fillRect(i,northEdge,2,radius-northEdge);
  for(let i=northEdge;i<radius;i+=100)c.fillRect(-radius,i,radius*2,2);
  return base;
}

export function drawMap(canvas,s,base,full=false,north=false){
  const ctx=canvas.getContext('2d'),w=canvas.width;
  const scale=full?w/(north?720:radius*2):1.25;
  const centerX=full?0:s.x,centerZ=full?(north?-660:0):s.z;
  const x=p=>(p.x-centerX)*scale,z=p=>(p.z-centerZ)*scale;
  ctx.save();ctx.clearRect(0,0,w,w);ctx.translate(w/2,w/2);
  ctx.drawImage(base,(-radius-centerX)*scale,(northEdge-centerZ)*scale,radius*2*scale,(radius-northEdge)*scale);
  function mark(p,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),r,0,2*Math.PI);ctx.fill();
  }
  const target=destination(s);
  if(full){
    ctx.font='bold 24px Manrope, sans-serif';ctx.textAlign='center';
    ctx.fillStyle=chalk;ctx.shadowColor='#02141d';ctx.shadowBlur=6;
    if(!north){
      for(const p of [mountain,lake,city])ctx.fillText(p.name,x(p),z(p)+(p===city?80:-28));
      ctx.fillStyle='#ffd6a2';
      ctx.fillText('45×90',x(marker)+58,z(marker)+22);
      ctx.fillText('WIS 29',-68,-363);
      ctx.fillText('Hatley',380,-354);
      ctx.fillStyle='#d1c4ff';ctx.fillText('US 51 ↑',192,-443);
    }else{
      ctx.font='bold 32px Manrope, sans-serif';
      for(const p of towns){
        ctx.textAlign=p.x<0?'center':'right';ctx.fillStyle=finished(s,p.id)?mint:chalk;
        ctx.fillText(p.name,x(p)-(p.x<0?0:21),z(p)+(p.x<0?-28:9));
      }
      ctx.textAlign='center';ctx.font='bold 24px Manrope, sans-serif';
      ctx.fillStyle='#ddd3ff';ctx.fillText('Minocqua',-62,294);
      ctx.fillStyle=chalk;ctx.fillText('Wausau ↓',352,413);
    }
    ctx.fillText('N ↑',w/2-52,-w/2+52);
    ctx.fillText('100 m',-w/2+84,w/2-48);
    ctx.fillRect(-w/2+34,w/2-32,100*scale,3);
    ctx.shadowBlur=0;
    if(target){
      ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.setLineDash([7,8]);
      ctx.beginPath();ctx.moveTo(x(s),z(s));ctx.lineTo(x(target),z(target));ctx.stroke();ctx.setLineDash([]);
    }
  }
  if(s.outfit?.camp)mark(s.outfit.camp,full?8:5,'#74ead5');
  if(s.events?.signal)mark(s.events.signal,full?9:5,'#ff873e');
  if(s.vision&&s.outfit)for(const p of patches){
    if(available(s,p)&&(full||distance(s,p)<65))mark(p,full?4:3,['#78e1b7','#ff8682','#edb178'][p.material]);
  }
  if(s.vision&&!full)for(const p of s.animals){
    if(p.focus&&distance(s,p)<42&&visibleAnimal(s,p))mark(p,3,s.book.photos.includes(p.species)?mint:chalk);
  }
  if(s.vision||full){
    if(!s.relay.lake)for(const p of weakIce)mark(p,16*scale,'#fda85c50');
    for(const p of cracks)mark(p,16*scale,'#fda85c50');
  }
  if(s.vision||full)for(const p of s.deer){
    if(!p.buck||!full&&distance(p,s)>76)continue;
    ctx.fillStyle=s.sightings.has(p.id)?'#8ce6e1':'#ffce8a';
    const r=full?7:5;
    ctx.beginPath();ctx.moveTo(x(p),z(p)-r);ctx.lineTo(x(p)+r,z(p));
    ctx.lineTo(x(p),z(p)+r);ctx.lineTo(x(p)-r,z(p));ctx.fill();
  }
  for(const path of Object.values(highways))for(const p of path)
    mark(p,full?5:4,p===marker&&s.medallion===2?mint:'#ffc175');
  for(const [i,p] of northRoute.entries())mark(p,full?7:5,i<s.book.stamps?mint:'#c0affc');
  for(const p of towns)mark(p,full?11:6,finished(s,p.id)?mint:gold);
  for(const [i,p] of gates.entries())mark(p,5,i<s.trips.iceRun?mint:chalk);
  for(const p of places)mark(p,full?7:4,s.found.has(p.name)?mint:'#c1dce7');
  if(s.targets[1].broken||s.vision)for(const t of s.targets)if(!t.broken)mark(t,full?5:3,'#54e5ff');
  if(!full||calling(s))for(const p of stops)if(distance(s,p)<86||p===musky&&calling(s))
    mark(p,4,closed(s,p)?'#ae9b85':mint);
  if(calling(s))for(const p of poles)mark(p,3,p.number<s.lastCall.step?mint:chalk);
  if(target){
    const reach=full?1:Math.min(1,95/(scale*distance(s,target)));
    const ring=full?15:9;
    ctx.strokeStyle=gold;ctx.lineWidth=full?4:2;
    ctx.beginPath();ctx.arc(x(target)*reach,z(target)*reach,ring,0,2*Math.PI);ctx.stroke();
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(x(target)*reach,z(target)*reach,ring*.46,0,2*Math.PI);ctx.fill();
  }
  if(s.mission&&(!s.boss&&(full||s.vision||distance(s,s.mission)<(s.pack.kit&8?70:35)))){
    mark(s.mission,full?10:6,s.mission.enemy?'#ff7050':'#e6bcf6');
  }
  if(s.stage>=2)mark(s.companion,full?7:5,mint);
  ctx.save();ctx.translate(x(s),z(s));ctx.rotate(s.yaw);
  if(full)ctx.scale(1.8,1.8);
  ctx.fillStyle='#b9faff55';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,30,-2.16,-.98);ctx.fill();
  ctx.rotate(s.heading-s.yaw);ctx.strokeStyle='#051925';ctx.lineWidth=2;
  ctx.fillStyle=chalk;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,7);ctx.lineTo(0,5);
  ctx.lineTo(-7,7);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
  if(!full){
    ctx.fillStyle=chalk;ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.fillText('N',0,-86);
  }
  ctx.restore();
}
