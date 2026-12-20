import * as T from '../vendor/three.module.min.js';
import {batch} from './settlement.js';
import {glow} from './weapons.js';
import {patches,available} from './outfit.js';
import {activeEvent,valveOpen,pressure} from './events.js';
import {ground,distance} from './region.js';

const {sin,cos,PI}=Math;
const snow=0xc8e0ed,oak=0x70412e,bark=0x492d26,cloth=0xa1422b,cream=0xeabc79,
  iron=0x26353a,green=0x286661,brass=0xb5783d,ember=0xff9631,blue=0x8ce4fd;
const origin={x:0,z:0};

function cedar({rod,round,beam}){
  for(let i=0;i<6;i++){
    const x=[-.35,0,.35,-.18,.18,0][i],y=i<3?.15:i<5?.424:.70;
    const z=.076*sin(i*16),len=1.32+.14*cos(i*4);
    rod(x,y,z,.174,len,i%2?oak:bark,PI/2);
    for(const end of [-1,1]){
      rod(x,y,z+end*len*.5,.147,.012,cream,PI/2);
      rod(x,y,z+end*(len*.5+.008),.098,.005,0xbe7340,PI/2);
    }
    if(i>=3)round(x,y+.146,z,.165,.073,len*.49,snow);
  }
  for(const z of [-.32,.37])for(const d of [-1,1])beam([d*.56,.1,z],[0,.99,z],.024,cream);
}
function winterberry({round,beam}){
  for(let j=0;j<11;j++){
    const a=2.4*j,r=.32+.35*sin(j*27)**2,x=cos(a)*r,z=sin(a)*r,h=1.54-r+.22*sin(5*j);
    const fork=[x*.46,h*.54,z*.46];
    beam([0,0,0],fork,.034,bark);beam(fork,[x,h,z],.016,oak);
    beam(fork,[x-.17,h-.1,z+.13],.012,bark);
    for(let i=0;i<5;i++){
      const t=i*2.4;
      round(x+.093*cos(t),h-.07+.065*sin(t),z+.09*sin(t),.06,.062,.06,i%2?0xc82023:0xf43c22);
    }
    round(x-.17,h-.14,z+.1,.14,.065,.105,0x224337);
    round(x-.17,h-.097,z+.1,.139,.046,.105,snow);
  }
}
function reel({rod,box,round}){
  box(0,.2,0,1.23,.42,.86,green);
  for(const x of [-.53,.53])box(x,.23,0,.082,.48,.89,brass);
  for(const x of [-.39,.39])rod(x,.78,0,.41,.1,oak,0,PI/2);
  for(let i=0;i<9;i++)rod(-.32+i*.08,.78,0,.316,.053,i%2?0xe38b45:0xbc6030,0,PI/2);
  rod(0,.78,0,.088,1.11,iron,0,PI/2);
  round(0,1.11,0,.43,.061,.24,snow);
}
// Recycle short-lived tongues of flame over the coals. The shared time
// freezes under reduced motion, just like the cinders and wind.
function flames(group,y){
  const clock={value:0};
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`
      uniform float clock;
      varying float heat,fade;
      void main(){
        float k=float(gl_InstanceID);
        float age=fract(k*.618+clock*(.98+.18*sin(k*7.)));
        float a=2.4*k;
        float h=age*(.39+.18*sin(k*12.));
        vec3 p=position*vec3(.092,.218,.092)*(.53+.48*sin(age*3.14));
        float rise=h+p.y;
        p.y+=h;
        p.xz+=vec2(sin(a),cos(a))*(.22-.16*age)+rise*vec2(.17+.17*sin(a+7.*rise-clock*8.),.15*cos(a+rise*3.));
        heat=clamp(1.-age-.23*position.y,0.,1.);
        fade=(.87-age*.72)*smoothstep(0.,.12,age)*(1.-smoothstep(.77,1.,age));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float heat,fade;
      void main(){
        gl_FragColor=vec4(1.,.125+.76*heat,.012+.36*heat*heat,fade);
      }`
  });
  const ribbons=new T.InstancedMesh(new T.SphereGeometry(1,7,5),shader,21);
  ribbons.position.y=y;group.add(ribbons);
  return clock;
}
function fire({rod,round,beam},x,z){
  for(let i=0;i<10;i++)round(x+.49*sin(i*.628),.094,z+.49*cos(i*.628),.17,.13,.149,0x544b43);
  for(let i=0;i<5;i++){
    const a=i*2.51;
    beam([x-.45*sin(a),.117,z-.45*cos(a)],[x+.4*sin(a),.27,z+.4*cos(a)],.072,bark);
  }
  rod(x,.178,z,.29,.042,ember);
}
function camp(b){
  const {box,beam,round,rod}=b;
  for(const k of [-1,1]){
    for(const z of [-1.12,1.12])beam([k*1.27,-.12,z],[0,2.06,z],.066,oak);
    box(.67*k,.98,0,2.41,.062,2.36,cloth,0,0,-k*.99);
    for(let j=0;j<7;j++){
      const z=1.04-j*.35;
      box(.47*k,1.369+.063*sin(j*3.4+k),z,1.47+.2*cos(j*5),.073,.36,snow,0,0,-k*.99);
    }
    for(const z of [-.82,.8]){
      beam([k*.95,.66,z],[k*1.57,0,z*1.3],.014,cream);
      rod(k*1.57,.053,z*1.3,.04,.34,bark,0,.19*k);
    }
  }
  for(let j=0;j<11;j++)box(0,.088+j*.17,-1.09,2.38-j*.215,.18,.082,j%2?bark:oak);
  rod(0,2,0,.078,2.8,bark,PI/2);
  round(0,2.058,0,.183,.084,1.37,snow);
  box(0,.095,.02,1.64,.154,2,0x364640);
  rod(-.36,.31,-.59,.19,.8,0xa1744d,0,PI/2);
  for(const x of [-.61,-.128])rod(x,.31,-.59,.2,.066,iron,0,PI/2);
  rod(0,1.71,1.31,.016,.53,iron);
  rod(0,1.55,1.31,.082,.225,ember);rod(0,1.41,1.31,.114,.055,iron);
  b.cone(0,1.72,1.31,.144,.12,brass);

}
function equipment(b,k){
  const {rod,box,beam,cone,round}=b;
  if(k==='case'){
    box(0,.35,0,1.42,.73,.76,green);
    for(const x of [-.51,.51])box(x,.37,0,.105,.78,.8,brass);
    for(const y of [.07,.55])box(0,y,0,1.5,.071,.83,iron);
    for(const z of [-.403,.403])box(0,.54,z,.19,.234,.04,brass);
    round(.17,.74,-.05,.56,.064,.31,snow);
  }else if(k==='thaw'){
    rod(0,.24,0,.63,.28,iron);
    for(let j=0;j<12;j++){
      const x=sin(j*.524),z=cos(j*.524);
      cone(x*.56,.5,z*.56,.106,.31,brass);
      cone(x*.345,.71,z*.345,.238,1.12+.42*sin(j*3.51),j%2?0x5197b9:blue);
    }
  }else if(k==='stove'){
    rod(0,.32,0,.486,.77,iron);
    for(const y of [.17,.71])rod(0,y,0,.54,.08,brass);
    rod(0,.76,0,.42,.12,ember);
  }else if(k==='vent'||k==='reset'){
    rod(0,.8,0,.54,1.73,green);
    for(const y of [.09,.32,1.27,1.64])rod(0,y,0,.579,.068,brass);
    for(const d of [-1,1]){
      rod(.69*d,.59,0,.104,1.25,iron);
      rod(.53*d,1.22,0,.114,.53,brass,0,PI/2);
      rod(0,.85,d*.52,.395,.17,iron,PI/2);
      rod(0,.85,d*.62,.346,.066,0xc6c1a2,PI/2);
      for(let i=-6;i<=6;i++){
        const a=i*.29;
        beam([.235*sin(a)*d,.85+.235*cos(a),d*.659],[.314*sin(a)*d,.85+.314*cos(a),d*.659],
          i>=2?.023:.012,i>=2?0x1a6950:iron);
      }
      rod(0,.85,d*.676,.043,.052,iron,PI/2);
    }
    rod(0,1.81,0,.22,.32,iron);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      rod(.34*sin(a),1.85,.34*cos(a),.046,.437,brass);
    }
    rod(0,2.08,0,.4,.089,brass);
  }else{
    const h=k==='laser'?1.45:k==='howl'?3.1:1.7;
    for(let i=0;i<3;i++)beam([.58*sin(i*2.094),0,.58*cos(i*2.094)],[0,.91,0],.044,brass);
    rod(0,h*.5,0,.111,h,iron);
    for(const y of [.079,.8,h-.24])rod(0,y,0,.153,.084,brass);
    if(k==='laser'){
      cone(0,h+.375,0,.43,.765,blue);rod(0,h,0,.44,.069,brass);
      for(let i=0;i<6;i++)beam([.411*sin(i*PI/3),h, .411*cos(i*PI/3)],[0,h-.56,0],.095,green);
    }else{
      rod(0,h,0,.203,.44,k==='howl'?blue:ember);cone(0,h+.315,0,.34,.24,brass);
      if(k==='howl')for(const d of [-1,1])beam([0,h-.41,0],[.603*d,h+.22,0],.065,brass);
    }
  }
}

