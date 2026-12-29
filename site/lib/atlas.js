import {metroDetail} from './metro-map.js';
import {detourGoal} from './detours.js';
import {paintCSS} from './garage.js';
import {pool} from './outing-sites.js';
import {westonLots,westonTour,streets,westSpruces} from './weston.js';
import {storefronts} from './junction.js';
import {fishingSpots} from './ice-fishing.js';
import {cityStreets,downtownRoute,squareHalf} from './downtown.js';
import {services} from './town-life.js';
import {stops,closed,calling} from './district.js';
import {musky,poles,stranded} from './town-sites.js';
import {visibleAnimal} from './sightings.js';
import {barns} from './habitats.js';
import {patches,available} from './outfit.js';
import {blocks,city,ground,lake,mountain,places,radius,runDistance,shoreDistance,distance} from './region.js';
import {thinZones,thinRadius} from './travel.js';
import {updateRange} from './minimap.js';
import {miniDetails} from './minimap-art.js';
import {gpsGuide,mapCenter} from './gps.js';
import {metroStops} from './metro-plan.js';
import {eastStops} from './east-plan.js';
import {northRoads,roadTowns} from './north-roads.js';
import {sledTrails} from './sled-trails.js';
import {vehicles} from './free-ride.js';
import {floats} from './fleet.js';
import {destination} from './roam.js';
import {campCenter,highways,marker,mountainBay,roadLine,marathon,weston,hatley,roadBridge} from './roads.js';
import {northRoute,bridges,deckHalf,pathX,liftLine,cabins,lakeHuts} from './waystations.js';
import {towns,watersmeet,northEdge,tracks,gates,cracks} from './lakeland.js';
import {finished} from './expeditions.js';
import {communities,project} from './geography.js';

const gold='#ffc175',mint='#8ce6e1',chalk='#f0faff',groomed='#41e9df';

// A separate geographic reference keeps real town positions distinct from
// quest sites, the player's location and the game's metre scale.
export function drawTowns(canvas){
  const ctx=canvas.getContext('2d'),origin={x:480,z:500,lat:45.525,lon:-89.5},scale=610;
  const pin=p=>project(p,origin,scale);
  ctx.save();ctx.scale(canvas.width/1000,canvas.height/1000);
  ctx.fillStyle='#0e303c';ctx.fillRect(0,0,1000,1000);
  ctx.fillStyle='#17434a';ctx.fillRect(0,0,1000,pin({lat:45,lon:-90}).z);
  ctx.fillStyle='#a7c6c9';ctx.font='bold 24px Manrope, sans-serif';
  ctx.strokeStyle='#bcded738';ctx.lineWidth=2;ctx.beginPath();
  for(const lat of [45,45.5,46]){
    const {z}=pin({lat,lon:-90});
    ctx.moveTo(0,z);ctx.lineTo(1000,z);ctx.fillText(lat+'° N',20,z-10);
  }
  for(const lon of [-90,-89.5,-89]){
    const {x}=pin({lat:45,lon});
    ctx.moveTo(x,0);ctx.lineTo(x,1000);
  }
  ctx.stroke();
  ctx.fillStyle=mint;ctx.font='bold 32px Manrope, sans-serif';
  ctx.fillText('N ↑',28,52);
  ctx.fillText('20 mi',84,665);
  ctx.fillRect(84,687,20*scale/69.1,5);
  ctx.font='bold 24px Manrope, sans-serif';ctx.fillText('USGS GNIS',84,728);
  // Offset only the labels for nearby towns, never the pins.
  const offsets={wausau:-60,weston:36,conover:19,'st-germain':-31,minocqua:28,
    antigo:-20,aniwa:-8,birnamwood:14,wittenberg:18,hatley:76};
  ctx.font='bold 36px Manrope, sans-serif';ctx.textBaseline='middle';
  for(const [id,p] of Object.entries(communities)){
    const {x,z}=pin(p),dy=offsets[id]??0;
    const side=['wausau','wittenberg','aniwa','antigo','birnamwood','land-o-lakes','phelps','eagle-river','three-lakes','rhinelander','merrill'].includes(id)?1:-1;
    const labelX=x+side*(dy?42:22);
    ctx.textAlign=side===1?'left':'right';
    ctx.strokeStyle='#a9d7d6';ctx.lineWidth=3;
    if(dy){
      ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(labelX-side*7,z+dy);ctx.stroke();
    }
    ctx.fillStyle=id==='wausau'?mint:gold;
    ctx.beginPath();ctx.arc(x,z,10,0,2*Math.PI);ctx.fill();
    ctx.fillStyle=id==='wausau'?mint:chalk;
    ctx.strokeStyle='#10343f';ctx.lineWidth=6;
    ctx.strokeText(p.name,labelX,z+dy);ctx.fillText(p.name,labelX,z+dy);
  }
  ctx.restore();
  canvas.setAttribute('aria-label','Wisconsin town locations, north up. Weston, Hatley and Wittenberg are southeast of Wausau. Antigo is north of Wittenberg. Source: USGS GNIS.');
}
// Cache the terrain north up and crop a moving window for
// the compass and the overlapping Wausau and northern chart views.
export function mapLayer(season=0){
  const land=[[11,40,52],[41,73,49],[15,63,48],[83,52,37]][season];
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
      image.data.set([land[0]+light,land[1]+light,land[2]+light,255],k);
    }
    k+=4;
  }
  c.putImageData(image,0,0);
  const chart=document.createElement('canvas');
  chart.width=base.width;chart.height=base.height;
  const ctx=chart.getContext('2d');
  ctx.drawImage(base,0,0);
  ctx.translate(radius/2,-northEdge/2);ctx.scale(.5,.5);
  streetsAndTrails(ctx);
  return {terrain:base,chart};
}

