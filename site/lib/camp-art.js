import {campCenter} from './roads.js';
import {distance,ground} from './region.js';
import {hunters,hunterPosition,campTarget,sceneOnStage,truckInCamp,campBuildings} from './deer-camp.js';

const {sin,cos,PI}=Math;
const snow=0xe1f4ff,cedar=0x934c29,wood=0x60341d,cut=0xd79855,green=0x244639,
  iron=0x233042,boot=0x261d19,cream=0xffe6ad,orange=0xff6308,red=0xb02221,yellow=0xffbc49;
const progress=(age,seconds,t)=>age<0?0:t?Math.min(age/seconds,1):1;

// Stage animals use the existing wildlife rigs but never the survey or photo pools.
export function campAnimals(s,t){
  if(!s.deerCamp||distance(s,campCenter)>66)return [];
  const p=sceneOnStage(s);
  if(!p)return [];
  const age=p===s.deerCamp.ending?s.time-s.deerCamp.endedAt:-1;
  const u=progress(age,5,t);
  const animal=(x,z,heading,pace,buck=true)=>({x:x+campCenter.x,z:z+campCenter.z,
    heading,pace,phase:t*pace*3,buck,h:1.84,id:0,mode:pace?'run':'alert'});
  if(p.id==='sleep'){
    const walk=t?sin((t-Math.max(0,age))*.48)*2.4:0;
    const pace=age<0?Math.abs(cos(t*.48))*1.15:u<1?2:0;
    return [animal(-14+walk*(1-u)+u*10,-3.6,age<0&&cos(t*.48)<0?-PI/2:PI/2,pace)];
  }
  if(p.id==='escape'){
    return [0,1].map(i=>animal(-3.5-i*2.7+u*12,-2.8-i,PI/2,u>0&&u<1?2.4:0,i===0));
  }
  if(p.id==='bear'){
    const bear=animal(13,-9.8+u*1.4,PI,.25*u);
    return [{...bear,species:'Bear',h:1.7,lift:1.76}];
  }
  return [];
}

