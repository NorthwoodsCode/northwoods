import * as T from '../vendor/three.module.min.js';
import {restingJaw} from './motion.js';

const {cos,abs,exp}=Math;
const smooth=T.MathUtils.smoothstep;
const V=(...v)=>new T.Vector3(...v);

// Skull space, +X towards the nose. The lateral markings are registered
// to the orbit and whisker bed in the 1254 px winter coat reference.
export function faceUV(p){
  return [800-900*p.x,635-900*p.y+155*Math.max(0,p.x-.3)];
}

// Longitudinal stations specify crown, underside and half-width separately.
// The eye sockets face forward where the cheekbone turns into the bridge.
const sections=[
  [-.52,.09,-.02,.055],[-.46,.278,-.253,.293],[-.34,.383,-.399,.447],
  [-.204,.413,-.459,.491],[-.074,.409,-.452,.488],[.035,.393,-.425,.457],
  [.119,.371,-.396,.415],[.181,.344,-.362,.374],[.215,.325,-.337,.343],
  [.246,.301,-.316,.309],[.272,.285,-.308,.274],[.296,.266,-.304,.241],
  [.32,.248,-.303,.209],[.345,.225,-.305,.188],[.371,.197,-.309,.175],
  [.407,.145,-.317,.168],[.445,.091,-.329,.161],[.491,.048,-.341,.154],
  [.55,.014,-.351,.152],[.611,-.013,-.356,.155],[.674,-.041,-.347,.157],
  [.73,-.062,-.327,.15],[.78,-.09,-.302,.136],[.813,-.132,-.277,.109],
  [.838,-.174,-.25,.069],[.844,-.202,-.236,.027],[.843,-.217,-.222,.003]
];
const crossSections=rows=>rows.map(([x,top,base,w])=>[x,(top+base)/2,(top-base)/2,w]);
const skull=crossSections(sections);
const bell=(x,y)=>exp(-x*x-y*y);
const jowl=x=>.042*bell((x-.322)/.136,0);
export const orbit={x:.30,y:.072,rx:.041,ry:.043,z:.22};
function sculpt(p,angle){
  const {x,y,z}=p;
  const side=Math.sign(z)*smooth(abs(z),.015,.105);
  const socket=bell((x-orbit.x)/.052,(y-orbit.y+.42*(x-orbit.x))/.048);
  const brow=bell((x-.294)/.083,(y-.144+.44*(x-.30))/.041);
  const cheek=bell((x-.134)/.185,(y+.106)/.161);
  const bed=bell((x-.67)/.14,(y+.231)/.096);
  const stop=bell((x-.33)/.066,(y+.06)/.093);
  const cornea=bell((x-orbit.x)/.031,(y-orbit.y)/.03);
  p.z+=side*(.022*brow-.017*socket+.017*cornea+.062*cheek+.026*bed+.037*stop);
  // A broader underside lets the lip wrap over the mandible. Blend from
  // a rounded cheek to a squarer cross section under the whisker beds.
  const pad=smooth(x,.245,.45)*(1-smooth(x,.76,.85));
  const lower=Math.max(0,-cos(angle));
  p.y-=pad*.171*(Math.sqrt(lower)-lower)+jowl(x)*(1-smooth(y,-.24,-.084));
  p.z*=1+.33*pad*lower*lower;
  // Flatten the top of the bony bridge. The soft paired pads curl
  // under it, with a narrow central groove below the nose.
  p.y-=.013*bell(z/.052,(x-.347)/.131)*smooth(y,.07,.205);
  p.x-=.012*bell(z/.016,(x-.84)/.037)*(1-smooth(y,-.24,-.194));
  return p;
}

