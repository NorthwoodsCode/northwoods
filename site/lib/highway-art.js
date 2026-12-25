import * as T from '../vendor/three.module.min.js';
import {batch} from './settlement.js';
import {ground,distance} from './region.js';
import {roadProps,lanes,mountainBay,roadBounds} from './roads.js';

const {PI,sin,cos}=Math;
const iron=0x283338,brass=0xffb73c,cedar=0x884624,snow=0xd3e6ed,cream=0xf1d9af;
const barnRed=0xb1231b,shadow=0x481f19;
// The same axis-aligned strips feed the atlas, road grading and Canvas.
export const roadPaint=`
  if(q.x>${mountainBay.start}. && q.x<${mountainBay.end}.){
    float bed=abs(q.y-(${mountainBay.z}.));
    float ski=abs(bed-.56);
    float groove=1.-smoothstep(.024,.086,abs(ski-.13));
    color*=1.-(.087+.17*groove)*(1.-smoothstep(1.49,1.98,bed+.16*dust));
  }
  if(q.y < ${roadBounds.south}. && q.y > ${roadBounds.north}.){
    float lane=8.;
    ${lanes.map(p=>`{
      vec2 edge=abs(q-vec2(${p.x.toFixed(1)},${p.z.toFixed(1)}))-vec2(${p.w.toFixed(1)},${p.d.toFixed(1)});
      lane=min(lane,max(edge.x,edge.y));
    }`).join('')}
    if(lane<4.){
      float rut=1.-smoothstep(.1,.26,abs(lane-.92)+.09*powder);
      float plow=1.-smoothstep(2.47,3.33,lane+.31*dust);
      float dash=(1.-smoothstep(.046,.094,lane))*step(.56,fract((q.x+q.y)*.135));
      color=mix(color,mix(color*vec3(.69,.74,.77),vec3(.176,.204,.239)*light,step(.5,season))*(1.-.27*rut)*paving(q,d,4.)+vec3(.52,.29,.035)*dash,plow);
      color+=vec3(.12,.12,.1)*(1.-smoothstep(.06,.21,abs(lane-2.45)));
    }
  }`;

