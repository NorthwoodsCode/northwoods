import {clamp,collide,disc,distance,finish,rails} from './table.js';
import {drawRings,drawDerby,drawPull,drawRally} from './county-art.js';

const {sin,cos,atan2,PI,hypot,abs,min,max,round}=Math;
const turn=held=>Number(!!held.right)-Number(!!held.left);
const angle=a=>atan2(sin(a),cos(a));
const aim=(g,x)=>{g.x=clamp(x,80,720);};
function tossTarget(g){
  return {x:g.x,y:397-g.power*2.65};
}
export const rings={
  title:'Ring toss',
  rules:'Tap a bottle cap or aim with the arrows. Up and down change distance. Allow for the wind shown on the booth, then throw. Ring three different bottles in five tries.',
  init(){
    const bottles=[];
    for(let row=0;row<3;row++)for(let i=0;i<5;i++)
      bottles.push({x:144+i*128+(row-1)*28,y:158+row*89});
    return {bottles,x:400,power:57,throws:0,hits:0,wind:18};
  },
  input(g,key){
    if(g.shot)return;
    if(key==='left'||key==='right')aim(g,g.x+(key==='left'?-6:6));
    if(key==='play'){
      g.shot={...tossTarget(g),t:0};
      g.throws++;
    }
  },
  point(g,x,y){
    if(!g.shot){aim(g,x);g.power=clamp(round((397-y)/2.65),1,100);}
  },
  step(g,dt){
    const shot=g.shot;
    if(!shot||(shot.t+=dt)<.8)return;
    shot.x+=g.wind;
    const hit=g.bottles.find(p=>!p.ring&&distance(p,shot)<25);
    if(hit){hit.ring=true;g.hits++;}
    g.last=hit?'Ringer!':'Miss';g.shot=null;
    g.wind=[18,-32,42,-20,34][g.throws%5];
    if(g.throws===5)finish(g,g.hits>=3,g.hits,g.hits+' bottles ringed');
  },
  ui:g=>({phase:'Throw '+min(5,g.throws+1)+' / 5',score:g.hits+' ringed',play:'Toss',locked:!!g.shot,
    hint:'Ring 3 caps. Aim against the wind. Tap a cap to set power.'}),
  draw(c,g){drawRings(c,g,tossTarget(g));}
};

function car(x,y,heading,id){
  return {...disc(x,y,30,id),heading,hull:100,flash:0};
}
function drive(p,steer,throttle,dt){
  p.heading+=steer*3.45*dt;
  const x=cos(p.heading),y=sin(p.heading),along=p.vx*x+p.vy*y;
  const forward=along+(throttle*285-along)*dt*1.85;
  const side=(p.vy*x-p.vx*y)*(1-6*dt);
  p.vx=forward*x-side*y;p.vy=forward*y+side*x;
  p.x+=dt*p.vx;p.y+=dt*p.vy;
  p.flash=max(0,p.flash-dt);
  rails(p,30,79,740,413,.71);
}
function smash(g,a,b){
  const d=distance(a,b);
  if(d>=a.r+b.r||d<.001)return;
  const x=(b.x-a.x)/d,y=(b.y-a.y)/d;
  const strike=(p,sign)=>max(0,sign*(p.vx*x+p.vy*y))*(.6+.4*abs(x*cos(p.heading)+y*sin(p.heading)));
  const u=strike(a,1),v=strike(b,-1);
  if(!collide(a,b,.87)||u+v<64)return;
  function hit(p,force){
    if(!p.hull||force<5)return;
    p.hull=max(0,p.hull-round(force));p.flash=.22;
  }
  hit(a,v*.135+u*.018);hit(b,u*.135+v*.018);
  if(!a.id&&u>=64)g.hits++;
}
export const derby={
  title:'Demolition derby',
  rules:'You drive the gold #1 car. Hold Gas and steer into the sides of the other cars. Reverse to back out. A fast hit hurts the other car more. Land a hit and have the most bodywork left after 35 seconds, or knock out all three.',
  init:()=>({cars:[car(147,282,0,0),car(625,163,PI,1),car(652,396,-PI,2),car(406,258,PI/2,3)],time:35,hits:0}),
  input(g,key){if(key==='play'||key==='alt')g.running=true;},
  point(g,x,y){g.aim={x,y};},
  step(g,dt,held){
    if(!g.running)return;
    g.time-=dt;
    const [me,...others]=g.cars;
    let steer=turn(held);
    if(steer)g.aim=null;
    if(g.aim)steer=clamp(angle(atan2(g.aim.y-me.y,g.aim.x-me.x)-me.heading)*3,-1,1);
    drive(me,steer,held.alt?-.75:held.play?1:0,dt);
    for(const p of others){
      if(!p.hull)continue;
      const target=g.cars.filter(v=>v!==p&&v.hull).sort((a,b)=>distance(a,p)-distance(b,p))[0];
      if(!target)continue;
      const yaw=angle(atan2(target.y-p.y,target.x-p.x)-p.heading);
      drive(p,clamp(yaw*1.6,-.63,.63),abs(yaw)>1.35?.23:.64,dt);
    }
    for(const [i,p] of g.cars.entries())for(const q of g.cars.slice(i+1)){
      if(p.hull&&q.hull)smash(g,p,q);
    }
    const best=max(...others.map(p=>p.hull));
    if(g.time<=0||!me.hull||!best){
      const won=me.hull>best&&g.hits>0;
      finish(g,won,me.hull+g.hits*10,g.hits+' hits · '+me.hull+'% bodywork');
    }
  },
  ui:g=>({phase:Math.ceil(max(0,g.time))+' sec · '+g.hits+' hits',score:g.cars[0].hull+'% hull',
    play:'Gas',alt:'Reverse',hint:'Gold #1. Hold Gas and steer. Land a hit and finish with the most hull.'}),
  draw:drawDerby
};

