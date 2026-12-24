import {distance,ground} from './region.js';
import {tales,hideaway,pool,fishRoute} from './outing-sites.js';
import {riverAnimal,recorded} from './outings.js';

const {sin,cos,PI,min,max}=Math;
const ice=0x8bfff3,steel=0x1a2a37,brass=0xdf9933,cream=0xffedb2,red=0xe54124,
  blue=0x19647e,amber=0xffae38,wood=0x774224,snow=0xeaf6ff,pine=0x165448;
function ring(part,x,y,z,r,col,n=12){
  for(let i=0;i<n;i++){
    const a=i*2*PI/n;
    part(x+r*sin(a),y,z+r*cos(a),r*6.45/n,.05,.063,col,false,a,0,0,true);
  }
}
function glow(part,x,y,z,r,col){
  part(x,y,z,r,r,r,col,true,0,0,0,true);
}
function village(s,t,part,sign){
  const o=s.outings;
  // A fold-out bait counter on the existing red shack.
  part(-19,1.02,-80.86,3.5,.2,.99,wood);
  part(-19,2.32,-80.94,3.87,.18,1.25,red);
  sign(-19,2.71,-80.28,4.16,1.31,'Northwoods','BAIT & TACKLE','board');
  for(const k of [-1,1])part(-19+k*1.57,1.15,-80.61,.12,2.3,.12,steel);
  for(let i=0;i<5;i++)part(-20.1+i*.53,1.32,-80.65,.39,.45,.32,[blue,red,amber,pine,cream][i]);
  for(const [x,z] of [[-17,-78],[-26,-94],[-14,-109]]){
    part(x,.058,z,1.08,.084,.93,0x0c324c,true);
    part(x,.15,z,1.33,.09,.13,wood);
    part(x,.6,z,.043,1,.043,steel);
    part(x+.22,1.07,z,.46,.31,.046,red);
    part(x-.98,.28,z,.53,.55,.52,amber);
    part(x-.98,.56,z,.58,.05,.56,steel);
    part(x-.98,.75,z,.5,.41,.05,steel,true);
  }
  // Ice auger and the forgotten boot.
  part(-25,.84,-94,.075,1.68,.08,steel);
  part(-25,1.68,-94,.73,.12,.18,red);
  for(let i=0;i<6;i++)part(-25,.15+i*.14,-94,.4,.073,.36,red,true,0,.29);
  part(-25.98,.17,-93.13,.46,.25,.26,wood);part(-26.1,.32,-93.13,.23,.38,.26,wood);
  // A snow-covered tow rig, clear of the sled run.
  part(-34,.68,-105,2.1,.23,4.55,steel);
  part(-34,.88,-105,2,.24,4.55,snow);
  part(-34,.52,-108,.18,.21,1.8,steel);
  part(-34,.86,-111,2.19,1,4.51,blue);
  part(-34,1.58,-111,2.03,.78,2.2,steel);
  part(-34,2.03,-111,2.16,.16,2.32,snow);
  for(const k of [-1,1]){
    for(const z of [-104,-109.6,-112.42])part(-34+k*1.02,.48,z,.39,.94,.94,steel,true);
    part(-34+k*.72,1.03,-113.27,.53,.25,.08,cream);
  }
  for(const k of [-1,1]){
    const x=-21+sin(.48*t+k)*3.8,z=-88+k*2+.28*sin(t),col=k<0?0x326160:0x57705e;
    part(x,.037,z,k<0?1.37:.96,.043,.34,col,true);
    for(const j of [-1,1])part(x-.53,.04,z+j*.084,.35,.039,.14,col,true,j*.54);
    glow(part,x+.34,.069,z,.08,brass);
  }
  if(s.vision&&o.fish===1)for(let i=1;i<=4;i++){
    const x=-17-2.25*i,z=-78-4*i,r=.66+.14*sin(t*2-i);
    ring(part,x,.076,z,r,ice);ring(part,x,.073,z,r*1.6,ice);
  }
  if(o.fish===4){
    for(const k of [-1,1])glow(part,-16+k*1.6,2.26,-112.14,.4,amber);
    sign(-16,2.95,-112,2.64,.88,'Shelter','OPEN','board');
  }
}

