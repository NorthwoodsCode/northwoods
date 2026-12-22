// Both renderers, collision with the wire rings, and the opponent use the
// same board coordinates. Zero is the bull and positive Y points down.
export const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export const rings=[6.35,15.9,99,107,162,170];
export const boardRadius=226;
const slice=Math.PI/10;

export function scoreDart(x,y){
  const r=Math.hypot(x,y);
  if(r>rings[5])return {points:0,label:'Miss',double:false};
  if(r<=rings[0])return {points:50,label:'Bull',double:true};
  if(r<=rings[1])return {points:25,label:'25',double:false};
  const sector=sectors[(Math.floor(Math.atan2(x,-y)/slice+.5)+20)%20];
  const double=r>=rings[4],triple=r>=rings[2]&&r<=rings[3];
  return {points:sector*(double?2:triple?3:1),label:(double?'D':triple?'T':'')+sector,double};
}
export function aimPoint(label){
  if(label==='Bull')return {x:0,y:0};
  if(label==='25')return {x:0,y:11};
  const ring=label[0],r=ring==='T'?103:ring==='D'?166:134;
  const angle=slice*sectors.indexOf(Number(label.replace(/^[DT]/,'')));
  return {x:Math.sin(angle)*r,y:-Math.cos(angle)*r};
}

const singles=Array.from({length:20},(_,i)=>String(20-i));
const doubles=singles.map(n=>'D'+n);
const starts=[...singles,...singles.map(n=>'T'+n),'25',...doubles,'Bull']
  .map(label=>{
    const {x,y}=aimPoint(label);
    return {label,points:scoreDart(x,y).points};
  });
// Prefer a short finish, especially a big single to leave a double. Keep
// at least two points for a legal next throw if this visit can't finish.
export function checkout(left,darts){
  if(left<2||darts<1||left>50+60*(darts-1))return null;
  if(left===50)return ['Bull'];
  if(left<=40&&left%2===0)return ['D'+left/2];
  if(darts===1)return null;
  let best=null;
  for(const {points,label} of starts){
    const tail=checkout(left-points,darts-1);
    if(tail&&(!best||tail.length+1<best.length))best=[label,...tail];
    if(best?.length===2)break;
  }
  return best;
}
export function newLeg(venue){
  return {venue,side:0,round:1,scores:[301,301],start:301,throws:[],count:0,visit:0,
    time:0,age:0,phase:'aim',aim:{x:0,y:-70},steady:false,used:false,paused:false};
}
export function dartRecord(v){
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const games=valid(v?.games)?v.games:0,wins=valid(v?.wins)&&v.wins<=games?v.wins:0;
  return {games,wins,best:wins&&valid(v.best)&&v.best>=6?v.best:0};
}
export function steadyAim(d){
  if(d.paused||d.phase!=='aim'||d.side||d.used)return;
  d.steady=true;d.used=true;
}
export function sight(d,reduce){
  const {x,y}=d.aim;
  if(d.steady||reduce)return {x,y};
  return {x:x+6*Math.sin(2.3*d.time)+2*Math.sin(d.time*5.7),y:y+5*Math.cos(3.1*d.time)+3*Math.sin(d.time*1.6)};
}
function opponent(d,random){
  const left=d.scores[1],route=checkout(left,3-d.throws.length);
  const setup=left<=60?String(left%2?Math.min(19,left-2):Math.min(20,left-2)):'T20';
  const p=aimPoint(route?.[0]??setup);
  const theta=random()*2*Math.PI,r=Math.sqrt(random())*d.venue.scatter;
  return {x:p.x+r*Math.cos(theta),y:p.y+r*Math.sin(theta)};
}
function phase(d,name){
  d.phase=name;d.age=0;
}
function launch(d,point){
  d.shot=point;phase(d,'flight');
}
export function throwDart(d,reduce=false){
  if(d.side||d.phase!=='aim'||d.paused)return;
  launch(d,sight(d,reduce));
}
function impact(d){
  const hit=scoreDart(d.shot.x,d.shot.y);
  d.throws.push({...d.shot,...hit});
  if(!d.side)d.count++;
  d.steady=false;
  const left=d.scores[d.side]-hit.points;
  d.bust=left<0||left===1||left===0&&!hit.double;
  d.scores[d.side]=d.bust?d.start:left;
  d.visit=d.bust?0:d.start-left;
  if(!d.bust&&left===0)phase(d,'over');
  else if(d.bust||d.throws.length===3)phase(d,'turn');
  else phase(d,'aim');
}
export function advanceDarts(d,dt,random=Math.random){
  if(d.paused||d.phase==='over')return;
  d.time+=dt;d.age+=dt;
  if(d.phase==='flight'&&d.age>=.24)impact(d);
  else if(d.phase==='turn'&&d.age>=(d.bust?1.75:1.1)){
    d.side=1-d.side;
    if(!d.side)d.round++;
    d.start=d.scores[d.side];d.visit=0;
    d.throws=[];d.used=d.bust=false;
    phase(d,'aim');
  }else if(d.phase==='aim'&&d.side&&d.age>=.62)launch(d,opponent(d,random));
}
