import {byDriveway,greeters,maple,xena} from './weston.js';
import {frame} from './scene-frame.js';
import {amanda} from './town-sites.js';

const {sin,cos,atan2}=Math;
const ink=0x221b22,boot=0x492c24,wool=0xffebbe,brick=0xbd3031,navy=0x19364c;

// Pivot the forearm about a planted elbow. The thumb and cuff follow
// the same arc so neither mitten comes loose at the ends of a wave.
function wave(box,side,coat,glove,angle){
  const x=side*.52,y=1.36,u=side*sin(angle),v=cos(angle);
  box(side*.374,1.33,.016,.211,.5,.24,coat,true,-side*1.39);
  box(x+u*.158,y+v*.158,.05,.206,.49,.22,coat,true,-side*angle);
  box(x+u*.3,y+v*.3,.069,.202,.075,.212,wool,false,-side*angle);
  box(x+u*.431,y+v*.431,.08,.189,.27,.161,glove,true,-side*angle);
  box(x+u*.4-side*v*.095,y+v*.4+side*u*.095,.12,.09,.145,.1,glove,true,side*(.53-angle));
}
function neighbor(box,t,brandon){
  const coat=brandon?brick:amanda.coat,glove=brandon?navy:brick;
  const skin=brandon?0xd89061:0xe6a579,hair=brandon?0x532c1b:amanda.hair;
  const side=brandon?-1:1;
  for(const k of [-1,1]){
    box(k*.146,.534,0,.249,.718,.29,brandon?0x315277:navy,true,k*.04);
    box(k*.16,.153,.047,.256,.294,.393,boot,true);
    box(k*.16,.055,.047,.246,.083,.39,ink);
    box(k*.16,.28,0,.25,.088,.276,brandon?boot:wool);
  }
  const w=brandon?.64:.58;
  box(0,1.075,0,w,.851,.507,coat,true);
  box(0,1.04,0,w-.061,.559,.437,coat);
  if(brandon){
    for(const k of [-1,1])box(k*.162,1.04,.22,.066,.557,.02,0x73282b);
    for(const y of [.923,1.168])box(0,y,.226,w-.058,.068,.021,0x73282b);
  }else{
    box(0,1.513,-.127,.417,.608,.263,hair,true);
    for(const k of [-1,1])box(.19*k,1.498,.015,.109,.475,.235,hair,true,k*.082);
    box(.115,1.177,.243,.123,.372,.064,wool,false,.165);
    box(.139,1.048,.278,.127,.034,.023,brick,false,.165);
  }
  box(0,1.03,.242,.036,.487,.028,brandon?navy:wool);
  box(0,1.388,.02,.49,.178,.485,brandon?navy:wool,true);
  box(-side*.33,1.104,.053,.218,.564,.259,coat,true,-side*.083);
  box(-side*.352,.843,.089,.188,.229,.207,glove,true);
  wave(box,side,coat,glove,brandon?.19+.51*sin(t*5.2):.15+.48*sin(t*6.1+1.8));

  box(0,1.61,.034,.384,.449,.367,skin,true);
  if(brandon)box(0,1.505,.091,.379,.235,.303,hair,true);
  for(const k of [-1,1]){
    box(k*.076,1.64,.205,.037,.05,.036,ink,true);
    box(k*.042,1.533,.246,.061,.019,.014,brandon?wool:0x992830,false,k*.39);
  }
  box(0,1.588,.211,.077,.073,.089,skin,true);
  box(0,1.794,0,.443,.295,.434,brandon?navy:wool,true);
  box(0,1.733,.014,.445,.119,.432,brandon?navy:wool,true);
  if(brandon)box(0,1.74,.219,.123,.085,.026,0xe29140);
  else box(0,1.966,0,.157,.157,.163,brick,true);
}

function lab(box,t){
  const coat=0xffcf70,ear=0xd98d35,cream=0xffe4a6;
  // Maple sits on her haunches with one front paw planted. Wag the
  // thick, tapering tail out to the side where it reads from the street.
  const wag=sin(t*8.4)*.64;
  let x=.122,y=.124,z=-.259;
  for(let i=0;i<5;i++){
    const u=i/4,r=.172-u*.079,turn=wag*(.68+u*.61),lift=.05+u*(.29+.32*wag);
    const dx=.15*cos(lift)*cos(turn),dy=.15*sin(lift),dz=-.15*cos(lift)*sin(turn);
    box(-x-dx/2,y+dy/2,z+dz/2,.15+r,r,r,coat,true,-lift,0,-turn);
    x+=dx;y+=dy;z+=dz;
  }
  box(0,.39,-.054,.453,.698,.579,coat,true,0,.36);
  box(0,.473,.119,.357,.548,.334,cream,true);
  for(const k of [-1,1]){
    box(k*.182,.225,-.128,.211,.397,.441,coat,true);
    box(k*.196,.074,.038,.146,.135,.285,cream,true);
  }
  box(-.127,.28,.186,.142,.49,.166,coat,true);
  box(-.129,.075,.245,.16,.144,.247,cream,true);
  const angle=.29+.34*sin(t*6.8+.6),u=sin(angle),v=cos(angle);
  box(.213,.396,.211,.159,.328,.184,coat,true,.55);
  box(.29+.113*u,.307+.113*v,.29,.122,.337,.138,coat,true,-angle);
  box(.29+.255*u,.307+.255*v,.315,.163,.184,.148,cream,true,-angle);
  box(.29+.255*u,.307+.255*v,.385,.092,.084,.031,boot,true);
  box(0,.67,.107,.447,.115,.41,0x007cba,true);
  box(0,.613,.322,.082,.096,.033,0xffae1f,true);
  const h=.886+.017*sin(t*3.3);
  box(0,h,.146,.487,.46,.446,coat,true);
  for(const k of [-1,1]){
    box(k*.231,h-.041,.145,.167,.371,.278,ear,true,k*.206);
    box(k*.105,h+.029,.345,.061,.071,.052,ink,true);
    box(k*.105-.009,h+.04,.371,.019,.021,.013,0xffffff,true);
  }
  box(0,h-.137,.356,.214,.138,.213,ink,true);
  box(0,h-.187,.436,.102,.123,.096,0xfa6874,true,0,-.31);
  box(0,h-.061,.37,.274,.16,.242,cream,true);
  box(0,h-.023,.477,.138,.095,.088,ink,true);
}