function riverScene(s,t,part){
  const o=s.outings;
  part(pool.x,.025,pool.z,9.6,.068,3+1.7*o.logs,0x16556a,true);
  for(let i=0;i<=o.logs;i++){
    for(const k of [-1,1]){
      const x=61+i*1.9;
      part(x,.36,-442.5,.19,1.06,.19,wood,false,0,k*.33);
      part(x,.21+i*.09,-442.55+k*.24,2.9,.32,.36,k<0?wood:0xa45a27,true,k*.23,k*.1);
      part(x+.7,.42,-442.45+k*.2,1.81,.11,.12,cream,false,k*.27,k*.38);
    }
  }
  const animal=(p,x,y,z,w,h,d,c,round=true,roll=0,pitch=0)=>{
    const a=p.yaw;
    part(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a),w,h,d,c,round,a,roll,pitch);
  };
  const beaver=riverAnimal(s,'beaver'),eagle=riverAnimal(s,'eagle');
  const fur=0x543322;
  animal(beaver,0,0,0,.64,.56,.96,fur);
  animal(beaver,0,.15,-.39,.54,.47,.51,wood);
  animal(beaver,0,-.09,.69,.39,.11,.77,0x38261b);
  animal(beaver,0,.09,-.62,.29,.23,.23,0xb6804a);
  animal(beaver,0,.15,-.72,.19,.12,.11,steel);
  for(const k of [-1,1]){
    animal(beaver,.17*k,.26,-.58,.074,.078,.076,steel);
    animal(beaver,.19*k,.36,-.41,.13,.14,.14,fur);
    animal(beaver,.06*k,.006,-.71,.077,.14,.06,cream,false);
  }
  if(o.logs<3)animal(beaver,0,.014,-.79,1.46,.112,.12,wood,false,.06);
  // Broad wings, slotted primaries, pale fan tail and hooked bill.
  animal(eagle,0,0,0,.44,.46,1.07,0x462a20);
  animal(eagle,0,.05,-.55,.37,.39,.47,snow);
  animal(eagle,0,.02,-.81,.17,.16,.23,brass);
  animal(eagle,0,-.06,-.89,.13,.16,.08,brass);
  animal(eagle,0,-.03,.65,.54,.08,.55,snow,false);
  for(const k of [-1,1]){
    const beat=.15+.23*sin(3.7*t);
    animal(eagle,.15*k,.11,-.65,.058,.061,.065,steel);
    animal(eagle,.63*k,beat*.51,0,1.16,.17,.74,fur,true,k*beat);
    animal(eagle,1.21*k,beat,.03,.72,.12,.55,0x37271f,true,-k*beat*.36);
    for(let j=0;j<5;j++)animal(eagle,(1.54-Math.abs(j-2)*.05)*k,beat*.92,j*.125-.22,.52,.081,.099,steel,true,-k*beat*.38);
  }
}
export function whiteBuck(s,t){
  const p=tales[0],o=s.outings;
  if(!o||distance(s,p)>49||!o.pages.buck||o.pages.buck===1&&s.waypoint?.outing!=='buck')return;
  const u=o.pages.buck===2?1:min(1,o.elapsed/4);
  const walking=u<1&&s.pace<3;
  return {x:p.x+3+15*u,z:p.z,heading:walking?PI/2:-PI/2,type:'stag',mode:'alert',
    pace:walking?2.3:0,phase:t*6,h:1.83,buck:true,id:0};
}
function board(s,part,sign){
  const {x,z}=hideaway,y=ground(x,z);
  for(const k of [-1,1])part(x+k*2,y+1.42,z-2,.28,3.4,.27,wood);
  for(let i=0;i<8;i++)part(x,y+.62+i*.32,z-2,4.51,.32,.18,i%2?wood:0x8a5636);
  part(x,y+3.14,z-2,4.93,.23,1.74,snow);
  sign(x,y+2.61,z-1.8,3.82,1.05,'Hodag Hideaway','SIGHTINGS','board');
  for(let i=0;i<7;i++){
    const a=x+(i-3)*.53;
    part(a,y+1.44,z-1.86,.45,.66,.02,cream,false,0,.17*sin(i*4));
    glow(part,a,y+1.68,z-1.8,.075,s.outings.pages[tales[i].id]===2?ice:red);
    for(let j=0;j<3;j++)part(a,y+1.28+.094*j,z-1.81,.31,.045,.026,wood);
  }
  if(s.outings.scale||recorded(s)===7)glow(part,x,y+.81,z-1.73,.54,brass);
}
function taleScene(s,p,t,part,sign,photo){
  const {id,x,z}=p,o=s.outings,done=o.pages[id]===2;
  const active=s.waypoint?.outing===id&&o.pages[id]===1;
  const stage=t?min(1,o.elapsed/4):1;
  if(!done&&!active){
    const y=ground(x,z);
    part(x,y+.35,z,.73,.73,.69,wood,true);
    part(x,y+.74,z,.69,.14,.67,snow,true);
    part(x,y+.82,z,.37,.12,.29,brass,false,.31);
    if(!photo&&distance(s,p)<16)sign(x,y+1.7,z,.48,.56,'?','','marker');
  }
  if(!active&&!(done&&id==='buck'))return;
  const X=x+16,Y=ground(X,z);
  if(id==='hide'){
    const a=X+3,b=ground(a,z);
    const seen=cos(Math.atan2(a-s.x,s.z-z)-s.yaw)>.87;
    const u=a+(seen?.53:-.88);
    part(a,b+3.8,z,1.09,8,1.19,wood);
    part(a,b+6.1,z,4,5.2,4,pine,true);
    part(u,b+1.84,z+.16,.5,3.45,.45,steel,true);
    part(u,b+3.57,z+.16,.46,.67,.49,steel,true);
    for(const k of [-1,1])glow(part,u-.2,b+3.61,z+.16+k*.1,.08,amber);
    part(X,Y+.03,z,3.7,.07,3.2,blue,true);
    part(X+.24,Y+.09,z,.67,.044,2.43,steel,true);
    for(const k of [-1,1])glow(part,X+.24+.13*k,Y+.14,z-.98,.088,amber);
    if(s.vision)for(let i=0;i<16;i++){
      const a=i*PI/8;
      part(X+1.73*cos(a),Y+.12,z+1.73*sin(a),.33,.067,.17,ice,true,-a+PI/2,0,0,true);
    }
  }else if(id==='train'){
    for(let i=0;i<21;i++)part(x+i,.6,z-2.6,.43,.23,3.6,wood);
    for(const k of [-1,1])part(x+10,.29,z-2.6+k,20,.55,.36,steel);
    const a=x+17*stage;
    part(a,2.11,z-2.6,4.1,1.73,1.63,steel,true);
    part(a-1.82,2.54,z-2.6,1.72,2.47,1.9,0x314049);
    part(a+1.19,3.38,z-2.6,.59,1.45,.6,steel);
    for(let i=-1;i<=1;i++)part(a+i,1.31,z-1.89,1.07,1.07,.23,wood,true);
    glow(part,a+1.94,2.34,z-2.6,.65,cream);
    for(let i=0;i<5;i++)part(a+1-i*.83,4+i*.53,z-2.6,1+i*.29,1.12,1.17,0x93a7ac,true);
  }else if(id==='light'){
    const a=x+16*stage,b=ground(a,z)+1.56+.18*sin(t*2);
    for(const k of [-1,1])part(a,b+k*.31,z,.49,.11,.49,steel);
    glow(part,a,b,z,.48,amber);
    part(a,b+.46,z,.33,.38,.086,brass,true);
    part(a,b-1.42,z,.87,.076,.63,amber,true,0,0,0,true);
    part(X,Y+.25,z,.54,.54,.21,brass,true);
  }else if(id==='iron'){
    for(let i=0;i<13;i++){
      const a=x+19*stage-i*.82,b=z+.68*sin(i*.52-t*3);
      const w=.48+1.95*sin(PI*i/13);
      part(a,.053,b,1.34,.092,w,0x1b5865,true);
      if(s.vision)part(a,.12,b,.12,.073,w,ice,false,0,0,0,true);
    }
    if(s.vision)for(let i=0;i<10;i++){
      const a=i*PI/5;
      part(X+cos(a),.159,z+sin(a),.53,.04,.61,brass,false,-a);
    }
  }else if(id==='giant'){
    for(let i=0;i<4;i++){
      const a=x+2+i*4,b=z+(i%2?2:-2),h=ground(a,b);
      part(a,h+.09,b,2.8,.19,1.03,blue,true);
      part(a-.88,h+.08,b,1.82,.18,1.22,blue,true);
      const v=ground(a,b-3);
      part(a,v+.54,b-3,2.53,1.41,2.55,wood);part(a,v+1.3,b-3,2.59,.14,2.61,cream);
    }
    part(X,Y+2.71,z,1,7.9,.92,wood,false,0,-.46);
    part(X-1.6,Y+.94,z,4.9,1.75,.79,steel,false,0,-.46);
    part(X-3.5,Y+1.72,z,1.13,2.94,.51,snow,false,0,-.46);
  }else if(id==='jack'){
    const h=Y+min(1,o.still/1.95)*.78;
    part(X+1,h,z,.6,.86,.69,0xb7845e,true);
    part(X+1,h+.51,z,.56,.48,.56,cream,true);
    for(const k of [-1,1]){
      part(X+1,h+.92,z+k*.17,.13,.71,.18,cream,true,0,0,k*.19);
      part(X+.96,h+.87,z+k*.34,.075,.68,.092,wood,false,0,0,-k*.68);
      part(X+.96,h+1.03,z+k*.36,.063,.28,.08,brass);
      part(X+.76,h+.56,z+k*.14,.08,.085,.085,steel,true);
    }
    part(X+.4,Y+.29,z,1.42,1.68,3.44,snow,true);
  }else if(id==='buck'){
    for(const k of [-1,1]){
      const b=z+3*k,y=ground(X,b);
      part(X,y+4,b,.66,8.3,.63,snow);
      for(let j=0;j<8;j++)part(X,y+.56+j*.85,b,.73,.14,.69,steel);
      for(let j=0;j<7;j++)glow(part,X,y+3.54+.71*sin(j*.23),b-k*j*.49,.14,ice);
    }
    if(done)ring(part,X,Y+.13,z,2.8,ice,28);
  }
  if(id==='jack'||id==='buck'||id==='light')for(let i=0;i<19;i++){
    const a=x+i*.86,b=z+(i%2?-.21:.21);
    part(a,ground(a,b)+.075,b,.35,.081,.17,id==='jack'?blue:ice,true,0,0,0,id!=='jack');
  }
}
export function outingScene(s,t,person,part,sign,photo){
  if(!s.outings||s.room)return;
  if(distance(s,fishRoute[2])<55){
    const {angler:a,fish}=s.outings;
    if(fish===2||fish===3)person(a.x,a.z,a.heading??0,0xf46222,a.walk&&t?sin(t*6):0,false,1,'ice-angler');
    if(part)village(s,t,part,sign);
  }
  if(!part)return;
  if(distance(s,pool)<49)riverScene(s,t,part);
  if(distance(s,hideaway)<48)board(s,part,sign);
  for(const p of tales)if(distance(s,p)<48)taleScene(s,p,t,part,sign,photo);
}
