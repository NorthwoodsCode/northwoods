import {stations,pumps,displays,benches,sculpture,planks} from './east-sites.js';
import {brick,slab,asphalt} from './street-detail.js';
import {museum} from './antigo-museum.js';
import {farmScene} from './farm-art.js';

const pi=Math.PI,half=pi/2,sides=[-1,1],snow=0xe5f0f6,cream=0xf2ddb6,iron=0x213442;
const wood=0x925637,red=0xbb3425,lamp=0xffedb7,steel=0x758896,teal=0x176868;

// Use the same positions and stable identities for poses and street physics.
export function eastVisitors(s,t,person){
  if(s.x<2750)return;
  function guest(x,z,yaw,col,name,extra={},stride=0){
    if((s.x-x)**2+(s.z-z)**2<38**2)person(x,z,yaw,col,stride,false,1,name,{lift:.066,...extra});
  }
  if(s.z>1450){
    guest(2841.15,1669.4,0,red,'Ada',{routine:'phone'});
    guest(2848.1,1664.81,-.88,teal,'Quinn',{routine:'coffee'});
    const u=t*.225;
    guest(2829+8*Math.sin(u),1564.54,Math.cos(u)>0?half:-half,0x315979,'Mara',{routine:'bag'},Math.sin(5*t));
    guest(2871.55,1564.41,1.35,red,'Len');
    guest(2825.1,1611,1.63,0x96884b,'Alex',{routine:'phone'});
  }else if(s.z>1000){
    guest(2941,1147,-half,red,'Porter',{wave:t?.2+.2*Math.sin(1.8*t):0});
    guest(2921,1162,half,0x426b8a,'Lynn',{routine:'bag'});
  }else if(s.z< -960){
    const u=t*.23;
    guest(3204.28,-1054+7*Math.sin(u),Math.cos(u)>0?0:pi,0xd28c39,'Jules',{routine:'coffee'},Math.cos(5*t));
    guest(3215.99,-1051,-half,teal,'Art',{routine:'bag'});
    guest(3201.51,-1075.79,pi,0x9e3742,'Dawn',{routine:'phone'});
    guest(3215.72,-1021.7,-half,0x506285,'Ann',{routine:'bag'});
    guest(3205.36,-1023.5,1.2,0x615589,'Pat',{routine:'coffee'});
    guest(3378,-1162,1,0xab5527,'Lee at the trail',{routine:'coffee'});
  }
}
export function eastScene(s,part,plate){
  if(s.x<555)return;
  const night=s.sky.day<.46,near=(x,z,r)=>(s.x-x)**2+(s.z-z)**2<r*r;
  // Pads, exhibit bases and farm clearings all follow the road grade.
  function box(x,y,z,w,h,d,col,surface=0,lit=false,yaw=0,roll=0,pitch=0){
    if(part.surface&&(y<.19&&h<.35||h<=.12&&d>7&&w<.3))return part.surface(x,z,w,d,col,yaw,y+h/2);
    // Preserve the direction of the long track and fence rails in Canvas.
    if(part.surface&&y<1.5&&d>14&&w<.2&&h<.24)return part.surface(x,z,w,d,col,yaw,y+h/2);
    part(x,10.6+y,z,w,h,d,col,false,yaw,roll,pitch,lit,surface,yaw||pitch?undefined:x);
  }
  const orb=(x,y,z,w,h,d,col,lit=false)=>part(x,10.6+y,z,w,h,d,col,true,0,0,0,lit);
  const sign=(x,y,z,w,h,title,line,yaw=0,style='board')=>plate(x,y+10.6,z,w,h,title,line,style,yaw);
  const kit={s,near,box,orb,sign,snow,night};
  farmScene(kit,!!part.surface);
  if(s.x<2060)return;
  museum(kit);
  for(const {x,z,name} of stations){
    if(!near(x,z,104))continue;
    box(x,.006,z,12.1,.11,18.3,0x616d73,asphalt);
    box(x,4.46,z,9.93,.6,13.3,cream);
    box(x,4.61,z,10.04,.32,13.43,red);
    box(x,4.85,z,10.11,.18,13.46,s.season?iron:snow);
    box(x,4.22,z,10.09,.14,13.41,lamp,0,night);
    for(const k of sides){
      box(x,2.11,z+5.25*k,.43,4.22,.43,steel);
      sign(x,4.54,z+6.83*k,5.95,1.15,name,'FUEL   •   REPAIRS',k<0?pi:0);
      for(const j of sides)box(x+2.77*k,4.08,z+j*3.62,1.21,.14,1.89,lamp,0,night);
    }
    if(!near(x,z,61))continue;
    for(const p of pumps)if(p.x===x){
      const a=p.z;
      box(x,.13,a,1.45,.26,2.71,cream,slab);
      box(x,.78,a,.93,1.34,1.27,red);
      box(x,1.62,a,1,.71,1.31,cream);
      box(x,2.03,a,1.12,.21,1.53,red);
      for(const k of sides){
        box(x+k*.53,1.65,a,.11,.41,.9,iron);
        box(x+k*.59,1.71,a,.02,.12,.57,0x85dfb1,0,true);
        box(x+k*.53,1.1,a,.05,.14,.64,cream);
        box(x,.85,a+k*1.16,.13,1.33,.13,0xf9b531);
        box(x,1.03,a+.78*k,.12,1.51,.1,iron);
      }
    }
  }
  for(const {x,z,w,d,h,title,line,yaw} of displays){
    if(!near(x,z,58))continue;
    // A sign just behind Timber can otherwise fill the chase camera.
    const back=(s.x-x)*Math.sin(s.yaw)-(s.z-z)*Math.cos(s.yaw);
    if(back>0&&back<6.8&&Math.abs((s.x-x)*Math.cos(s.yaw)+(s.z-z)*Math.sin(s.yaw))<Math.max(w,d)+.5)continue;
    const side=d>w;
    for(const k of sides)box(x+(side?0:k*w*.77),h*.49,z+(side?k*d*.79:0),.17,h,.17,wood);
    sign(x+.2*Math.sin(yaw),h*.74,z+.2*Math.cos(yaw),2*Math.max(w,d),h*.56,title,line,yaw);
    box(x,h+.08,z,side?.36:2*w+.2,.16,side?2*d+.2:.36,s.season?teal:snow);
  }
  for(const [x,z] of benches)if(near(x,z,52)){
    for(const k of sides)box(x+k*.96,.29,z,.135,.58,.64,iron);
    for(let j=0;j<4;j++)box(x,.52,z-.33+j*.21,2.51,.096,.181,wood);
    for(let j=0;j<3;j++)box(x,.73+.17*j,z+.32,2.51,.13,.08,wood);
  }
  if(near(2847,1636,136))village(kit);
  if(near(3200,-1055,120))mainStreet(kit);
  if(near(3373,-1194,142))marsh(kit);
}

