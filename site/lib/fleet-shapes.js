// A single set of metre-scale panels for the two renderers. +Z is the
// nose. Glass is drawn separately so a driver can see through the cab.
import {vehicles} from './fleet.js';
const black=0x121d28,iron=0x293747,chrome=0xd3e3e8,steel=0x708697,
  glass=0x20445d,cream=0xfff2ce,amber=0xff9a29,red=0xe52d29;
const sides=[-1,1],cache=new Map();
export function fleetShapes(type){
  if(cache.has(type))return cache.get(type);
  const {paint,axles,wheel,track}=vehicles[type],parts=[];
  function box(x,y,z,w,h,d,color,tilt=0,roll=0,layer='body'){
    parts.push({x,y,z,w,h,d,color,tilt,roll,layer});
  }
  const light=(x,y,z,w,h,d,color)=>box(x,y,z,w,h,d,color,0,0,'lamp');
  const window=(x,y,z,w,h,d,tilt=0)=>box(x,y,z,w,h,d,glass,tilt,0,'glass');
  function grille(y,z,w,h,n){
    box(0,y,z,w,h,.086,black);
    for(let i=1;i<=n;i++)box(0,y-h*.5+h*i/(n+1),z+.051,w*.95,.028,.035,chrome);
  }
  function cab(width,bottom,top,back,front,rake){
    const h=top-bottom,mid=(bottom+top)/2;
    const length=front-back;
    const angle=Math.atan2(rake,h);
    box(0,top,(front+back-rake)/2,2*width,.115,length-rake+.12,paint);
    window(0,mid,front-rake*.5,width*1.9,Math.hypot(h,rake),.049,-angle);
    window(0,mid,back,width*1.88,h,.045);
    for(const side of sides){
      const x=(width-.045)*side;
      box(x,mid,front-rake*.5,.096,Math.hypot(h,rake),.095,paint,-angle);
      box(x,mid,back,.115,h,.136,paint);
      window(x,mid,(back+front-rake)*.5,.05,h-.03,length-rake);
      box(x,mid,front-rake,.061,h,.062,black);
      box(x*1.16,bottom+.137,front-.16,.28,.14,.185,iron);
      box(x*1.16,bottom+.14,front-.26,.226,.1,.024,steel);
      box(x,bottom-.01,(front+back)*.5,.139,.075,length+.08,chrome);
    }
  }
  if(type==='sedan'||type==='suv'){
    const suv=type==='suv',bottom=suv?1.19:.91,top=suv?1.91:1.426;
    const back=suv?-2.29:-2.21,front=suv?2.33:2.2,width=suv?.978:.899;
    box(0,.436,0,width*1.91,.255,front*1.97,black);
    // Leave the footwell open below the windshield. A solid block here
    // clips the instruments in the low sedan when seen from the seat.
    const nose=1.01;
    box(0,(bottom+.45)*.5,(front+nose)*.5,width*2,bottom-.39,front-nose,paint);
    box(0,(bottom+.45)*.5,-(front+.83)*.5,width*2,bottom-.39,front-.83,paint);
    box(0,bottom-.106,.826,width*1.92,.205,.388,iron);
    box(0,bottom-.035,1.65,width*1.92,.14,front-1.02,paint,.097);
    box(0,.46,front,width*2.04,.185,.19,iron);
    box(0,.45,back,width*2.06,.19,.21,iron);
    grille(bottom-.192,front,.964,suv?.36:.226,suv?5:3);
    cab(width-.055,bottom,top,suv?-2.125:-1.14,1.08,suv?.34:.59);
    if(!suv){
      window(0,1.153,-1.455,1.59,.81,.047,.91);
      box(0,.913,-1.938,1.77,.155,.573,paint);
      box(0,1.011,-2.171,1.76,.071,.18,iron);
    }
    for(const side of sides){
      const x=side*width;
      box(x-side*.057,(bottom+.45)*.5,.09,.114,bottom-.39,1.84,paint);
      box(x,(top+bottom)*.5,-.31,.073,top-bottom,.129,black);
      box(x,.51,0,.087,.17,front*1.84,iron);
      for(const z of [-1.14,-.19])box(x*1.017,bottom-.134,z,.046,.05,.234,chrome);
      for(const z of axles){
        box(x,wheel*1.8,z,.152,.19,wheel*2.42,black);
        for(const end of sides)box(x,wheel*1.37,z+end*wheel,.134,.497,.13,iron,-end*.42);
      }
      if(suv){
        box(side*.72,2.036,-.71,.096,.16,2.61,iron);
        box(0,2.14,side*.89-.72,1.72,.081,.098,chrome);
        box(x,1.539,-1.45,.086,.72,.1,paint);
        box(x*.75,1.385,back,.184,.78,.108,iron);
        light(x*.75,1.45,back-.067,.119,.494,.056,red);
      }else box(x*.892,1.147,-1.464,.1,.828,.104,paint,.91);
      light(x*.759,bottom-.154,front+.023,.371,.14,.094,cream);
      light(x*.934,bottom-.16,front+.048,.059,.114,.068,amber);
      light(x*.72,bottom-.157,back-.018,.401,.143,.093,red);
      box(x*.7,.33,back,.194,.119,.23,steel);
    }
    box(0,bottom-.14,back-.053,.7,.25,.064,iron);
    box(0,bottom-.15,back-.089,.41,.154,.032,cream);
    box(0,bottom-.198,front+.093,.13,.093,.043,chrome);
  }else if(type==='semi'){
    // Tandem rear axles, exposed fifth wheel, sleeper and paired stacks.
    box(0,.62,0,1.65,.35,6.31,black);
    box(0,1.21,1.924,2.09,.84,2.61,paint);
    box(0,1.635,2.35,1.65,.283,1.8,paint,.075);
    box(0,1.434,.85,2.26,1.01,1.71,paint);
    cab(1.11,1.93,2.955,-.01,1.856,.19);
    box(0,2.01,-.362,2.245,2.421,.91,paint);
    box(0,3.122,.28,2.19,.31,1.94,paint,.16);
    box(0,1.242,3.247,1.254,1.057,.154,chrome);
    grille(1.235,3.313,1.068,.903,10);
    box(0,.555,3.259,2.41,.293,.195,chrome);
    box(0,.954,-1.846,1.38,.22,1.07,steel);
    box(0,1.112,-1.846,1.43,.163,1.15,black);
    box(0,1.204,-2.203,.19,.06,.6,steel);
    box(0,.573,-3.13,2.28,.36,.206,iron);
    for(let i=-2;i<=2;i++)light(i*.379,3.004,1.708,.186,.082,.079,amber);
    for(const side of sides){
      box(1.10*side,1.978,-.69,.184,2.786,.187,chrome);
      box(1.10*side,3.386,-.69,.207,.09,.21,black);
      box(1.09*side,.708,.48,.33,.504,1.69,steel);
      for(const y of [.61,.823])box(1.224*side,y,.787,.176,.071,.83,chrome);
      box(.973*side,1.191,-1.79,.503,.121,2.55,iron);
      box(.977*side,1.119,2.34,.481,.192,1.47,paint);
      box(.985*side,.513,-3.065,.501,.888,.092,black);
      light(.911*side,1.082,3.249,.412,.204,.095,cream);
      light(.821*side,.633,-3.246,.383,.124,.076,red);
      for(const z of [.27,1.32,2.84])light(1.134*side,1.03,z,.082,.094,.19,amber);
    }
  }else if(type==='utv'){
    box(0,.473,0,1.31,.32,3.08,iron);
    box(0,.821,1.011,1.469,.466,1.19,paint,.15);
    grille(.716,1.59,.77,.295,3);
    box(0,.748,-1.114,1.51,.344,.929,paint);
    box(0,.936,-1.166,1.396,.079,.767,black);
    box(0,1.894,-.12,1.585,.097,1.615,iron);
    box(0,1.153,-.85,1.44,.108,.107,iron);
    for(const side of sides){
      box(side*.697,1.398,.734,.095,1.145,.109,iron,-.39);
      box(side*.697,1.323,-.827,.105,1.147,.112,iron);
      box(side*.697,1.33,-1.112,.095,1.152,.092,iron,.619);
      box(side*.704,.797,-.08,.112,.367,1.358,paint);
      box(side*.373,.743,-.19,.552,.174,.661,black);
      box(side*.373,1.061,-.515,.533,.807,.173,black,-.19);
      for(const z of axles)box(side*.71,.855,z,.408,.111,1.012,iron);
      light(.568*side,.872,1.568,.278,.139,.09,cream);
      light(.58*side,.815,-1.584,.202,.12,.065,red);
    }
    light(0,1.827,.703,.989,.084,.072,cream);
  }else if(type==='boat'){
    // Flared bow, side rub rails, raised pilot's seat and propeller guard.
    box(0,.215,-.36,1.88,.431,3.82,paint);
    box(0,.417,1.88,1.716,.312,1.069,paint,-.374);
    box(0,.474,-.19,1.778,.119,3.614,iron);
    box(0,.683,-.129,.97,.341,1.577,black);
    box(0,.869,.845,.873,.618,.403,paint);
    box(0,1.074,.79,1.41,.088,.132,iron);
    box(0,.759,-1.537,.87,.551,.622,steel);
    for(const side of sides){
      box(.931*side,.469,-.35,.16,.437,3.951,cream);
      box(.931*side,.635,-.35,.18,.113,3.967,black);
      box(.841*side,.647,1.945,.166,.228,.848,cream,-.318);
      box(.597*side,1.069,-1.324,.089,1.317,.089,iron,0,side*.441);
      light(.66*side,.84,2.112,.189,.112,.114,cream);
      light(.785*side,.477,-2.268,.181,.084,.067,red);
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      box(.976*Math.sin(a),1.548+.976*Math.cos(a),-1.813,.209,.068,.326,iron,0,-a);
      if(i%4===0)box(.485*Math.sin(a),1.548+.485*Math.cos(a),-1.995,.038,.977,.042,steel,0,-a);
    }
    box(0,1.548,-1.793,.279,.279,.486,paint);
  }
  for(const z of axles??[])for(const side of sides){
    box(side*track,wheel,z,type==='utv'?.366:.301,2*wheel,2*wheel,black,0,0,'wheel');
  }
  cache.set(type,parts);return parts;
}
