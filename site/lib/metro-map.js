import {avenues,buildings,nearbyLots} from './metro.js';
import {metroStops} from './metro-plan.js';
import {eastStops} from './east-plan.js';
import {boardwalk,springBanks,fields} from './east-land.js';
import {hallFootprint,hotel,machines,tables,counters,dispenser} from './wittenberg.js';
import {crossings29,deckX} from './metro-crossings.js';
import {roadTowns,northRoads} from './north-roads.js';
import {shoreDistance,mountain} from './region.js';
import {cityStreets,lots} from './downtown.js';
import {gpsGuide} from './gps.js';

const size=2500,left=-550,top=-540;
export const metroDestinations=[roadTowns[0],...metroStops];
export const eastDestinations=[roadTowns[0],metroStops.find(p=>p.name==='Weston'),...eastStops];
export const inEast=p=>p.x>1900||p.x>500&&p.z< -410;
export function metroPin(u,v){
  const x=left+u*size,z=top+v*size;
  let result,range=66;
  for(const p of metroDestinations){
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<range){range=d;result=p;}
  }
  return result;
}
function trace(c,points,color,width){
  c.beginPath();
  for(const p of points)c.lineTo(p.x,p.z);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// Cache both map scales. Only the southern water mask is needed on the
// minimap, where the old valley already has its own terrain shading.
let south,overview;
function terrain(mask){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=500;
  const pen=sheet.getContext('2d');
  for(let i=0;i<sheet.width;i++)for(let j=0;j<sheet.height;j++){
    const x=left+5*i,z=top+5*j;
    const d=shoreDistance(x,z);
    if(d<0)pen.fillStyle='#1b5973';
    else if(mask)continue;
    else{
      const hill=Math.hypot((x-mountain.x)*.77,z-mountain.z);
      pen.fillStyle=d<6?'#2f626b':hill<75?'#2d4e55':hill<150?'#1c4049':'#10313a';
    }
    pen.fillRect(i,j,1,1);
  }
  return sheet;
}
export function metroDetail(c,x,z,r){
  if(z+r< -483&&x+r<500)return;
  if(z+r>285||x+r>500)c.drawImage(south??=terrain(true),left,top,size,size);
  c.lineJoin=c.lineCap='round';
  if(x+r>3200&&z-r< -1020){
    for(const bank of springBanks){
      c.fillStyle='#1b5973';c.beginPath();
      for(let i=0;i<bank.length;i+=2)c.lineTo(bank[i],bank[i+1]);
      c.fill();
    }
    trace(c,boardwalk.map(([x,z])=>({x,z})),'#cdbba5',3.5);
  }
  for(const {points,width} of avenues){
    if(points.every(p=>p.x<x-r)||points.every(p=>p.x>x+r)||
       points.every(p=>p.z<z-r)||points.every(p=>p.z>z+r))continue;
    trace(c,points,width>5.1?'#f4ab68':'#92afbd',width*2);
  }
  for(const p of nearbyLots(x,z,r)){
    c.fillStyle=p.title?'#ffad61':'#cbab88';
    c.fillRect(p.x-p.w,p.z-p.d,2*p.w,2*p.d);
  }
  if(Math.abs(x-2970)<r+25&&Math.abs(z-1140)<r+40){
    c.fillStyle='#e9a667';
    for(const p of [hallFootprint,hotel])c.fillRect(p.x-p.w,p.z-p.d,2*p.w,2*p.d);
    c.fillStyle='#952f47';c.fillRect(2955,1135,34,34);
    c.fillStyle='#f6d896';c.fillRect(2947,1150,31,4);
    c.fillStyle='#63e7d4';
    for(const p of [...machines,...tables,...counters,dispenser])c.fillRect(p.x-p.w,p.z-p.d,2*p.w,2*p.d);
  }
}
const labels=[
  ['Wausau',167,-338,-1],['Grand Ave',438,376,1],['Schofield',511,934,-1],
  ['Schofield Ave',840,1094,-1],['Weston',1280,930,1],
  ['Weston Ave',690,1691,-1],['Camp Phillips',1264,768,1],
  ['Annabelle Ct',1500,1452,-1],['Rib Mountain',-370,250,1],
  ['US 51',-439,532,1],['WIS 29',529,1490,-1],['I-39',-95,1715,1]
];
export function drawMetroMap(canvas,s){
  canvas.setAttribute('aria-label','Greater Wausau. Grand Avenue leads south to Schofield and east to Weston. Tap an amber stop to route there.');
  const c=canvas.getContext('2d');
  c.save();c.scale(canvas.width/size,canvas.height/size);c.translate(-left,-top);
  c.drawImage(overview??=terrain(false),left,top,size,size);
  c.lineJoin=c.lineCap='round';
  c.fillStyle='#779595';
  for(const b of [...lots,...buildings])c.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d);
  for(const {x,z,w,d} of cityStreets)trace(c,[{x:x-w,z:z-d},{x:x+w,z:z+d}],'#82a1ac',9);
  for(const way of northRoads)trace(c,way.points,'#edba77',10);
  for(const way of avenues)trace(c,way.points,way.width>=4?'#edba77':'#82a1ac',way.width*2.8);
  for(const b of crossings29){
    const span=[b.z-15,b.z+15].map(z=>({x:deckX(b,z),z}));
    trace(c,span,'#10313a',25);trace(c,span,b.width>=4?'#edba77':'#82a1ac',12);
  }
  if(s.waypoint?.roadTown||s.waypoint?.outing==='weston'||s.waypoint?.pin){
    const path=gpsGuide(s,s.waypoint);
    if(path)trace(c,[s,...path.points,...path.preview],'#59ffee',14);
  }
  function label(text,x,z,side,primary=false){
    c.textAlign=side===1?'left':'right';
    c.font=(primary?'bold 87':'bold 62')+'px Manrope, sans-serif';
    c.lineWidth=15;c.strokeStyle='#102839';c.fillStyle=primary?'#f6f7e7':'#c1d9de';
    c.strokeText(text,x,z);c.fillText(text,x,z);
  }
  for(const [name,x,z,side] of labels)label(name,x+side*44,z-35,side,['Wausau','Schofield','Weston'].includes(name));
  for(const [name,x,z] of [['Lake Wausau',75,766],['Wisconsin River',178,170],['Eau Claire River',1330,527]]){
    c.textAlign='center';c.font='italic bold 50px Manrope, sans-serif';
    c.lineWidth=10;c.strokeStyle='#102839';c.fillStyle='#90d7ef';
    c.strokeText(name,x,z);c.fillText(name,x,z);
  }
  label('N ↑',1875,-384,-1);
  label('Wittenberg →',1900,1418,-1);
  for(const p of metroDestinations){
    c.beginPath();c.arc(p.x,p.z,p===s.waypoint?36:23,0,Math.PI*2);
    c.lineWidth=8;c.strokeStyle='#092335';c.stroke();
    c.fillStyle=p===s.waypoint?'#6ffff4':'#ffb655';c.fill();
  }
  c.translate(s.x,s.z);c.rotate(s.heading);
  c.beginPath();c.moveTo(0,-51);c.lineTo(36,38);c.lineTo(0,24);c.lineTo(-36,38);c.closePath();
  c.lineWidth=12;c.strokeStyle='#06212c';c.stroke();c.fillStyle='white';c.fill();
  c.restore();
}

