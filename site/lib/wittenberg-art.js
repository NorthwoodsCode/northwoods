import {brick,asphalt} from './street-detail.js';
import {hotel,parking,cabinets,machines,tables,dispenser,counters,seats,entrancePillars,insideHall} from './wittenberg.js';

// All the hall furniture and lights use the same origin as the walkable
// floor, including the parking loop outside the open west doors.
const pi=Math.PI,half=pi/2,nightGlass=0x233046,cream=0xf2d9b5,stone=0xae8c72,
  bronze=0x382732,brass=0xc98544,iron=0x25303a,red=0xa11e3c,wood=0x86442d,
  honey=0xffb95f,bulb=0xffe9ab,turquoise=0x53e3de,scarf=0xe53058;
const pairs=[-1,1],floor=10.6;
const paints=[0x4a7485,0xd2d2c8,0x343f56,0x9b3331,0x42654f,0x9d887a,0x202831];
export function wittenbergScene(s,t,person,part,sign){
  if(Math.abs(s.x-2930)>245||Math.abs(s.z-1152)>224)return;
  const dark=s.sky.day<.53,inside=insideHall(s);
  const near=(x,z,r)=>(s.x-x)**2+(s.z-z)**2<r*r;
  const finish=s.season?iron:0xd7e6f1;
  function box(x,y,z,w,h,d,color,lit=false,surface=0,yaw=0){
    if(part.surface){
      if(y<.12&&h<.25)return part.surface(x,z,w,d,color,yaw);
      if(y>4&&h<.7&&Math.max(w,d)>12)return part.surface(x,z,w,d,color,yaw,y-h/2);
      // The fallback sorts opaque faces by depth. Split long thin walls
      // so a far end cannot cover a person standing beside the near end.
      if(!yaw&&Math.min(w,d)<2.5&&Math.max(w,d)>4){
        const n=Math.ceil(Math.max(w,d)/2.8);
        for(let i=0;i<n;i++){
          const offset=(i+.5)/n-.5;
          box(x+(w>d?offset*w:0),y,z+(d>w?offset*d:0),w>d?w/n:w,h,d>w?d/n:d,color,lit,surface);
        }
        return;
      }
    }
    part(x,y+floor,z,w,h,d,color,false,yaw,0,0,lit,surface,yaw?undefined:x);
  }
  const lamp=(x,y,z,w,h,d,color)=>part(x,floor+y,z,w,h,d,color,true,0,0,0,true);
  const plate=(x,y,z,w,h,a,b,yaw=-half,style='hotel')=>sign(x,floor+y,z,w,h,a,b,style,yaw);
  if(!inside&&part.surface&&near(2908,1150,99))part.surface(2909,1150,84,84,0x41495a);
  function guest(x,z,heading,coat,name,extra={},stride=0){
    if(near(x,z,39))person(x,z,heading,coat,stride,false,1,name,{season:2,lift:.08,...extra});
  }

  // Stone pylons and two offset hotel wings above the low casino.
  if(!inside){
    const {x,z,w,d,h}=hotel;
    box(x,h/2-.45,z,2*w,h+.9,2*d,stone,false,brick);
    box(x,h+.21,z,2*w+.66,.42,2*d+.66,finish);
    box(x,h-.24,z,2*w+.37,.38,2*d+.38,bronze);
    box(x,1.25,z,2*w+.32,2.55,2*d+.32,0x776559,false,brick);
    for(const k of pairs){
      const front=x+k*(w+.16);
      box(front,9.23,z+8.3,1.64,18.9,5,red);
      box(front+k*.84,9.13,z+6.32,.12,17.85,.12,honey,dark);
      for(let j=0;j<5;j++){
        const top=1.99+3.42*j;
        box(front,top+1.46,z,.25,.16,30,cream);
        for(let i=-4;i<=4;i++){
          const a=z+3.11*i;
          const lit=dark&&(j*3+i*7+8)%5!==0;
          box(front+k*(i===2||i===3?.88:.16),top,a,.11,2,1.96,lit?honey:0x355468,lit);
          if(near(front,a,72))box(front+k*(i===2||i===3?.95:.24),top,a,.1,2,.092,bronze);
        }
      }
      for(let i=0;i<8;i++){
        const a=x-10.5+3*i;
        box(a,10,z+k*(d+.05),2.03,14,.21,iron);
        for(let j=0;j<4;j++){
          const lit=dark&&(j+3*i)%4!==2;
          box(a,5.4+j*3.42,z+k*(d+.21),1.71,1.91,.13,lit?honey:0x375267,lit);
        }
      }
    }
    box(2956,9.96,1132,5.64,20,4.56,red);
    box(2956,20.09,1132,5.78,.29,4.7,finish);
    for(const k of pairs){
      box(2953.09,12.85,1132+k*1.86,.14,13,.19,bulb,dark);
      box(2953.28,9.12,1132+k*2.31,.27,17,.15,scarf,dark);
    }
    plate(2953.01,15,1132,3.44,2.96,'HOTEL','★');
    box(2972,6.39,1152,37,.62,37,finish);
    box(2972,5.83,1152,36.8,.55,36.7,bronze);
    box(2972,5.57,1152,36.9,.09,36.9,honey,dark);
  }
  // A lit roadside monument is visible from either direction on 45.
  if(near(2871,1103,130)&&!inside){
    box(2871,1.7,1103,6.4,3.7,1.64,stone,false,brick);
    box(2871,5.6,1103,3.3,10.9,.9,red);
    box(2871,8.24,1103,8.03,3.83,1,bronze);
    box(2871,10.25,1103,8.19,.22,1.17,honey,true);
    for(const k of pairs){
      plate(2871,8.3,1103+k*.55,7.74,3.25,'HO-CHUNK','GAMING   •   WITTENBERG',k>0?0:pi);
      for(let i=0;i<3;i++)box(2871,4.51+i*.53,1103+.59*k,2.35-i*.45,.16,.11,honey,true);
    }
  }
  if(!near(2972,1152,162))return;

  // The glazed entry leaves a clear four-metre opening under the canopy.
  box(2990,3,1152,.5,6.15,36,wood,false,brick);
  for(const k of pairs){
    box(2972,3,1152+18*k,36,6.15,.48,stone,false,brick);
    box(2954,3,1152+10*k,.5,6.15,16,stone,false,brick);
    if(!inside){
      for(let j=0;j<5;j++){
        const a=1152+k*(3.24+j*2.61);
        box(2953.67,2.38,a,.26,4.43,2.56,bronze);
        box(2953.51,2.38,a,.07,4.14,2.39,dark?0xd2925c:0x38516a,dark);
        box(2953.44,3.12,a,.09,.1,2.45,bronze);
        box(2953.45,1.81,a,.1,3.36,.064,brass);
      }
      box(2953.6,3.35,1152+16.24*k,1.17,6.7,2.76,red);
      box(2952.99,3.83,1152+16.24*k,.14,4.74,.18,honey,true);
    }
    box(2954,2.36,1152+2.07*k,.63,4.72,.18,brass);
    box(2953.65,2.27,1152+2.07*k,.12,4.33,.15,bulb,true);
    box(2952,.57,1152+1.32*k,.29,1.12,.29,iron);
    box(2952,1.09,1152+1.32*k,.31,.15,.31,bulb,true);
  }
  box(2954,5.3,1152,.54,1.75,4,bronze);
  box(2954,4.43,1152,.71,.12,4.17,honey,true);
  // Motor court: a curved leading edge made of narrow, graduated ribs.
  if(!inside||s.x<2964){
    box(2946,4.97,1152,14,.46,17.36,bronze);
    for(let j=-13;j<=13;j++){
      const z=1152+j*.64,edge=2936+.019*j*j;
      box((2954+edge)/2,5.11,z,2954-edge,.41,.66,wood);
      box(edge,5.34,z,.42,.86,.72,red);
      box(edge-.22,5.02,z,.06,.14,.7,bulb,true);
      box(edge-.23,5.58,z,.08,.17,.71,scarf,true);
      box(edge+.02,5.82,z,.59,.12,.7,finish);
      if(j%3===0){
        box(2945,4.71,z,15.4,.11,.18,brass);
        for(let n=0;n<4;n++)lamp(2940+n*3.36,4.63,z,.43,.14,.43,bulb);
      }
    }
    for(const {x,z} of entrancePillars){
      box(x,2.31,z,.69,4.68,.69,bronze);
      box(x,.54,z,1.18,1.1,1.18,stone,false,brick);
      box(x,1.09,z,1.22,.1,1.22,brass);
      box(x-.35,2.96,z,.07,3.19,.16,honey,true);
    }
    box(2946,.071,1152,16,.039,2.39,red);
    // Pedestrian crossing between the open aisle and the canopy.
    for(let j=0;j<12;j++)box(2921+j*1.39,.06,1152,.64,.029,3.48,cream);
    for(const k of pairs)box(2946,.094,1152+k*1.1,16,.025,.081,brass);
    box(2936.25,6.69,1152,.63,2.59,10.07,bronze);
    plate(2935.9,6.72,1152,9.9,2.49,'HO-CHUNK GAMING','W I T T E N B E R G');
  }

  if(!inside){
    // Painted stalls, accessible aisle, snow caps and parked vehicles.
    if(near(2908,1150,99)){
      if(!part.surface)box(2909,-.04,1150,84,.16,84,0x41495a,false,asphalt);
      for(const x of [2873,2892,2913])for(let j=-10;j<10;j++){
        box(x,.053,1152+(j+.5)*3.05,5.65,.024,.097,cream);
      }
      for(const p of parking){
        const {x,z,paint}=p;
        if(!near(x,z,78))continue;
        const col=paints[paint],suv=paint%2===1;
        box(x,.62,z,4.48,.74,1.85,col);
        box(x-.25,1.18,z,suv?3.27:2.55,.57,1.66,nightGlass);
        box(x-.25,1.49,z,suv?3.31:2.6,.14,1.72,s.season?col:finish);
        if(!near(x,z,36))continue;
        for(const k of pairs){
          box(x+k*2.23,.36,z,.1,.24,1.87,iron);
          box(x-.22,1.17,z+k*.83,.17,.56,.08,col);
          for(const v of pairs){
            box(x+2.24*k,.79,z+v*.61,.097,.17,.44,k>0?cream:red);
            part(x+k*1.42,floor+.4,z+v*.89,.72,.72,.23,0x161923,true);
          }
        }
      }
      for(const x of [2889,2917])for(const z of [1110,1190]){
        box(x,3.55,z,.17,7.1,.17,iron);
        box(x,7.06,z,2,.22,.73,iron);
        box(x,6.94,z,1.94,.087,.65,bulb,dark);
      }
    }
  }

  if(!inside&&(!near(2972,1152,89)||Math.abs(s.z-1152)>26||s.x>2955))return;
  // Hotel lobby and gaming floor. Warm ribbons on the ceiling continue
  // through the aisles. Keep the low floor above the terrain shader.
  box(2972,.005,1152,36,.095,36,0x642238);
  box(2972,6.01,1152,36,.22,36,bronze);
  box(2966.5,.068,1152,25,.025,4.7,0x88283b);
  for(const k of pairs){
    box(2966.5,.089,1152+2.21*k,25,.011,.099,brass);
    box(2972,2.77,1152+17.68*k,36,5.54,.25,wood);
    for(const y of [.32,3.32,5.35])box(2972,y,1152+17.45*k,36,.18,.25,brass);
    box(2972,5.56,1152+2.24*k,35.9,.1,.19,honey,true);
    box(2972,5.54,1152+11*k,35.9,.12,.3,honey,true);
  }
  for(let j=0;j<9;j++){
    const x=2956+j*3.94;
    box(x,5.7,1152,.17,.31,35.5,wood);
    for(const k of [-1,1]){
      lamp(x,5.46,1152+7*k,.76,.13,.76,bulb);
      box(x,2.82,1152+17.31*k,.29,5.61,.22,bronze);
      box(x,2.79,1152+17.14*k,.17,1.78,.21,honey,true);
    }
    if(j<6)for(const size of [1.81,1.49]){
      box(x,.086+(size<1.6?.01:0),1152,size,.01,size,size>1.6?brass:0x752237,false,0,pi/4);
    }
  }
  for(const x of [2959,2972,2985]){
    box(x,5.48,1152,.18,.83,.18,brass);
    for(let j=0;j<12;j++){
      const a=pi*j/6;
      box(x+1.12*Math.cos(a),4.94,1152+1.12*Math.sin(a),.1,.28,.62,bulb,true,0,-a);
    }
  }
  plate(2954.34,4.83,1152,2.88,.83,'EXIT','PARKING',half);
  plate(2989.64,4.91,1152,8.6,1.45,'WITTENBERG','GAMING FLOOR');
  for(const [i,{x,z,w}] of counters.entries()){
    box(x,.59,z,2*w,1.18,1.18,wood,false,brick);
    box(x,1.22,z,2*w+.2,.15,1.45,bronze);
    box(x,1.11,z,2*w+.1,.07,1.32,honey,true);
    const side=i===2?1:-1;
    const title=['Guest services','Village Bar','River’s Edge'][i];
    plate(x,3.39,z,5.2,1.22,title,['HOTEL   •   LOBBY','LOUNGE','RESTAURANT'][i],side>0?pi:0);
    if(i)for(let n=-4;n<=4;n++){
      box(x+n,1.46,z,.21,.33,.21,[red,brass,cream,0x17695a][(n+4)%4]);
      box(x+n,1.69,z,.1,.13,.1,cream);
    }
    guest(x,z+side*1.31,side>0?pi:0,i?red:0x177c85,['Robin','Lee','Bea'][i],
      {role:i?'tavern':'host',wave:!i&&t&&t%8<1.8?1:0});
  }
  for(const k of pairs){
    const x=cabinets.x+.72*k,z=cabinets.z,color=k<0?turquoise:scarf;
    box(x,1.16,z,1.36,2.32,1.04,iron);
    box(x,1.6,z+.54,1.16,.84,.1,color,true);
    box(x,1.6,z+.61,1.02,.72,.1,nightGlass);
    box(x,1.02,z+.55,1.26,.16,.48,color,true);
    lamp(x-.33,1.19,z+.65,.17,.17,.17,red);
    for(let i=-2;i<=2;i++)lamp(x+i*.16,1.55+Math.sin(2*i)*.16,z+.68,.09,.09,.08,bulb);
    plate(x,2.34,z+.55,1.36,.53,k<0?'PINE RUN':'STAR PATROL','ARCADE',0);
  }
  for(const {x,z} of seats){
    box(x,.55,z,.46,.96,.46,iron);
    box(x,1.02,z,2.59,.12,1.71,cream);
    for(const k of pairs){
      box(x+k*1.3,.43,z,.56,.7,.93,red);
      box(x+k*1.6,.79,z,.14,1.21,.99,red);
      part(x+k*.77,floor+1.1,z,.51,.057,.51,0xfff6e5,true);
    }
  }
  // Each pair of cabinets faces the aisle on both sides. Animation is
  // decorative only. A real round starts exclusively in the play panel.
  for(const [i,p] of machines.entries()){
    const {x,z}=p,color=[turquoise,0xff4980,0x86b7ff,0xffc34c][i];
    box(x,1.16,z,1.79,2.31,5.49,iron);
    box(x,2.35,z,1.85,.12,5.62,color,true);
    box(x,2.6,z,.86,.37,5.23,bronze);
    plate(x,2.83,z,3.76,.81,p.game.toUpperCase(),'PLAY CHIPS');
    for(const k of pairs){
      if((s.x-x)*k<-.7)continue;
      for(let j=-2;j<=2;j++){
        const a=z+j*1.09;
        const lit=[color,0xc752fd,bulb,turquoise,0xf0534e][(j+i+3)%5];
        box(x+k*.91,1.49,a,.088,1.35,1.02,lit,true);
        box(x+k*.97,1.55,a,.09,1.06,.906,nightGlass);
        box(x+k*1.08,.97,a,.48,.13,.99,bronze);
        for(let n=-1;n<=1;n++){
          const m=Math.floor(t*1.8+10+i+n+j)%4;
          box(x+k*1.028,1.49,a+n*.25,.057,.38,.2,[lit,bulb,scarf,turquoise][m],true);
          lamp(x+k*1.18,1.049,a+n*.19,.095,.045,.09,n?lit:bulb);
        }
        box(x+k*1.023,1.96,a,.033,.13,.73,color,true);
      }
    }
  }
  for(const {x,z,game} of tables){
    box(x,.54,z,1.61,.98,4.36,bronze);
    box(x,1.06,z,2.1,.15,4.81,brass);
    box(x,1.16,z,1.99,.13,4.65,game==='Texas Hold’em'?0x16426a:0x145443);
    if(game==='Roulette'){
      for(const [diameter,color,y] of [[1.61,brass,1.29],[1.44,wood,1.34],[1.11,bronze,1.39],[.7,brass,1.44]])
        part(x,y+floor,z-1,diameter,.16,diameter,color,true);
      for(let j=0;j<24;j++){
        const a=pi*j/12+t*.64;
        box(x+.58*Math.sin(a),1.44,z-1+.58*Math.cos(a),.138,.06,.21,j?j%2?red:iron:0x269066,false,0,a);
      }
      lamp(x+.61*Math.sin(t*-1.6),1.52,z-1+.61*Math.cos(t*-1.6),.128,.128,.128,bulb);
      for(let n=-1;n<=1;n++)for(let j=0;j<5;j++)
        box(x+n*.39,1.24,z+.36+j*.36,.34,.029,.31,(n+j)%2?red:iron);
    }else if(game==='Craps'){
      for(const k of pairs){
        box(x+.94*k,1.29,z,.12,.22,4.67,wood);
        box(x,1.29,z+2.29*k,2.03,.22,.13,wood);
        box(x+.22*k,1.35,z+.27*k,.22,.22,.22,red,false,0,.31*k);
        for(const j of pairs)lamp(x+.22*k+.048*j,1.47,z+.27*k+.048*j,.04,.012,.04,cream);
      }
    }else for(let n=-2;n<=2;n++){
      box(x-.42,1.24,z+n*.62,.31,.03,.23,cream);
      box(x-.42,1.27,z+n*.62,.084,.03,.09,n%2?red:iron);
      lamp(x+.31,1.29,z+n*.62,.19,.136,.19,n%2?red:turquoise);
    }
    for(const k of pairs)box(x+2.41,4.56,z+1.53*k,.047,2.58,.047,brass);
    plate(x+2.41,2.91,z,3.86,.87,game,'PLAY CHIPS');
    guest(x+1.69,z,-half,red,'Dealer '+game,{role:'clerk'});
  }
  const {x,z}=dispenser;
  box(x,1.24,z,1.47,2.48,2.18,red);
  box(x-.77,1.52,z,.12,1.56,2.06,iron);
  for(let j=-2;j<=2;j++){
    box(x-.86,1.73,z+j*.39,.087,.96,.32,j%2?turquoise:honey,true);
    box(x-.94,1.14,z+j*.39,.18,.068,.25,cream);
  }
  plate(x-.7,2.82,z,2.29,.66,'PULL-TABS','PLAY CHIPS');
  guest(2962.24,1146.2,half,0x287a75,'Sam');
  guest(2972.9,1158,-half,0x987234,'Will');
  guest(2977.1,1146.2,half,0x605084,'Eve');
  guest(2969+4*Math.sin(t*.32),1163.01,Math.cos(t*.32)>0?half:-half,0x456782,'Kim',{routine:'coffee'},Math.sin(t*6));
}
