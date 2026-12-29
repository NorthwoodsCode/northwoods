import {merrillFork} from './north-roads.js';
import {eastExits} from './east-plan.js';
import {distance} from './region.js';
import {bridgeAt,wayName} from './route-network.js';

const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const short=name=>name.replace(' Street',' St').replace(' Avenue',' Ave').replace(' Court',' Ct');

// Sample both sides of a junction over metres, not grid cells. A single
// diagonal step or a gentle curve in the same trail is not a turn.
export function maneuvers(start,points,type){
  if(points.length<4)return [];
  const line=[start,...points],at=[0],cues=[];
  for(let i=1;i<line.length;i++)at.push(at[i-1]+distance(line[i-1],line[i]));
  let deck=bridgeAt(start);
  for(let i=1;i<line.length-1;i++){
    const p=line[i],bridge=bridgeAt(p);
    let a=i,b=i;
    while(a>0&&at[i]-at[a]<10)a--;
    while(b<line.length-1&&at[b]-at[i]<10)b++;
    const out=angle(p,line[b]),delta=wrap(out-angle(line[a],p));
    const degrees=Math.abs(delta)*180/Math.PI;
    const entering=bridge&&deck!==bridge;
    deck=bridge;
    // Both lanes bend right approaching the Merrill fork. Compare the
    // outbound branch after the split instead of the local bend angle.
    if(distance(p,merrillFork)<13&&line[b].z<line[a].z){
      if(distance(p,merrillFork)<=distance(line[i-1],merrillFork)&&
        distance(p,merrillFork)<distance(line[i+1],merrillFork)&&distance(p,merrillFork)<4){
        let j=b;
        while(j<line.length-1&&at[j]-at[i]<17)j++;
        if(line[j].z<merrillFork.z-6){
          const west=line[j].x<merrillFork.x;
          cues.push({index:i,point:p,kind:west?'Keep left':'Keep right',arrow:west?'↖':'↗',
            name:west?'Minocqua Road':'US 51',out,after:at.at(-1)-at[i],score:180});
        }
      }
      continue;
    }
    // The through road changes names at a shallow fork in Schofield.
    if(Math.hypot(p.x-498,p.z-907)<1.15&&line[a].z<907&&line[b].x>498){
      cues.push({index:i,point:p,kind:'Keep left',arrow:'↖',name:'Schofield Ave',out,after:at.at(-1)-at[i],score:180});
      continue;
    }
    // The diamond's off-ramps separate too gradually for the normal turn
    // threshold. Cue the diverge once, only when the route takes it.
    const exit=p.z>=1414&&p.z<=1501&&eastExits.find(q=>Math.abs(q.x-p.x)===140&&Math.abs(q.z-p.z)===6);
    if((exit||p.x===1112&&p.z===1501||p.x===1390&&p.z===1475)&&wayName(line[b],type,out)==='WIS 29 ramp'){
      const name=exit?exit.number+' · '+exit.town:'173 · Weston';
      cues.push({index:i,point:p,kind:'Exit right',arrow:'↗',name,out,after:at.at(-1)-at[i],score:180});
      continue;
    }
    if(!entering&&(degrees<29||at[i]-at[a]<3.5||at[b]-at[i]<3.5))continue;
    const name=wayName(line[b],type,out),before=wayName(line[a],type,angle(line[a],p));
    const change=name&&name!==before;
    if(!entering&&degrees<(change?29:name?68:58))continue;
    const side=delta>0?'right':'left',bear=degrees<49&&!(change&&before&&/Street|Avenue|Court/.test(name));
    const kind=entering?'Cross':degrees>147?'U-turn':bear?'Bear '+side:'Turn '+side;
    const arrow=entering?'↑':degrees>147?'↶':bear?(delta>0?'↗':'↖'):(delta>0?'↱':'↰');
    const cue={index:i,point:p,kind,arrow,out,name:short(entering?bridge.name:name),
      after:at.at(-1)-at[i],score:entering?220:degrees+(change?18:0)};
    const last=cues.at(-1);
    if(last&&last.after-cue.after<12){
      if(cue.score>last.score)cues[cues.length-1]=cue;
    }else cues.push(cue);
  }
  return cues;
}

export function routeMetres(path){
  const value=(path.estimated?'≈ ':'')+Math.round(path.remaining)+' m';
  return path.partial?value+' to access point':value;
}

export function guidance(s,path,goal){
  if(!path)return '';
  if(path.partial&&path.remaining<8){
    if(path.mode.boat)return 'Water route ends here';
    if(path.mode.type==='train')return 'Leave the train to continue';
    if(s.sled&&distance(s,goal)<12)return 'Park and continue on foot';
    return 'No clear route to pin';
  }
  if(path.rerouted>s.time)return 'Route updated';
  const next=path.points[7];
  if(s.sled&&next&&(s.pace>1.5||goal?.roadTown)&&Math.abs(wrap(angle(s,next)-s.heading))>2.6)
    return '↶  Turn around when clear';
  if(path.partial)return 'Closest reachable approach';
  const turn=path.turn,d=path.turnDistance;
  if(!turn||d>Math.max(s.sled?42:24,Math.min(125,s.pace*4.5))){
    if(!goal?.roadTown)return '';
    if(path.remaining<20)return 'Arriving · '+goal.name;
    const ahead=next??path.points.at(-1)??goal,heading=angle(s,ahead);
    const road=wayName(ahead,path.mode.type,heading);
    const toward=['north','east','south','west'][(Math.round(2*heading/Math.PI)+4)%4];
    return 'Head '+toward+(road?' on '+short(road):'');
  }
  const when=d<3?' now':' in '+Math.round(d)+' m';
  return turn.arrow+'  '+turn.kind+when+(turn.name?' · '+turn.name:'');
}
