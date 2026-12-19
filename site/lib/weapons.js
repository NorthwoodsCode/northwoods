import * as T from '../vendor/three.module.min.js';
import {clamp,inRange,targetHeight} from './mechanics.js';

const {sin,cos,PI}=Math;
const colors=[0xffb645,0xffe8a6,0xff8416];
const cyan=0x5eeeff,gold=0xffbf43;
const laserDuration=.26;

// Positions are in the same moving frame as the wolf. Projectiles keep
// their original line when the player changes lanes after pulling the trigger.
export function trajectory(shot,time,offset=0){
  const {time:start,hitAt,x,y,distance,endX,points,weapon}=shot;
  const f=start===hitAt?1:clamp((time-start-offset)/(hitAt-start),0,1);
  const lift=weapon===2?(points?2.4:4.6)*f*(1-f):0;
  return [x+(endX-x)*f,y+((points?targetHeight:.07)-y)*f+lift,
    10*(time-start)-1.6-(distance-10*start-1.6)*f];
}

function mesh(parent,geometry,material){
  const object=new T.Mesh(geometry,material);
  parent.add(object);return object;
}

export function glow(parent){
  const ball=mesh(parent,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{light:{value:new T.Color()}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=position.xy;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform vec3 light;
      varying vec2 st;
      void main(){
        float d=length(st);
        float energy=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(light,energy);
      }`
  }));
  return (x,y,z,size,color,power,stretch=1)=>{
    ball.visible=power>0;
    ball.position.set(x,y,z);ball.scale.set(size*stretch,size,1);
    ball.material.uniforms.light.value.setHex(color).multiplyScalar(power);
  };
}

function crystal(parent){
  const group=new T.Group();parent.add(group);
  const shard=new T.OctahedronGeometry(1);
  const glass=new T.MeshStandardMaterial({roughness:.19,flatShading:true,metalness:.26});
  const core=new T.Group();group.add(core);
  for(const side of [-1,0,1]){
    const ice=mesh(core,shard,glass);
    ice.position.set(side*.2,side?-.12:0,.04*side);
    ice.rotation.set(side*.21,.43+side*.71,-.37*side);
    ice.scale.set(.26,side?.42:.7,.27);
  }
  const rim=new T.MeshBasicMaterial({side:T.DoubleSide});
  const halo=mesh(group,new T.RingGeometry(.73,.755,64),rim);
  for(let i=0;i<4;i++){
    const arc=mesh(halo,new T.RingGeometry(.74,.82,8,1,i*PI/2-.17,.34),rim);
    arc.position.z=.008;
  }
  const shine=glow(group);
  return (run,target,reduce)=>{
    group.visible=!!target;
    if(!target)return;
    const z=run.time*10-target.distance;
    const size=clamp((-z-1.7)/1.3,0,1)*clamp((43+z)/6,0,1);
    group.position.set(target.lane*3.1,targetHeight,z);
    group.scale.setScalar(size);
    const color=target.points>100?gold:cyan,locked=inRange(run,target);
    glass.color.setHex(color);glass.emissive.setHex(color).multiplyScalar(.27);
    core.rotation.y=reduce?.4:run.time*1.84;
    rim.color.setHex(color).multiplyScalar(locked?2.2:.55);
    halo.scale.setScalar(locked?1:1.19);
    shine(0,0,.1,1.54,color,locked?1.35:.63);
  };
}

// A hot core and a much wider falloff keep a beam visible on both the
// direct mobile pass and the HDR pass, including the ice mirror camera.
export function bolt(parent){
  const axis=new T.Vector3(0,1,0),delta=new T.Vector3();
  const group=new T.Group();parent.add(group);
  const tube=new T.CylinderGeometry(1,1,1,10,1,true);
  const core=mesh(group,tube,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  const aura=mesh(group,tube,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{tint:{value:new T.Color()}},
    vertexShader:`
      varying vec3 p,n,axis;
      void main(){
        p=(modelViewMatrix*vec4(position,1.)).xyz;
        n=normalMatrix*normal;
        axis=normalize(modelViewMatrix[1].xyz);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p,n,axis;
      uniform vec3 tint;
      void main(){
        vec3 sight=normalize(axis*dot(axis,p)-p);
        float f=max(0.,dot(sight,normalize(n)));
        gl_FragColor=vec4(tint,.46*pow(f,7.));
      }`
  }));
  const flash=glow(group);
  return (a,b,weapon,power,vision)=>{
    group.visible=power>0;
    if(!group.visible)return;
    delta.subVectors(b,a);
    const length=delta.length(),radius=[.024,.027,.067][weapon]*(vision?.33:1);
    group.position.copy(a).lerp(b,.5);
    group.quaternion.setFromUnitVectors(axis,delta.normalize());
    core.scale.set(radius,length,radius);
    core.material.color.setHex(weapon===0?0xffdc8a:colors[weapon]).multiplyScalar(2.7);
    core.material.opacity=power;
    aura.scale.set(radius*9,length,radius*9);
    aura.material.uniforms.tint.value.setHex(colors[weapon]).multiplyScalar((vision?.75:1.7)*power);
    flash(0,-length*.5,0,.36,colors[weapon],vision?0:power*1.35);
  };
}

export function weaponEffects(route,wolf){
  const group=new T.Group();group.name='Ice targets and fire';route.add(group);
  const targets=[crystal(group),crystal(group)];
  const rays=[bolt(group),bolt(group)],a=new T.Vector3(),b=new T.Vector3();
  const flare=glow(group),blast=glow(group);
  const flame=Array.from({length:6},()=>glow(group));
  const steam=Array.from({length:5},()=>glow(group));
  const fireball=mesh(group,new T.SphereGeometry(.166,12,10),new T.MeshBasicMaterial({color:0xffea99}));
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),256);
  sparks.frustumCulled=false;group.add(sparks);
  const particle=new T.Object3D(),tint=new T.Color();
  function chip(x,y,z,s,r,color,stretch=1){
    if(y<0||sparks.count>=sparks.instanceMatrix.count)return;
    particle.position.set(x,y,z);particle.rotation.set(r,r*2,r*.44);
    particle.scale.set(s,s*stretch,s*.61);particle.updateMatrix();
    sparks.setColorAt(sparks.count,tint.setHex(color).multiplyScalar(1.7));
    sparks.setMatrixAt(sparks.count++,particle.matrix);
  }
  return (run,reduce,vision,show)=>{
    group.visible=show&&(run.time>0||run.fired>0);
    if(!group.visible)return;
    const t=run.time;
    const visible=run.targets.filter(c=>t<c.hitAt&&c.distance-10*t>1.7&&c.distance-10*t<43);
    targets.forEach((draw,i)=>draw(run,visible[i],reduce));
    let pulse,impact,hiss;
    sparks.count=0;
    for(const shot of run.shots){
      const {weapon,points,endX,distance,hitAt}=shot;
      const age=t-hitAt;
      if(weapon===0?t-shot.time<laserDuration:age<0)pulse=shot;
      if(age<0)continue;
      if(age<.36)impact=shot;
      if(weapon===2&&age<.68&&!reduce)hiss=shot;
      if(reduce||age>(points?1.1:.56))continue;
      // Emit from a fixed point on the road. The crystals splinter into
      // blue facets, while glancing misses ricochet across the lake.
      const count=points?42:14;
      for(let i=0;i<count;i++){
        const r=shot.id*4+i*2.4,hot=i%3===0,travel=age*(1.3+2.8*sin(i*13)**2);
        const y=(points?targetHeight:.06)+age*((points?-1.8:.55)+(points?5.7:2.6)*cos(i*5.76)**2)-4.905*age*age;
        const size=(points&&!hot?.078:.027)*(1-age/(points?1.1:.56));
        const color=hot?colors[weapon]:i%2?0x9bebff:0xe8ffff;
        chip(endX+sin(r)*travel,y,10*t-distance+cos(r)*travel,size,r+age*11,color,hot?3:1.6);
      }
    }
    rays.forEach(draw=>draw(null,null,0,0));
    flare(0,0,0,0,0,0);blast(0,0,0,0,0,0);fireball.visible=false;
    if(pulse){
      const {weapon}=pulse;
      const power=reduce?.43:weapon===0?1-((t-pulse.time)/laserDuration)**2:1;
      b.fromArray(trajectory(pulse,t));
      if(weapon===0){
        for(const [i,side] of [-1,1].entries()){
          if(vision)a.set(run.position*3.1+side*.38,.95,-.23);
          else wolf.body.localToWorld(a.set(.52,.49,side*.58));
          rays[i](a,b,weapon,power,vision);
        }
      }else if(weapon===1){
        a.fromArray(trajectory(pulse,t,.026));
        rays[0](a,b,weapon,power,vision);
      }
      if(weapon===2){
        fireball.visible=true;fireball.position.copy(b);
        if(!reduce)for(let i=0;i<34;i++){
          const u=i/34,back=trajectory(pulse,t,.095*u);
          chip(back[0]+sin(i*59)*u*.32,back[1]+cos(i*21)*u*.27,back[2],.055*(1-u),i+t*34,
            i%3?0xff6617:0xffb52b,1.7);
        }
      }
      flare(b.x,b.y,b.z,weapon===2?.87:.43,colors[weapon],(vision?.9:1.7)*power);
    }
    // Sample progressively older positions for a curved, cooling tail.
    flame.forEach((draw,i)=>{
      if(!fireball.visible||reduce)return draw(0,0,0,0,0,0);
      const u=(i+1)/flame.length;
      const [x,y,z]=trajectory(pulse,t,u*.061);
      draw(x,y,z,.44-.22*u,i<2?0xffc252:0xff4c12,1.5-u);
    });
    steam.forEach((draw,i)=>{
      if(!hiss)return draw(0,0,0,0,0,0);
      const age=t-hiss.hitAt;
      const x=hiss.endX+age*(i*.55-.96);
      const y=(hiss.points?targetHeight:.05)+age*(.9+.5*sin(i*7.4));
      draw(x,y,10*t-hiss.distance+age*cos(i*3.7),.43+age*1.4,0xbde5ff,.34*sin(PI*age/.68));
    });
    if(impact){
      const age=t-impact.hitAt;
      const power=(1-age/.36)**2*(reduce?.25:1);
      blast(impact.endX,impact.points?targetHeight:.07,10*t-impact.distance,
        (impact.points?1.64:.88)+age,colors[impact.weapon],power*(vision?.72:2),1.55);
    }
    sparks.visible=sparks.count>0;
    if(sparks.visible)sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true;
  };
}

// Canvas fallback uses the same aim, flight time and impact coordinates.
export function drawFire(ctx,run,project,reduce){
  ctx.save();
  ctx.lineWidth=2;
  for(const target of run.targets){
    const z=run.time*10-target.distance;
    if(target.hitAt<=run.time||z< -43||z> -1.7)continue;
    const [x,y]=project(target.lane*3.1,targetHeight,z);
    const r=Math.abs(y-project(target.lane*3.1,targetHeight+.68,z)[1]);
    ctx.strokeStyle=target.points>100?'#ffbd51':'#75f7ff';
    ctx.fillStyle=ctx.strokeStyle;
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.52,y);
    ctx.lineTo(x,y+r);ctx.lineTo(x-r*.52,y);ctx.fill();
    if(inRange(run,target)){
      ctx.beginPath();ctx.arc(x,y,r*1.22,0,PI*2);ctx.stroke();
    }
  }
  for(const shot of run.shots){
    const age=run.time-shot.hitAt,laser=shot.weapon===0;
    if(age>.38)continue;
    const [x,y]=project(...trajectory(shot,run.time));
    const color=['#ffb131','#fff3b8','#ff6521'][shot.weapon];
    ctx.strokeStyle=ctx.fillStyle=ctx.shadowColor=color;
    ctx.shadowBlur=reduce?0:11;
    ctx.lineWidth=shot.weapon===2?6:2;
    if(laser?age<laserDuration:age<0){
      ctx.beginPath();
      if(laser){
        for(const side of [-1,1]){
          ctx.moveTo(...project(shot.x+side*.52,shot.y,-.5));ctx.lineTo(x,y);
        }
      }else{
        ctx.moveTo(...project(...trajectory(shot,run.time,.045)));ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    const r=age<0?(shot.weapon===2?8:2):3+age*35;
    ctx.beginPath();ctx.arc(x,y,r,0,PI*2);
    if(age<0)ctx.fill();else ctx.stroke();
  }
  ctx.restore();
}
