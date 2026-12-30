import {homes,fair,market,gathering} from './county-sites.js';
import {shops} from './junction.js';
import {stations} from './east-sites.js';
import {eastStops,eastRoads} from './east-plan.js';
import {street} from './district.js';
import {musky,clinic} from './town-sites.js';
import {watersmeet} from './lakeland.js';
import {cityStreets} from './downtown.js';
import {streets,westonLots} from './weston.js';
import {sledTrails} from './sled-trails.js';
import {roadBridge,deerCamp} from './roads.js';
import {routeMetres} from './directions.js';

const gold='#ffc175',ice='#90ffed',ink='#041826';
const symbols={
  cabin:'M-6 0L0 -5L6 0M-4 -1V5H4V-1M0 5V2',
  fair:'M-4 6V-6L5 -3L-4 0',
  sled:'M0 -6V6M-5 -3L5 3M-5 3L5 -3M-2 -5L0 -3L2 -5M-2 5L0 3L2 5',
  fuel:'M-5 5V-5H1V5M-6 5H2M-5 -1H1M1 0Q4 0 3 2Q3 5 5 4V-2L3 -4',
  repair:'M-5 4L0 -1Q-1 -5 3 -5L1 -3L3 -1L5 -3Q6 1 2 1L-3 6Z',
  food:'M-5 -5V-2Q-5 1 -1 -1V-5M-3 -5V5M4 5V-5Q1 -3 2 1H4',
  health:'M-5 0H5M0 -5V5',
  inn:'M-6 -4V5M6 5V-1H-1V3M-6 2H6M-4 -1H-3',
  casino:'M0 -6L5 0L0 6L-5 0Z',
  camp:'M-6 5L1 -5M6 5L-1 -5M-5 4H5M0 1V4'
};
const services=[
  ...homes.map(p=>[p,'cabin']),[fair,'fair'],[market,'food'],[gathering,'sled'],
  [eastStops.find(p=>p.name==='Ho-Chunk Gaming'),'casino'],...stations.map(p=>[p,'fuel']),
  [musky,'food'],[watersmeet,'casino'],[clinic,'health'],[deerCamp,'camp'],
  [street.find(p=>p.store==='motors'),'repair'],[westonLots.find(p=>p.title==='JJ Diner'),'food'],
  ...shops.filter(p=>['fuel','grocer','hospital','motel','bar'].includes(p.id)).map(p=>
    [p,({grocer:'food',hospital:'health',motel:'inn',bar:'food'})[p.id]??p.id])
];
const paths=new Map();
const names=[
  ...eastRoads.filter(([name,width])=>width>=3.5&&name!=='WIS 29 ramp').map(([name,,...line])=>{
    const points=[];
    for(let i=2;i<line.length;i+=2){
      const x=line[i-2],z=line[i-1],u=line[i]-x,v=line[i+1]-z;
      const n=Math.ceil(Math.hypot(u,v)/65);
      for(let j=0;j<n;j++)points.push({x:x+u*(j+.5)/n,z:z+v*(j+.5)/n});
    }
    return {name:name.replace('Street','St').replace('Avenue','Ave'),points};
  }),
  ...sledTrails.map(t=>({name:t.name,points:t.points.filter((_,i)=>i%2===0),trail:true})),
  ...[...streets.slice(0,4),...cityStreets,roadBridge].map(p=>({
    name:p.name.replace('Street','St').replace('Avenue','Ave').replace('Court','Ct'),
    points:p.w||p.d?[0,-.25,.25,-.44,.44].map(t=>({
      x:p.x+(p.w>p.d?t*p.w:0),z:p.z+(p.d>p.w?t*p.d:0)
    })):[p]
  }))
];