// Only nearby stands need transforms. Clones share the original geometry
// and shader, including the winter light and shadows used by the towns.
export function outdoorArt(parent,sun){
  const model=build=>{
    const b=batch(parent,sun,origin,0);build(b);
    const group=b.finish();group.visible=false;return group;
  };
  const stands=[cedar,winterberry,reel].map(f=>[model(f)]);
  const shelter=model(camp),lamp=glow(shelter),pit=model(b=>fire(b,0,0)),hearth=glow(pit);
  const sparks=Array.from({length:9},()=>glow(pit));
  const machines={};
  for(const k of ['case','vent','stove','howl','laser','thaw','signal']){
    machines[k]=model(b=>equipment(b,k));
  }
  const campFire=flames(pit,.23),stoveFire=flames(machines.stove,.85);
  machines.reset=machines.vent;
  const hands=[-1,1].map(d=>{
    const b=batch(machines.vent,sun,origin,.85);
    b.beam([0,-.065,0],[0,.271,0],.019,0x842016);
    const hand=b.finish();hand.position.z=d*.68;
    return {hand,d};
  });
  const beacon=glow(parent),mark=glow(parent);
  const plume=Array.from({length:6},()=>glow(parent));
  const place=(o,p,yaw=0)=>{
    o.visible=true;o.position.set(p.x,ground(p.x,p.z),p.z);o.rotation.y=yaw;
  };
  let lastTiles,lastReady,lastPatch,deadline=0,lastTime=-1;
  return (s,t)=>{
    const {ready,camp}=s.outfit;
    campFire.value=stoveFire.value=t;
    if(lastTiles!==s.tiles||ready!==lastReady||lastPatch!==s.outfit.xp||s.time>=deadline||s.time<lastTime){
      lastTiles=s.tiles;lastReady=ready;lastPatch=s.outfit.xp;
      deadline=s.time+.35;
      const counts=[0,0,0];
      for(const p of patches){
        if(distance(s,p)>43||!available(s,p))continue;
        const pool=stands[p.material],i=counts[p.material]++;
        if(!pool[i]){
          pool[i]=pool[0].clone();parent.add(pool[i]);
        }
        place(pool[i],p,1.74*p.patch+.47);
      }
      stands.forEach((pool,k)=>{for(let j=counts[k];j<pool.length;j++)pool[j].visible=false;});
    }
    lastTime=s.time;
    const pin=s.waypoint;
    if(pin?.patch!=null&&distance(s,pin)<43){
      mark(pin.x,ground(pin.x,pin.z)+1.45+.13*sin(t*2),pin.z,.73,0xffcb61,1.17);
    }else mark(0,0,0,0,0,0);
    pit.visible=shelter.visible=!!camp&&distance(s,camp)<55;
    if(shelter.visible){
      place(shelter,camp,camp.yaw);
      lamp(0,1.55,1.36,1.25,0xffb156,1.65);
      const c=cos(camp.yaw),d=sin(camp.yaw);
      place(pit,{x:camp.x+1.25*c+1.8*d,z:camp.z-1.25*d+1.8*c});
      hearth(0,.41,0,1.27,0xffad42,(1.14+.21*sin(t*19))*(1-.64*s.sky.day));
      sparks.forEach((spark,i)=>{
        const u=(.64*t+i/9)%1;
        spark(.19*sin(i*7+u*6)+u*u*.38,.51+1.24*u,.2*cos(i*9),.084,ember,4*(1-u));
      });
    }
    for(const o of Object.values(machines))o.visible=false;
    const p=activeEvent(s)?pin:s.events.signal;
    const k=p?.action??'signal',vent=k==='vent'||k==='reset';
    if(p&&distance(s,p)<62){
      if(machines[k])place(machines[k],p,.35);
      if(vent)for(const {hand,d} of hands)hand.rotation.z=-1.71*d*(k==='vent'?pressure(s):.78);
      const h=vent?1.87:k==='howl'?3.1:k==='laser'?1.45:k==='signal'?1.7:1;
      const col=vent?k==='reset'||valveOpen(s)?0x39ff98:0xff4423:
        k==='howl'||k==='laser'||k==='thaw'?blue:0xff9e26;
      const y=ground(p.x,p.z)+h;
      beacon(p.x,y,p.z,vent?1.43:1.18,col,1.9+.12*sin(t*7));
      plume.forEach((puff,i)=>{
        const u=(t*.48+i/6)%1;
        const steam=vent||k==='stove';
        puff(p.x+.78*u*u,y+.25+u*(steam?2.5:4.5),p.z+.1*sin(i*8+u*6),
          steam?.27+.87*u:.71+u,steam?0xc8dfed:col,(1-u)*(steam?.34:k==='signal'?.85:.23));
      });
    }else{
      beacon(0,0,0,0,0,0);
      for(const puff of plume)puff(0,0,0,0,0,0);
    }
  };
}
