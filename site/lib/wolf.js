import * as T from '../vendor/three.module.min.js';
import {amber,brass,carbon,copper,forge,iron,silver,steel,white} from './forge.js';
import {animateWolf} from './motion.js';

const sides=[-1,1],tau=Math.PI*2;
const slate=0x384558, chrome=0xb1c4cb;
export function createWolf(detail=true){
  const root=new T.Group();root.name='Timber';
  const {joint,hull,tube,rim,cable,bulb,blade,assemble}=forge(detail);
  const pins=[],limbs=[],tail=[],plates=[],ears=[],eyes=[],lights=[];
  function glow(node,x,y,z,r,delay,side=0){
    const anchor=joint(node,'Light',x,y,z);
    lights.push({anchor,r,delay,side});
    return anchor;
  }
  function hub(node,r,side,delay,hero=false){
    const face=side*r*.57;
    const disc=(radius,start,end,color,d=0,n=detail?28:10)=>
      tube(node,color,[0,0,side*r*start],[0,0,side*r*end],radius*r,radius*r,d,n);
    disc(1,-.35,.25,iron);
    disc(.91,.25,.35,steel);
    disc(.86,.35,.42,carbon);
    disc(.68,.42,.51,copper);
    disc(.59,.51,.57,carbon);
    disc(.32,.57,.61,brass);
    disc(.22,.61,.65,amber,delay);
    if(hero)glow(node,0,0,side*r*.67,r*.76,delay,side);
    if(!detail)return;
    if(hero){
      disc(.194,.65,.663,carbon,0,12);
      disc(.093,.663,.686,amber,delay,6);
      rim(node,brass,[0,0,side*r*.67],r*.141,r*.021);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        const polar=(k,phi,z)=>[k*r*Math.sin(phi),k*r*Math.cos(phi),z*r*side];
        tube(node,j%2?copper:steel,polar(.319,a,.613),polar(.224,a+.15,.622),.006,.004,0,5);
      }
    }
    rim(node,silver,[0,0,side*r*.35],r*.94,r*.026);
    rim(node,amber,[0,0,face],r*.477,r*.035,delay);
    rim(node,iron,[0,0,face],r*.35,r*.033);
    const count=hero?16:6;
    for(let j=0;j<count;j++){
      const a=tau*j/count;
      const x=r*.785*Math.cos(a),y=r*.785*Math.sin(a);
      tube(node,j%2?copper:silver,[x,y,side*r*.41],[x,y,side*r*.46],r*.048,r*.048,0,6);
      if(hero)rim(node,j%3?brass:amber,[0,0,side*r*.51],r*.625,r*.025,j%3?0:delay,tau/count*.69,a);
    }
  }
  const body=joint(root,'Thorax',0,1.42,0);
  hull(body,carbon,[[-1.17,.08,.17,.21],[-.87,.03,.405,.38],[-.39,.07,.29,.246],
    [-.12,.085,.31,.272],[.38,0,.51,.417],[.78,.04,.538,.44],[1.02,.145,.36,.275]]);
  // Overlapping vertebrae leave the cable runs and radiators exposed.
  for(let i=0;i<8;i++){
    const x=-1.005+i*.254,bow=.19+.062*Math.cos(i*.87);
    const rad=.36+.095*Math.cos((x-.77)*3.45),delay=2.6-i*.215;
    const plate=joint(body,'Vertebra '+i,x,bow,0);plates.push({plate,bow});
    hull(plate,i%2?slate:iron,[[-.34,.23,.055,rad*.6],[-.22,.17,.178,rad],
      [.01,.07,.262,rad*1.12],[.112,.03,.225,rad]]);
    blade(plate,i%2?steel:slate,[.11,.243,0],[-.39,.31,0],[0,1,0],rad*.69,.072);
    tube(plate,amber,[.064,.346,0],[-.145,.407,0],.016,.011,delay);
    glow(plate,-.1,.406,0,.083,delay);
    for(const s of sides){
      const z=rad*s;
      blade(plate,steel,[.125,.05,z*.845],[-.37,.06,z*1.18],[0,.36,s],.13,.045);
      if(!detail)continue;
      blade(plate,iron,[.133,.022,z*.85],[-.32,-.34,z*.98],[0,-.16,s],.155,.047);
      cable(plate,silver,[[.09,.12,z],[.012,.267,z*.71],[-.125,.331,z*.31]],.011);
      tube(plate,copper,[.061,.026,z*1.09],[-.18,-.19,z*1.13],.016);
      if(x>-.65&&x<.51){
        const r=rad*.84;
        cable(body,slate,[[x,.17,r*s],[x+.02,-.075,s*(r+.051)],[x+.12,-.26,s*r],[x+.145,-.33,s*.076]],.065);
        cable(body,copper,[[x-.09,.18,s*r],[x-.092,-.103,s*r],[x+.05,-.29,s*r*.6]],.025);
      }
    }
  }
  for(const s of sides){
    for(let k=0;k<(detail?4:1);k++){
      const y=.025-k*.056;
      cable(body,[brass,amber,iron,copper][k],[[-.94,y,.34*s],[-.41,y+.067,.335*s],
        [.03,y+.02,.424*s],[.48,y-.036,.48*s],[.76,y,.44*s]],.024,k===1?1.82:0);
    }
  }
  const neck=joint(body,'Cervical pivot',.76,.159,0);
  hull(neck,iron,[[-.28,-.02,.35,.32],[.08,.094,.491,.42],[.52,.28,.443,.381],[.93,.417,.241,.23]]);
  // Stagger three ranks of pointed vanes around the collar.
  for(let row=0;row<(detail?3:2);row++){
    const n=detail?16:10;
    for(let i=0;i<n;i++){
      const a=(i+row*.5)*tau/n,y=Math.cos(a),z=Math.sin(a);
      const x=.36+row*.234;
      blade(neck,[slate,iron,steel,slate][(i+row)%4],
        [x,.5*x+.315*y,.323*z],
        [x-.55-.13*y,.42*x-.198+y*(.70-.061*row),z*(.604-.026*row)],
        [-.28,y,z],.159-row*.012,.077);
    }
  }
  const head=joint(neck,'Skull',.81,.408,0);
  hull(head,iron,[[-.384,-.014,.202,.269],[-.215,.012,.355,.353],[.04,.022,.375,.365],
    [.209,.025,.317,.307],[.43,-.042,.186,.222],[.766,-.109,.084,.133]],detail?20:10);
  hull(head,slate,[[.221,.065,.136,.232],[.35,.03,.132,.206],[.583,-.034,.10,.148],[.741,-.056,.069,.119]]);
  hull(head,carbon,[[.686,-.086,.085,.14],[.78,-.094,.107,.151],[.838,-.077,.075,.104]]);
  const jaw=joint(head,'Mandible',.01,-.157,0);
  hull(jaw,iron,[[-.092,-.003,.115,.22],[.21,-.089,.089,.185],[.51,-.056,.087,.145],[.75,-.047,.053,.111]]);
  blade(head,steel,[.328,.17,0],[-.44,.398,0],[0,1,0],.12,.052);
  for(const s of sides){
    const ear=joint(head,'Pinna '+s,-.141,.26,s*.202);ears.push({ear,s});
    blade(ear,slate,[0,-.052,0],[-.072,.538,.119*s],[1,.05,.13*s],.21,.094);
    blade(ear,carbon,[.084,.009,.006*s],[-.018,.462,.094*s],[1,.05,.13*s],.134,.047);
    if(detail){
      // A recessed ear, narrow weather seals, and the slotted cheekbone.
      blade(ear,iron,[.049,.013,.148*s],[-.062,.498,.127*s],[0,.1,s],.048,.026);
      for(let i=0;i<5;i++){
        const y=.18-i*.07,z=(.382+.05*Math.sin(i*.83))*s;
        const x=-.085+i*.021;
        blade(head,[steel,iron,slate][i%3],[x+.08,y,z],[x-.366,y+.173-.066*i,z+.055*s],
          [0,.25,s],.045,.023);
        tube(head,i%2?brass:steel,[x,y,z],[x,y,z+s*.016],.016,.014,0,7);
      }
      blade(head,iron,[.51,.022,.184*s],[.068,.32,.189*s],[0,.9,s],.069,.045);
      blade(head,slate,[.276,.184,.131*s],[-.279,.45,.177*s],[.2,1,s*.4],.091,.054);
      tube(ear,copper,[.118,.045,s*.009],[.045,.308,s*.062],.011,.006);
      tube(ear,amber,[.125,.051,s*.014],[.089,.186,s*.041],.006,.004,.82);
      bulb(head,0x020407,[.813,-.065,.098*s],[.025,.034,.044]);
      for(let k=0;k<5;k++){
        const x=.282+k*.086,z=(.172-k*.008)*s;
        tube(head,k===4?chrome:steel,[x,-.185,z],[x-.016,-.205-(k===4?.062:.022),z],.021,.004);
      }
      cable(jaw,steel,[[.192,-.12,.149*s],[.45,-.099,.161*s],[.715,-.073,.104*s]],.013);
      for(let i=0;i<3;i++){
        const x=.455+i*.067,z=(.204-i*.012)*s;
        tube(head,carbon,[x,-.116,z],[x-.03,-.151,z],.012,.009);
      }
    }
    for(let k=0;k<(detail?6:3);k++){
      const u=k/(detail?5:2);
      blade(head,[iron,slate,steel][k%3],[.141,.18-u*.31,s*(.30+.052*Math.sin(u*Math.PI))],
        [-.46+.125*u,.30-.665*u,s*(.395+.09*Math.sin(u*Math.PI))],[0,.5-u,s],.103,.053);
    }
    // A forward cant makes the two optics converge on the same subject.
    const socket=joint(head,'Optics '+s,.238,.064,.293*s);
    socket.rotation.y=s*.61;
    const casing=(color,z,r,r2,d=0)=>tube(socket,color,[0,0,(z-.025)*s],[0,0,z*s],r,r2,d,detail?40:12);
    casing(carbon,.018,.138,.128);
    casing(steel,.035,.129,.118);
    casing(carbon,.043,.114,.105);
    casing(copper,.049,.094,.094);
    casing(0xd5600c,.055,.084,.084,.14);
    const iris=joint(socket,'Aperture '+s,0,0,.061*s);
    tube(iris,carbon,[0,0,-.003],[0,0,.003],.047,.047,0,detail?24:10);
    const optic=glow(socket,0,0,s*.077,.137,.14,s);
    eyes.push({iris,s,optic});
    if(s===-1)pins.push(joint(head,'Optical sensor',.285,.072,.381));
    if(detail){
      rim(socket,silver,[0,0,.046*s],.112,.006);
      rim(socket,white,[0,0,.059*s],.073,.005,.14);
      rim(socket,brass,[0,0,.054*s],.093,.003);
      rim(iris,white,[0,0,s*.005],.046,.005,.18);
      rim(socket,amber,[0,0,.058*s],.063,.003,.152);
      for(let j=0;j<12;j++){
        const a=j*tau/12;
        const xy=(r,theta,depth)=>[r*Math.cos(theta),r*Math.sin(theta),depth*s];
        tube(socket,j%2?silver:iron,xy(.103,a,.044),xy(.103,a,.052),.0055,.005,0,6);
        tube(socket,copper,xy(.081,a,.056),xy(.033,a+.44*s,.056),.003,.002);
        for(let k=1;k<5;k++){
          const b=a+k*tau/60;
          tube(socket,k%2?amber:brass,xy(.066,b,.056),xy(.042,b+.239*s,.056),.0016,.00054,k%2?.19:0,5);
        }
        blade(iris,iron,xy(.041,a,.003),xy(.015,a+.55*s,.004),[0,0,s],.012,.002);
      }
      bulb(socket,white,[.023,.026,.075*s],[.006,.004,.003],.21);
      bulb(socket,white,[.037,.016,.074*s],[.003,.003,.002],.21);
      cable(head,copper,[[-.26,-.079,.424*s],[-.012,-.056,.383*s],[.151,.008,.336*s]],.014);
    }
    blade(head,steel,[.405,.126,.214*s],[-.26,.342,.399*s],[.15,.79,.72*s],.107,.064);
    blade(head,slate,[.39,.088,.232*s],[-.14,.25,.424*s],[.23,.58,s],.066,.035);
    blade(head,iron,[.352,-.026,.242*s],[-.186,-.16,.478*s],[.1,-.21,s],.065,.037);
  }
