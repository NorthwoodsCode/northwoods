import {byDriveway,greeters,maple,xena} from './weston.js';
import {frame} from './scene-frame.js';
import {amanda} from './town-sites.js';

const {sin,cos,atan2}=Math;
const ink=0x221b22,boot=0x492c24,brick=0xbd3031;
export const petFur=7,petEar=8;
const coatColors=new Set([0xffcf70,0xd98d35,0xffe4a6,0xbfc2c6,0xffffff]);

function lab(box,t){
  const coat=0xffcf70,ear=0xd98d35,cream=0xffe4a6;
  // Maple sits on her haunches with one front paw planted. Wag the
  // thick, tapering tail out to the side where it reads from the street.
  const wag=sin(t*8.4)*.64,breath=.01*sin(t*3.3);
  let x=.122,y=.124,z=-.259;
  for(let i=0;i<5;i++){
    const u=i/4,r=.172-u*.079,turn=wag*(.68+u*.61),lift=.05+u*(.29+.32*wag);
    const dx=.15*cos(lift)*cos(turn),dy=.15*sin(lift),dz=-.15*cos(lift)*sin(turn);
    box(-x-dx/2,y+dy/2,z+dz/2,.15+r,r,r,i===4?0xffffff:coat,true,-lift,0,-turn);
    x+=dx;y+=dy;z+=dz;
  }
  box(0,.39,-.054,.453,.698,.579,coat,true,0,.36);
  box(0,.473+breath,.119,.357,.548+breath,.334,cream,true);
  for(const k of [-1,1]){
    box(k*.182,.225,-.128,.211,.397,.441,coat,true);
    box(k*.196,.074,.038,.146,.135,.285,cream,true);
  }
  box(-.127,.28,.186,.142,.49,.166,coat,true);
  box(-.129,.075,.245,.16,.144,.247,cream,true);
  for(let j=-1;j<=1;j++)box(-.129+j*.046,.059,.338,.062,.084,.091,cream,true);
  const angle=.29+.34*sin(t*6.8+.6),u=sin(angle),v=cos(angle);
  box(.213,.396,.211,.159,.328,.184,coat,true,.55);
  box(.29+.113*u,.307+.113*v,.29,.122,.337,.138,coat,true,-angle);
  box(.29+.255*u,.307+.255*v,.315,.163,.184,.148,cream,true,-angle);
  box(.29+.255*u,.307+.255*v,.385,.092,.084,.031,boot,true);
  for(let j=-1;j<=1;j++){
    box(.29+.29*u+.044*j*v,.307+.29*v-.044*j*u,.372,.034,.041,.031,boot,true,-angle);
  }
  box(0,.67,.107,.447,.115,.41,0x007cba,true);
  box(0,.613,.322,.082,.096,.033,0xffae1f,true);
  const h=.886+1.7*breath,open=1-.96*Math.max(0,cos(1.55*t+1.1))**96;
  box(0,h,.146,.487,.46,.446,coat,true);
  for(const k of [-1,1]){
    const twitch=.17*Math.max(0,sin(t*2.8+k))**14;
    box(k*.231,h-.041,.145,.167,.371,.278,ear,true,k*(.206+twitch));
    box(k*.111,h+.084,.321,.091,.035,.053,cream,true,-k*.16);
    box(k*.105,h+.029,.345,.073,.077*open,.052,boot,true);
    box(k*.105,h+.029,.359,.046,.058*open,.031,ink,true);
    box(k*.105-.009,h+.043*open,.374,.016,.018*open,.008,0xfffcf0,true);
    box(k*.053,h-.075,.437,.154,.122,.108,cream,true);
    for(let j=0;j<3;j++)box(k*(.062+.018*j),h-.091+.012*(j%2),.492-j*.006,.009,.009,.008,boot,true);
  }
  box(0,h-.137,.356,.214,.138,.213,ink,true);
  box(0,h-.187,.436,.102,.123,.096,0xfa6874,true,0,-.31);
  box(0,h-.061,.37,.274,.16,.242,cream,true);
  box(0,h-.023,.477,.138,.095,.088,ink,true);
  box(-.013,h-.005,.515,.069,.013,.012,0x7c747a,true);
  for(const k of [-1,1])box(k*.032,h-.033,.514,.029,.021,.017,0x100f14,true);
}