// This layer is drawn in screen space so the compass and type stay upright.
export function miniDetails(ctx,x,z,w,angle,expanded,scale,target,guide){
  const sin=Math.sin(angle),cos=Math.cos(angle),half=w/2;
  const project=p=>[cos*x(p)+sin*z(p),cos*z(p)-sin*x(p)];
  const inside=(a,b,r)=>expanded?Math.max(Math.abs(a),Math.abs(b))+r<half-4:Math.hypot(a,b)+r<half;
  const taken=[[0,0,17,17]];
  const fits=(a,b,dx,dy)=>taken.every(([u,v,h,k])=>Math.abs(a-u)>dx+h||Math.abs(b-v)>dy+k);
  const n=half-13,nx=-sin*n,ny=-cos*n;
  let pin;
  if(target){
    const [a,b]=project(target);
    let reach=Math.min(1,(half-17)/(expanded?Math.max(Math.abs(a),Math.abs(b)):Math.hypot(a,b)));
    // Keep the off-screen pointer clear of the compass and atlas shortcut.
    if(Math.hypot(a*reach-nx,b*reach-ny)<22||b*reach>half-38&&Math.abs(a*reach)<35)
      reach=Math.min(reach,(half-39)/Math.hypot(a,b));
    pin={a:a*reach,b:b*reach,far:reach<1};
    taken.push([pin.a,pin.b,13,13]);
  }
  ctx.save();ctx.rotate(angle);
  ctx.textAlign='center';ctx.textBaseline='middle';
  taken.push([nx,ny,12,12],[0,half-13,34,15]);
  if(guide?.turn){
    const [a,b]=project(guide.turn.point),r=expanded?10:14;
    if(inside(a,b,r)&&fits(a,b,r,r)){
      taken.push([a,b,r,r]);
      ctx.save();ctx.translate(a,b);ctx.rotate(guide.turn.out-angle);
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
      ctx.fillStyle=gold;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2.5;ctx.stroke();
      ctx.scale(r/10,r/10);ctx.lineCap=ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(0,-5);
      ctx.moveTo(-4,-1);ctx.lineTo(0,-5);ctx.lineTo(4,-1);ctx.stroke();
      ctx.restore();
    }
  }
  // Reserve the actual breadcrumb line ahead of service icons and names.
  // Stop once the route leaves the visible area on long northern trips.
  if(expanded&&guide){
    for(const points of [guide.points,guide.preview]){
      for(const p of points){
        const [a,b]=project(p);
        if(!inside(a,b,0))break;
        taken.push([a,b,4,4]);
      }
    }
  }
  if(expanded&&guide&&pin){
    const text=routeMetres(guide);
    ctx.font='bold 12px Manrope, sans-serif';
    const dx=ctx.measureText(text).width/2+6;
    for(const [u,b] of [[pin.a,pin.b-22],[pin.a,pin.b+22],[pin.a-dx-16,pin.b],
      [pin.a+dx+16,pin.b],[half-dx-8,half-22]]){
      const a=Math.max(-half+dx+6,Math.min(half-dx-6,u));
      if(Math.abs(b)>half-19||!fits(a,b,dx,9))continue;
      taken.push([a,b,dx,9]);
      ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(a-dx,b-9,dx*2,18,5);ctx.fill();
      ctx.fillStyle=gold;ctx.fillText(text,a,b);
      break;
    }
  }
  for(const [p,icon] of services){
    if(!expanded&&guide&&target!==p)continue;
    const [a,b]=project(p),r=expanded?10:12;
    if(!inside(a,b,r)||!fits(a,b,r,r))continue;
    taken.push([a,b,r,r]);
    ctx.save();ctx.translate(a,b);
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=icon==='health'?'#ff9897':ice;ctx.lineWidth=1.3;ctx.stroke();
    if(!paths.has(icon))paths.set(icon,new Path2D(symbols[icon]));
    ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=icon==='health'?3.4:1.65;
    ctx.stroke(paths.get(icon));ctx.restore();
  }
  if(expanded){
    // Reserve space for the scale and the atlas shortcut.
    taken.push([0,half-15,half,17],[nx,ny,13,13]);
    ctx.font='bold 12px Manrope, sans-serif';
    const upcoming=guide?.turn?.name;
    const labels=upcoming?[...names].sort((a,b)=>Number(b.name===upcoming)-Number(a.name===upcoming)):names;
    const used=new Set();
    for(const {name,points,trail} of labels){
      if(used.has(name))continue;
      if(!trail&&scale<1.6)continue;
      const dx=ctx.measureText(name).width/2+5;
      for(const p of points){
        const [a,y]=project(p),b=y+(y>0?15:-15);
        if(Math.abs(a)+dx>half-6||Math.abs(b)>half-17||!fits(a,b,dx,11))continue;
        used.add(name);
        taken.push([a,b,dx,11]);
        ctx.fillStyle='#041826de';ctx.beginPath();ctx.roundRect(a-dx,b-9,dx*2,18,5);ctx.fill();
        ctx.fillStyle=name===upcoming?gold:trail?ice:'#f3f9ff';ctx.fillText(name,a,b);
        break;
      }
    }
    const metres=[100,50,25,10,5,2,1].find(d=>d*scale<=w*.26);
    const left=-half+12,right=left+metres*scale;
    ctx.fillStyle='#f3f9ff';ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.textAlign='left';
    ctx.strokeText(metres+' m',left,half-25);ctx.fillText(metres+' m',left,half-25);
    ctx.beginPath();ctx.moveTo(left,half-17);ctx.lineTo(left,half-13);ctx.lineTo(right,half-13);ctx.lineTo(right,half-17);
    ctx.stroke();ctx.lineWidth=1.5;ctx.strokeStyle=ice;ctx.stroke();
  }
  ctx.textAlign='center';
  ctx.font='bold '+(expanded?13:20)+'px Manrope, sans-serif';
  ctx.fillStyle='#f3f9ff';ctx.strokeStyle=ink;ctx.lineWidth=4;
  ctx.strokeText('N',nx,ny);ctx.fillText('N',nx,ny);
  if(pin){
    ctx.translate(pin.a,pin.b);
    ctx.strokeStyle=gold;ctx.lineWidth=2.4;ctx.fillStyle=ink;
    ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=gold;ctx.beginPath();
    if(pin.far){
      ctx.rotate(Math.atan2(pin.a,-pin.b));
      ctx.moveTo(0,-6);ctx.lineTo(5,4);ctx.lineTo(0,2);ctx.lineTo(-5,4);
    }else ctx.arc(0,0,4,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