function calico(box,t){
  const fur=0xfff3dd,ginger=0xdb6d24,coal=0x332d38,pink=0xf79895;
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
  // A seated calico with a curved, ringed tail and a white bib.
  let x=.11,y=.092,z=-.071;
  for(let i=0;i<8;i++){
    const a=-.27+i*.29+.24*sin(t*2.2)*i/7;
    const dx=.071*cos(a),dy=.071*sin(a);
    box(x+dx/2,y+dy/2,z,.153,.086,.09,i===7?fur:i<2||i>4?coal:ginger,true,a);
    x+=dx;y+=dy;z+=.026;
  }
  box(0,.263,0,.339,.49,.39,ginger,true,0,.14);
  box(0,.292,.116,.233,.39,.212,fur,true);
  for(const k of [-1,1]){
    const patch=k<0?ginger:coal;
    box(k*.137,.148,.012,.15,.24,.289,patch,true);
    box(k*.078,.188,.175,.096,.31,.117,k<0?coal:fur,true);
    box(k*.081,.051,.218,.114,.086,.154,fur,true);
  }
  box(0,.445,.083,.337,.082,.32,0x118884,true);
  box(0,.409,.251,.067,.081,.034,0xffb328,true);
  const h=.59+.012*sin(t*2.3),open=1-.95*Math.max(0,cos(t*1.81+2))**24;
  box(0,h,.107,.406,.346,.336,fur,true);
  for(const k of [-1,1]){
    const patch=k<0?ginger:coal;
    // Taper the ears to outward points above the cheek patches.
    for(let i=0;i<4;i++){
      const x=k*(.121+i*.014),y=h+.115+i*.037;
      box(x,y,.134,.151-i*.039,.099-i*.011,.105-i*.019,patch,true);
      if(i<3)box(x,y,.181-i*.009,.083-i*.03,.058,.019,pink,true);
    }
    box(k*.106,h+.031,.152,.209,.259,.238,patch,true,-k*.34);
    box(k*.086,h+.01,.27,.071,.08*open,.038,0x98d881,true);
    box(k*.086,h+.01,.287,.037,.069*open,.019,ink,true);
    box(k*.086-.008,h+.026*open,.298,.014,.015*open,.008,0xffffff,true);
    box(k*.041,h-.063,.262,.117,.098,.076,fur,true);
    box(k*.019,h-.086,.301,.047,.009,.01,coal,true,k*.35);
    for(const a of [-1,1])box(k*.157,h-.062+a*.02,.268,.16,.008,.009,0x574149,false,k*a*.125);
  }
  box(0,h-.046,.301,.057,.037,.026,pink,true);
}

export function drivewayScene(s,t,part,sign,photo){
  if(Math.hypot(s.x-maple.x,s.z-maple.z)>36)return;
  const hello=!photo&&s.chatter.ambient&&s.chatter.caption?.channel!=='greeting'&&byDriveway(s,10);
  for(const p of greeters){
    const dog=p===maple,cat=p===xena,brandon=p===greeters[0];
    const yaw=atan2(s.x-p.x,Math.max(2,s.z-p.z))*.68;
    const box=frame(part,p.x,10.65,p.z,yaw,brandon?1.035:dog||cat?1:.945);
    if(cat)calico(box,t);
    else if(dog)lab(box,t);
    else neighbor(box,t,brandon);
    if(hello){
      // Stack the greetings when looking down the road from the side.
      const offset=Math.max(0,1-Math.abs(cos(s.yaw))*1.27);
      const height=cat?1.42:dog?1.57+offset*.66:brandon?2.54+offset*1.62:2.47+offset*.71;
      const width=cat||dog?1.04:1.24;
      sign(p.x,10.65+height,p.z,width,width*.585,p.name,'Hi!','hello',-s.yaw);
    }
  }
}