// Redraw the street geometry at the live zoom so individual houses, sharp
// bends and narrow trails stay legible on the larger map.
function streetsAndTrails(c){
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
  for(const p of cityStreets){
    c.fillStyle='#87979b';c.fillRect(p.x-p.w-4,p.z-p.d-4,2*p.w+8,2*p.d+8);
  }
  c.fillStyle='#548e79';c.fillRect(city.x-squareHalf,city.z-squareHalf,2*squareHalf,2*squareHalf);
  c.fillStyle='#93acbb';
  for(const p of streets)c.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d);
  c.fillStyle='#377762';
  for(const p of westSpruces){
    c.beginPath();c.arc(p.x,p.z,1.6,0,2*Math.PI);c.fill();
  }
  c.fillStyle='#d7ac79';
  for(const p of westonLots)c.fillRect(p.x-p.w,p.z-p.d,2*p.w,2*p.d);
  for(const p of storefronts)c.fillRect(p.x-p.w,p.z-p.d,2*p.w,2*p.d);
  line(roadLine,'#f4ab68',6);
  line([mountainBay.start,mountainBay.end].map(x=>({x,z:mountainBay.z})),mint,3);
  line(northRoute,'#c0affc',5);
  for(const path of tracks)line(path.map(([x,z])=>({x,z})),'#d5a56f',3);
  c.lineJoin=c.lineCap='round';
  for(const trail of sledTrails){
    line(trail.points,'#103d46',5.8);
    line(trail.points,groomed,3.6);
  }
  for(const road of northRoads){
    line(road.points,'#0e2839',9);
    line(road.points,'#f4ab68',6);
  }
  line(gates,'#8ce6e1',3);
  c.fillStyle=chalk;
  for(const p of bridges){
    c.fillStyle='#213b48';c.fillRect(p.x-deckHalf,p.z-4,deckHalf*2,8);
    c.fillStyle=chalk;c.fillRect(p.x-deckHalf,p.z-3,deckHalf*2,6);
    c.fillStyle='#6e8894';c.fillRect(p.x-deckHalf,p.z-2,deckHalf*2,4);
  }
  c.fillStyle='#d7ac79';
  for(const p of cabins)c.fillRect(p.x-5,p.z-5,10,10);
  for(const p of [...lakeHuts,...barns])c.fillRect(p.x-p.w,p.z-p.d,p.w*2,p.d*2);
  for(const b of blocks){
    c.fillStyle=b.lot==='clinic'?'#4cc799':b.high||b.lot==='grand'?'#ff914a':'#d7ac79';
    c.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2);
  }
  c.fillStyle='#b5efff16';
  for(let i=-radius;i<radius;i+=100)c.fillRect(i,northEdge,2,radius-northEdge);
  for(let i=northEdge;i<radius;i+=100)c.fillRect(-radius,i,radius*2,2);
}