// The two old charts retain their own scales and click targets. Fit the
// complete circuit on one new chart, including the return to Wausau.
const eastFrame={left:-205,top:-1930,size:4010};
export function eastPin(u,v){
  const {left,top,size}=eastFrame,x=left+u*size,z=top+v*size;
  let result,range=104;
  for(const p of eastDestinations){
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<range){range=d;result=p;}
  }
  return result;
}
const highways=new Set(['WIS 29','WIS 29 ramp','US 45','WIS 52','WIS 64','Superior Street',
  'South Superior Street','Neva Road','Grand Avenue','Schofield Avenue','Camp Phillips Road']);
export function drawEastMap(canvas,s){
  canvas.setAttribute('aria-label','Wittenberg and Antigo. Take WIS 29 east from Weston, US 45 north and WIS 52 back to Wausau. Tap a stop for directions.');
  const c=canvas.getContext('2d'),frame=eastFrame;
  c.save();c.scale(canvas.width/frame.size,canvas.height/frame.size);
  c.translate(-frame.left,-frame.top);c.fillStyle='#10313a';
  c.fillRect(frame.left,frame.top,frame.size,frame.size);
  c.drawImage(overview??=terrain(false),left,top,size,size);
  c.lineCap=c.lineJoin='round';
  c.fillStyle='#204640';
  for(const p of fields)c.fillRect(p.x-p.w,p.z-p.d,p.w*2,p.d*2);
  c.fillStyle='#7c9b9d';
  for(const p of buildings)c.fillRect(p.x-p.w,p.z-p.d,p.w*2,p.d*2);
  for(const main of [false,true])for(const way of avenues){
    if(highways.has(way.name)!==main)continue;
    trace(c,way.points,main?'#eab16f':'#75959f',main?16:8);
  }
  for(const way of northRoads)trace(c,way.points,'#849ca4',10);
  if(s.waypoint?.roadTown||s.waypoint?.pin){
    const guide=gpsGuide(s,s.waypoint);
    if(guide)trace(c,[s,...guide.points,...guide.preview],'#5cfbea',20);
  }
  function label(name,x,z,small=false){
    c.font=(small?'bold 88':'bold 129')+'px Manrope, sans-serif';
    c.textAlign='center';c.lineWidth=29;c.strokeStyle='#0a2632';
    c.strokeText(name,x,z);c.fillStyle=small?'#b1d5dd':'#fff3d9';c.fillText(name,x,z);
  }
  for(const [name,x,z] of [['Wausau',215,-535],['Weston',935,1240],['Hatley',2100,1225],
    ['Wittenberg',2900,1850],['Ho-Chunk',3382,1175],['Birnamwood',1835,473],['Aniwa',2110,-210],
    ['Antigo',2650,-1040]])label(name,x,z);
  for(const [name,x,z] of [['WIS 52',1200,-730],['WIS 29',1580,1700],['US 45',2676,115],
    ['WIS 64',2790,-1490],['Exit 195',3260,1420],['N ↑',3520,-1690]])label(name,x,z,true);
  for(const p of eastDestinations){
    const active=p===s.waypoint;
    c.beginPath();c.arc(p.x,p.z,active?48:31,0,Math.PI*2);
    c.fillStyle=active?'#6ffff4':'#ffb655';c.fill();
    c.strokeStyle='#092335';c.lineWidth=11;c.stroke();
  }
  c.translate(s.x,s.z);c.rotate(s.heading);
  c.beginPath();c.moveTo(0,-76);c.lineTo(52,63);c.lineTo(0,38);c.lineTo(-52,63);c.closePath();
  c.lineWidth=17;c.strokeStyle='#092335';c.stroke();c.fillStyle='white';c.fill();
  c.restore();
}
