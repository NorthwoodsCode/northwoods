// Shared simulation rules. Times in a call are quantized in 10 ms ticks.
export const lanes=[0,-1,0,1,-1,1,0,1,0,-1,1,-1,0,1,-1,0];
export const gateAt=i=>3+i*2.8;
export const duration=gateAt(lanes.length-1)+3;
export const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
export const crossings=[
  {time:7.25,action:'duck',label:'Fallen cedar'},
  {time:15.6,action:'jump',label:'Creek'},
  {time:23.95,action:'duck',label:'Fallen cedar'},
  {time:35.2,action:'jump',label:'Pressure ridge'}
];
export const region=t=>t<14?'Black spruce':t<26?'Raven creek':t<38?'Mirror lake':'The fracture';

export function startRun(){
  return {time:0,position:0,velocity:0,lane:0,visited:0,score:0,last:null,
    stunt:null,cleared:0,damage:0,wind:Math.random(),discovery:false};
}
export function maneuver(run,action){
  const next=crossings.find(c=>c.time>=run.time);
  if(!next||next.action!==action||next.time-run.time>1.4)return false;
  run.stunt=next;
  return true;
}
// Assist any missed movement. A timed input earns the clean line and
// avoids the extra scuff. The course always leads to the portfolio.
export function obstaclePose(run){
  const c=crossings.find(c=>Math.abs(c.time-run.time)<.68);
  if(!c)return {jump:0,duck:0};
  const manual=c===run.stunt;
  const amount=Math.max(0,1-((run.time-c.time)/(manual?.65:.48))**2);
  return {jump:c.action==='jump'?amount:0,duck:c.action==='duck'?amount:0};
}

export function advanceRun(run,seconds){
  const end=Math.min(duration,run.time+seconds);
  function step(t){
    // Critically damped lateral response. Keep velocity continuous through
    // reversals. The closed form makes gate scoring independent of FPS.
    const dt=t-run.time,offset=run.position-run.lane;
    const k=4.6,b=run.velocity+k*offset,decay=Math.exp(-k*dt);
    run.position=run.lane+(offset+b*dt)*decay;
    run.velocity=(run.velocity-k*b*dt)*decay;
    for(const c of crossings)if(run.time<c.time&&t>=c.time){
      if(c===run.stunt)run.cleared++;
      else run.damage++;
    }
    run.time=t;
  }
  while(run.visited<lanes.length&&gateAt(run.visited)<=end){
    const index=run.visited++;
    step(gateAt(index));
    const hit=Math.abs(lanes[index]-run.position)<.53;
    if(hit)run.score++;
    if(index===7&&run.score===8)run.discovery=true;
    run.last={time:run.time,hit};
  }
  step(end);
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