function village({s,box,orb,sign,near}){
  // Three building walls, one freestanding piece and a steel ribbon
  // sculpture. Leave a gap beside the sign to enter from Webb Street.
  for(const [x,z,yaw,w,h,name] of [
    [2830,1613.81,0,7.81,4.27,'Flyway'],[2837.26,1557,half,9.38,4.81,'North Star'],
    [2785.78,1558,-half,10.83,5.21,'Flyway'],
    [2867,1658.21,0,7.93,3.78,'Sunrise']
  ])if(near(x,z,89)){
    box(x,2.95,z,yaw?.16:w+.19,h+.24,yaw?w+.19:.16,iron);
    sign(x+Math.sign(yaw)*.16,2.95,z+(yaw?0:.16),w,h,name,'',yaw,'mural');
  }
  if(near(2820,1570,100)){
    for(const [x,z,k,w,col] of [[2792,1563.8,1,5.8,red],[2807,1563.8,1,6,teal],
        [2840,1577.7,-1,4.5,teal],[2851,1577.7,-1,4.5,0x912447]]){
      if(!near(x,z,68))continue;
      for(let j=-w+.28;j<w;j+=.61){
        const stripe=Math.floor((j+w)/.61)%2;
        box(x+j,2.75,z+k*.82,.617,.16,1.6,stripe?col:cream,0,false,0,0,k*.25);
        box(x+j,2.48,z+k*1.57,.62,.31,.091,stripe?col:cream);
      }
      box(x,5.47,z+k*.27,w*2+.45,.25,.62,cream);
      for(const m of sides){
        box(x+w*m,2.86,z+.18*k,.26,5.35,.42,cream);
        box(x+3.03*m,.45,z+1.25*k,.81,.86,.81,0x80462c);
        orb(x+3.03*m,1.06,z+1.25*k,1.04,1.31,1.04,0x225844);
        if(!s.season)orb(x+3.03*m,1.59,z+1.25*k,.96,.42,.98,snow);
      }
    }
  }
  if(near(2844,1669,83)){
    box(2843,1.86,1674,10.53,3.84,.52,wood,brick);
    box(2843,3.89,1674,10.84,.24,.73,s.season?teal:snow);
    sign(2843,1.98,1673.68,10.24,3.47,'North Star','',pi,'mural');
    sign(2843,1.98,1674.32,10.24,3.47,'Flyway','',0,'mural');
    const {x,z}=sculpture;
    box(x,.31,z,2.48,.65,2.48,0x9d988c,slab);
    box(x,.69,z,2.61,.14,2.61,cream);
    for(let i=0;i<24;i++){
      const a=i*pi/12;
      box(x,2.32+1.53*Math.cos(a),z+1.52*Math.sin(a),.29,.17,.44,i%2?0xe0a53e:0xeda34d,0,false,0,0,-a);
      box(x+1.05*Math.sin(a),2.32+1.07*Math.cos(a),z,.17,.38,.25,teal,0,false,0,-a+half);
    }
    orb(x,2.32,z,1.11,1.11,1.11,0xde402e);
    for(const k of sides){
      for(let i=0;i<4;i++){
        const u=2844+(5+i*.93)*k;
        orb(u,.59,1673,1.28,1.37,1.27,0x235242);
        if(!s.season)orb(u,1.12,1673,1.17,.48,1.21,snow);
      }
    }
  }
}