export function wolfHead(rig,{shape,oval,whisker,batch,random,light,companion}){
  const {head,jaw}=rig;
  batch(head).mask=3;
  batch(jaw).mask=4;
  function muzzle(p,n){
    const cheek=smooth(abs(p.z),.09,.26)*(1-smooth(p.y,-.092,.06));
    const blaze=smooth(p.x,.33,.52)*(1-smooth(p.y,-.19,-.041));
    return .259+.56*Math.max(cheek,blaze)+.11*n.y;
  }
  const cheekFur=p=>{
    const beard=bell((p.x-.02)/.2,(p.y+.14)/.21);
    return .008+(.057+.121*beard)*(1-smooth(p.x,-.03,.279));
  };
  shape(head,skull,muzzle,{sculpt,fur:cheekFur,density:3.4,tilt:-.66,detail:true});

  // Fit the chin and lower lip in the closed pose, then express them in
  // hinge space. The upper lip stays on the maxilla through the howl.
  const hinge=rows=>crossSections(rows).map(([x,y,h,w])=>[x-.01,y+.157-restingJaw*(x-.01)-jowl(x),h,w]);
  shape(jaw,hinge([[-.248,-.186,-.215,.041],[-.081,-.163,-.405,.264],
    [.125,-.188,-.439,.267],[.227,-.195,-.402,.228],[.311,-.211,-.386,.19],
    [.393,-.229,-.389,.163],[.501,-.27,-.399,.143],[.605,-.309,-.411,.132],
    [.675,-.297,-.392,.124],[.734,-.272,-.36,.101],[.773,-.256,-.327,.063],
    [.789,-.274,-.281,.011]]),.77,
    {fur:p=>.018+.083*(1-smooth(p.x,.02,.29)),tilt:-.78,density:1.7});
  const lip=[[.251,-.278,.005,.155],[.304,-.293,.013,.173],[.369,-.301,.016,.165],
    [.443,-.322,.014,.156],[.507,-.339,.014,.145],[.606,-.351,.016,.142],
    [.675,-.342,.015,.136],[.728,-.322,.012,.116],[.773,-.298,.011,.077],[.80,-.282,.005,.032]];
  shape(head,lip.map(([x,y,h,w])=>[x,y-.001-jowl(x),h*.51,w*.78]),.046,{kind:1});
  shape(jaw,lip.map(([x,y,h,w])=>[x-.02,y+.188-restingJaw*x-jowl(x),h*.66,w*.76]),.042,{kind:1});
  if(!companion){
    shape(jaw,hinge([[.19,-.201,-.255,.081],[.422,-.227,-.284,.093],
      [.579,-.271,-.312,.076],[.686,-.272,-.312,.062],[.72,-.28,-.29,.024]]),.12,{kind:9});
    for(const s of [-1,1]){
      shape(head,[[-.371,.62,.002,.004,.081*s],[-.354,.625,.008,.008,.084*s],
        [-.33,.63,.013,.012,.085*s],[-.31,.632,.019,.015,.083*s]],.45,{axis:true,kind:1});
    }
  }

  // The alar wings are widest near the top of the nose. Scoop out a
  // pocket below each rim and tilt the lower edge back into the muzzle.
  shape(head,[[.72,-.115,.029,.052],[.752,-.126,.05,.098],[.789,-.145,.074,.117],
    [.818,-.153,.082,.127],[.844,-.158,.08,.123],[.86,-.154,.067,.107],
    [.873,-.145,.048,.078],[.88,-.137,.025,.047],[.882,-.131,.002,.004]],.07,
    {kind:6,detail:true,sculpt:p=>{
      const q=(p.y+.154)/.083;
      p.z*=.92+.207*q;
      p.y-=.009;
      p.x+=.018*q-.023*bell((abs(p.z)-.072)/.027,(p.y+.177)/.02)*smooth(p.x,.826,.858);
      return p;
    }});

  for(const {ear,s} of rig.ears){
    Object.assign(batch(ear),{mask:5,side:s});
    shape(ear,[[-.096,-.014,.087,.148,0],[.03,-.011,.139,.184,.022*s],
      [.136,-.027,.118,.178,.046*s],[.224,-.043,.095,.154,.055*s],
      [.338,-.063,.082,.122,.059*s],[.41,-.077,.064,.081,.054*s],
      [.469,-.089,.026,.039,.048*s],[.487,-.093,.003,.006,.046*s]],
      (p,n)=>.28+.26*smooth(n.x,.34,1),{axis:true,detail:true,
        fur:p=>.017+.042*(1-smooth(p.y,.15,.4)),density:3,sculpt:p=>{
          const bowl=((p.z-.046*s)/.144)**2+((p.y-.208)/.219)**2;
          p.x-=.145*Math.max(0,1-bowl)**1.35*smooth(p.x,-.036,.026);
          return p;
        }});
    if(companion)continue;
    for(let j=0;j<(light?6:13);j++){
      const x=.543+random()*.192,y=-.172-.091*random();
      const z=(.164+.017*bell((x-.65)/.072,(y+.219)/.08)-.06*(x-.63))*s;
      const reach=.114+.128*random(),drop=.211*(random()-.53);
      oval(head,x,y,z,.003,.003,.004,.136);
      const points=Array.from({length:7},(_,k)=>{
        const t=k/6;
        return V(x-(.206+.051*Math.sin(j))*t,y+drop*t+.096*t*(1-t),z+s*reach*t*(1.18-.18*t));
      });
      whisker(head,points,.00146,j%4===0?.45:.218+.107*random());
    }
    for(let j=0;j<5;j++){
      const x=.214+.049*random(),y=.168+random()*.041;
      whisker(head,[V(x,y,.259*s),V(x-.014,y+.04,.317*s),V(x-.064,y+.083,.36*s)],.00094,.247);
    }
  }
  // Aim the first close-up at the natural eye when the coat is present.
  for(const eye of rig.eyes){
    eye.focus=new T.Object3D();
    eye.focus.position.set(orbit.x,orbit.y,orbit.z*eye.s);
    head.add(eye.focus);
  }
}
