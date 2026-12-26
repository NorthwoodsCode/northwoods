// A single set of metre-scale panels for the two renderers. +Z is the
// nose. Glass is drawn separately so a driver can see through the cab.
import {viperBody} from './viper.js';
import {vehicles} from './fleet.js';
const black=0x121d28,iron=0x293747,chrome=0xd3e3e8,steel=0x708697,
  glass=0x20445d,cream=0xfff2ce,amber=0xff9a29,red=0xe52d29;
const sides=[-1,1],cache=new Map();
export function fleetShapes(type){
  if(cache.has(type))return cache.get(type);
  const {paint,axles,wheel,track,tail,base}=vehicles[type],parts=[];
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
  if(type==='viper'){
    const panel=(color,points,layer='body')=>{
      parts.push({points,color,layer});
    };
    viperBody(paint,panel,box,light);
  }else if(type==='hummer'){
    // Wide crew cab, black removable roof panels and an open ribbed bed.
    box(0,.539,0,1.814,.372,5.14,black);
    box(0,.914,.04,2.082,.745,2.284,paint);
    box(0,1.184,1.914,2.08,.352,1.493,paint);
    box(0,1.377,1.896,1.475,.078,1.289,paint,.043);
    box(0,1.327,1.068,1.942,.147,.384,iron);
    box(0,1.983,.011,1.956,.119,2.312,black);
    for(const z of [-.62,.035,.69])box(0,2.052,z,1.73,.023,.59,iron);
    window(0,1.633,1.209,1.855,.699,.073,-.381);
    window(0,1.605,-1.104,1.884,.664,.062);
    box(0,.724,2.412,1.686,.734,.428,paint);
    box(0,1.146,2.642,2.055,.262,.097,black);
    light(0,1.173,2.702,1.965,.106,.024,0xd7faff);
    for(let i=-3;i<=3;i++)box(i*.22,1.166,2.718,.032,.144,.028,iron);
    box(0,.882,2.621,1.453,.228,.097,iron);
    for(let i=-5;i<=5;i++)box(i*.117,.889,2.679,.071,.151,.033,black);
    for(const y of [.777,.993])box(0,y,2.697,1.45,.025,.03,steel);
    box(0,.885,2.697,1.38,.018,.024,steel);
    box(0,.621,2.603,2.164,.237,.312,black);
    box(0,.487,2.603,1.169,.214,.316,steel,-.31);
    box(0,.866,-1.829,1.995,.21,1.542,black);
    for(let i=-6;i<=6;i++)box(i*.119,.977,-1.847,.069,.043,1.467,iron);
    box(0,1.009,-2.611,2.023,.68,.173,paint);
    box(0,1.353,-2.615,2.041,.055,.174,black);
    box(0,1.224,-2.705,.571,.097,.029,iron);
    // Raised block letters on the tailgate, read from behind the truck.
    for(const [i,letter] of [...'HUMMER'].entries()){
      const stroke=(x,y,w,h)=>box((2.5-i)*.224-x,.977+y,-2.703,w,h,.022,iron);
      stroke(-.073,0,.037,.155);
      if(letter==='R'){
        stroke(.073,.033,.037,.089);
        box((2.5-i)*.224-.05,.939,-2.703,.036,.101,.022,iron,0,-.72);
      }else if(letter!=='E')stroke(.073,0,.037,.155);
      if(letter==='M')stroke(0,.017,.036,.109);
      if('MER'.includes(letter))stroke(0,.061,.158,.032);
      if('HER'.includes(letter))stroke(0,0,.153,.032);
      if('UE'.includes(letter))stroke(0,-.061,.166,.032);
    }
    box(0,.575,-2.582,2.182,.246,.344,black);
    box(0,.572,-2.758,.491,.162,.019,steel);
    light(0,1.94,-1.167,.516,.05,.037,red);
    for(const side of sides){
      const x=side*.986;
      box(x,1.19,-1.84,.176,.327,1.589,paint);
      box(x,1.358,-1.834,.181,.064,1.601,black);
      box(x,1.123,-2.589,.194,.512,.231,black);
      light(x,1.134,-2.722,.108,.39,.053,red);
      light(x,1.136,-2.751,.113,.04,.013,cream);
      box(x,1.617,.019,.046,.656,2.18,glass,0,0,'glass');
      box(x,1.611,1.088,.046,.594,.232,glass,-.381,0,'glass');
      for(const z of [-1.067,-.033])box(x,1.657,z,.132,.706,.153,black);
      box(x,1.629,1.202,.113,.721,.095,black,-.381);
      box(x,1.327,.099,.182,.081,2.54,black);
      box(side*1.082,1.321,.099,.018,.024,2.48,steel);
      box(side*1.123,1.499,1.049,.269,.184,.182,black);
      box(side*1.129,1.498,.949,.227,.12,.029,steel);
      for(const z of [-.801,.27])box(side*1.057,1.164,z,.058,.063,.261,black);
      box(side*1.05,.478,0,.224,.121,2.336,black);
      for(const z of [-.49,.49])box(side*1.129,.536,z,.084,.024,.779,steel);
      box(side*1.045,.896,-.038,.018,.653,.024,iron);
      for(const z of axles){
        box(x,1.038,z,.318,.172,.891,black);
        for(const end of sides)box(x,.818,z+end*.545,.292,.529,.154,black,-end*.56);
      }
      box(x,.808,2.375,.188,.714,.48,paint);
      light(side*.973,1.062,2.7,.097,.28,.039,cream);
      light(side*.896,.873,2.642,.183,.092,.045,cream);
      for(const end of sides){
        box(side*.795,.588,end*2.758,.19,.109,.052,red);
        box(side*.795,.588,end*2.781,.111,.05,.026,black);
      }
      for(let i=0;i<2;i++)light(side*(.736+.123*i),1.98,1.163,.081,.045,.04,amber);
    }
  }else if(type==='cart'){
    box(0,.41,0,1.39,.29,2.75,paint);
    box(0,.73,1.03,1.38,.49,.69,paint,.17);
    box(0,.74,-.61,1.32,.19,.68,cream);
    box(0,1,-.89,1.32,.57,.16,cream);
    box(0,1.92,-.1,1.57,.099,2.32,cream);
    for(const side of sides){
      for(const z of [-1,.86])box(.637*side,1.29,z,.06,1.27,.06,iron);
      light(.51*side,.74,1.392,.22,.12,.04,cream);
    }
  }else if(type==='cycle'||type==='motorbike'){
    const bike=type==='cycle',width=bike?.062:.38;
    for(const side of sides){
      box(side*(bike?.06:.124),.605,base-.072,.043,.74,.055,chrome,-.26);
      box(side*(bike?.07:.117),.46,-base*.53,.055,.057,base*1.06,iron,.2);
      box(side*.17,.38,0,.135,.05,.12,black);
    }
    box(0,.69,.22,width,.09,base*1.14,paint,-.36);
    box(0,.69,-.18,width,.09,base*.95,paint,.96);
    box(0,.86,-.25,bike?.23:.42,.105,bike?.34:.84,black);
    box(0,1.06,base-.22,.86,.07,.064,iron);
    if(!bike){
      box(0,.49,0,.519,.421,.691,iron);
      box(0,.794,.19,.47,.359,.61,paint,-.11);
      box(.265,.375,-.59,.151,.153,.967,chrome,.19);
      box(0,.696,-.821,.308,.097,.673,paint,.25);
      for(let i=0;i<4;i++)box(0,.4+i*.06,.16,.54,.027,.374,steel);
    }
    light(0,.951,base-.073,bike?.112:.291,.19,.13,cream);
    light(0,.769,-base,.153,.086,.13,red);
  }else if(type==='tow'||type==='monster'||type==='tractor'||type==='dozer'){
    const rig=type==='tow',big=type==='monster',farm=type==='tractor',work=farm||type==='dozer';
    const width=work?.76:.946,top=rig?2.148:2.54,bottom=top-.797;
    const center=work?-.51:rig?.33:0;
    box(0,wheel+.16,0,1.65,.361,tail*1.82,iron);
    box(0,(bottom+wheel)/2,center,2*width,bottom-wheel,1.85,paint);
    cab(width,bottom,top,center-.89,center+.91,.232);
    box(0,bottom-.336,tail-.783,work?1.31:1.871,.566,1.316,paint);
    grille(bottom-.39,tail-.104,1,.41,6);
    for(const side of sides){
      light(side*.52,bottom-.172,tail-.07,.22,.146,.096,cream);
      light(side*.74,wheel+.197,-tail+.113,.24,.16,.084,red);
      if(farm||big)for(const z of axles)box(side*track,wheel*2.07,z,.474,.098,1.58,paint);
      if(!work)box(side*.883,bottom-.31,-tail*.61,.179,.626,tail*.721,paint);
      if(type==='dozer'){
        for(const h of [.12,1.01])box(side*.84,h,0,.58,.128,3.1,black);
        for(let i=-7;i<=7;i++)box(side*.84,1.089,i*.21,.62,.079,.137,steel);
        box(side*.831,.68,1.58,.15,.21,1.3,iron);
      }
    }
    if(work)box(-.621,1.871,1.19,.129,1.372,.129,black);
    if(type==='dozer'){
      box(0,.641,2.202,2.59,1.231,.182,paint,-.135);
      box(0,.127,2.33,2.62,.185,.102,steel);
    }
    if(rig){
      box(0,1.548,-1.509,.396,.32,2.6,iron,.63);
      box(0,1.488,-2.624,.06,1.623,.062,chrome);
      box(0,.73,-2.684,.202,.163,.342,black);
      light(0,2.28,.07,1.34,.176,.33,amber);
    }
  }else if(type==='heli'||type==='plane'){
    const wing=type==='plane';
    box(0,.937,.441,1.63,.57,2.97,paint);
    box(0,1.011,1.947,1.34,.471,.883,cream,.21);
    cab(.805,1.193,2.01,-.942,1.69,.48);
    box(0,1.42,-1.972,.512,.392,2.248,paint,.31);
    box(0,1.971,-2.853,.133,1.174,.665,paint,-.24);
    box(0,1.673,-2.713,2.2,.116,.439,cream);
    for(const side of sides){
      if(wing){
        box(side*2.15,2.139,.11,4.301,.178,1.25,cream);
        box(side*4.241,2.14,.112,.32,.186,1.26,paint);
        box(side*1.875,1.466,.02,.086,2.942,.086,steel,0,-side*1.09);
        light(side*4.412,2.15,.464,.116,.123,.141,side>0?red:0x38ff87);
      }else{
        box(side*.814,.129,.188,.119,.129,3.37,iron);
        for(const z of [-.67,1.12])box(side*.704,.47,z,.103,.726,.117,iron,0,.281*side);
      }
      light(side*.562,1.04,2.349,.19,.14,.103,cream);
    }
    box(0,wing?1.124:2.268,wing?2.421:0,.22,wing?.213:.569,.211,iron);
    box(0,wing?1.121:2.556,wing?2.514:0,wing?1.937:7.674,.082,.179,black,0,0,'rotor');
    if(!wing)box(0,2.562,0,.179,.082,7.674,black,0,0,'rotor');
  }else if(type==='jetski'){
    box(0,.321,-.129,1.321,.401,2.472,paint);
    box(0,.516,.934,1.251,.429,1.045,paint,-.31);
    box(0,.67,-.396,.647,.312,1.584,black);
    box(0,.919,.464,.576,.497,.475,cream,-.47);
    box(0,1.143,.253,1.109,.107,.137,iron);
    for(const side of sides)box(side*.631,.474,-.1,.104,.117,2.618,black);
  }else if(type==='train'){
    box(0,.928,0,2.399,.567,7.856,black);
    box(0,1.904,-1.49,1.821,1.68,4.81,paint);
    box(0,1.645,1.828,2.252,1.05,2.17,paint);
    cab(1.156,2.17,3.396,.761,2.944,.09);
    box(0,1.52,3.361,1.624,1.096,1.058,paint);
    for(const side of sides){
      for(let i=0;i<13;i++)box(.922*side,2,-3.457+i*.276,.051,1.082,.094,iron);
      box(1.157*side,1.8,-1.57,.034,.051,4.57,cream);
      light(side*.464,1.747,3.907,.3,.282,.083,cream);
    }
    box(0,2.973,-.256,.494,.635,.529,black);
  }else if(type==='sedan'||type==='suv'||type==='cruiser'){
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
    if(type==='cruiser'){
      light(-.35,1.588,-.22,.69,.147,.299,red);
      light(.35,1.588,-.22,.69,.147,.299,0x46aaff);
      for(const side of sides){
        box(.939*side,.699,0,.04,.401,1.96,cream);
        box(.972*side,.697,.213,.028,.306,.306,amber,Math.PI/4);
      }
    }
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
  for(const z of axles??[])for(const side of track?sides:[0]){
    box(side*track,wheel,z,type==='hummer'?.376:type==='viper'?.318:type==='cycle'?.079:type==='motorbike'?.174:type==='monster'||type==='dozer'?.51:type==='utv'?.366:.301,2*wheel,2*wheel,black,0,0,'wheel');
  }
  cache.set(type,parts);return parts;
}