function mainStreet({box,sign,near,night}){
  // Recessed shop entries and fabric awnings along the brick row.
  for(const [x,z,k,col] of [[3202.6,-1055,1,teal],[3218.4,-1025,-1,red],[3218.5,-994,-1,0x9d2439]]){
    if(!near(x,z,59))continue;
    for(const m of sides)for(let i=0;i<6;i++){
      const b=z+(2.25+i*.68)*m;
      box(x+k*.55,2.88,b,1.15,.14,.68,i%2?cream:col,0,false,0,-k*.23);
      box(x+k*1.11,2.68,b,.12,.25,.68,i%2?cream:col);
    }
    for(let i=-6;i<=6;i++)box(x+k*.47,5.69,z+i*.9,.39,.34,.39,cream);
    if(z===-994){
      box(x-.85,4.12,z,1.87,2.46,8.95,iron);
      sign(x-1.88,4.07,z,8.74,1.99,'THE PALACE','MATINEE   •   TONIGHT',-half,'hotel');
      for(let i=-8;i<=8;i++)for(const a of [-1,1])box(x-1.88,4.12+a*1.08,z+i*.52,.14,.13,.13,lamp,0,night);
    }
  }
}

function marsh({s,box,orb,near}){
  for(const {x,z,dx,dz,length,yaw} of planks){
    if(!near(x,z,80))continue;
    const n=Math.ceil(length/2.63),a=length/n;
    box(x,-.067,z,3.72,.27,length+.27,wood,0,false,yaw);
    for(const k of sides){
      const u=x+k*dz*1.75,v=z-k*dx*1.75;
      for(const h of [.52,1.08])box(u,h,v,.16,.11,length+.28,h>1&&!s.season?snow:wood,0,false,yaw);
      for(let i=0;i<=n;i++){
        const b=i*a-length/2;
        box(u+dx*b,-.58,v+dz*b,.21,3.51,.21,0x684933,0,false,yaw);
      }
    }
    for(let i=0;i<n*5;i++){
      const b=(i+.5)*a/5-length/2;
      box(x+dx*b,.082,z+dz*b,3.55,.085,a/5-.027,
        s.season?i%3?0xc19268:0xb78961:i%4?0xb19e8c:0xd0c7ba,0,false,yaw);
    }
  }
  // Reeds around the waterline, kept outside the two handrails.
  for(let i=0;i<38;i++){
    const x=3380+(i%2?1:-1)*(2.61+1.48*Math.sin(23*i)**2),z=-1189-(i*13%22);
    if(!near(x,z,43))continue;
    box(x,-.72,z,.059,2.87,.06,0xad854d);
    orb(x,.77,z,.13,.48,.14,0x6b442a);
  }
}
