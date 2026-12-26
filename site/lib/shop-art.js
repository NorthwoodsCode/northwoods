// Shared counter and stock for WebGL and the Canvas cutaway.
export function counter(o,box,round,sign,staff){
  const wood=0x9b5937,cream=0xffe2ac,teal=0x19545a,ink=0x1e2d3b,gold=0xeaad47;
  const color=o.color;
  box(0,2,-4,8.3,4,.16,color);
  sign(o.name.toUpperCase(),0,3.17,-3.85,5.9);
  for(const k of [-1,1]){
    const x=2.59*k;
    box(x,1.62,-3.77,2.08,2.24,.27,ink);
    if(o.id==='sheriff'||o.id==='bank'||o.id==='lab'){
      for(let i=-3;i<=3;i++)box(x+i*.27,1.58,-3.55,.077,2.04,.15,0xb5c8d3);
    }else if(o.id==='hospital'){
      box(x,1.79,-3.49,1.29,.43,.1,0xff5858);box(x,1.79,-3.47,.43,1.29,.1,0xff5858);
    }else if(o.id==='dealer'||o.id==='fuel'){
      for(const y of [1.17,2.13]){
        round(x,y,-3.55,.918,.918,.21,0x111721);round(x,y,-3.4,.46,.46,.11,gold);
      }
    }else if(o.id==='arms'){
      for(const y of [1,1.6,2.2]){
        box(x,y,-3.54,1.64,.09,.13,0xc4cace);
        box(x-.51,y-.1,-3.48,.65,.22,.16,wood);
      }
    }else{
      for(let j=0;j<3;j++){
        box(x,.91+j*.58,-3.54,2.18,.085,.45,wood);
        for(let i=0;i<5;i++){
          const h=.23+(i+j)%3*.11;
          box(x-.76+i*.38,.96+j*.58+h/2,-3.55,.25,h,.217,[gold,teal,cream,0xb54132][(i+j)%4]);
        }
      }
    }
  }
  staff?.();
  box(0,.48,-2.425,7.82,.96,.64,color);
  for(let i=-12;i<=12;i++)box(i*.31,.48,-2.086,.27,.94,.053,i%2?wood:0x75402d);
  box(0,1,-2.423,7.99,.133,.844,cream);
  box(-.86,1.281,-2.48,.64,.43,.23,ink);
  box(-.86,1.307,-2.35,.51,.24,.04,0x72efcf);
  if(o.id==='motel')for(let i=0;i<6;i++)round(-2.97+i*.267,1.43,-2.487,.119,.16,.12,gold);
  if(o.id==='attraction'){
    box(-2.47,1.902,-2.59,.136,1.77,.136,gold);
    round(-2.47,2.758,-2.59,.62,.815,.212,gold);
  }
}

export function counterStaff(s,t){
  const {x,z,door:o}=s.room;
  const role={sheriff:'police',hospital:'medic',bar:'tavern',lab:'lab'}[o.id]||'clerk';
  return [0,2.54].map((u,i)=>({
    key:o.name+' '+i,role,t,season:2,explore:true,coat:i?0xc45835:o.color,x:u,y:0,z:-3.24,
    yaw:i?-.51:0,look:Math.atan2(x-u,z+3.24)+(i?.51:0),
    talking:!i&&s.until>s.time,pose:'counter'
  }));
}
