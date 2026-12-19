import * as T from '../vendor/three.module.min.js';
import {ease,mix,openingLength} from './motion.js';
import {clamp} from './mechanics.js';

const V=T.Vector3;
const eye=new V(),target=new V(),from=new V();

// A continuous move on the wolf's left side. Aim in rig coordinates so the
// lens follows the eye through the first breath, independent of viewport size.
export function openingShot(rig,camera,t=openingLength){
  const a=camera.aspect;
  const reveal=ease(.54,2.64,t),rise=ease(2.1,4.91,t);
  const profile=ease(4.08,6.58,t),track=ease(6.23,openingLength,t);
  const portrait=1-ease(.54,1.28,a);
  rig.eyes[0].optic.getWorldPosition(eye);
  rig.root.worldToLocal(eye);
  target.set(1.605,.35+ease(1.4,2.81,t)*.56,-.07);
  target.lerp(new V(.61,1.38,-.11),rise);
  target.lerp(new V(-.074,1.25,0),profile);
  target.lerp(new V(mix(1.08,.16,portrait),mix(1.07,-.36,portrait),0),track);
  target.lerp(eye,1-reveal);
  let distance=.64+reveal*2.1+rise*2.22+profile*.27+track*1.53;
  const horizontal=mix(.46,.89,profile)+.43*rise*(1-profile);
  distance*=Math.max(1,horizontal*1.36/a)*(1+.16*ease(1.15,.8,a)*profile);
  // A close portrait needs a little more room at the sides of the face.
  distance+=portrait*reveal*(1-profile)*.86;
  target.x+=portrait*reveal*(1-profile)*.176;
  target.y+=reveal*(1-rise)*.113;
  const azimuth=.563-.286*reveal+.47*rise-.70*profile-.886*track;
  const elevation=.036+.069*reveal-.21*rise+.047*profile+.257*track;
  from.set(Math.sin(azimuth),elevation,-Math.cos(azimuth)).multiplyScalar(distance).add(target);
  rig.root.localToWorld(target);rig.root.localToWorld(from);
  camera.fov=31+9*reveal+4*rise+2*track;
  camera.position.copy(from);camera.lookAt(target);
  return target;
}

export function createEffects(){
  const p=new V(),v=new V(),axis=new V(),muzzle=new V();
  const flakes=Array.from({length:230},(_,i)=>{
    const a=13.87*i,r=i%11/11,head=i>=98;
    return {
      time:head?4.88+r*.38:1.77+r*1.26,
      origin:new V(head?Math.cos(a)*.28:Math.sin(a)*.91,.12+.057*Math.cos(3*a),Math.sin(a)*.32),
      velocity:new V(Math.cos(a)*1.54,.43+r*1.61,Math.sin(a)*1.67),
      life:.59+(i%17)*.037,
      head
    };
  });
  // Sample rigid body space at detachment, then integrate in world space.
  function emit(rig,k){
    for(const particle of flakes){
      const age=k-particle.time;
      if(age<0){particle.start=null;continue;}
      if(!particle.start&&age<particle.life){
        particle.start=particle.origin.clone();
        if(particle.head)rig.head.localToWorld(particle.start);
        else{
          particle.start.y+=.44;
          rig.body.localToWorld(particle.start);
        }
      }
    }
  }
  function overlay(canvas,rig,cam,k){
    const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
    const f=h*.5/Math.tan(cam.fov*Math.PI/360);
    function project(point){
      p.copy(point).applyMatrix4(cam.matrixWorldInverse);
      if(p.z>-.05)return false;
      p.set(w*.5-p.x*f/p.z,h*.5+p.y*f/p.z,-f/p.z);
      return true;
    }
    function mist(x,y,r,rgb,a){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba('+rgb+','+a+')');
      g.addColorStop(.26,'rgba('+rgb+','+.41*a+')');
      g.addColorStop(1,'rgba('+rgb+',0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const {anchor,side,r,delay} of rig.lights){
      const amt=ease(delay,delay+.24,k);
      if(!amt)continue;
      anchor.getWorldPosition(v);
      if(!project(v))continue;
      axis.set(0,side?0:1,side).transformDirection(anchor.matrixWorld);
      const facing=axis.dot(v.subVectors(cam.position,v).normalize());
      if(facing<.16)continue;
      const strength=clamp(facing*1.6-.28,0,1)*amt;
      const size=clamp(p.z*r*.74,3,h*.31);
      const optic=delay<.2,flash=optic?Math.exp(-((k-.58)**2)*13):0;
      mist(p.x,p.y,size*2.4,'255,118,20',strength*(optic?.36:.28));
      mist(p.x,p.y,size*.7,'255,190,70',strength*(.42+.48*flash));
      if(flash>.02){
        const flare=ctx.createLinearGradient(0,0,w,0);
        flare.addColorStop(0,'#ff9e2900');flare.addColorStop(.5,'#ffe8a1');flare.addColorStop(1,'#ff9e2900');
        ctx.globalAlpha=.52*flash*strength;ctx.fillStyle=flare;ctx.fillRect(0,p.y-1,w,2);
        ctx.globalAlpha=1;
      }
    }
    for(const particle of flakes){
      const age=k-particle.time;
      if(age<0||age>particle.life||!particle.start)continue;
      v.copy(particle.start).addScaledVector(particle.velocity,age);
      v.y-=3.74*age**2;
      if(v.y<0||!project(v))continue;
      const r=clamp(p.z*.004,1,5);
      ctx.fillStyle='rgba(187,227,255,'+.76*(1-age/particle.life)+')';
      ctx.fillRect(p.x,p.y,r,r*1.6);
    }
    rig.breath.getWorldPosition(muzzle);
    axis.set(1,0,0).transformDirection(rig.jaw.matrixWorld);
    for(const start of [1.27,5.76]){
      for(let i=0;i<28;i++){
        const age=k-start-i*.018;
        if(age<0||age>1.08)continue;
        v.copy(muzzle).addScaledVector(axis,.08+age*.84);
        v.y+=age*(.23+.14*Math.cos(i*1.27));v.x+=age*.19*Math.sin(i*.8);
        if(project(v))mist(p.x,p.y,(.033+.248*age)*p.z,'170,219,245',.049*(1-age/1.08));
      }
    }
    ctx.restore();
  }
  return {emit,overlay};
}
