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

  const rider=id==='rider',ski=id==='skier',skate=id==='skater',angler=id==='angler';
  const coat=id==='keeper'||skate?mint:id==='usher'||id==='lumberjack'?blue:ice;
  const top=rider?1.08:1.32,head=top+.35,lean=rider?.21:ski?.132:0;
  // Jacket, scarf, face and hat.
  orb(0,top-.27,0,.71,.92,.48,coat,.85,0,lean);
  orb(0,top+.092,lean,.543,.189,.514,white);
  orb(0,head,lean,.43,.515,.437,ice);
  eyes(head+.006,lean+.196,.086);
  if(rider||ski){
    orb(0,head+.089,lean-.025,.555,.51,.52,blue);
    orb(0,head+.025,lean+.135,.535,.164,.327,night);
    orb(0,head+.05,lean+.25,.391,.055,.12,mint);
  }else if(id==='hiker'){
    orb(0,head+.046,-.077,.595,.613,.548,blue);
    orb(0,top-.2,-.305,.718,.85,.477,night,.85);
    orb(0,top+.198,-.414,.901,.22,.22,white);
  }else{
    orb(0,head+.2,0,.51,.257,.49,coat);
    orb(0,head+.133,.026,.53,.09,.529,white);
    if(id==='usher'||id==='keeper')orb(0,head+.116,.21,.5,.045,.32,night);
    else orb(0,head+.333,0,.151,.158,.144,white);
    if(angler||id==='lumberjack')orb(0,head-.139,.148,.345,.325,.226,white);
  }
  if(id==='usher'){
    for(const k of sides)for(let i=0;i<3;i++)orb(k*.102,top-.095-.137*i,.23,.049,.05,.044,amber);
  }else if(id==='lumberjack'){
    for(const k of sides)orb(k*.131,top-.25,.196,.055,.643,.073,night,.7);
    for(let i=0;i<3;i++)orb(0,top-.064-.172*i,.214,.591,.051,.082,night,.7);
  }
  for(const k of sides){
    const raised=k===1&&(id==='keeper'||id==='usher'||id==='lumberjack'||angler);
    const wave=sin(t*2.55+k),x=k*(skate?.925:rider?.293:.473);
    const y=skate?1.21+wave*.166:raised?1.32+.075*wave:rider?.987:.72+.06*wave;
    const z=rider?.648:skate?.089:raised?.448:.225;
    stroke(k*.241,top,lean,k*.439,top-.189,z*.45,.219,coat);
    stroke(k*.439,top-.189,z*.45,x,y,z,.182,coat);
    orb(x,y,z,.159,.194,.177,white);
    if(raised){
      if(id==='keeper'){
        stroke(x,y,z,x,y-.23,z,.032,white);
        orb(x,y-.306,z,.268,.447,.268,amber);
        orb(x,y-.31,z,.72,.77,.72,amber,.21);
        for(const dy of [-.48,-.134])orb(x,y+dy,z,.315,.103,.31,night);
      }else if(angler){
        stroke(x,y,z,x+.315,y+.56,z+1.015,.046,white);
        stroke(x+.315,y+.56,z+1.015,x+.315,-.39,z+1.015,.019,ice,.76);
        orb(x+.315,-.29,z+1.015,.083,.123,.083,amber);
      }else if(id==='lumberjack'){
        stroke(x,y-.591,z+.1,x,y+.47,z-.118,.065,white);
        orb(x+.119,y+.436,z-.118,.472,.251,.114,blue);
        orb(x+.282,y+.439,z-.118,.095,.319,.131,white);
      }else orb(x,y+.039,z+.052,.256,.121,.046,amber,1,-.37);
    }
    if(ski||skate){
      const kick=skate?.29*k*sin(t*3):0;
      stroke(k*.151,.81,0,k*.226+kick,.166,-.109,.185,ice);
      orb(k*.226+kick,.112,-.043,.192,.18,.329,blue);
      orb(k*.226+kick,.047,0,ski?.131:.042,.069,ski?1.91:.444,white);
      if(ski)stroke(x,y,z,x+k*.198,.052,-.662,.047,white);
    }
    if(rider){
      stroke(k*.17,.707,0,k*.364,.27,.467,.199,ice);
      orb(k*.358,.096,.541,.145,.109,1.364,white);
      stroke(k*.358,.094,1.1,k*.358,.285,1.31,.086,white);
    }
  }
  if(rider){
    orb(0,.222,-.354,.555,.415,1.485,blue);
    orb(0,.491,.375,.882,.593,1.383,ice);
    orb(0,.771,.72,.612,.685,.134,blue,.67,0,-.377);
    orb(0,.61,.995,.492,.145,.151,white);
    orb(0,.49,-.872,.36,.093,.155,mint);
  }else if(skate||ski||id==='pedestrian'){
    const y=top+.079;
    stroke(.1,y,-.135,.34,y+.128*sin(t*3),-.851,.145,white);
    if(id==='pedestrian')wisp(.68,.926,coat);
  }else wisp(.68,.926,coat);
}
