import {lookout} from './lakeland.js';
import {outpost} from './frontier.js';
// Each yard is a walkable door on an existing building. Keep the keys stable
// across saves. The three pressure gauges each have four detents.
export const worksites=[
  ['clock','Wausau','Clock house',102,-362.7,[1,3,2],'The river clock ticks again.'],
  ['winch','Tomahawk','Cable winch',99,-452.4,[3,1,1],'The winch hauls the timber clear.'],
  ['ferry','Minocqua','Boathouse',36,-461.5,[2,2,3],'The ferry boiler holds pressure.'],
  ['forge','Rhinelander','Brass foundry',183,-576.8,[3,2,1],'The crucibles glow again.'],
  ['pump','Eagle River','Ice pump',263,-678.8,[1,1,3],'Water flows under the ice.'],
  ['scope','Boulder Junction','Lookout',lookout.x,lookout.z+4,[2,3,1],'The lookout signal is lit.'],
  ['rail','Conover','Signal box',195,-830.8,[3,1,2],'The siding opens to freight.'],
  ['radio','Land O’ Lakes','Border station',outpost.x+2,outpost.z+4.2,[1,2,3],'The northern relay answers.']
].map(([key,town,name,x,z,goal,story])=>({key,town,name,x,z,goal,story}));
export function loadPressure(data){
  return Object.fromEntries(worksites.map(({key})=>{
    const n=data?.[key];
    return [key,Number.isInteger(n)&&n>=0&&n<64?n:0];
  }));
}
export const gauges=(s,p)=>p.goal.map((_,i)=>(s.pack.pressure[p.key]>>(i*2))&3);
export const powered=(s,p)=>p.goal.every((n,i)=>((s.pack.pressure[p.key]>>(i*2))&3)===n);
export const dialAt=x=>x< -1?0:x>1?2:1;
export function turnValve(s,p){
  if(powered(s,p))return false;
  const i=dialAt(s.room.x),shift=2*i,next=(gauges(s,p)[i]+1)%4;
  s.pack.pressure[p.key]=(s.pack.pressure[p.key]&~(3<<shift))|(next<<shift);
  return powered(s,p);
}
export function workshopHint(s,p){
  if(powered(s,p))return p.name+' · Online';
  return 'Pressure '+gauges(s,p).join(' ')+'  →  '+p.goal.join(' ');
}