function remainingStops(s,target){
  if(target?.outing==='weston')return westonTour.slice(target.index+1);
  if(target?.tour!=null){
    const tour=downtownRoute(s);
    return tour.slice(tour.indexOf(target)+1);
  }
  if(target?.branch){
    const road=highways[target.branch];
    return target.back?road.slice(0,target.index).reverse():road.slice(target.index+1);
  }
  return [];
}

export function drawMap(canvas,s,base,full=false,north=false,view={}){
  const ctx=canvas.getContext('2d'),w=view.expanded?Math.max(194,canvas.clientWidth):canvas.width;
  const target=s.sled&&!s.waypoint&&!s.book.track?null:destination(s);
  const guide=gpsGuide(s,target);
  if(!full)updateRange(s,target,guide,view);
  const scale=full?w/(north?720:radius*2):w/(2*view.range);
  const angle=!full&&view.headingUp?s.heading:0;
  const {x:centerX,z:centerZ}=full?mapCenter(s,north):s;
  const x=p=>(p.x-centerX)*scale,z=p=>(p.z-centerZ)*scale;
  ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.scale(canvas.width/w,canvas.height/w);ctx.translate(w/2,w/2);ctx.rotate(-angle);
  ctx.save();
  ctx.scale(scale,scale);ctx.translate(-centerX,-centerZ);
  const range=full?(north?360:radius):view.range;
  ctx.fillStyle='#10313a';ctx.fillRect(centerX-range*1.5,centerZ-range*1.5,range*3,range*3);
  ctx.drawImage(view.expanded?base.terrain:base.chart,-radius,northEdge,radius*2,radius-northEdge);
  if(view.expanded)streetsAndTrails(ctx);
  metroDetail(ctx,centerX,centerZ,range*1.5);
  ctx.restore();
  function mark(p,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),r,0,2*Math.PI);ctx.fill();
  }
  if(s.outings){
    ctx.fillStyle='#44a5be';ctx.beginPath();
    ctx.ellipse(x(pool),z(pool),4.8*scale,(1.5+s.outings.logs*.85)*scale,0,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#bc8854';ctx.fillRect(x(pool)-s.outings.logs*scale,z(pool)+3.4*scale,2*s.outings.logs*scale,1.5*scale);
  }
  // Keep danger visible while driving, including without Vision.
  const water=floats(s.sled);
  if(full||!s.sled?.flight&&!water){
    ctx.save();ctx.strokeStyle='#ff9051';ctx.lineWidth=full?2:1.5;
    for(const p of s.relay.lake?cracks:thinZones){
      mark(p,thinRadius*scale,'#ff78397d');ctx.stroke();
    }
    ctx.restore();
  }
  if(guide){
    const {points,preview}=guide;
    const end=points.at(-1)??s;
    ctx.save();ctx.lineJoin=ctx.lineCap='round';
    if(preview.length){
      ctx.beginPath();ctx.moveTo(x(end),z(end));
      for(const p of preview)ctx.lineTo(x(p),z(p));
      ctx.setLineDash([6,7]);ctx.strokeStyle='#041826';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle=water?'#8ee5ff':gold;ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([]);
    }
    ctx.beginPath();ctx.moveTo(x(s),z(s));
    for(const p of points)ctx.lineTo(x(p),z(p));
    ctx.strokeStyle='#041826';ctx.lineWidth=view.expanded?8:11;ctx.stroke();
    ctx.strokeStyle=water?'#8ee5ff':gold;ctx.lineWidth=view.expanded?4.5:6;ctx.stroke();
    if(guide.partial){
      const stop=preview.at(-1)??end;
      mark(stop,8,'#041826');mark(stop,5,'#ff9669');
    }
    ctx.restore();
  }
  if(full){
    ctx.font='bold 24px Manrope, sans-serif';ctx.textAlign='center';
    ctx.fillStyle=chalk;ctx.shadowColor='#02141d';ctx.shadowBlur=6;
    if(!north){
      if(centerX||centerZ)for(const p of [...metroStops,...eastStops]){
        ctx.fillStyle=gold;mark(p,5,gold);
        if(p.east){
          const south=p.name==='Langlade County Museum'||p.name==='Walls of Wittenberg';
          const title=south?p.name==='Walls of Wittenberg'?'Art Park':'Museum':p.name;
          const y=z(p)+(south?42:-33);
          ctx.lineWidth=6;ctx.strokeStyle='#071e2a';
          ctx.strokeText(title,x(p),y);ctx.fillText(title,x(p),y);
        }else ctx.fillText(p.name,x(p),z(p)-12);
      }
      for(const p of [mountain,lake])ctx.fillText(p.name,x(p),z(p)-28);
      ctx.font='bold 33px Manrope, sans-serif';
      ctx.lineWidth=6;ctx.strokeStyle='#0b2635';
      ctx.strokeText('Wausau',x(city),z(city)+39);
      ctx.fillText('Wausau',x(city),z(city)+39);
      ctx.fillStyle='#ffd6a2';
      for(const p of [marathon,weston,hatley]){
        const labelX=Math.min(x(p)+(p===weston?32:0),w/2-ctx.measureText(p.name).width/2-10);
        ctx.strokeText(p===weston?'Grand Ave ↘':p.name,labelX,z(p)+45);
        ctx.fillText(p===weston?'Grand Ave ↘':p.name,labelX,z(p)+45);
      }
      ctx.font='bold 24px Manrope, sans-serif';
      ctx.textAlign='right';ctx.fillStyle='#ffbf78';
      ctx.fillText('Deer camp',x(campCenter)-15,z(campCenter)-8);
      ctx.textAlign='center';ctx.fillStyle='#ffd6a2';
      ctx.fillText('45×90',x(marker)+58,z(marker)+22);
      ctx.fillText('WIS 29',x(roadBridge)-56,z(roadBridge)-20);
      ctx.fillStyle='#d1c4ff';ctx.fillText('US 51 ↑',x(northRoute[0])+48,z(northRoute[0])-48);
    }else{
      ctx.font='bold 26px Manrope, sans-serif';
      ctx.fillStyle='#ffc779';ctx.textAlign='right';
      ctx.fillText(watersmeet.name,x(watersmeet)-16,z(watersmeet)-8);
      ctx.font='bold 32px Manrope, sans-serif';
      for(const p of towns){
        ctx.textAlign='right';ctx.fillStyle=finished(s,p.id)?mint:chalk;
        ctx.fillText(p.name,x(p)-21,z(p)+9);
      }
      ctx.textAlign='center';ctx.font='bold 24px Manrope, sans-serif';
      const stamp=northRoute.at(-1);
      ctx.fillStyle='#ddd3ff';ctx.fillText(stamp.name+' stamp',x(stamp)-123,z(stamp)+9);
      ctx.fillStyle=chalk;ctx.fillText('Wausau ↓',352,413);
    }
    ctx.fillText('N ↑',w/2-52,-w/2+52);
    ctx.fillText('100 m',-w/2+84,w/2-48);
    ctx.fillRect(-w/2+34,w/2-32,100*scale,3);
    ctx.fillStyle=groomed;ctx.textAlign='left';
    ctx.fillRect(-w/2+176,w/2-45,42,5);
    ctx.fillText('Sled trails',-w/2+230,w/2-34);
    ctx.shadowBlur=0;
    if(guide){
      ctx.fillStyle=gold;ctx.fillText('GPS · dashed = estimate',-w/2+500,w/2-34);
    }
  }
  const stopsAhead=remainingStops(s,target);
  if(stopsAhead.length){
    ctx.save();ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(x(target),z(target));
    for(const p of stopsAhead)ctx.lineTo(x(p),z(p));
    ctx.strokeStyle='#081c2c';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.stroke();
    mark(stopsAhead.at(-1),full?7:4,mint);
    if(!full){
      // Arrow on the outgoing leg. Keep it clear of the waypoint ring.
      const next=stopsAhead[0],length=scale*distance(target,next);
      ctx.translate(x(target),z(target));
      ctx.rotate(Math.atan2(next.x-target.x,target.z-next.z));
      ctx.translate(0,-Math.min(24,length*.8));
      ctx.beginPath();ctx.moveTo(-6,4);ctx.lineTo(0,-4);ctx.lineTo(6,4);
      ctx.lineWidth=7;ctx.strokeStyle='#081c2c';ctx.stroke();
      ctx.lineWidth=3;ctx.strokeStyle=gold;ctx.stroke();
    }
    ctx.restore();
  }
  const detour=detourGoal(s.detours?.active);
  if(detour){
    const r=full?10:7;
    mark(detour,r+2,'#0a263b');mark(detour,r,'#ffbf3d');
    ctx.save();ctx.fillStyle='#152032';ctx.font='bold '+(r*1.8)+'px sans-serif';
    ctx.textAlign='center';ctx.fillText('!',x(detour),z(detour)+r*.65);ctx.restore();
  }
  if(s.outfit?.camp)mark(s.outfit.camp,full?8:5,'#74ead5');
  if(s.events?.signal)mark(s.events.signal,full?9:5,'#ff873e');
  if(s.vision&&s.outfit)for(const p of patches){
    if(available(s,p)&&(full||distance(s,p)<65))mark(p,full?4:3,['#78e1b7','#ff8682','#edb178'][p.material]);
  }
  if(s.vision&&!full)for(const p of s.animals){
    if(p.focus&&distance(s,p)<42&&visibleAnimal(s,p))mark(p,3,s.book.photos.includes(p.species)?mint:chalk);
  }
  if(s.vision||full)for(const p of s.deer){
    if(!p.buck||!full&&distance(p,s)>76)continue;
    ctx.fillStyle=s.sightings.has(p.id)?'#8ce6e1':'#ffce8a';
    const r=full?7:5;
    ctx.beginPath();ctx.moveTo(x(p),z(p)-r);ctx.lineTo(x(p)+r,z(p));
    ctx.lineTo(x(p),z(p)+r);ctx.lineTo(x(p)-r,z(p));ctx.fill();
  }
  for(const path of Object.values(highways))for(const p of path)
    mark(p,full?([marathon,weston,hatley].includes(p)?9:5):4,p===marker&&s.medallion===2?mint:'#ffc175');
  mark(campCenter,full?10:6,'#ff872c');
  for(const [i,p] of northRoute.entries())mark(p,full?7:5,i<s.book.stamps?mint:'#c0affc');
  mark(watersmeet,full?10:6,'#ffc779');
  for(const p of towns)mark(p,full?11:6,finished(s,p.id)?mint:gold);
  for(const [i,p] of gates.entries())mark(p,5,i<s.trips.iceRun?mint:chalk);
  for(const p of places)mark(p,full?7:4,s.found.has(p.name)?mint:'#c1dce7');
  for(const p of fishingSpots){
    const r=full?14:9;
    mark(p,r,'#043247');
    ctx.save();ctx.translate(x(p),z(p));ctx.scale(r,r);
    ctx.fillStyle='#87f3e5';ctx.beginPath();ctx.ellipse(.14,0,.57,.36,0,0,2*Math.PI);ctx.fill();
    ctx.beginPath();ctx.moveTo(-.73,-.36);ctx.lineTo(-.73,.36);ctx.lineTo(-.26,0);ctx.fill();
    ctx.fillStyle='#043247';ctx.fillRect(.32,-.14,.16,.16);ctx.restore();
  }
  if(s.targets[1].broken||s.vision)for(const t of s.targets)if(!t.broken)mark(t,full?5:3,'#54e5ff');
  if(!full||calling(s))for(const p of stops)if(distance(s,p)<86||p===musky&&calling(s))
    mark(p,4,closed(s,p)?'#ae9b85':mint);
  if(calling(s))for(const p of poles)mark(p,3,p.number<s.lastCall.step?mint:chalk);
  if(full&&target){
    ctx.strokeStyle=gold;ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(x(target),z(target),15,0,2*Math.PI);ctx.stroke();
    mark(target,7,gold);
  }
  if(s.mission&&(!s.boss&&(full||s.vision||distance(s,s.mission)<(s.pack.kit&8?70:35)))){
    mark(s.mission,full?10:6,s.mission.enemy?'#ff7050':'#e6bcf6');
  }
  for(const p of s.sleds){
    if(p===s.sled||!full&&distance(s,p)>view.range*(view.expanded?1.45:1))continue;
    if(!full&&guide&&!view.expanded&&p!==target&&distance(s,p)>16)continue;
    ctx.save();ctx.translate(x(p),z(p));ctx.rotate(Math.PI/4);
    const r=full?9:5;
    ctx.fillStyle=p.kit?'#fff3b8':'#052d43';ctx.fillRect(-r-2,-r-2,2*r+4,2*r+4);
    ctx.fillStyle=paintCSS(p)||vehicles[p.type].color;ctx.fillRect(-r,-r,2*r,2*r);
    ctx.restore();
  }
  if(!full)for(const p of s.motorists){
    if(p.hidden||guide&&!view.expanded&&distance(s,p)>20)continue;
    ctx.save();ctx.translate(x(p),z(p));ctx.rotate(p.heading);
    ctx.fillStyle='#092436';ctx.fillRect(-3,-5,6,10);
    ctx.fillStyle=services[p.role]?'#ff536d':p.role==='plow'?'#ffcb71':chalk;ctx.fillRect(-2,-4,4,6);
    ctx.restore();
  }
  for(const c of s.calls)if(c.active){
    const r=full?13:7;
    mark(c,r+2,'#092436');mark(c,r,'#ffb648');
    ctx.fillStyle='#122b39';ctx.fillRect(x(c)-r*.16,z(c)-r*.7,r*.32,r*.84);
    ctx.fillRect(x(c)-r*.16,z(c)+r*.31,r*.32,r*.32);
  }
  if(s.stage>=2)mark(s.companion,full?7:5,mint);
  if(!full)miniDetails(ctx,x,z,w,angle,view.expanded,scale,target,guide);
  ctx.save();ctx.translate(x(s),z(s));ctx.rotate(s.yaw);
  if(full)ctx.scale(1.8,1.8);
  ctx.fillStyle='#b9faff55';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,30,-2.16,-.98);ctx.fill();
  ctx.rotate(s.heading-s.yaw);ctx.strokeStyle='#051925';ctx.lineWidth=2;
  ctx.fillStyle=chalk;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,7);ctx.lineTo(0,5);
  ctx.lineTo(-7,7);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
  ctx.restore();
}