// Local frame for articulated actors and tilted beams. The same parts are
// instanced in WebGL and depth-sorted with the world in the Canvas renderer.
function frame(part,x,y,z,yaw=0,scale=1){
  const f=sin(yaw),g=cos(yaw);
  return (a,b,c,w,h,d,color,round=false,roll=0,pitch=0,turn=0,lit=false)=>
    part(x+(a*g+c*f)*scale,y+b*scale,z+(c*g-a*f)*scale,w*scale,h*scale,d*scale,
      color,round,yaw+turn,roll,pitch,lit);
}
function hunter(part,p,key,t,yaw,pose){
  const actor=hunters[key],warden=key==='warden',ron=key==='ron',barb=key==='barb';
  const size=ron?1.12:barb?.94:1,coat=actor.coat,cap=warden?green:orange;
  const box=frame(part,p.x,ground(p.x,p.z)+(key==='dale'?2.28:0),p.z,yaw,size);
  const step=p.stride||0,nod=pose==='sleep'?.19+.045*sin(t*2):0;
  const face=key==='chad'||barb?0xe1a67b:warden?0x95583a:0xb97451;
  const wide=ron?.69:.57,bob=Math.abs(step)*.04;
  for(const k of [-1,1]){
    const gait=k*step;
    box(k*.15,.53,gait*.09,.252,.69,.265,warden?green:0x354037,true,0,gait*.33);
    box(k*.15,.14+Math.max(0,gait)*.09,.04+gait*.21,.257,.266,.406,boot,true);
    box(k*.15,.065+Math.max(0,gait)*.09,.05+gait*.21,.253,.093,.398,iron);
    box(k*.15,.29,gait*.17,.26,.13,.29,wood);
  }
  box(0,1.06+bob,0,wide+.09,.89,.49,coat,true);
  box(0,1.09+bob,0,wide,.59,.46,coat);
  box(0,.84,0,wide+.02,.09,.49,boot);
  for(const k of [-1,1]){
    box(k*wide*.264,1.17+bob,.013,wide*.42,.54,.48,cap);
    box(k*wide*.264,1.07+bob,.267,wide*.38,.14,.059,warden?iron:cedar);
    box(k*wide*.264,1.25+bob,.26,wide*.42,.048,.019,warden?yellow:cream);
    const lift=pose==='wave'&&k>0?1.04+.14*sin(t*6):pose==='look'?.61:ron&&k<0?.26:0;
    const a=k*(wide*.5+.07);
    box(a,1.191+bob,.014,.218,.48,.253,coat,true,-k*lift*.67);
    box(a+k*lift*.16,.97+lift*.47,.155-k*step*.07,.194,.45,.232,coat,true,k*lift*.4,-.59-lift*1.48);
    box(a+k*lift*.265,.834+lift*.74,.26-k*step*.14,.202,.215,.215,boot,true);
  }
  // Hat brim, ear flaps, stubble, and a blaze-orange safety vest.
  box(0,1.42+bob,0,.49,.165,.45,warden?iron:coat,true);
  box(0,1.61+bob-nod,.03+nod,.365,.416,.35,face,true,0,nod);
  if(!barb&&!warden)box(0,1.49+bob-nod,.155+nod,.344,.238,.208,key==='dale'?0xc1ad91:wood,true);
  for(const k of [-1,1]){
    box(k*.077,1.63+bob-nod,.194+nod,.045,.035,.036,boot,true);
    if(barb)box(k*.17,1.51,.013,.113,.37,.217,wood,true);
    if(key==='gary'||key==='chad')box(k*.089,1.637+bob,.213,.145,.084,.041,iron,true);
  }
  box(0,1.59+bob-nod,.207+nod,.088,.087,.084,face,true);
  box(0,1.779+bob-nod,nod,.436,.265,.431,cap,true);
  box(0,1.732+bob-nod,.105+nod,.44,.061,.421,cap,false,0,nod);
  if(warden){
    box(0,1.79,.211,.109,.109,.039,yellow,true);
    box(-.133,1.34,.281,.083,.117,.037,yellow,true);
    box(.229,1.37,.274,.118,.207,.073,iron);
    box(.266,1.54,.274,.022,.162,.02,iron);
  }
  else if(ron)box(-.43,1.24,.3,.187,.24,.19,red);
  else{
    // Slung, with the stock down. No weapon is equipped by the player.
    box(-.09,1.22,-.284,.113,1.19,.107,wood,false,-.37);
    box(.18,1.92,-.284,.052,.55,.059,iron,false,-.37);
    box(-.24,.826,-.284,.185,.44,.12,cedar,false,-.37);
  }
}
function lodge(part,sign){
  const {x,z}=campBuildings.lodge,y=ground(x,z),box=frame(part,x,y,z);
  box(0,1.72,0,9,3.44,5.72,wood);
  for(let i=0;i<13;i++){
    const v=.16+i*.266;
    box(0,v,0,9.14,.237,5.86,i%2?cedar:0x87421f);
    for(const k of [-1,1])box(k*4.32,v,2.96,.284,.26,.15,cut,true);
  }
  for(let i=0;i<9;i++)box(0,3.46+i*.234,0,8.96-i*.96,.246,5.82,cedar);
  for(const k of [-1,1]){
    box(k*2.52,4.35,0,5.76,.22,7.24,green,false,-k*.443);
    box(k*2.55,4.54,0,5.76,.21,7.32,snow,false,-k*.443);
    box(k*2.52,4.32,3.65,5.7,.18,.14,wood,false,-k*.443);
    box(k*2.69,1.96,2.98,1.91,1.62,.116,cream);
    box(k*2.69,1.96,3.06,1.69,1.38,.074,yellow,false,0,0,0,true);
    box(k*2.69,1.96,3.128,.085,1.41,.051,wood);
    box(k*2.69,1.96,3.128,1.7,.086,.054,wood);
    box(k*2.69,1.13,3.03,2.02,.14,.33,snow);
    box(k*4.21,1.62,3.21,.16,3.26,.164,wood);
    for(let i=0;i<5;i++)box(k*(.84+i*.764),3.1+.16*cos(i*1.57),3.4,.116,.159,.117,i%2?0xff5919:cream,true,0,0,0,true);
  }
  box(0,1.22,3,1.57,2.46,.16,cream);
  box(0,1.19,3.1,1.34,2.34,.12,green);
  box(0,1.74,3.18,.87,.76,.06,boot);
  box(.48,1.05,3.23,.124,.124,.15,yellow,true);
  box(0,.124,3.31,2.81,.26,.78,cedar);
  sign(x,y+3.94,z+3.07,3.64,1.25,'Hatley','DEER CAMP','board');
  box(2.82,4.65,-1,.65,2.44,.69,0x753a30);
  box(2.82,5.88,-1,.86,.18,.93,iron);

}
function blind(part,p,west,shared){
  const base=west?2.28:1.76;
  const box=frame(part,p.x,ground(p.x,p.z),p.z);
  for(const k of [-1,1]){
    for(const j of [-1,1])box(k*1.22,base/2,j*1.18,.21,base,.21,wood);
    box(0,base/2,k*1.17,.114,3.29,.138,cedar,false,k*.86);
    box(1.43,base/2,k*.34,.083,base+.36,.088,cut,false,-.14);
    for(const j of [-1,1])box(k*1.22,base+1.22,j*1.18,.12,2.46,.124,wood);
    box(k*1.24,base+.52,0,.11,1.03,2.54,green);
    box(k*1.24,base+1.01,0,.19,.09,2.54,cut);
  }
  for(let i=.18;i<base;i+=.33)box(1.27+i*.14,i,0,.106,.071,.77,cut);
  box(0,base-.09,0,2.9,.18,2.8,wood);
  box(0,base+1.2,-1.22,2.58,2.4,.1,green);
  box(0,base+.44,1.18,2.55,.86,.1,green);
  for(let i=0;i<11;i++)box(i*.22-1.1,base+.43,1.253,.19,.82,.055,[0x465235,green,0x656235][i%3]);
  box(0,base+.91,1.2,2.82,.11,.196,cut);
  box(0,base+2.34,0,3.22,.21,3.08,wood,false,0,-.09);
  box(0,base+2.49,0,3.24,.144,3.11,snow,false,0,-.09);
  if(shared){
    box(0,base+3.04,0,2.69,.88,2.54,cedar);
    box(0,base+3.57,0,3.14,.17,2.89,snow);
    for(const k of [-1,1])box(-1.76,2.85,k*.29,.085,5.8,.089,orange);
    for(let j=0;j<16;j++)box(-1.76,.28+j*.34,0,.09,.06,.61,iron);
  }
}
function clearing(part,sign,t,id,age,started){
  const {x,z}=campCenter,y=ground(x,z),box=frame(part,x,y,z);
  const u=progress(age,1.3,t),flash=age>=0&&(!t||age<1.8&&sin(age*13)>.1);
  const {privy,camera,sign:gate,decoy}=campBuildings;
  const shed=frame(part,privy.x,y,privy.z);
  shed(0,1.28,-.94,2.02,2.56,.12,wood);
  for(const k of [-1,1])shed(k*.94,1.28,0,.16,2.56,2,cedar);
  shed(0,2.56,0,2.32,.23,2.36,green,false,0,-.12);
  shed(0,2.71,0,2.35,.14,2.42,snow,false,0,-.12);
  const angle=id==='privy'?-1.6*u:0;
  const door=frame(part,privy.x-.91+.91*cos(angle),y,privy.z+1-.91*sin(angle),angle);
  door(0,1.19,0,1.8,2.38,.135,green);
  door(.67,1.02,.12,.19,.08,.09,cut);
  door(0,1.81,.074,.37,.43,.05,cream,true);
  door(.092,1.87,.117,.344,.42,.04,green,true);
  if(id==='privy'&&started)for(let i=0;i<9;i++)door(-.83+i*.2,2.23,.103,.123,.31+i%3*.18,.12,snow,true);

  // A camera strapped to a birch beside the blind trail.
  const cam=frame(part,camera.x,y,camera.z);
  cam(0,1.93,0,.52,3.86,.55,0xc8b496);
  for(let i=0;i<9;i++)cam(0,.32+i*.402,0,.549,.08,.573,i===3?boot:0x806a59);
  cam(-.32,1.51,0,.27,.62,.45,green);
  cam(-.488,1.65,0,.1,.24,.24,boot,true);
  cam(-.504,1.37,0,.082,.12,.12,id==='camera'&&flash?0xffffff:red,true,0,0,0,true);
  if(id==='camera'&&age>=0)sign(camera.x,y+2.33,camera.z+.4,1.52,.68,'47 / 47','TAIL CAM','warning');

  const deer=frame(part,decoy.x,y,decoy.z);
  deer(0,.94,0,1.73,.73,.58,0x92633c,true);
  deer(.76,1.25,0,.45,.93,.42,cut,true,-.41);
  deer(1.04,1.62,0,.63,.32,.37,cedar,true);
  deer(1.35,1.6,0,.12,.16,.19,boot,true);
  for(const k of [-1,1]){
    for(const j of [-1,1])deer(k*.51,.43,j*.17,.116,.88,.125,wood);
    deer(.83,1.89,k*.21,.064,.63,.071,cream,false,.59);
    for(let i=0;i<3;i++)deer(.72+i*.077,2.1-i*.12,k*.21,.055,.256,.05,cream,false,-.38);
  }
  deer(0,.046,0,1.8,.088,.61,green);
  if(id==='legend'&&(started||age>=0))sign(decoy.x,y+1.07,decoy.z+.34,1.16,.56,'$49.99','ASSEMBLY KIT','warning');

  // Ring of fieldstones, coals, flickering flames and drifting sparks.
  for(let i=0;i<13;i++){
    const a=i*2*PI/13;
    box(.84*cos(a),.18,1+.84*sin(a),.43,.36+i%3*.04,.44,i%2?0x68747b:0x59545b,true);
  }
  for(const k of [-1,1]){
    box(.26*k,.18,1,.27,.34,1.32,wood,false,0,0,k*.45);
    box(1.8*k,.28,-.65,1.47,.46,.41,cedar,true,0,0,-k*.61);
    box(1.8*k,.51,-.65,1.51,.092,.43,cut,false,0,0,-k*.61);
    box(gate.x-x+k*1.37,.67,11,.13,1.34,.14,wood);
  }
  sign(gate.x,y+1.88,gate.z,3.6,1.31,'Deer camp','HATLEY  •  EST. 1962','board');
  box(-4.6,2.58,11,3.72,.14,.28,snow);
  box(0,.185,1,1.27,.118,1.34,red,true,0,0,0,true);
  for(let i=0;i<10;i++){
    const u=(i*.37+t*1.37)%1;
    box(.319*cos(i*14),.47,1+.29*sin(i*14),.34,.51+.72*u,.27,i%2?orange:yellow,true,.24*sin(t*4+i),0,0,true);
    box(.4*sin(i)+u*.39,.72+1.29*u,1+.26*cos(i),.046,.084,.047,cream,true,0,0,0,true);
  }
  // Coolers and the stack of split firewood.
  box(-2.84,.33,2.31,1.17,.64,.65,red);
  box(-2.84,.687,2.31,1.21,.13,.7,cream);
  box(-2.84,.64,2.685,.31,.13,.07,iron);
  for(let row=0;row<4;row++)for(let i=0;i<7-row;i++){
    const a=-8.68+i*.324+row*.162,b=.16+row*.29;
    box(a,b,-6.53,.35,.35,1,wood,true);
    box(a,b,-6.03,.28,.28,.061,cut,true);
  }
  if(id==='opener'&&(started||age>=0))for(let i=0;i<6;i++){
    const x=7.9+i*.45;
    box(x,.56,-5.4,.048,1.12,.049,wood);
    box(x+.152,1,-5.4,.31,.23,.048,i%2?yellow:orange);
    if(age>=0)sign(campCenter.x+x+.146,y+.99,campCenter.z-5.36,.27,.18,String(i+1),'','warning');
  }
}
export function campScene(s,t,person,part,sign,photo){
  if(!s.deerCamp||distance(s,campCenter)>66)return;
  const c=s.deerCamp,p=sceneOnStage(s),id=p?.id;
  const age=p&&c.ending===p?s.time-c.endedAt:-1;
  for(const [key,actor] of Object.entries(hunters)){
    const pos=hunterPosition(s,key,t),active=p?.host===key;
    const face=Math.atan2(s.x-pos.x,s.z-pos.z);
    const yaw=id==='warden'&&c.started&&key!=='warden'?face+PI:distance(s,pos)<4.5?face:Math.atan2(campCenter.x-pos.x,campCenter.z-pos.z)+.19*sin(t*.92);
    if(!part||s.falls?.has(actor)){
      if(key!=='dale'&&!(key==='ron'&&id==='privy'&&age<0))
        person(pos.x,pos.z,yaw,actor.coat,pos.stride||0,false,1,actor);
      continue;
    }
    const pose=active&&id==='sleep'&&age<0?'sleep':active&&age>=0?'wave':
      key==='chad'&&id==='tree'||key==='barb'&&id==='opener'?'look':null;
    hunter(part,pos,key,t,yaw,pose);
  }
  if(!part)return;
  lodge(part,sign);
  blind(part,campBuildings.west,true,id==='tree');
  blind(part,campBuildings.east,false,false);
  clearing(part,sign,t,id,age,c.started);
  if(id==='tree'&&age>=0)sign(campBuildings.west.x,ground(p.x,p.z)+5.37,campBuildings.west.z+1.36,1.75,.74,'FOR RENT','HEAT EXTRA','board');
  if(id==='truck'&&age>=0&&(!t||age<2&&sin(age*12)>0)){
    const truck=truckInCamp(s);
    if(truck){
      const lamp=frame(part,truck.x,ground(truck.x,truck.z),truck.z,-truck.heading);
      for(const k of [-1,1])lamp(k*.78,.95,2.7,.34,.25,.26,orange,true,0,0,0,true);
    }
  }
  if(!photo&&p&&age<0){
    const target=campTarget(s),y=ground(target.x,target.z);
    sign(target.x,y+2.73+.056*sin(t*2),target.z,.56,.65,c.started?'!':'?','','marker');
  }
}