function panel(parent,text,w,h,y,z,fill,ink,textures){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=Math.round(512*h/w);
  const c=canvas.getContext('2d');
  c.fillStyle=fill;c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle=c.fillStyle=ink;c.lineWidth=5;
  c.strokeRect(7,7,498,canvas.height-14);
  c.textAlign='center';c.textBaseline='middle';
  const lines=text.split('\n'),line=canvas.height/lines.length;
  c.font='bold '+Math.round(line*.58)+'px sans-serif';
  lines.forEach((lineText,i)=>c.fillText(lineText,256,line*(.54+i),464));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  textures.push(map);
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  face.position.set(0,y,z);parent.add(face);
  return face;
}
function roadSign(b,p,textures){
  const {box,rod}=b,fire=p.kind==='fire',deer=p.kind==='warning';
  const w=2*Math.max(p.w,p.d),h=fire?.57:deer?1.44:1.12,y=p.h-h*.5;
  const color=fire?'#a62016':deer?'#ffbf20':p.kind==='trail'?'#67351e':'#075039',ink=deer?'#151815':'#f2ffec';
  for(const x of w<3?[0]:[-1.55,1.55]){
    box(x,y/2,0,.16,y,.17,iron);
    box(x,.64,0,.18,.22,.19,deer?brass:cream);
    rod(x,.09,0,.22,.26,0x5a5e66);
  }
  box(0,y,0,w,h,.18,iron);box(0,p.h+.027,0,w+.09,.08,.24,snow);
  panel(b.group,deer?'WATCH FOR\nDEER':p.text,w,h,y,.1,color,ink,textures);
  const back=fire?p.text:deer?'DEER\nCROSSING':'Wausau';
  panel(b.group,back,w,h,y,-.1,color,ink,textures).rotation.y=PI;
}
function blaze({box}){
  box(0,.8,0,.23,1.6,.23,cedar);
  box(0,1.6,0,.27,.1,.27,snow);
  box(0,1.27,0,.26,.37,.37,cream,PI/4);
  box(0,1.27,0,.27,.28,.28,0x168367,PI/4);
}
function dairy({box,beam}){
  box(0,2.25,0,11.5,4.7,9.3,barnRed);
  for(let i=0;i<17;i++){
    const fraction=i/16;
    box(0,4.5+3.24*fraction,0,11.55-.705*i,.31,9.3,i%2?0x9b1811:barnRed);
  }
  for(const side of [-1,1]){
    const z=side*4.7;
    for(let i=-12;i<=12;i++)box(i*.45,2.23,z,.049,4.4,.046,0x821813);
    for(const x of [-5.65,5.65,-2,2])box(x,2.27,z,.14,4.6,.15,cream);
    box(0,4.42,z,11.6,.19,.17,cream);
    for(const x of [-.96,.96]){
      box(x,1.88,z,1.85,3.86,.16,shadow);
      for(const d of [-1,1])beam([x-.88,1.95+d*1.76,z*1.026],[x+.88,1.95-d*1.76,z*1.026],.08,cream);
    }
    box(0,5.89,z,1.67,1.66,.12,cream);
    box(0,5.89,z*1.018,1.38,1.38,.09,shadow);
    for(let i=-2;i<=2;i++)box(0,5.9+i*.22,z*1.03,1.4,.073,.08,cedar);
    for(let i=-2;i<=2;i++){
      box(side*5.78,2.65,i*1.8,.13,1.43,1.18,cream);
      box(side*5.85,2.65,i*1.8,.05,1.18,.94,0xffa337);
      box(side*5.9,2.65,i*1.8,.04,1.18,.087,shadow);
    }
    box(side*3,6.15,0,7.1,.36,10.1,iron,0,0,-side*.525);
    box(side*3,6.37,0,7.15,.21,10.17,snow,0,0,-side*.525);
  }
}
function silo({rod,round,box}){
  rod(0,4.27,0,1.94,8.8,0x92897a);
  for(let i=0;i<13;i++)rod(0,.5+i*.68,0,1.97,.068,i%3?iron:0x823c1e);
  for(let j=0;j<10;j++){
    const a=j*PI/5,h=1.7+1.2*cos(9*j);
    box(1.85*sin(a),8.58-h/2,1.85*cos(a),.16,h,.02,0x815338,0,a);
  }
  round(0,8.61,0,2.03,1.85,2.03,iron);round(0,9,0,2.06,1.66,2.06,snow);
  for(const x of [-.26,.26])rod(x,4.64,1.91,.055,9.28,iron);
  for(let i=0;i<27;i++)box(0,.31+i*.33,1.94,.56,.056,.06,iron);
}
function stand({box,beam}){
  for(const side of [-1,1]){
    for(const x of [-1,1])beam([x*1.17,0,1.17*side],[x*.9,3.55,.9*side],.11,cedar);
    for(const dir of [-1,1])beam([-dir,1,side],[dir,2.78,side],.072,cedar);
    box(0,4.42,side,1.95,1.72,.13,0x49512d);
    box(0,4.68,side*1.07,1.5,.55,.065,0x161719);
  }
  box(0,3.53,0,2.34,.23,2.33,cedar);
  box(0,4.43,0,2.03,1.72,2,0x36432d);
  box(0,5.36,0,2.52,.22,2.51,snow,.09);
  for(let j=0;j<10;j++)box(1.12,.32+j*.33,0,.11,.08,.8,cedar);
}
function ginseng({box,rod},p){
  box(0,1.17,0,.16,2.5,.16,cedar);
  box(0,2.43,0,.21,.08,.21,snow);
  if(!p.link)return;
  rod(2.5,2.18,0,.14,5,0x242d2d,0,PI/2);
  box(2.5,2.31,0,4.93,.045,.104,snow);
  for(let j=0;j<3;j++)rod(.42+2*j,2.18,0,.15,.089,0x9a7139,0,PI/2);
  box(2.5,.05,0,5,.17,.93,0xb1c5c6);
  box(2.5,.15,0,5,.065,.8,snow);
}
function monument(b,light,textures){
  const {box,rod,group}=b;
  for(let j=0;j<5;j++)box(0,.22+j*.43,0,2.86-j*.18,.45,1.96-.16*j,j%2?0x505052:0x605d55);
  box(0,2.21,0,2.44,.21,1.65,snow);
  for(const x of [-1,1])rod(x,1.04,.96,.079,2.06,brass);
  panel(group,'45° N   90° W',2.16,.56,1.8,.76,'#213236','#ffda83',textures);
  const face=batch(group,light,{x:0,z:1.02},.82);
  face.rod(0,0,0,.64,.12,brass,PI/2);
  face.rod(0,0,.08,.54,.14,iron,PI/2);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    face.box(.52*sin(a),.52*cos(a),.09,.15,.25,.086,brass,0,0,-a);
  }
  for(let i=0;i<4;i++)face.box(0,0,.165,.066,i%2?.62:.92,.04,brass,0,0,PI*i/4);
  face.rod(0,0,.21,.15,.09,0xffec9d,PI/2);
  const drift=batch(group,light,{x:0,z:1.02},0);
  drift.round(0,.34,0,1.5,1.07,.59,snow);
  return {dial:face.finish(),snow:drift.finish()};
}
export function highwayArt(parent,light){
  const textures=[],sites=[];
  let mechanism;
  for(const p of roadProps){
    if(p.road==='ginseng')continue;
    const b=batch(parent,light,p,ground(p.x,p.z),(p.facing||0)*PI/2);
    if(p.road==='marker')mechanism=monument(b,light,textures);
    else if(p.road==='sign')roadSign(b,p,textures);
    else ({dairy,silo,stand,blaze})[p.road](b);
    sites.push({p,group:b.finish()});
  }
  const posts=batch(parent,light,{x:0,z:0},0);
  for(const p of roadProps)if(p.road==='ginseng'){
    const y=ground(p.x,p.z);
    ginseng({
      box:(x,h,z,...args)=>posts.box(p.x+x,y+h,p.z+z,...args),
      rod:(x,h,z,...args)=>posts.rod(p.x+x,y+h,p.z+z,...args)
    },p);
  }
  posts.finish();
  return {
    draw(s){
      for(const {p,group} of sites)group.visible=distance(s,p)<105;
      posts.group.visible=s.x<0&&s.z< -334;
      mechanism.snow.visible=!s.medallion;
      mechanism.dial.visible=!!s.medallion;
      mechanism.dial.rotation.z=s.medallion===2?PI/12:0;
    },
    dispose(){for(const texture of textures)texture.dispose();}
  };
}

// Mounted on the rig after skinning so the leather and coin follow the
// breathing torso. Canvas projects these same triangles with the coat.
export function harness(wolf){
  const group=new T.Group();
  wolf.body.add(group);
  group.position.set(-.25,.068,0);
  group.visible=false;
  function part(geometry,color,y=0){
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
    m.position.y=y;group.add(m);
    return m;
  }
  const belt=part(new T.TorusGeometry(.5,.066,6,24),0x572e1b);
  belt.rotation.y=PI/2;belt.scale.set(.86,1.12,1.39);
  for(const [radius,y,color] of [[.232,.576,0x72391b],[.204,.604,0xffb430],[.149,.636,0x8f4a19]]){
    const plate=part(new T.CylinderGeometry(radius,radius,.041,24),color,y);
    plate.rotation.z=.25;
  }
  for(const length of [.25,.06]){
    const arm=part(new T.BoxGeometry(length,.035,.31-length),0xffed9f,.665);
    arm.rotation.z=.25;
  }
  return group;
}