// The weight box travels towards the front of the drag sled. Increasing
// resistance and tire slip make holding full throttle a short pull.
export const pull={
  title:'Tractor pull',
  rules:'Hold Throttle to start. Release to cool off. Keep the needle in the green band as the weight shifts. Use the arrows to shift up when the engine revs high or down when it bogs. Pull 85 m before stalling or running out of time.',
  init:()=>({gear:1,rpm:.19,speed:0,metres:0,time:18,stall:0,shift:0,heat:0}),
  input(g,key,repeats){
    if(key==='play')g.running=true;
    if(!repeats&&!g.shift&&(key==='left'||key==='right')){
      g.gear=clamp(g.gear+(key==='left'?-1:1),1,3);
      g.shift=.28;
    }
  },
  point(g,x){this.input(g,x<400?'left':'right',0);},
  step(g,dt,held){
    if(!g.running)return;
    g.time-=dt;g.shift=max(0,g.shift-dt);
    const load=g.metres/100,gear=g.gear;
    g.rpm=clamp(g.rpm+dt*((held.play?.68:-.54)-.1*load),.12,1);
    g.heat=clamp(g.heat+dt*(g.rpm>.87?.65:-.6));
    const traction=clamp(1-abs(g.rpm-.685)*1.65,.1,1)*(1-.89*g.heat);
    const torque=traction*(12.5-gear*1.65)*(g.shift?.5:1);
    const drag=1.05+load*4.4+.12*g.speed;
    g.speed=clamp(g.speed+dt*(torque-drag),0,3.2+gear*2);
    g.metres+=g.speed*dt;
    g.stall=g.speed<.26&&g.metres>1?g.stall+dt:0;
    if(g.time<=0||g.stall>1.5||g.metres>=100){
      const n=Math.floor(g.metres);
      finish(g,n>=85,n,n===100?'Full pull!':n+' m · '+(g.stall?'Stalled':'Time up'));
    }
  },
  ui:g=>({phase:'Gear '+g.gear+' · '+Math.ceil(max(0,g.time))+' sec',score:Math.floor(g.metres)+' / 85 m',
    play:'Throttle',hint:g.heat>.25?'Wheelspin! Release throttle.':'Hold and release to stay green. Shift with ← →. Aim for 85 m.'}),
  draw:drawPull
};

const finishLine=540;
export const rally={
  title:'Snowmobile rally',
  rules:'Race Jo and Cal over 540 m. Hold Gas and steer through the red flags. Missed gates slow you down. Catch five of seven gates and beat both riders to earn the club ribbon. Use Brake before a tight turn.',
  init:()=>({x:400,vx:0,time:0,speed:0,metres:0,hits:0,rivals:[0,0],
    gates:[400,545,320,225,470,581,345].map((x,i)=>({x,at:65+i*68}))}),
  input(g,key){if(key==='play')g.running=true;},
  point(g,x){g.aim=x;},
  step(g,dt,held){
    if(!g.running)return;
    g.time+=dt;
    let steer=turn(held);
    if(steer)g.aim=null;
    if(g.aim!=null)steer=clamp((g.aim-g.x)/45,-1,1);
    g.vx+=(steer*288-g.vx)*dt*6;
    g.x=clamp(g.x+g.vx*dt,119,681);
    g.speed=clamp(g.speed+dt*(held.alt?-27:held.play?12:-6),0,g.x<149||g.x>651?13:32);
    g.metres+=dt*g.speed;
    g.rivals=[max(0,g.time-.77)*26,max(0,g.time-.55)*24];
    for(const gate of g.gates)if(g.metres>=gate.at&&gate.hit==null){
      gate.hit=abs(g.x-gate.x)<94;
      if(gate.hit)g.hits++;else g.speed*=.38;
    }
    if(g.metres>=finishLine||g.rivals[0]>=finishLine){
      const won=g.metres>=finishLine&&g.metres>g.rivals[0]&&g.hits>=5;
      finish(g,won,round(g.metres)+g.hits*100+max(0,round((22-g.time)*10)),g.hits+' gates · '+g.time.toFixed(1)+' s');
    }
  },
  ui:g=>({phase:g.hits+' / 7 gates',score:Math.floor(g.metres)+' m',play:'Gas',alt:'Brake',
    hint:'Hold Gas. Steer the gold sled through 5 gates and finish first.'}),
  draw(c,g){drawRally(c,g,finishLine);}
};
