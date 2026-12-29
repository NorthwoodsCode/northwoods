// Residents keep their existing shifts, doors and paths. Stops at the end
// of a walk are a chance to do something before the return trip.
const outdoor=new Set(['Groomer','Farmhand','Carpenter','Rail worker','Mechanic','Innkeeper','Host','Fishing guide']);
const errand=new Set(['Baker','Cook','Florist','Server','Teacher','Clerk','Chef','Trader']);
export function dailyStop(s,p){
  const hour=s.minutes/60%24;
  const turn=(p.visits??0)+Math.floor(s.minutes/1440);
  p.visits=(p.visits??0)+1;
  p.carry=null;
  if(!s.season&&outdoor.has(p.job)&&turn%2===0)return 'shovel';
  if(hour>=10&&p.index&&errand.has(p.job)){
    p.carry='bag';
    return 'bag';
  }
  if(hour<10&&(turn+p.name.length)%3!==0)return 'coffee';
  return (turn+p.name.charCodeAt(0))%3?'phone':'rest';
}

export function sidewalkLife(s){
  // Only search for a companion on a local break. Interruptions are
  // visual and don't block the player's normal talk interaction.
  const nearby=s.residents.filter(p=>!p.hidden&&!p.reaction&&p.wait>0&&
    Math.abs(p.x-s.x)<68&&Math.abs(p.z-s.z)<68&&!s.falls?.has(p));
  for(const p of nearby){
    if(!p.breakTime||p.carry||p.task==='shovel'||p.visitor)continue;
    for(const q of nearby){
      if(q===p||q.visitor||q.carry||!q.breakTime||q.task==='shovel')continue;
      const d=Math.hypot(q.x-p.x,q.z-p.z);
      if(d<.85||d>3.5)continue;
      p.visitor=q.name;q.visitor=p.name;
      p.facing=Math.atan2(q.x-p.x,q.z-p.z);q.facing=p.facing+Math.PI;
      break;
    }
  }
}