let chain=body;
  for(let i=0;i<7;i++){
    const node=joint(chain,'Tail '+i,i?-.218:-.93,i?0:.235,0);
    tail.push(node);chain=node;
    const r=[.126,.152,.182,.208,.19,.141,.078][i];
    hull(node,iron,[[-.37,.026,.5*r,.45*r],[-.185,0,r,r*.86],[.046,0,r*.87,r*.86]],8);
    const count=detail?7:4;
    for(let k=0;k<count;k++){
      const angle=(k+i*.5)*tau/count,y=Math.cos(angle),z=Math.sin(angle);
      const reach=i===6?.48:.424+.072*y;
      blade(node,[slate,iron,steel][(i+k)%3],[0,r*.69*y,r*.68*z],
        [-reach,.011+r*y*1.44,r*z*1.27],[0,y,z],r*.63,r*.298);
    }
    if(detail)tube(node,amber,[-.04,r*1.09,0],[-.234,r*1.37,0],.011,.006,2.71+i*.083);
  }
  for(const front of [true,false])for(const s of sides){
    const prefix=(front?'Fore':'Hind')+s+' ';
    const upper=joint(body,prefix+'motor',front?.779:-.835,front?.015:.033,s*.393);
    const knee=joint(upper,prefix+'knee',0,-.64,0);
    const hock=joint(knee,prefix+'ankle',0,-.59,0);
    const foot=joint(hock,prefix+'paw',0,-.316,0);
    const delay=front?1.33:2.65;
    hub(upper,front?.309:.293,s,delay,true);
    if(detail){
      for(let i=0;i<4;i++){
        const a=-1.23+i*.48;
        const x=.258*Math.sin(a),y=.263*Math.cos(a);
        blade(upper,i%2?iron:slate,[x+.08,y,s*.116],[x-.213,y+.27,s*.141],
          [Math.sin(a),Math.cos(a),s],.103,.041);
      }
      blade(upper,iron,[-.123,-.157,s*.091],[-.227,-.48,s*.063],[-.67,-.32,s],.088,.062);
    }
    tube(upper,iron,[0,-.09,0],[0,-.59,0],front?.158:.211,.108);
    tube(upper,silver,[.102,-.109,s*.109],[.082,-.56,s*.074],.073,.041);
    blade(upper,steel,[-.079,-.228,s*.135],[-.09,-.605,s*.086],[0,0,s],.161,.063);
    blade(upper,slate,[.11,-.22,s*.137],[-.055,-.497,s*.15],[0,0,s],.108,.048);
    tube(upper,amber,[-.099,-.212,s*.174],[-.079,-.479,s*.157],.013,.008,delay+.15);
    if(detail){
      for(let j=0;j<3;j++){
        const sign=front?1:-1,offset=sign*(.25-.08*j);
        blade(upper,j%2?steel:iron,[offset,.146+j*.067,s*.124],
          [offset-.354,.328+j*.041,s*.164],[.031,.5,s],.103,.046);
      }
      cable(upper,copper,[[-.24,-.12,.06*s],[-.197,-.36,.12*s],[-.087,-.564,.081*s]],.021);
    }
    hub(knee,.135,s,delay+.24);
    tube(knee,carbon,[0,0,0],[0,-.59,0],.098,.055);
    tube(knee,silver,[.037,-.079,s*.075],[.022,-.519,s*.048],.037,.028);
    tube(knee,copper,[.037,-.079,s*.075],[.029,-.312,s*.069],.054,.047);
    tube(knee,steel,[-.061,-.076,s*.06],[-.05,-.539,s*.044],.042,.035);
    if(detail){
      for(let j=0;j<5;j++){
        const y=-.118-j*.039;
        tube(knee,iron,[.036,y,s*.074],[.036,y-.016,s*.074],.056);
      }
      cable(knee,brass,[[-.107,-.02,0],[-.152,-.256,s*.007],[-.066,-.563,0]],.013);
    }
    hub(hock,.082,s,delay+.33);
    tube(hock,steel,[0,-.01,0],[0,-.32,0],.065,.086);
    blade(hock,iron,[.02,-.08,s*.044],[.065,-.319,s*.096],[0,0,s],.086,.046);
    hull(foot,iron,[[-.103,-.014,.069,.111],[.047,.014,.113,.134],[.213,-.026,.058,.137]],8);
    for(let j=-1;j<=1;j++){
      if(detail)bulb(foot,slate,[.194,-.041,j*.086],[.094,.065,.051]);
      tube(foot,silver,[.169,-.033,j*.086],[.311-Math.abs(j)*.02,-.094,j*.096],.052,.005,0,7);
    }
    limbs.push({upper,knee,hock,foot,front,s});
  }
  pins.push(joint(head,'Control core',-.14,.38,.22),joint(limbs[1].upper,'Shoulder',0,0,.192),
    joint(body,'Spinal link',-.2,.52,0),joint(body,'Armor',-.92,.31,.33),
    joint(limbs[1].knee,'Foreleg',0,0,.12),joint(limbs[3].knee,'Hindleg',0,0,.12));
  const breath=joint(jaw,'Exhaust',.752,-.056,0);
  const power=assemble();
  const rig={root,body,neck,head,jaw,limbs,plates,eyes,ears,tail,lights,pins,breath,power};
  rig.pose=(...args)=>animateWolf(rig,...args);
  rig.pose(0);
  return rig;
}