// The driving atlas frames both halves of the game world together. Keep
// expedition, vehicle and collectible symbols on the detailed trail maps.
const roadAtlas={size:900,x:320,z:1030};
// Weston is beyond this frame. The arrow on Grand is a link to the
// same Schofield Ave destination as the local map, never a second town.
const grandArrow={x:273,z:-160,name:'Weston ↘'};
export function roadMapPin(u,v){
  const {size,x,z}=roadAtlas,point={x:u*size-x,z:v*size-z};
  let nearest,range=36;
  for(const p of roadTowns){
    const d=p.metro?Math.hypot(Math.max(0,grandArrow.x-point.x,point.x-grandArrow.x-160),point.z-grandArrow.z):distance(p,point);
    if(d<range){range=d;nearest=p;}
  }
  return nearest;
}
export function drawRoadMap(canvas,s,base){
  const c=canvas.getContext('2d');
  canvas.setAttribute('aria-label','Town routes. North is up. Third Street leads to US 51 north. Weston is south via Grand Avenue.');
  c.save();
  const {size,x,z}=roadAtlas;
  c.scale(canvas.width/size,canvas.height/size);
  c.fillStyle='#0a2233';c.fillRect(0,0,size,size);
  c.translate(x,z);
  c.drawImage(base.terrain,-radius,northEdge,radius*2,radius-northEdge);
  c.lineCap=c.lineJoin='round';
  function trace(points,width,color){
    c.beginPath();
    for(const p of points)c.lineTo(p.x,p.z);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  for(const p of cityStreets)trace([{x:p.x-p.w,z:p.z-p.d},{x:p.x+p.w,z:p.z+p.d}],5,'#698493');
  for(const points of [roadLine,...northRoads.map(p=>p.points)]){
    trace(points,13,'#112333');trace(points,6,'#f7c081');
  }
  trace([weston,{x:232,z:-210},{x:266,z:-174},grandArrow],6,'#f7c081');
  if(s.waypoint?.roadTown){
    const route=gpsGuide(s,s.waypoint);
    if(route)trace([s,...route.points,...route.preview],5,'#77f3ef');
  }
  c.textBaseline='middle';
  function label(p,side,dy,color){
    c.textAlign=side>0?'left':'right';
    c.lineWidth=7;c.strokeStyle='#092435';c.fillStyle=color;
    c.strokeText(p.name,p.x+side*20,p.z+dy);c.fillText(p.name,p.x+side*20,p.z+dy);
  }
  c.font='bold 28px Manrope, sans-serif';
  for(const town of roadTowns){
    const selected=s.waypoint===town,ink=selected?'#79fff2':'#f4f6ee';
    if(town.metro){
      label(grandArrow,1,7,selected?'#79fff2':'#ffca81');
      continue;
    }
    const p=town;
    c.beginPath();c.arc(p.x,p.z,selected?12:8,0,2*Math.PI);
    c.lineWidth=5;c.strokeStyle='#102639';c.stroke();c.fillStyle=ink;c.fill();
    const right=['Watersmeet, MI','Conover','Eagle River','Merrill','Wausau','Weston'].includes(p.name);
    label(p,right?1:-1,p.name==='Hatley'?30:p.name==='Tomahawk'?14:0,ink);
  }
  c.font='bold 23px Manrope, sans-serif';
  label({name:'US 51',x:160,z:-688},-1,0,'#ffca81');
  label({name:'WIS 29',x:-24,z:-395},-1,0,'#ffca81');
  label({name:'N ↑',x:-204,z:-976},-1,0,'#a6e6ea');
  if(s.z< -150&&s.x> -x+11){
    c.translate(s.x,s.z);c.rotate(s.heading);
    c.beginPath();c.moveTo(0,-18);c.lineTo(13,13);c.lineTo(0,8);c.lineTo(-13,13);c.closePath();
    c.strokeStyle='#072435';c.lineWidth=6;c.stroke();c.fillStyle='#71feff';c.fill();
  }
  c.restore();
}
