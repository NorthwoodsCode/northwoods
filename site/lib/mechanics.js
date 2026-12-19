// Shared simulation rules. Times in a call are quantized in 10 ms ticks.
export const lanes=[0,-1,0,1,-1,1,0,1,0,-1,1,-1,0,1,-1,0];
export const gateAt=i=>3+i*2.8;
export const duration=gateAt(lanes.length-1)+3;
export const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
// Keep gates, steps and camera cues on a single course clock. Long
// foreground frames still count. Bound a debugger or device sleep stall.
export const speeds=[1,1.5,2];
export const runSpeed=value=>speeds.includes(Number(value))?Number(value):1.5;
export function runSeconds(ms,speed){
  return clamp(ms,0,600)*speed/1000;
}
export const crossings=[
  {time:7.25,action:'duck',label:'Fallen cedar'},
  {time:15.6,action:'jump',label:'Creek'},
  {time:23.95,action:'duck',label:'Fallen cedar'},
  {time:35.2,action:'jump',label:'Pressure ridge'}
];
export const region=t=>t<14?'Black spruce':t<26?'Raven creek':t<38?'Mirror lake':'The fracture';

// Cooldowns and projectile speeds are measured on the course clock, as
// are the gates. The laser reaches its target on the trigger edge.
export const weapons=[
  {name:'Laser',unlock:0,interval:.34,heat:.26,speed:Infinity},
  {name:'Tracers',unlock:4,interval:.18,heat:.14,speed:180},
  {name:'Fireball',unlock:8,interval:.68,heat:.56,speed:53}
];
export const targetHeight=2.54,range=29;
const cooldown=1.75;

export function startRun(){
  return {time:0,position:0,velocity:0,lane:0,visited:0,score:0,last:null,
    weapon:0,heat:0,overheated:false,firing:false,nextShot:0,shots:[],fired:0,bonus:0,
    targets:lanes.map((lane,i)=>({lane,distance:gateAt(i)*10-8,points:i%4===3?250:100,hitAt:Infinity})),
    stunt:null,jumpAt:-Infinity,jumpPeak:-Infinity,airGate:null,cleared:0,damage:0,wind:Math.random(),discovery:false};
}

export function cycleWeapon(run){
  const next=weapons[run.weapon+1];
  run.weapon=next&&run.score>=next.unlock?run.weapon+1:0;
}

export function inRange(run,target){
  const distance=target.distance-run.time*10;
  return distance>=3&&distance<=range&&Math.abs(target.lane-run.position)<.48;
}

function shoot(run){
  const {time,position,weapon}=run;
  const {interval,heat,speed}=weapons[weapon];
  const target=run.targets.find(t=>t.hitAt===Infinity&&inRange(run,t));
  // Without a lock, let the shot glance off the ice just alongside the
  // running line where its sparks are visible past Timber's back.
  const distance=target?.distance??time*10+14;
  const side=Math.abs(position)>.4?-Math.sign(position):run.fired%2?1:-1;
  const endX=target?target.lane*3.1:position*3.1+side*2.44;
  const hitAt=time+(distance-time*10-1.6)/speed;
  const {jump,duck}=obstaclePose(run);
  const shot={id:++run.fired,weapon,time,x:position*3.1,y:1.37+1.18*jump-.46*duck,
    endX,distance,hitAt,points:target?.points??0};
  // Reserve an ice crystal until impact so multiple rounds can't score it twice.
  if(target)target.hitAt=hitAt;
  run.shots.push(shot);
  run.heat=Math.min(1,run.heat+heat);
  run.overheated=run.heat>=1;
  run.nextShot=time+(run.overheated?cooldown:interval);
  if(hitAt===time)run.bonus+=shot.points;
}

export function trigger(run,down){
  run.firing=down&&run.time<duration;
  if(run.firing&&run.time>=run.nextShot)shoot(run);
}

// The player controls takeoff. The prompt only determines whether the
// crossing earns a clean line. Times are in simulation seconds.
const rise=.43,fall=.45;
export function inFlight(run){
  return run.time<run.jumpPeak+fall||run.time>=duration-1.07;
}
export function maneuver(run,action){
  if(run.time>=duration)return false;
  const next=crossings.find(c=>c.time>=run.time);
  const timed=next&&next.action===action&&next.time-run.time<=1.4;
  if(action==='jump'){
    if(inFlight(run))return false;
    run.jumpAt=run.time;
    run.jumpPeak=timed?Math.max(run.time+rise,next.time):run.time+rise;
    if(timed)run.stunt=next;
    return true;
  }
  if(action!=='duck'||!timed||run.stunt===next)return false;
  run.stunt=next;
  return true;
}