function wingedCat(box,t){
  const fur=0xbfc2c6,chest=0xffffff,pink=0xf79895;
  // Each feather pivots out from the shoulder. The shorter second row
  // covers the roots and lets the long tips fan out above the ears.
  const spread=.13*sin(t*2.9);
  for(const k of [-1,1]){
    for(let i=0;i<5;i++){
      const angle=.58+.208*i+spread,length=.76-.078*i;
      const u=k*sin(angle),v=cos(angle);
      box(k*.106+u*length*.5,.375+v*length*.5,-.055+i*.009,
        .148,length,.088,i%2?0xc0d9f5:0xe3efff,true,-k*angle);
      box(k*.11+u*length*.55,.383+v*length*.55,-.029+i*.009,
        .102,length*.91,.068,0xfffefa,true,-k*angle,0,0,true);
    }
    for(let i=0;i<3;i++){
      const angle=.71+i*.39+spread;
      box(k*(.122+.145*sin(angle)),.38+.145*cos(angle),.056,
        .129,.384-i*.04,.086,0xf9fbff,true,-k*angle);
    }
  }
  // Xena sits with her tail curled beside her.
  let x=.11,y=.092,z=-.071;
  for(let i=0;i<8;i++){
    const a=-.27+i*.29+.24*sin(t*2.2)*i/7;
    const dx=.071*cos(a),dy=.071*sin(a);
    box(x+dx/2,y+dy/2,z,.19,.093,.095,fur,true,a);
    x+=dx;y+=dy;z+=.026;
  }
  box(0,.263,0,.339,.49,.39,fur,true,0,.14);
  box(0,.292,.116,.233,.39,.212,chest,true);
  for(const k of [-1,1]){
    box(k*.137,.148,.012,.15,.24,.289,fur,true);
    box(k*.078,.188,.175,.096,.31,.117,fur,true);
    box(k*.081,.051,.218,.114,.086,.154,fur,true);
  }
  box(0,.445,.083,.337,.082,.32,0x118884,true);
  box(0,.409,.251,.067,.081,.034,0xffb328,true);
  const h=.59+.012*sin(t*2.3),open=1-.95*Math.max(0,cos(t*1.81+2))**24;
  box(0,h,.107,.406,.346,.336,fur,true);
  for(const k of [-1,1]){
    const angle=-k*(.29+.18*Math.max(0,sin(2.55*t+k))**10);
    box(k*.14,h+.173,.134,.178,.224,.126,fur,true,angle,0,0,false,petEar);
    box(k*.14,h+.171,.166,.105,.151,.086,pink,true,angle,0,0,false,petEar);
    box(k*.106,h+.031,.152,.209,.259,.238,fur,true,-k*.34);
    box(k*.086,h+.01,.27,.071,.08*open,.038,0x98d881,true);
    box(k*.086,h+.01,.287,.037,.069*open,.019,ink,true);
    box(k*.086-.008,h+.026*open,.298,.014,.015*open,.008,0xffffff,true);
    box(k*.041,h-.063,.262,.117,.098,.076,fur,true);
    box(k*.088,h+.077,.24,.084,.019,.021,fur,true,-k*.19);
    box(k*.019,h-.086,.301,.047,.009,.01,0x332d38,true,k*.35);
    for(const a of [-1,1])box(k*.157,h-.062+a*.02,.268,.16,.008,.009,0x574149,false,k*a*.125);
  }
  box(0,h-.046,.301,.057,.037,.026,pink,true);
}

export function drivewayScene(s,t,part,sign,photo,person){
  if(Math.hypot(s.x-maple.x,s.z-maple.z)>36)return;
  const hello=!photo&&s.chatter.ambient&&s.chatter.caption?.channel!=='greeting'&&byDriveway(s,10);
  for(const p of greeters){
    const dog=p===maple,cat=p===xena,brandon=p===greeters[0];
    const yaw=atan2(s.x-p.x,Math.max(2,s.z-p.z))*.68;
    const pet=(x,y,z,w,h,d,color,round,turn,roll,pitch,lit,surface)=>
      part(x,y,z,w,h,d,color,round,turn,roll,pitch,lit,surface||(round&&coatColors.has(color)?petFur:0));
    const box=frame(pet,p.x,10.65,p.z,yaw);
    if(cat)wingedCat(box,t);
    else if(dog)lab(box,t);
    else person(p.x,p.z,yaw,brandon?brick:amanda.coat,0,false,1,p,
      {y:10.65,role:'neighbor',wave:brandon?-1:1});
    if(hello){
      // Stack the greetings when looking down the road from the side.
      const offset=Math.max(0,1-Math.abs(cos(s.yaw))*1.27);
      const height=cat?1.42:dog?1.57+offset*.66:brandon?2.54+offset*1.62:2.47+offset*.71;
      const width=cat||dog?1.04:1.24;
      sign(p.x,10.65+height,p.z,width,width*.585,p.name,'Hi!','hello',-s.yaw);
    }
  }
}
