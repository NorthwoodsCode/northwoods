import * as T from '../vendor/three.module.min.js';
import {glow} from './weapons.js';
import {ground} from './region.js';
import {vehicles} from './fleet.js';

const {sin,cos,PI}=Math;
const lights=18,cyan=0x70ffec,amber=0xffbb56;

// Keep the pilot's hull separate from the temporary photographic subject.
export function pilotSaucer(p,time,reduce){
  const {x,z,heading,flight}=p,floor=ground(x,z);
  const lift=(flight?.y??floor)-floor,t=reduce?0:time;
  return {x,z,heading,floor,y:floor+lift+vehicles.ufo.hull+.08*sin(t*2.6),spin:t*(flight?1.65:.53),
    pitch:flight?.pitch??0,bank:flight?.bank??0,beam:Math.max(0,1-lift/9)*(flight?.95:.42)};
}

export function flyingSaucer(parent){
  const ship=new T.Group(),disc=new T.Group();
  parent.add(ship);ship.add(disc);
  const bright=color=>new T.MeshBasicMaterial({color});
  const alloy=color=>new T.MeshStandardMaterial({color,roughness:.29,metalness:.35,emissive:color,emissiveIntensity:.16});
  // Turn a continuous stepped profile around the vertical axis. Each
  // seam and the recessed belt remain visible from beneath the ship.
  function shell(profile,material){
    const geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48);
    disc.add(new T.Mesh(geometry,material));
  }
  const metal=alloy(0x92aabf),dark=alloy(0x18263d),rim=bright(cyan);
  shell([[0,-.7],[1.03,-.7],[1.5,-.53],[2.44,-.36],[3.04,-.2],[3.12,-.12],[3.12,.12]],dark);
  shell([[1.14,-.69],[1.32,-.61],[1.5,-.57],[1.53,-.52]],metal);
  shell([[2.14,-.43],[2.25,-.41]],rim);
  shell([[3.12,.12],[3.18,.18],[3.08,.26],[1.85,.56],[1.52,.61],[0,.61]],metal);
  shell([[3.11,-.15],[3.16,-.1],[3.16,-.064]],rim);
  shell([[1.58,.6],[1.49,.71],[1.32,.81],[0,.84]],dark);
  shell([[1.35,.78],[1.2,1.04],[.93,1.25],[.62,1.39],[0,1.46]],bright(0x48c6d8));
  shell([[0,-.84],[.58,-.84],[.87,-.71]],bright(0xcdfff4));
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(1,10,6),bright(0xffffff),lights);
  const pose=new T.Object3D();
  for(let i=0;i<lights;i++){
    const a=i*2*PI/lights;
    pose.rotation.y=a;pose.position.set(3.1*sin(a),.044,3.1*cos(a));
    pose.scale.set(.24,.095,.1);pose.updateMatrix();
    bulbs.setMatrixAt(i,pose.matrix);
    bulbs.setColorAt(i,new T.Color(i%3?cyan:amber).multiplyScalar(2));
  }
  disc.add(bulbs);
  const shaft=new T.Mesh(new T.CylinderGeometry(.64,2.65,1,40,1,true),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{power:{value:0},spin:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float power,spin;
      void main(){
        float ray=pow(.5+.5*sin(st.x*75.398+spin),8.);
        float glow=.045+.15*st.y*st.y+.064*ray;
        gl_FragColor=vec4(.2,1.,.85,power*glow*smoothstep(0.,.12,st.y));
      }`
  }));
  ship.add(shaft);
  const halo=glow(ship);
  return p=>{
    ship.visible=!!p;
    if(!p)return;
    ship.position.set(p.x,p.y,p.z);
    if(p.heading!=null){
      ship.rotation.set(p.pitch,-p.heading,p.bank,'YXZ');
      disc.rotation.set(0,p.spin,0);
    }else disc.rotation.set(.039*sin(2*p.spin),p.spin,.078*sin(p.spin),'YXZ');
    halo(0,-.79,0,2.2,cyan,.44+p.beam*.61,1.8);
    shaft.visible=p.beam>0;
    shaft.scale.y=p.y-p.floor+.5;
    shaft.position.y=-.8-shaft.scale.y/2;
    shaft.material.uniforms.power.value=p.beam;
    shaft.material.uniforms.spin.value=p.spin;
  };
}

// Canvas draws the complete silhouette at the ship's depth, so intervening
// trees and ridges occlude the hull and the beam together.
export function drawSaucer(ctx,p,point,yaw){
  const [x,y]=point(p.x,p.y,p.z),[bx,by]=point(p.x,p.floor,p.z);
  const unit=point(p.x,p.y-1,p.z)[1]-y;
  if(!(unit>0))return;
  ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
  function oval(x,y,w,h,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,PI*2);ctx.fill();
  }
  if(p.beam){
    const u=(bx-x)/unit,v=(by-y)/unit;
    const beam=ctx.createLinearGradient(0,0,u,v);
    beam.addColorStop(0,'#cdfff4dc');beam.addColorStop(1,'#34ffd929');
    ctx.globalAlpha=p.beam;ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-.65,.5);
    ctx.lineTo(u-2.6,v);ctx.lineTo(u+2.6,v);ctx.lineTo(.65,.5);ctx.fill();
    oval(u,v,2.6,.48,'#67ffdb88');ctx.globalAlpha=1;
  }
  if(p.heading!=null){
    // In chase view we see the top of the disc, including the far rim.
    ctx.rotate(-p.bank);
    const tilt=p.y>p.floor+1.5?.5-p.pitch:.24;
    oval(0,.36,2.87,2.76*tilt,'#14253a');
    oval(0,.17,3.15,3.12*tilt,'#70ffec');
    oval(0,.07,3.18,3.16*tilt,'#15293f');
    oval(0,-.15,3.15,3.08*tilt,'#90aabe');
    oval(0,-.26,2.64,2.58*tilt,'#5b7892');
    for(let i=0;i<lights;i++){
      const a=p.spin+yaw-p.heading+i*2*PI/lights;
      oval(sin(a)*3.06,-.08+3.03*tilt*cos(a),.14,.094,i%3?'#81fff2':'#ffbd61');
    }
    oval(0,-.49,1.66,1.5*tilt+.24,'#15293f');
    oval(0,-.83,1.32,.64+.59*tilt,'#48c6d8');
    oval(-.27,-1.12,.77,.23+.22*tilt,'#a6fcff');
    ctx.restore();return;
  }
  ctx.rotate(.072*sin(p.spin));
  oval(0,-.72,1.36,.74,'#73f2fd');
  oval(0,-.48,1.68,.48,'#1a3c54');
  oval(0,-.17,3.18,.59,'#a5c4d2');
  oval(0,0,3.17,.53,'#15293f');
  oval(0,.16,3.12,.45,'#70ffec');
  oval(0,.26,2.94,.46,'#25425b');
  oval(0,.48,1.65,.24,'#597591');
  ctx.shadowColor='#69ffe0';ctx.shadowBlur=unit*.45;
  oval(0,.72,.87,.17,'#ecfffb');
  for(let i=0;i<lights;i++){
    const a=p.spin+yaw+i*2*PI/lights;
    if(cos(a)>0)oval(sin(a)*3.08,-.19+.21*cos(a),.18,.094,i%3?'#81fff2':'#ffbd61');
  }
  ctx.restore();
}
