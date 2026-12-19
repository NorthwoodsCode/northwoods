import * as T from '../vendor/three.module.min.js';
import {moonlight,seedStream} from './moonlight.js';
import {shade} from './optics.js';

const V=(...a)=>new T.Vector3(...a);
const {sin,cos,abs,PI}=Math;
const smooth=T.MathUtils.smoothstep;
const tau=2*PI;

// The winter coat shares every load-bearing joint with the inspection rig.
// Its short undercoat follows the flow of the surface. Long guard hairs
// grow out of that surface and comb back towards the tail or down the leg.
function material(rig,sun,white,face){
  return new T.ShaderMaterial({
    uniforms:{...sun,scan:rig.finish.scan,grain:rig.finish.grain,snow:rig.finish.snow,awake:rig.power,
      face:{value:face},white:{value:white?1:0},clock:{value:0},breeze:{value:0}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 coat;
      varying vec3 N,P,C,local;
      varying vec2 st;
      uniform float clock,breeze;
      void main(){
        vec3 p=position;local=p;
        float gust=sin(clock*6.+p.y*5.+p.z*4.)+sin(clock*9.+p.x*8.);
        if(coat.y!=2.)p.z+=.006*gust*breeze*coat.z;
        P=(modelMatrix*vec4(p,1.)).xyz;
        N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        C=coat;st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      ${shade}
      ${moonlight}
      varying vec3 N,P,C,local;
      varying vec2 st;
      uniform sampler2D grain,face;
      uniform float snow,awake,white,clock;
      uniform vec3 scan;
      void main(){
        float boundary=scan.z-dot(P.xz,scan.xy);
        if(boundary<0.)discard;
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        float key=dot(n,normalize(vec3(-.24,.81,-.53)));
        float sky=smoothstep(-.84,.72,n.y);
        float rim=pow(1.-min(1.,abs(dot(n,v))),3.8);
        float sun=sunlight(P+n*.007)*(.62+.38*clearing(P));
        float spec=pow(max(0.,dot(n,normalize(v+vec3(-.48,.75,-.12)))),22.);
        float t=C.x;
        float kind=C.y;
        vec3 col;
        bool eye=kind>1.5&&kind<2.5;
        vec2 chart=eye?C.xz*1254.:st;
        if(kind<.5||(kind>1.5&&kind<5.5)||kind>6.5){
          // The streaks are elongated along the groom. Stable surface
          // coordinates keep the markings attached through a stride.
          vec2 q=kind>1.5?chart*.002:chart;
          float clump=texture2D(grain,q*vec2(.038,.16)).g;
          q.y+=.015*clump+.035*sin(q.x*4.+q.y*12.);
          float streak=texture2D(grain,q*vec2(.13,1.31)).r;
          float detail=texture2D(grain,q*vec2(.32,3.1)).b;
          float dust=texture2D(grain,q*.89).r;
          float level=clamp(t+.24*(streak-.5)+.14*(detail-.5)+.20*(clump-.5),0.,1.);
          level=mix(level,.56+.44*level,white);
          vec3 fur=mix(vec3(.034,.046,.061),vec3(.49,.442,.377),smoothstep(.02,.66,level));
          fur=mix(fur,vec3(.96,.934,.87),smoothstep(.52,.97,level));
          if(kind>1.5){
            // Project the two sides independently. Let the groom fill the
            // crown and the join at the ruff, away from the reference edges.
            vec2 uv=chart;
            float weight=1.;
            if(kind<3.5){
              // Within the orbit use only the fur above the lashes.
              float orbit=length((uv-vec2(529.,567.))/vec2(36.,36.));
              uv.y-=72.*(1.-smoothstep(.84,1.38,orbit));
              weight=1.-smoothstep(835.,1090.,uv.x);
            }
            if(kind>6.5)weight=.68*smoothstep(-.21,.36,local.x);
            vec3 strands=texture2D(face,vec2(uv.x/1254.,1.-uv.y/1254.)).rgb;
            if(kind<3.5){
              // A separate dorsal chart avoids stretching across the
              // sagittal plane where the side projections meet.
              float height=local.y+.34*max(0.,local.x-.18);
              float crown=(1.-smoothstep(.093,.259,abs(local.z)))*smoothstep(-.075,.091,height);
              vec2 over=vec2(1102.+local.z*455.,580.-(local.x-.18)*628.);
              vec3 upper=texture2D(face,vec2(over.x/1254.,1.-over.y/1254.)).rgb;
              strands=mix(strands,upper,crown);
            }
            strands=pow(strands,vec3(1.42))*vec3(1.15,1.21,1.24);
            strands=mix(strands,.48+.52*strands,white);
            fur=mix(fur,strands*(.91+.18*detail),weight);
          }
          fur*=.91+.26*(eye?0.:C.z);
          col=fur*(vec3(.39,.51,.66)*(.62+.48*sky)+vec3(.57,.67,.79)*max(0.,key)*sun);
          col+=vec3(.55,.76,1.)*(.055+.245*sky)*rim*(.52+.78*detail)*sun;
          col+=vec3(.72,.85,.99)*snow*(kind<.5?1.:.19)*smoothstep(.35,.9,n.y)*smoothstep(.5,.96,dust)*.64;
          col+=vec3(.005,.049,.042)*northernLight(P)*sky;
          if(eye){
            vec3 surround=col;
            // The lids close from above. The lighter lower crescent catches
            // the sky, while the brow occludes most of the upper iris.
            float cycle=mod(clock+2.4,4.73);
            float blink=smoothstep(.06,.14,cycle)*(1.-smoothstep(.14,.29,cycle));
            float lift=smoothstep(.05,.44,awake)*(1.-blink);
            float x=st.x,y=st.y,span=max(0.,1.-x*x);
            float top=mix(-.69,.57,lift)*span-.28*x+.1*x*x;
            float bottom=-.72*span-.28*x+.1*x*x;
            vec2 p=vec2(x*1.55-.153-.092*sin(clock*2.1),.857*y-.093-.035*cos(clock*1.3));
            float r=length(p),a=atan(p.y,p.x);
            float grain1=texture2D(grain,vec2(a*.21,r*.027)).r;
            float rays=sin(a*83.+r*3.+sin(a*23.))*.056+.072*sin(a*41.-r*4.);
            float dilation=.71-.283*smoothstep(.15,.81,awake)+.042*smoothstep(.85,1.1,awake);
            float iris=smoothstep(dilation-.018,dilation+.03,r)*(1.-smoothstep(.77,.98,r));
            vec3 amber=mix(vec3(.153,.093,.052),vec3(.768,.587,.343),grain1*.76+rays+.13*texture2D(grain,p*.06).r);
            float light=smoothstep(-.065,.71,top-y);
            col=vec3(.012,.016,.021)+amber*iris*(.39+.61*light);
            float glass=1.-smoothstep(.75,1.14,r);
            float reflection=.29+.36*texture2D(grain,vec2(.086*p.x,.008*p.y)).r;
            col+=vec3(.28,.43,.61)*smoothstep(-.08,.47,p.y+.24*p.x)*glass*reflection;
            col+=vec3(.78,1.,1.22)*exp(-length((p-vec2(.24,.145))*vec2(11.,25.)));
            float treeline=.118+.04*sin(13.*p.x)+.13*texture2D(grain,vec2(p.x*.14,.08)).r;
            col+=vec3(.19,.23,.29)*smoothstep(treeline-.02,treeline+.02,p.y)*glass*(.29+light);
            col+=vec3(.72,.91,1.1)*exp(-distance(p,vec2(.06,.22))*32.);
            float line=min(top-y,y-bottom);
            vec3 edge=vec3(.026,.03,.038)*(.71+.44*grain1);
            edge+=vec3(.102,.13,.16)*exp(-abs(y-bottom+.055)*41.)*span;
            vec3 lid=texture2D(face,vec2(519.-67.*x,774.-42.*y)/1254.).rgb;
            edge=mix(edge,lid*vec3(.39,.44,.51),smoothstep(.082,.28,-line));
            float feather=(1.-smoothstep(.81,1.,abs(x)))*(1.-smoothstep(.72,.99,abs(y+.25*x)));
            col=mix(surround,mix(edge,col,smoothstep(.0,.052,line)),feather);
          }
        }else if(kind<1.5){
          float grainy=texture2D(grain,st*vec2(6.,1.9)).r;
          col=vec3(.73,.81,.91)*(t*(.51+.62*sky)+smoothstep(.008,.05,t)*(.13*spec+.08*rim+.032*sky)*(.13+grainy));
        }else{
          // Moist, pebbled nose leather, with a curved opening on each side.
          vec2 p=vec2(abs(st.x),st.y+.143+.34*(.84-local.x));
          float pores=texture2D(grain,(st+vec2(.41,.23)*local.x)*2.05).r;
          float fold=p.y+.016-.036*smoothstep(.063,.15,p.x);
          float nostril=length(vec2((p.x-.103)/.052,fold/.029));
          vec3 leather=vec3(.038,.045,.053)*(.38+sky+1.32*pores);
          float sheen=.22*spec+.113*rim+.38*sky;
          leather+=vec3(.43,.56,.72)*sheen*pores*pores;
          leather*=1.-.48*exp(-p.x*129.)*(1.-smoothstep(-.033,.018,p.y));
          leather+=vec3(.051,.066,.078)*exp(-abs(nostril-1.1)*8.)*smoothstep(.0,.03,fold);
          col=mix(vec3(.006,.008,.01),leather,smoothstep(.64,1.11,nostril));
        }
        col+=vec3(.32,.91,1.)*exp(-boundary*68.);
        gl_FragColor=vec4(col,1.);
      }`
  });
}

// Catmull-Rom profiles use [axis, height, vertical radius, width, offset].
// For a leg the first two coordinates trade places.
function sample(rows,t){
  const f=t*(rows.length-1),i=Math.floor(f),u=f-i;
  const row=k=>rows[Math.max(0,Math.min(rows.length-1,k))];
  return row(i).map((b,j)=>{
    const a=row(i-1)[j],c=row(i+1)[j],d=row(i+2)[j];
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
  });
}

export function winterWolf(rig,sun,light=false,white=false,companion=false,face=null){
  const shell=[],skin=[],paint=material(rig,sun,white,face),random=seedStream(62291);
  rig.root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.lamp)shell.push(o);});
  const batches=new Map();
  let hairs=0;
  function batch(joint){
    if(!batches.has(joint))batches.set(joint,{pos:[],norm:[],uv:[],coat:[],indices:[],chase:[]});
    return batches.get(joint);
  }
  function put(b,p,n,u,v,tone,kind=0,tip=0){
    if(!kind&&b.mask){
      kind=b.mask;
      if(kind===3){[u,v]=faceUV(p);}
      if(kind===4){u=821-737*p.x;v=756-590*p.y+119*smooth(p.x,.19,.41)+74*abs(p.z);}
      if(kind===5){u=819+b.side*p.z*474-458*p.x;v=436-772*p.y+207*p.x+79*p.z*b.side;}
      if(kind===7){u=1004-285*p.x+198*p.y;v=863-421*p.y-113*p.x+93*abs(p.z);}
    }
    if(kind===6){u=p.z;v=p.y;}
    b.pos.push(p.x,p.y,p.z);b.norm.push(n.x,n.y,n.z);
    b.uv.push(u,v);b.coat.push(tone,kind,tip);
    return b.pos.length/3-1;
  }
  function shape(joint,rows,shade,{axis=false,fur=0,kind=0,density=1,tilt=0,fine=false,sculpt=null}={}){
    const b=batch(joint),rings=(rows.length-1)*(fine||companion?1:light?2:3);
    const sides=fine?10:companion?10:light?16:kind?20:28;
    const samples=Array.from({length:rings+1},(_,i)=>sample(rows,i/rings));
    function point(k,a){
      const [x,y,h,w,z=0]=samples[k];
      const p=V(x,y+Math.max(.001,h)*cos(a),z+Math.max(.001,w)*sin(a));
      if(axis)p.set(p.y,p.x,p.z);
      return sculpt?sculpt(p):p;
    }
    const start=b.pos.length/3;
    for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){
      const a=tau*j/sides,p=point(i,a);
      const along=point(Math.min(rings,i+1),a).sub(point(Math.max(0,i-1),a));
      const across=point(i,a+.01).sub(point(i,a-.01));
      const n=across.cross(along).normalize().multiplyScalar(axis?-1:1);
      const tone=typeof shade==='function'?shade(p,n,i/rings):shade;
      const k=put(b,p,n,i/rings*abs(rows.at(-1)[0]-rows[0][0]),j/sides*2,tone,kind);
      if(i&&j){
        const lo=k-sides-2,hi=k-sides-1;
        if(axis)b.indices.push(lo,k-1,hi,hi,k-1,k);
        else b.indices.push(lo,hi,k-1,hi,k,k-1);
      }
    }
    // The chase camera sees each paw at only a few pixels. Reuse the
    // same vertices with a sparse grid, keeping whole rings at both ends.
    if(!fine){
      const step=companion?1:light?2:3,around=2;
      for(let i=0;i<rings;i+=step)for(let j=0;j<sides;j+=around){
        const lo=start+i*(sides+1)+j,hi=lo+around;
        const next=lo+Math.min(step,rings-i)*(sides+1);
        if(axis)b.chase.push(lo,next,hi,hi,next,next+around);
        else b.chase.push(lo,hi,next,hi,next+around,next);
      }
    }
    if(!fur)return;
    const at=(key,i)=>V().fromArray(b[key],3*i);
    // Distribute roots by area so the density doesn't bunch at the poles.
    const count=(companion?110:light?425:1950)*density;
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const k=start+i*(sides+1)+j;
      const a=at('pos',k),dx=at('pos',k+sides+1).sub(a),dy=at('pos',k+1).sub(a);
      const n=at('norm',k),dn=at('norm',k+sides+1).sub(n),dm=at('norm',k+1).sub(n);
      const units=Math.floor(dx.clone().cross(dy).length()*count+random());
      for(let h=0;h<units;h++){
        const u=random(),v=random(),tone=b.coat[k*3]*(1-u)+b.coat[(k+sides+1)*3]*u;
        const root=a.clone().addScaledVector(dx,u).addScaledVector(dy,v);
        const normal=n.clone().addScaledVector(dn,u).addScaledVector(dm,v).normalize();
        const length=(typeof fur==='function'?fur(root,normal):fur)*(.42+.75*random());
        if(length<=0)continue;
        const vector=(axis?V(-.23,-1,0):V(-1,tilt-.13,0));
        vector.addScaledVector(normal,-vector.dot(normal)+.29+.29*random());
        vector.z+=.39*(random()-.5)+.17*sin(root.y*24+root.z*19);
        vector.y+=.39*(random()-.5)+.118*cos(root.z*24+root.x*11);
        vector.normalize();
        const breadth=vector.clone().cross(normal).normalize();
        const end=root.clone().addScaledVector(vector,length);
        const w=(light?.0058:.0035)*(.46+random())*Math.min(1,length*25);
        const mid=root.clone().lerp(end,.48).addScaledVector(normal,length*.098);
        const color=tone+.26*(random()-.46);
        const s=b.uv[k*2],t=b.uv[k*2+1]+v/sides;
        root.addScaledVector(normal,-.003);
        const id=put(b,root.clone().addScaledVector(breadth,w),normal,s,t,color*.79);
        put(b,root.clone().addScaledVector(breadth,-w),normal,s,t,color*.79);
        if(hairs%(light?4:6)===0)b.chase.push(id,id+1,id+(light?2:4));
        if(!light){
          put(b,mid.clone().addScaledVector(breadth,w*.61),normal,s+.044,t,color,0,.34);
          put(b,mid.clone().addScaledVector(breadth,-w*.61),normal,s+.044,t,color,0,.34);
          b.indices.push(id,id+1,id+2,id+2,id+1,id+3);
        }
        const tip=put(b,end,normal,s+length,t,color+.066,0,Math.min(1,length*4));
        b.indices.push(tip-2,tip-1,tip);
        hairs++;
      }
    }
  }
  function oval(joint,x,y,z,rx,ry,rz,tone,kind=1){
    const rows=Array.from({length:7},(_,i)=>{
      const angle=PI*i/6;
      return [x-rx*cos(angle),y,ry*sin(angle),rz*sin(angle),z];
    });
    shape(joint,rows,tone,{kind,fine:true});
  }
  function whisker(joint,points,radius,tone){
    const b=batch(joint);
    for(let j=0;j<points.length;j++){
      const p=points[j],w=radius*(1-j/points.length);
      const id=put(b,p.clone().add(V(0,w,0)),V(0,.8,.5),.1*j,0,tone,1);
      put(b,p.clone().add(V(0,-w,0)),V(0,.8,.5),.1*j,.05,tone,1);
      if(j)b.indices.push(id-2,id-1,id,id,id-1,id+1);
    }
  }
  const {body,neck,head,jaw}=rig;
  // The dark saddle is broken by silver guard hairs along the flanks.
  const saddle=(p,n)=>.18+.58*smooth(-n.y,-.7,.81)+.081*cos(6*p.x+2*p.y)+.045*sin(12*p.z);
  shape(body,[[-1.29,.07,.02,.02],[-1.19,.09,.29,.235],[-.96,.051,.438,.395],
    [-.66,.07,.415,.37],[-.37,.09,.378,.321],[-.02,.033,.441,.365],
    [.38,-.012,.558,.441],[.69,.004,.608,.451],[.91,.058,.531,.402],[1.14,.147,.23,.21],[1.18,.16,.02,.02]],
    saddle,{fur:.083});
  batch(neck).mask=7;
  shape(neck,[[-.36,.012,.018,.018],[-.17,.021,.488,.41],[.12,.078,.58,.495],
    [.36,.152,.568,.493],[.56,.246,.512,.462],[.84,.358,.376,.371],[.98,.45,.04,.03]],
    (p,n)=>.256+.574*smooth(-n.y,-.31,.68)+.069*sin(p.x*13-p.y*5)+.052*cos(19*p.z+p.x*16),
    {fur:(p,n)=>.112+.079*(1-Math.abs(n.y)),tilt:-.51,density:1.15});
  for(const {front,s,upper,knee,hock,foot} of rig.limbs){
    const haunch=front?.334:.378;
    shape(upper,[[-.76,0,.012,.013],[-.64,0,.145,.133],[-.46,-.02,.186,.147],
      [-.23,-.035,haunch*.78,.195],[-.027,-.004,haunch,.217],[.16,-.021,haunch*.91,.19],
      [.33,-.07,haunch*.58,.13],[.394,-.086,.02,.02]],
      (p,n)=>.33+.27*smooth(-p.y,-.12,.56)+.09*n.x+.084*cos(8*p.x+3*p.y),{axis:true,fur:.079});
    shape(knee,[[-.69,0,.012,.012],[-.595,0,.094,.083],[-.36,.009,.085,.076],
      [-.16,.014,.117,.103],[0,0,.141,.133],[.1,0,.018,.018]],
      (p,n)=>.57+.17*smooth(-p.y,0,.56)+.046*n.z*s,{axis:true,fur:.045});
    shape(hock,[[-.375,0,.01,.01],[-.31,.02,.091,.087],[-.19,.007,.074,.069],
      [-.034,0,.081,.074],[.069,-.011,.041,.05],[.098,0,.01,.01]],.701,{axis:true,fur:.033});
    shape(foot,[[-.114,.002,.015,.021],[-.06,.015,.086,.089],[.024,.011,.115,.119],
      [.14,-.003,.091,.127],[.206,-.034,.06,.085],[.234,-.042,.009,.012]],.73,{fur:.026});
    if(!companion)oval(foot,.038,-.085,0,.076,.025,.083,.079);
    for(let j=0;j<4;j++){
      const z=(j-1.5)*.061,x=.209-abs(z)*.5;
      oval(foot,x,-.046,z,.081,.061,.037,.68,0);
      if(!companion)oval(foot,x,-.096,z,.049,.014,.029,.081);
      if(!companion)shape(foot,[[x+.061,-.045,.019,.016,z],[x+.09,-.055,.012,.01,z],[x+.119,-.085,.001,.001,z]],.091,{kind:1,fine:true});
    }
  }
  const widths=[.143,.172,.197,.211,.206,.169,.114,.005];
  for(const [i,node] of rig.tail.entries()){
    const r=widths[i],d=widths[i+1],length=i===6?.46:.275;
    shape(node,[[-length,0,d,d*.88],[-length*.54,0,(r+d)*.5,(r+d)*.44],
      [.031,0,r,r*.89],[.131,0,r*.46,r*.46]],(p,n)=>.22+.47*smooth(-n.y,-.52,.8)-.12*(i===6),
      {fur:i===6?.091:.121,tilt:0});
  }
  // A broad cranium tapers through the stop into the nasal bridge. The
  // cheek and brow are continuous with the skull, even under raking light.
  batch(head).mask=3;
  batch(jaw).mask=4;
  const skull=[[-.505,.007,.03,.035],[-.391,.013,.313,.326],[-.23,.037,.406,.447],
    [-.07,.023,.426,.442],[.084,.003,.416,.398],[.17,-.008,.365,.35],
    [.25,-.021,.311,.287],[.317,-.065,.248,.24],[.395,-.118,.194,.215],
    [.506,-.138,.185,.203],[.617,-.165,.17,.198],[.68,-.19,.145,.18],
    [.741,-.191,.122,.151],[.787,-.183,.087,.102],[.803,-.18,.009,.012]];
  // Source pixels along the upper and lower outlines of each section.
  // Map a half circumference to each side so hairs wrap over the bridge.
  const contours=[[282,1140],[265,1140],[251,1090],[303,1040],[336,968],
    [365,939],[386,922],[442,936],[595,950],[693,976],[753,989],
    [797,984],[847,966],[873,951],[899,931]];
  function faceUV(p){
    let i=1;
    while(i<skull.length-1&&p.x>skull[i][0])i++;
    const [x1,y1,h1]=skull[i-1],[x2,y2,h2]=skull[i];
    const f=T.MathUtils.clamp((p.x-x1)/(x2-x1),0,1);
    const lerp=(a,b)=>a+f*(b-a);
    const upper=lerp(contours[i-1][0],contours[i][0]);
    const lower=lerp(contours[i-1][1],contours[i][1]);
    const height=(p.y-lerp(y1,y2))/lerp(h1,h2);
    const angle=Math.atan2(abs(p.z),p.y-lerp(y1,y2))/PI;
    const sideWeight=smooth(abs(p.z),.01,.153);
    const along=T.MathUtils.clamp((1-height)*.5,0,1);
    const v=upper+(lower-upper)*(angle+(along-angle)*sideWeight);
    return [763-887*p.x+468*Math.max(0,p.x-.68)+46*(1-sideWeight),v];
  }
  function sculpt(p){
    const x=p.x,y=p.y;
    const brow=Math.exp(-((y-.15+.24*(x-.25))**2*310+(x-.244)**2*95));
    const cheek=Math.exp(-((y+.084)**2*60+(x-.089)**2*39));
    const pad=Math.exp(-((y+.218)**2*145+(x-.636)**2*81));
    p.z+=Math.sign(p.z)*smooth(abs(p.z),.06,.18)*(.041*brow+.048*cheek+.024*pad);
    return p;
  }
  function mask(p,n){
    const cheek=smooth(abs(p.z),.09,.26)*(1-smooth(p.y,-.092,.06));
    const blaze=smooth(p.x,.33,.52)*(1-smooth(p.y,-.19,-.041));
    return .259+.56*Math.max(cheek,blaze)+.11*n.y;
  }
  shape(head,skull,mask,{sculpt,fur:p=>.005+.095*(1-smooth(p.x,-.21,.187)),density:2.55,tilt:-.57});
  shape(jaw,[[-.284,.013,.014,.032],[-.121,-.046,.196,.263],[.118,-.086,.174,.248],
    [.274,-.143,.091,.187],[.469,-.17,.07,.155],[.621,-.189,.065,.147],
    [.715,-.168,.052,.102],[.751,-.143,.012,.039]],
    (p,n)=>.78-.43*smooth(n.y,.16,.81),{fur:p=>.012+.055*(1-smooth(p.x,-.02,.22)),tilt:-.6});
  // The dark inner lip is a volume shared by both sides. When the jaw
  // opens the corners stay anchored at the back of the muzzle.
  shape(jaw,[[.19,-.117,.009,.091],[.315,-.133,.014,.126],[.491,-.153,.022,.139],
    [.634,-.175,.025,.117],[.735,-.156,.017,.056]],.011,{kind:1});
  shape(head,[[.232,-.272,.014,.134],[.33,-.282,.012,.132],[.491,-.303,.022,.134],
    [.636,-.32,.025,.114],[.717,-.30,.02,.088],[.761,-.267,.012,.06]],.013,{kind:1});
  shape(head,[[.66,-.13,.027,.062],[.706,-.126,.063,.126],[.754,-.134,.083,.158],
    [.798,-.137,.079,.145],[.826,-.125,.047,.12],[.842,-.123,.011,.047],
    [.844,-.12,.002,.004]],.077,{kind:6});
  for(const {ear,s} of rig.ears){
    Object.assign(batch(ear),{mask:5,side:s});
    shape(ear,[[-.091,-.014,.091,.087,0],[.066,-.019,.146,.177,.014*s],
      [.212,-.03,.122,.159,.031*s],[.344,-.061,.084,.104,.061*s],
      [.427,-.084,.052,.066,.073*s],[.459,-.092,.016,.021,.078*s],[.465,-.096,.004,.006,.077*s]],
      (p,n)=>.26+.22*smooth(n.x,.4,1),{axis:true,fur:p=>.017+.044*(1-smooth(p.y,.07,.31)),density:1.6});
    if(!companion)for(let j=0;j<(light?7:15);j++){
      const x=.543+random()*.154,y=-.181-.068*random(),z=(.201-.15*abs(x-.588))*s;
      const reach=.104+.118*random(),drop=.095*(random()-.6);
      whisker(head,[V(x,y,z),V(x-.076,y+drop*.29,z+reach*.39*s),
        V(x-.193,y+drop*.54,z+reach*.77*s),V(x-.199-.118*random(),y+drop-.019,z+reach*s)],
        .00095,.066+.126*random());
    }
  }
  // Conform the wet lid margins to the profile under the brow. Sampling
  // in skull space keeps the eyes flush from the front and from the side.
  for(const {s} of rig.eyes){
    const b=batch(head),across=light?16:30,high=light?10:18;
    for(let i=0;i<=across;i++){
      const u=i*2/across-1,x=.263+u*.065;
      let lo=0,hi=1;
      for(let n=0;n<15;n++){
        const t=(lo+hi)*.5;
        if(sample(skull,t)[0]<x)lo=t;else hi=t;
      }
      const [,mid,h,w]=sample(skull,hi);
      for(let j=0;j<=high;j++){
        const v=(j*2/high-1)*1.04-.25*u,y=.072+.047*v;
        const z=w*Math.sqrt(1-((y-mid)/h)**2);
        const p=sculpt(V(x,y,z*s));
        const dome=Math.max(0,1-u*u-((v+.25*u)*.96)**2);
        p.z+=s*(dome*.019+.0011);
        const [fx,fy]=faceUV(p);
        const k=put(b,p,V(.59+.23*u,.19+.32*v,s*.81).normalize(),u,v,fx/1254,2,fy/1254);
        if(i&&j){
          const a=k-high-2,c=k-high-1;
          b.indices.push(a,c,k-1,c,k,k-1);
          b.chase.push(a,c,k-1,c,k,k-1);
        }
      }
    }
  }
  for(const [joint,b] of batches){
    const g=new T.BufferGeometry();
    for(const [key,array,dim] of [['position',b.pos,3],['normal',b.norm,3],['uv',b.uv,2],['coat',b.coat,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,dim));
    g.setIndex(b.indices.concat(b.chase));
    g.userData.full=b.indices.length;
    g.userData.chase=b.chase.length;
    const mesh=new T.Mesh(g,paint);mesh.name='Winter coat';
    joint.add(mesh);skin.push(mesh);
  }
  function show(t,wind,exposed=0,chase=false){
    const {rotation,position,scale}=rig.root;
    const x=cos(rotation.y),z=-sin(rotation.y);
    const plane=rig.finish.scan.value;
    if(exposed===0||exposed===1)plane.set(0,0,1-2*exposed);
    else plane.set(x,z,position.x*x+position.z*z+scale.x*(3.3-6.6*exposed));
    for(const o of shell){
      o.visible=exposed>0;
      // The depth-only mesh and frost layer cannot discard at the scan edge.
      for(const child of o.children)child.visible=exposed===1;
    }
    for(const o of skin){
      const g=o.geometry,ranges=g.userData;
      o.visible=exposed<1&&(!chase||ranges.chase>0);
      if(chase)g.setDrawRange(ranges.full,ranges.chase);
      else g.setDrawRange(0,ranges.full);
    }
    paint.uniforms.clock.value=t;
    paint.uniforms.breeze.value=wind;
  }
  show(0,0);
  return {show,hairs,skin};
}