// An early timed jump stretches its ascent to clear the obstacle. A tap
// late in an automatic assist keeps the current height through takeoff.
export function obstaclePose(run){
  const c=crossings.find(c=>Math.abs(c.time-run.time)<.68);
  const manual=c&&c===run.stunt;
  const amount=c?Math.max(0,1-((run.time-c.time)/(manual?.65:.48))**2):0;
  let jump=0;
  if(run.time>=run.jumpAt&&run.time<run.jumpPeak+fall){
    const length=run.time<run.jumpPeak?run.jumpPeak-run.jumpAt:fall;
    jump=Math.max(0,1-((run.time-run.jumpPeak)/length)**2);
  }
  if(c?.action==='jump'&&(!manual||run.jumpAt>=c.time-.48)){
    const assist=1-((run.time-c.time)/.48)**2;
    jump=Math.max(jump,assist);
  }
  const duck=c?.action==='duck'?amount:0;
  // Tuck under the low trunk even if the player was mid-bound on approach.
  return {jump:jump*(1-duck),duck};
}

export function advanceRun(run,seconds){
  const end=Math.min(duration,run.time+seconds);
  function step(t){
    // Critically damped lateral response. Keep velocity continuous through
    // reversals. The closed form makes gate scoring independent of FPS.
    const dt=t-run.time,offset=run.position-run.lane;
    const k=6.4,b=run.velocity+k*offset,decay=Math.exp(-k*dt);
    run.position=run.lane+(offset+b*dt)*decay;
    run.velocity=(run.velocity-k*b*dt)*decay;
    for(const c of crossings)if(run.time<c.time&&t>=c.time){
      if(c===run.stunt)run.cleared++;
      else run.damage++;
    }
    if(run.overheated){
      run.heat=Math.max(0,(run.nextShot-t)/cooldown);
      if(t>=run.nextShot)run.overheated=false;
    }else run.heat=Math.max(0,run.heat-dt*.16);
    for(const shot of run.shots)if(run.time<shot.hitAt&&shot.hitAt<=t)run.bonus+=shot.points;
    run.time=t;
  }
  // Resolve held fire at each scheduled instant, even on a slow frame
  // covering several shots and a lane change.
  function moveTo(t){
    while(run.firing&&run.nextShot<=t&&run.nextShot<duration){
      step(run.nextShot);shoot(run);
    }
    step(t);
  }
  while(run.visited<lanes.length&&gateAt(run.visited)<=end){
    const index=run.visited++;
    moveTo(gateAt(index));
    const hit=Math.abs(lanes[index]-run.position)<.53;
    if(hit){
      run.score++;
      if(run.airGate===null&&run.time>run.jumpAt&&run.time<run.jumpPeak+fall)run.airGate=run.time;
    }
    if(index===7&&run.score===8)run.discovery=true;
    run.last={time:run.time,hit};
  }
  moveTo(end);
  while(run.shots.length&&run.time-run.shots[0].hitAt>1.3)run.shots.shift();
  if(run.time>=duration)run.firing=false;
  return run.time>=duration;
}

export const maxNotes=8;
export function validCall(call) {
  return Array.isArray(call) && call.length>0 && call.length<=maxNotes &&
    call.every((note,i) => Array.isArray(note) && note.length===2 &&
      Number.isInteger(note[0]) && note[0]>=0 && note[0]<=(i?85:0) &&
      Number.isInteger(note[1]) && note[1]>=6 && note[1]<=140);
}
// A public replay needs just two bytes per note. Keep the timings in the
// URL fragment so opening a link doesn't send the phrase to the web host.
export function howlFragment(call) {
  if(!validCall(call))throw new TypeError('Invalid rhythm');
  return '#howl/'+call.flat().map(n=>n.toString(16).padStart(2,'0')).join('');
}

export function readHowl(fragment) {
  if(!/^#howl\/(?:[0-9a-f]{4}){1,8}$/.test(fragment))return null;
  const notes=fragment.slice(6).match(/.{4}/g).map(pair=>[
    parseInt(pair.slice(0,2),16),parseInt(pair.slice(2),16)
  ]);
  return validCall(notes)?notes:null;
}

export function addNote(call, gapMs, lengthMs) {
  if (call.length>=maxNotes) return;
  call.push([call.length ? clamp(Math.round(gapMs/10),0,85):0,clamp(Math.round(lengthMs/10),6,140)]);
}
export function timeline(call) {
  let t=0;
  return call.map(([gap,len])=>{
    const offset=t+gap*10;
    t=offset+len*10;
    return {offset,length:len*10};
  });
}
export function payloadInfo(call) {
  const body=JSON.stringify(call);
  return {body,bytes:new TextEncoder().encode(body).length};
}
