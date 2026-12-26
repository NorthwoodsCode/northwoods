import {appearance,humanModel} from './human-model.js';

const {atan2,sin,cos,abs,max,min,PI}=Math;
const clamp=(x,r)=>max(-r,min(r,x));

// A pose is transient. Never attach a mesh, portrait or animation clock to
// an actor in the traffic simulation, a story record or a saved game.
export function townPerson(s,t,x,z,yaw,coat,step,skate,size,tilt,lift,key,action={}){
  const dx=s.x-x,dz=s.z-z,distance=Math.hypot(dx,dz);
  const toward=atan2(dx,dz)-yaw;
  const nearby=distance<5&&cos(toward)>-.15&&!tilt;
  const talking=!!key?.name&&s.chatter?.caption?.who===key.name;
  const running=!!key?.reaction?.flee&&key.moving;
  const pet=t&&talking&&nearby&&!s.sled&&!s.lift&&!key.moving&&!key.reaction&&!action.wave&&
    distance<1.6&&cos(toward)>.82&&s.pace<.2;
  const greeting=pet?max(0,min(1,(t-s.chatter.caption.start)*2,(s.chatter.caption.end-t)*2)):0;
  return {x,z,yaw,coat,step:t?step:0,size,tilt,lift,key,t,distance,season:s.season,explore:true,
    greeting,role:skate?'skater':'',talking,running,look:nearby?clamp(atan2(sin(toward),cos(toward)),.79):0,
    down:nearby&&!s.sled?min(.19,.42/max(1,distance)):0,
    phase:key?.moving&&t?key.stride:undefined,...action};
}

// Rotations are relative to the parent joint. The feet counter-rotate
// under the knees. Raising a hand carries the entire sleeve and fingers.
export function poseHuman(r,p){
  const {mesh,a,hip,chest,head,eyes,jaw}=r;
  const {t=0,x=0,y=0,z=0,yaw=0,step=0,size=1,tilt=0,lift=0,look=0,down=0}=p;
  const bones=mesh.skeleton.bones;
  const phase=(a.id%103)*.14,breath=t?sin(t*2.23+phase):0,glance=t?sin(t*.93+phase):0;
  const wave=p.wave||0,sleep=p.pose==='sleep',skate=p.role==='skater',ride=p.role==='rider',seat=ride||p.seated;
  const run=p.running?1:0,talk=p.talking&&t?(.5+.5*sin(t*18+phase)*cos(t*4)):0;
  const crouch=p.greeting||0;
  const height=size*a.height,width=size*a.width;
  // The simulated impact position tracks the hips throughout a tumble.
  const offset=.92*height*sin(tilt);
  const support=.92*(abs(cos(tilt))-cos(tilt))+.25*abs(sin(tilt));
  mesh.position.set(x-offset*sin(yaw),y+lift+height*support,z-offset*cos(yaw));
  mesh.scale.set(width,height,size);
  mesh.rotation.set(tilt,yaw,0,'YXZ');
  const walk=abs(step)*(.34+.19*run);
  hip.position.y=.92-(seat?0:.817*(1-cos(walk+.68*crouch)));
  hip.rotation.set(0,-.086*step,.018*step);
  chest.rotation.set(sleep?.33:ride?.275:skate?.18:p.seated?.02:.016+run*.19+.012*breath,
    .19*step+look*.16,.014*glance+(skate?-.12*step:0));
  chest.rotation.x+=.62*crouch;
  head.rotation.set(sleep?.48+.04*breath:down+(ride?-.18:0)+.018*breath+talk*.059,
    .84*look+.076*glance-.1*step,.026*glance);
  head.rotation.x-=.31*crouch;
  if(p.explore&&t&&!seat&&!sleep&&!tilt){
    // Idle weight shift above the planted hips. A nod leads the greeting.
    const rest=(1-min(1,abs(step)))*(1-crouch);
    const rock=rest*sin(.97*t+phase);
    chest.rotation.z+=.038*rock;
    chest.rotation.y+=.057*rock;
    head.rotation.z-=.053*rock;
    head.rotation.x+=rest*(wave||p.talking?.061:.017)*sin(4.8*t+phase);
  }
  eyes.scale.y=sleep?.04:t?1-.96*max(0,cos(t*1.87+phase))**160:1;
  jaw.rotation.x=talk*.093;
  for(const {k,thigh,shin,foot,shoulder,elbow,hand} of r.limb){
    const stride=k*step,swing=p.phase==null?max(0,stride):max(0,k*cos(p.phase));
    const bend=seat?1.48:.085+swing*(.32+run*.57)+1.36*crouch;
    const hipAngle=seat?-1.48:-stride*(.34+.19*run)-bend*.5;
    bones[thigh].rotation.set(hipAngle,0,k*(ride?.51:skate?.18+.19*max(0,stride):.062));
    bones[shin].rotation.x=bend;
    bones[foot].rotation.x=-hipAngle-bend+.15*swing;
    const raised=k===wave||p.role==='host',point=p.pose==='look'||p.pose==='point'&&k===1;
    let upper=.12*stride+stride*(.17+.17*run)+.026*breath;
    let spread=k*(.15+.026*breath),fore=-.18-run*.91,turn=0;
    if(raised){
      upper=-.13;spread=k*(p.role==='host'?1.56+.19*breath:1.31);fore=-.19;
      turn=k*(1.73+(t?.44*sin(a.name==='Amanda'?t*5.7+1.8:t*4.8+phase):0));
    }else if(seat){upper=-.84;fore=-1.04;spread=k*(ride?.17:.06);}
    else if(p.pose==='counter'){upper=-.32;fore=-1.36-talk*.4;spread=k*.11;}
    else if(skate){upper=-.19;spread=k*(1.2+.19*stride);fore=-.33;}
    else if(point){upper=-1.04;fore=p.pose==='look'?-1.36:-.52;spread=k*.22;}
    else if(p.talking&&k>0){upper=-.31;fore=-.81-.32*talk;}
    if(crouch&&k>0){
      upper+=crouch*(-1.42-upper+.13*sin(7*t));fore+=crouch*(-.22-fore);
      spread-=crouch*.49;
    }
    bones[shoulder].rotation.set(upper,0,spread,'ZXY');
    bones[elbow].rotation.set(fore,0,turn,'ZXY');
    bones[hand].rotation.set(raised?.32:0,raised?0:k*1.15,raised?.12*glance:0);
    if(p.explore&&t&&raised)bones[hand].rotation.z+=k*.24*sin(5*t+phase-.45);
  }
  return mesh;
}

