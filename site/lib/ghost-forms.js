// Local metres, facing +Z. Both renderers use the same articulated figures.
const {sin,cos,hypot,atan2,asin}=Math;
const white=0xefffff,ice=0x96eaff,blue=0x518abe,night=0x153052,amber=0xffd782,mint=0x7fffe2;
const sides=[-1,1];

export function ghostForm(p,orb){
  const t=p.phase,id=p.kind;
  function stroke(x,y,z,a,b,c,width,color,opacity=1){
    const u=a-x,v=b-y,w=c-z,d=hypot(u,v,w);
    orb(x+u/2,y+v/2,z+w/2,width,d+width*.64,width,color,opacity,-asin(u/d),atan2(w,v));
  }
  function eyes(y,z,span){
    for(const k of sides){
      orb(k*span,y,z,.107,.135,.065,night,1,k*.18);
      orb(k*span,y+.007,z+.031,.048,.063,.027,white);
    }
  }
  // The folds drift independently and taper into a broken hem.
  function wisp(width,height,color){
    for(let i=-2;i<=2;i++){
      const u=sin(t*2.3+i),x=i*width*.16;
      stroke(x,height,.01,x+.075*u,.17+.095*cos(i*3+t*2),-.15,width*.39,color,.61);
      stroke(x+.075*u,.25,-.13,x+.125*sin(t*2+i),.035,-.28,width*.19,ice,.32);
    }
  }
  if(id==='wolf'){
    // Long muzzle, pointed ears, a ruff and a sweeping brush.
    const stride=sin(6*t)*.19;
    orb(0,.72,0,.44,.53,1.18,ice,.79);
    orb(0,.88,.44,.56,.79,.59,white,.9,0,.38);
    orb(0,1.18,.605,.43,.44,.49,white);
    orb(0,1.108,.856,.248,.197,.36,ice);
    orb(0,1.143,1.016,.151,.103,.102,night);
    for(const k of sides){
      for(let i=0;i<4;i++)orb(k*(.126+.012*i),1.335+.04*i,.57,.136-.03*i,.14-.019*i,.135-.02*i,ice);
      orb(k*.104,1.216,.81,.068,.047,.046,mint);
      for(const end of sides){
        const f=end*stride*k;
        stroke(k*.148,.7,end*.374,k*.156,.26,end*.356+f,.13,white,.8);
        orb(k*.156,.24,end*.356+f+.045,.119,.11,.215,ice,.65);
      }
    }
    for(let i=0;i<7;i++)orb(i*.041*sin(t*2),.69-.26*sin(i*.39),-.47-i*.103,
      .211-.013*i,.245-i*.015,.352,white,1-.1*i);
    return;
  }
  if(id==='watcher'||id==='apparition'){
    const watch=id==='watcher',cloth=watch?blue:white;
    wisp(watch?.85:1.08,1.21,cloth);
    orb(0,1.22,0,.84,1.24,.67,cloth,.92);
    orb(0,1.67,0,.665,.773,.651,cloth);
    if(watch)orb(0,1.637,.23,.5,.58,.275,night);
    eyes(1.69,watch?.369:.314,.118);
    if(!watch)orb(0,1.492,.301,.109,.142,.055,night);
    for(const k of sides){
      const y=watch?.58:1.35+.145*sin(t*2+k);
      stroke(k*.31,1.31,0,k*.62,y,.09,.24,cloth,.86);
      stroke(k*.62,y,.09,k*.75,y+(watch?-.16:.246),.26,.175,ice,.72);
    }
    return;
  }

  // The human silhouette is skinned separately. Only the light, drifting
  // fabric, wisps and carried equipment need translucent, sorted layers.
  const mintCoat=id==='keeper'||id==='skater';
  for(let i=0;i<14;i++){
    const a=i*2.4+t*.44,y=(i/14+t*.17)%1;
    orb(.39*sin(a),.08+y*1.68,.29*cos(a),.018,.052,.018,mintCoat?mint:ice,.35+.26*cos(t+i));
  }
  if(id==='rider'){
    for(const k of sides){
      orb(k*.358,.096,.541,.145,.109,1.364,white);
      stroke(k*.358,.094,1.1,k*.358,.285,1.31,.086,white);
    }
    orb(0,.222,-.354,.555,.415,1.485,blue);
    orb(0,.491,.375,.882,.593,1.383,ice);
    orb(0,.771,.72,.612,.685,.134,blue,.67,0,-.377);
    orb(0,.61,.995,.492,.145,.151,white);
    orb(0,.49,-.872,.36,.093,.155,mint);
  }else if(id==='skier'){
    for(const k of sides)stroke(k*.32,.84,.1,k*.49,.01,-.62,.024,white);
  }else if(id!=='skater'){
    wisp(.53,.66,mintCoat?mint:ice);
    if(id==='hiker'){
      orb(0,1.21,-.19,.415,.551,.231,night,.85);
      orb(0,1.47,-.224,.51,.14,.14,white);
    }
    if(id==='pedestrian')stroke(.06,1.44,-.08,.24,1.42+.1*sin(t*3),-.85,.085,white);
    const x=.305,y=1.21,z=.495;
    if(id==='keeper'){
      stroke(x,y,z,x,y-.23,z,.025,white);
      orb(x,y-.306,z,.21,.31,.21,amber);
      orb(x,y-.31,z,.72,.77,.72,amber,.21);
      for(const dy of [-.48,-.134])orb(x,y+dy,z,.27,.071,.27,night);
    }else if(id==='angler'){
      stroke(x,y,z,x+.315,y+.56,z+1.015,.031,white);
      stroke(x+.315,y+.56,z+1.015,x+.315,-.39,z+1.015,.014,ice,.76);
      orb(x+.315,-.29,z+1.015,.083,.123,.083,amber);
    }else if(id==='lumberjack'){
      stroke(x,y-.591,z+.1,x,y+.47,z-.118,.046,white);
      orb(x+.119,y+.436,z-.118,.32,.18,.089,white);
      orb(x+.257,y+.439,z-.118,.075,.25,.103,ice);
    }else if(id==='usher')orb(x,y,z,.145,.081,.032,amber,1,-.37);
  }
}

export function ghostPerson(p){
  const {kind,phase:t,yaw,x,y,z}=p;
  if(kind==='wolf'||kind==='watcher'||kind==='apparition')return;
  const ride=kind==='rider',carry=['keeper','angler','lumberjack','usher'].includes(kind);
  const step=['skater','pedestrian','hiker'].includes(kind)?sin(t*3):0;
  const coat=kind==='keeper'||kind==='skater'?mint:kind==='usher'||kind==='lumberjack'?blue:ice;
  return {key:kind,role:kind,t,x:x-(ride?.36:0)*sin(yaw),y:y-(ride?.36:0),z:z-(ride?.36:0)*cos(yaw),
    yaw,step,coat,ghost:true,pose:carry?'point':null};
}
