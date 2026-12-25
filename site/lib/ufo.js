import {distance,ground,inBounds} from './region.js';
import {clearSight,clearStep} from './navigation.js';
import {quip} from './chatter.js';
import {rumors} from './rumors.js';

const {sin,cos,exp,min,max}=Math;
const pasture=rumors.find(p=>p.rumor==='saucer');
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};

// Look for a gap in the trees in the actual viewing direction. On a
// bend the next clearing can be a little off the axis of the sled.
function opening(s,side){
  const eye={x:s.x,y:ground(s.x,s.z)+1.6,z:s.z};
  for(const range of [23,18,14])for(const turn of [0,.14,-.14,.27,-.27]){
    const yaw=s.yaw+side*turn,x=s.x+range*sin(yaw),z=s.z-range*cos(yaw);
    if(!inBounds(x,z)||!clearStep(s,x,z,2))continue;
    const floor=ground(x,z),y=max(floor+5.8,eye.y+3.3);
    if(y-eye.y>range*.34||!clearSight(s,eye,{x,y,z},range,.55))continue;
    return {x,y,z};
  }
}

function busy(s){
  return s.room||s.stage===2||s.boss||s.events.run||s.sled?.flight||distance(s,pasture)<52;
}

// Both flybys and scans can pick Timber up, even while pacing a moving sled.
// The button and the input handler use the same live window.
export function hijackSeconds(s){
  const p=s.ufo;
  if(!p?.arrived||busy(s)||s.sled?.sinking||s.lift||s.vertical||s.dash>s.time||!inBounds(p.x,p.z))return 0;
  return max(0,Math.ceil(p.duration-p.age));
}

// Count outdoor play time only. Save the delay across short sessions,
// but never restore a ship in flight or take over the player's pin.
export function ufoStep(s,dt,reduce,random=Math.random){
  if(busy(s)){s.ufo=null;return;}
  if(!s.ufo){
    const m=s.events;
    m.ufoWait??=32+random()*45;
    m.ufoWait=max(0,m.ufoWait-dt);
    if(m.ufoWait>0||s.time<s.until||s.aim||s.sky.storm>.65)return;
    const side=random()<.5?-1:1,spot=opening(s,side);
    if(!spot){m.ufoWait=2+random()*3;return;}
    const scan=random()<.65;
    s.ufo={...spot,spot,side,scan,species:'UFO',age:0,yaw:s.yaw,check:.22,
      duration:(scan?13:9)+random()*5};
    m.ufoWait=100+random()*120;
  }
  const p=s.ufo,entering=p.age===0;
  p.age+=dt;
  const left=p.duration-p.age;
  if(left<=0||distance(s,p.spot)>65){s.ufo=null;return;}
  // Pace a moving rider for the first part of the encounter, then break
  // away. Stopping or turning the camera leaves the ship in world space.
  if(s.pace>2&&p.age<p.duration*.6&&p.age>=p.check){
    p.check=p.age+.22;
    const spot=opening(s,p.side);
    if(spot)p.spot=spot;
  }
  const t=reduce?0:p.age;
  const approach=reduce?0:1-smooth(t/1.65),leave=reduce?0:smooth(1-left/2);
  const sweep=reduce||p.scan?0:sin(2*Math.PI*t/p.duration)*3.8;
  const lateral=p.side*(sweep+14*approach-23*leave);
  const blend=entering?1:1-exp(-dt*5);
  p.x+=(p.spot.x+lateral*cos(p.yaw)-p.x)*blend;
  p.z+=(p.spot.z+lateral*sin(p.yaw)-p.z)*blend;
  p.floor=ground(p.x,p.z);
  const altitude=max(p.spot.y,p.floor+5.4)+.28*sin(1.7*t)+12*approach+29*leave;
  p.y+=(altitude-p.y)*blend;
  p.spin=t*.87;
  p.beam=p.scan?(reduce?1:smooth((t-1.3)/.8)*smooth((left-1.8)/.85)):0;
  // Let it descend into the frame before offering the choice. Opening the
  // camera freezes the world at exactly the moment the player taps.
  p.arrived=reduce||t>1.9;
  if(!p.notice&&p.arrived&&left>4&&s.time>=s.until){
    p.notice=(p.scan?'UFO scan':'UFO flyby')+' · Hijack or take a photo';
    s.message=p.notice;s.until=s.time+4;
    quip(s,'saucer');
  }
}
