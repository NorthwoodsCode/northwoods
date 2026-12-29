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
  const busy=tilt||running||key?.reaction||action.wave||skate;
  const routine=busy?null:key?.carry||(key?.visitor?'chat':key?.task);
  const cycle=key?.breakTime&&t?1-max(0,key.wait)/key.breakTime:0;
  return {routine,cycle,x,z,yaw,coat,step:t?step:0,size,tilt,lift,key,t,distance,season:s.season,explore:true,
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
  const walking=p.phase!=null&&!seat&&!tilt;
  const routine=p.routine,cycle=p.cycle??0;
  const sip=routine==='coffee'?Math.max(0,Math.min(1,(cycle-.18)*4,(.84-cycle)*4)):0;
  const push=routine==='shovel'?.5-.5*cos(6*PI*cycle):0;
  const check=routine==='phone',chat=routine==='chat';
  const lead=walking?sin(p.phase):0;
  const idle=p.explore&&!seat&&!sleep&&!tilt&&!skate&&!wave&&!p.pose;
  const settle=idle&&!walking&&!step?(.48+.15*sin(t*1.3+phase))*(a.id%2?1:-1):0;
  const walk=abs(step)*(.34+.19*run);
  hip.position.y=.92-(seat?0:.817*(1-cos(walk+.68*crouch)));
  hip.position.x=.043*settle+.025*lead;
  hip.position.z=idle?.013*step:0;
  hip.rotation.set(.024*push,-.105*step+.06*settle,.039*step-.038*settle);
  if(walking)hip.position.y+=.014*run*cos(2*p.phase)-.008;
  hip.position.y-=.097*push;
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
  if(idle){
    chest.rotation.x+=.029+.024*a.age+.46*push-.025*sip;
    chest.rotation.y+=.07*settle+.13*push;
    chest.rotation.z+=.058*settle;
    head.rotation.x+=check?.32:-.17*sip-.17*push;
    head.rotation.y+=check?.16:chat?.09*breath:.018*lead+.17*sip;
    if(chat)head.rotation.x+=.046*sin(t*5+phase);
  }
  eyes.scale.y=sleep?.04:t?1-.96*max(0,cos(t*1.87+phase))**160:1;
  jaw.rotation.x=talk*.093+(chat&&t?max(0,sin(t*13+phase))*.063:0);
  for(const {k,thigh,shin,foot,shoulder,elbow,hand} of r.limb){
    const stride=k*step,swing=p.phase==null?max(0,stride):max(0,k*cos(p.phase));
    const bend=seat?1.48:.085+swing*(.38+run*.57)+1.36*crouch+.49*push+.12*max(0,k*settle);
    const hipAngle=seat?-1.48:-stride*(.34+.19*run)-bend*.5;
    bones[thigh].rotation.set(hipAngle,0,k*(ride?.51:skate?.18+.19*max(0,stride):idle?.028:.062)-.054*settle);
    bones[shin].rotation.x=bend;
    bones[foot].rotation.set(-hipAngle-bend+.28*swing,k*(idle?.12:.015),-.023*step);
    const raised=k===wave||p.role==='host'&&!p.explore,point=p.pose==='look'||p.pose==='point'&&k===1;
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
    if(idle&&!crouch){
      spread+=.046*settle-k*.034;
      upper+=.097+.047*k*settle;fore-=.076+.09*max(0,-k*settle);
      if(k>0&&routine==='bag'){spread=.27;fore=-.12;upper=.055+.09*stride;}
      if(k>0&&routine==='coffee'){
        upper=-.18-.59*sip;fore=-1.33-1.08*sip;spread=.025;
      }else if(k>0&&check){
        upper=-.37;fore=-1.53;spread=.03;
      }else if(routine==='shovel'){
        upper=k>0?-.38+.21*push:-.91-.17*push;
        fore=k>0?-1.87-.32*push:-.19;
        spread=k*.04;
      }else if(chat&&k>0){
        upper=-.14;fore=-1.03-.28*glance;spread=.25+.08*breath;
      }
    }
    const inward=routine==='shovel'?(k>0?-.49:.39-.083*push):k>0&&idle?(check?-.36:sip?-.91*sip:0):0;
    bones[shoulder].rotation.set(upper,inward,spread,'YXZ');
    bones[elbow].rotation.set(fore,0,turn,'ZXY');
    bones[hand].rotation.set(raised?.32:0,raised?0:k*1.15,raised?.12*glance:0);
    if(p.explore&&t&&raised)bones[hand].rotation.z+=k*.24*sin(5*t+phase-.45);
  }
  if(r.tool){
    const tool=r.tool;
    // Accumulate the grip relative to the character, before world scale.
    tool.position.set(0,-.092,.017);
    for(let b=bones[r.limb[1].hand];b!==mesh;b=b.parent)
      tool.position.applyQuaternion(b.quaternion).add(b.position);
    tool.rotation.set(check?-.37:routine==='coffee'?-.56*sip:0,check?-.23:0,0);
    if(routine==='shovel'){
      tool.rotation.set(-.49-.1*push,0,-.179,'ZXY');
      tool.scale.y=(tool.position.y-.085-.13*(1-push))/(cos(tool.rotation.x)*cos(tool.rotation.z));
    }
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
    const prop=['coffee','bag','shovel','phone'].includes(p.routine)?p.routine:'';
    const identity=[a.name,a.coat,a.duty,a.season,p.slot,p.explore,prop].join('/');
    const near=pool.get(identity+'/near');
    const detail=p.detail??((p.distance??0)<(near?.used===frame-1?14:11));
    const street=!detail&&p.explore&&p.distance<34;
    let id=identity+(detail?'/near':street?'/street':'/far');
    // An incident can dispatch multiple anonymous responders of one type.
    while(pool.get(id)?.used===frame)id+='+';
    let r=pool.get(id);
    if(!r){
      r=humanModel(a,detail,ghost,detail?p.explore:street,prop);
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
