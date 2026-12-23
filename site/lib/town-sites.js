import {city} from './geography.js';
import {lots} from './downtown.js';

// South-facing entrance on the north sidewalk of Scott Street.
const office=lots.find(p=>p.lot==='clinic');
export const clinic={x:office.x,z:office.z+office.d+1.7,store:'clinic',
  name:'Grounding Stone Counseling',tip:'North Wausau · Mental health clinic · Amanda, LCSW'};
export const amanda={name:'Amanda',job:'Mental health therapist (LCSW)',area:'Wausau',
  coat:0x187662,hair:0x2b191e,open:8,close:18,
  tip:'I own Grounding Stone Counseling. Look for the green and white building on Scott Street.'};
// Metres. Keep the upper edge of the rink south of the fuse. The two
// generator pads stay dry until the player has started the generator.
export const rink={x:city.x,z:city.z+2,w:7.35,d:5.1};
export const skating=(s,x,z)=>s.relay.city&&Math.abs(x-rink.x)<rink.w&&Math.abs(z-rink.z)<rink.d;
export const hut={x:city.x-4.5,z:city.z-10.25,w:2.81,d:1.45,h:3.97,fixture:'warming'};
export const warming={x:hut.x,z:hut.z+3.05,store:'warming',name:'400 Block warming house',tip:'Warmth and stamina'};
export const supper={x:182,z:-116,w:5.8,d:3.9,h:5.5,fixture:'musky'};
export const musky={x:supper.x,z:-109,store:'musky',name:'Rusty Musky Supper Club',tip:'Lakeside refuge'};
export const pickup={x:259,z:-113,w:2.7,d:1.08,h:2.25,fixture:'pickup'};
export const loggingRig={x:262,z:-102,w:5.2,d:1.2,h:3.5,fixture:'logging'};
export const sleds={x:191,z:-112.7,w:1.4,d:1.55,h:1.3,fixture:'sleds'};
export const stranded={x:pickup.x,z:musky.z,name:'Stranded travelers'};
export const poles=[196,212,228,244].map((x,i)=>({x,z:-112.3,w:i===3?.67:.22,d:i===3?.55:.22,h:7.6,
  fixture:'pole',number:i+1,name:i===3?'Transformer':'Pole '+(i+1)}));
// Use local heights for ray tests but one continuous footprint for
// movement. Pushing out of a seam must not put the wolf in the next drift.
const bank={x:220.75,z:-104.6,w:27.5,d:1.22};
export const banks=Array.from({length:10},(_,i)=>({x:bank.x+(i-4.5)*5.5,z:bank.z,w:2.75,d:bank.d,
  h:2.1+.41*Math.sin(i*4),fixture:'snowbank',footprint:bank}));
export const carvings=[-1,1].map(side=>({x:city.x+side*10.2,z:city.z+2.9,w:.89,d:.77,h:2.12,fixture:side<0?'snowman':'snowbear'}));
export const townProps=[hut,supper,...carvings,...poles,...banks];
export const roadClear=(x,z)=>x>173&&x<251&&Math.abs(z-musky.z)<6.6||
  Math.abs(x-supper.x)<10&&z>supper.z-7.5&&z<musky.z+14||Math.hypot(x-260,z-musky.z)<14;
export const blackout=s=>s.lastCall?.step>0&&s.lastCall.step<=4;
export function byFire(s){
  return (s.relay.city&&Math.hypot(s.x-warming.x,s.z-warming.z)<3)||
    (!blackout(s)&&Math.hypot(s.x-musky.x,s.z-musky.z)<3);
}