// One draw per visible character. Reuse both meshes near the transition
// and keep a small margin so walking at the boundary doesn't thrash the GPU.
export function cast(parent=null,ghost=false){
  const pool=new Map();
  let frame=0;
  function begin(){
    frame++;
    for(const [id,o] of pool){
      if(frame-o.used>90){o.dispose();pool.delete(id);}
      else o.mesh.visible=false;
    }
  }
  function actor(p){
    const a=appearance(p.key,p.coat,p.season,p.role);
    const identity=[a.name,a.coat,a.duty,a.season,p.slot,p.explore].join('/');
    const near=pool.get(identity+'/near');
    const detail=p.detail??((p.distance??0)<(near?.used===frame-1?14:11));
    let id=identity+(detail?'/near':'/far');
    // An incident can dispatch multiple anonymous responders of one type.
    while(pool.get(id)?.used===frame)id+='+';
    let r=pool.get(id);
    if(!r){
      r=humanModel(a,detail,ghost,p.explore);
      parent?.add(r.mesh);pool.set(id,r);
    }
    r.used=frame;r.mesh.visible=true;
    poseHuman(r,p);
    return r;
  }
  return {begin,actor,dispose(){for(const r of pool.values())r.dispose();pool.clear();}};
}

// Passengers follow the same embark/disembark state as the traffic AI.
// Seat transforms are local to the moving chassis, never the walking route.
export function occupants(s,v,t){
  if(!v.role||v.hidden||v.borrowed||v===s.sled)return [];
  const worker=s.life.workers.find(w=>w.vehicle===v);
  const unit=s.life.units.find(u=>u.vehicle===v);
  const passengers=v.route?[v]:worker?.phase==='driving'?[worker.driver]:
    unit&&['en route','returning'].includes(unit.phase)?unit.crew:[];
  const rider=v.role==='rider',sedan=v.type==='sedan',suv=v.type==='suv';
  const roof=sedan?1.36:suv?1.84:1.89;
  return passengers.map((key,i)=>{
    const coat=key.coat??0x178d9c,role=rider?'rider':'';
    const a=appearance(key,coat,s.season,role);
    const size=(rider?1:sedan?.825:.922)/a.height;
    return {key,coat,role,size,t,season:s.season,explore:true,seated:true,x:rider?0:i?-.41:.41,
      y:rider?.11:roof-1.84*a.height*size,z:rider?-.36:sedan?-.24:0,
      distance:Math.hypot(s.x-v.x,s.z-v.z)};
  });
}
