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
function material(rig,sun,white){
  return new T.ShaderMaterial({
    uniforms:{...sun,scan:rig.finish.scan,grain:rig.finish.grain,snow:rig.finish.snow,awake:rig.power,
      white:{value:white?1:0},clock:{value:0},breeze:{value:0}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 coat;
      varying vec3 N,P,C;
      varying vec2 st;
      uniform float clock,breeze;
      void main(){
        vec3 p=position;
        float gust=sin(clock*6.+p.y*5.+p.z*4.)+sin(clock*9.+p.x*8.);
        p.z+=.006*gust*breeze*coat.z;
        P=(modelMatrix*vec4(p,1.)).xyz;
        N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        C=coat;st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      ${shade}
      ${moonlight}
      varying vec3 N,P,C;
      varying vec2 st;
      uniform sampler2D grain;
      uniform float snow,awake,white;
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
        if(kind<.5){
          // The streaks are elongated along the groom. Stable surface
          // coordinates keep the markings attached through a stride.
          vec2 q=st;
          float clump=texture2D(grain,q*vec2(.038,.16)).g;
          q.y+=.015*clump+.035*sin(q.x*4.+q.y*12.);
          float streak=texture2D(grain,q*vec2(.13,1.31)).r;
          float detail=texture2D(grain,q*vec2(.32,3.1)).b;
          float dust=texture2D(grain,q*.89).r;
          float level=clamp(t+.24*(streak-.5)+.14*(detail-.5)+.20*(clump-.5),0.,1.);
          level=mix(level,.56+.44*level,white);
          vec3 fur=mix(vec3(.034,.046,.061),vec3(.49,.442,.377),smoothstep(.02,.66,level));
          fur=mix(fur,vec3(.96,.934,.87),smoothstep(.52,.97,level));
          fur*=.91+.26*C.z;
          col=fur*(vec3(.39,.51,.66)*(.62+.48*sky)+vec3(.57,.67,.79)*max(0.,key)*sun);
          col+=vec3(.55,.76,1.)*(.055+.245*sky)*rim*(.52+.78*detail)*sun;
          col+=vec3(.72,.85,.99)*snow*smoothstep(.35,.9,n.y)*smoothstep(.5,.96,dust)*.64;
          col+=vec3(.005,.049,.042)*northernLight(P)*sky;
        }else if(kind<1.5){
          float grainy=texture2D(grain,st*vec2(6.,1.9)).r;
          col=vec3(.73,.81,.91)*(t*(.51+.62*sky)+smoothstep(.008,.05,t)*(.24*spec+.14*rim+.068*sky)*(.13+grainy));
        }else{
          vec2 p=st;
          float r=length(p),angle=atan(p.y,p.x);
          float fleck=texture2D(grain,vec2(angle*.26,r*.043)).r;
          float dilation=.5-.158*smoothstep(.18,.56,awake)+.059*smoothstep(.58,1.28,awake);
          float iris=smoothstep(dilation-.019,dilation+.014,r)*(1.-smoothstep(.59,.82,r));
          float rays=sin(angle*69.+sin(43.*angle)+1.6*r)*.062+.096*cos(29.*angle-r*4.);
          vec3 amber=mix(vec3(.48,.177,.023),vec3(1.04,.72,.211),fleck+rays);
          float open=smoothstep(.1,.42,awake);
          col=vec3(.014,.019,.026)+amber*iris*open*(.35+.91*smoothstep(-.6,.44,-p.y));
          col+=vec3(.26,.36,.46)*smoothstep(.07,.75,p.y)*open*(1.-smoothstep(.6,.9,r));
          col+=vec3(1.9,2.4,2.6)*exp(-distance(p,vec2(-.29,.21))*26.)*open;
          col+=vec3(.72,.89,.96)*exp(-distance(p,vec2(-.48,.18))*37.)*open;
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

export function winterWolf(rig,sun,light=false,white=false,companion=false){
  const shell=[],skin=[],paint=material(rig,sun,white),random=seedStream(62291);
  rig.root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.lamp)shell.push(o);});
  const batches=new Map();
  let hairs=0;
  function batch(joint){
    if(!batches.has(joint))batches.set(joint,{pos:[],norm:[],uv:[],coat:[],indices:[]});
    return batches.get(joint);
  }
  function put(b,p,n,u,v,tone,kind=0,tip=0){
    b.pos.push(p.x,p.y,p.z);b.norm.push(n.x,n.y,n.z);
    b.uv.push(u,v);b.coat.push(tone,kind,tip);
    return b.pos.length/3-1;
  }
  function shape(joint,rows,shade,{axis=false,fur=0,kind=0,density=1,tilt=0}={}){
    const b=batch(joint),rings=(rows.length-1)*(light?2:4);
    const sides=light?12:kind?20:28;
    const samples=Array.from({length:rings+1},(_,i)=>sample(rows,i/rings));
    function point(k,a){
      const [x,y,h,w,z=0]=samples[k];
      const p=V(x,y+Math.max(.001,h)*cos(a),z+Math.max(.001,w)*sin(a));
      if(axis)p.set(p.y,p.x,p.z);
      return p;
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
        const w=(light?.008:.0035)*(.46+random())*Math.min(1,length*25);
        const mid=root.clone().lerp(end,.48).addScaledVector(normal,length*.098);
        const color=tone+.26*(random()-.46);
        const s=b.uv[k*2],t=b.uv[k*2+1]+v/sides;
        root.addScaledVector(normal,-.003);
        const id=put(b,root.clone().addScaledVector(breadth,w),normal,s,t,color*.79);
        put(b,root.clone().addScaledVector(breadth,-w),normal,s,t,color*.79);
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
    shape(joint,rows,tone,{kind});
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
  shape(neck,[[-.36,.012,.018,.018],[-.17,.021,.488,.41],[.12,.078,.58,.495],
    [.36,.172,.54,.48],[.56,.28,.464,.405],[.84,.397,.349,.322],[.98,.45,.04,.03]],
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
      if(!companion)shape(foot,[[x+.061,-.045,.019,.016,z],[x+.09,-.055,.012,.01,z],[x+.119,-.085,.001,.001,z]],.091,{kind:1});
    }
  }
  const widths=[.143,.172,.197,.211,.206,.169,.114,.005];
  for(const [i,node] of rig.tail.entries()){
    const r=widths[i],d=widths[i+1],length=i===6?.46:.275;
    shape(node,[[-length,0,d,d*.88],[-length*.54,0,(r+d)*.5,(r+d)*.44],
      [.031,0,r,r*.89],[.131,0,r*.46,r*.46]],(p,n)=>.22+.47*smooth(-n.y,-.52,.8)-.12*(i===6),
      {fur:i===6?.091:.121,tilt:0});
  }
// A wide zygomatic arch falls away behind the eye. The narrow bridge
  // flares into the whisker pads. Cream markings sweep up under each eye.
  function mask(p,n){
    const cheek=smooth(abs(p.z),.09,.26)*(1-smooth(p.y,-.042,.052));
    const blaze=smooth(p.x,.29,.52)*(1-smooth(p.y,-.107,-.001));
    const brow=Math.exp(-((p.y-.167)**2*290+(p.x-.21)**2*68));
    return .27+.56*Math.max(cheek,blaze)+.27*brow+.09*n.y+.073*sin(p.y*26+p.x*9);
  }
  shape(head,[[-.448,.02,.018,.018],[-.34,.04,.269,.266],[-.16,.052,.373,.365],
    [.036,.043,.351,.374],[.164,.039,.295,.324],[.247,.021,.252,.274],
    [.342,-.019,.192,.232],[.462,-.051,.161,.204],[.592,-.066,.146,.184],
    [.714,-.103,.117,.167],[.78,-.099,.08,.122],[.809,-.105,.016,.012]],mask,
    {fur:p=>.009+.072*(1-smooth(p.x,-.15,.23)),density:3.2,tilt:-.42});
  shape(jaw,[[-.208,.002,.019,.01],[-.072,-.011,.118,.201],[.206,-.073,.117,.194],
    [.484,-.067,.094,.146],[.682,-.066,.07,.137],[.77,-.05,.026,.082],[.78,-.047,.01,.012]],
    (p,n)=>.76-.37*smooth(n.y,.16,.8),{fur:.035});
  shape(head,[[.672,-.061,.019,.014],[.726,-.061,.086,.148],[.793,-.068,.1,.154],
    [.836,-.053,.082,.133],[.846,-.048,.038,.087],[.849,-.047,.001,.001]],.078,{kind:1});
  oval(jaw,.453,-.004,0,.283,.039,.131,.067);
  for(const {ear,s} of rig.ears){
    shape(ear,[[-.087,-.01,.064,.073,0],[.038,-.014,.103,.151,0],[.211,-.044,.092,.132,.049*s],
      [.382,-.087,.058,.064,.077*s],[.474,-.081,.009,.008,.086*s]],
      (p,n)=>.18+.41*smooth(n.x,.4,1),{axis:true,fur:.044});
    shape(ear,[[.055,.077,.001,.008,.012*s],[.113,.073,.019,.092,.026*s],
      [.211,.035,.018,.071,.059*s],[.404,-.043,.004,.006,.08*s]],.109,{axis:true,kind:1});
    shape(head,[[-.41,-.069,.026,.021,.345*s],[-.236,-.006,.217,.151,.302*s],
      [-.013,.003,.218,.122,.303*s],[.134,-.033,.151,.096,.291*s],[.214,-.048,.087,.076,.246*s],
      [.32,-.074,.02,.015,.201*s]],(p,n)=>.285+.574*smooth(-p.y,-.06,.056),
      {fur:p=>.021+.097*(1-smooth(p.x,-.3,.187)),density:2.3,tilt:-.56});
    shape(head,[[.012,.154,.027,.015,s*.288],[.12,.162,.067,.056,s*.293],
      [.215,.148,.057,.043,s*.277],[.305,.116,.038,.038,s*.233],[.394,.07,.008,.009,s*.161]],
      (p,n)=>.29+.33*smooth(n.y,-.2,.72),{fur:.033,density:2.1});
    oval(head,.818,-.045,.118*s,.029,.019,.026,.003);
    oval(head,.607,-.137,.12*s,.124,.064,.063,.762,0);
    whisker(head,[V(.192,-.144,.188*s),V(.25,-.174,.211*s),V(.347,-.192,.195*s),
      V(.467,-.206,.174*s),V(.596,-.204,.162*s),V(.679,-.194,.148*s),
      V(.729,-.177,.137*s),V(.784,-.146,.092*s)],.015,.027);
    if(!companion)shape(head,[[-.271,.624,.002,.002,.101*s],[-.23,.612,.014,.01,.112*s],
      [-.188,.606,.019,.017,.12*s]],.8,{axis:true,kind:1});
    if(!companion)for(let j=0;j<(light?6:15);j++){
      const x=.556+random()*.15,y=-.109-.066*random(),z=.178*s;
      whisker(head,[V(x,y,z),V(x-.062,y-.014,z+.113*s),
        V(x-.228*random()-.09,y-.064*random(),z+(.136+.124*random())*s)],.0012,.39+.28*random());
    }
  }
  for(const {iris,s} of rig.eyes){
    const socket=iris.parent;
    oval(socket,0,0,.025*s,.123,.096,.052,.021);
    const b=batch(socket),count=light?18:36;
    // Domed cornea within an almond-shaped opening.
    for(let i=0;i<=8;i++)for(let j=0;j<=count;j++){
      const r=i/8,a=j*tau/count,x=r*cos(a),y=r*sin(a);
      const p=V(x*.105,(y*(.073-.028*abs(x))-.024*x),s*(.074+.024*(1-r*r)));
      const n=V(x*.46,y*.58,s).normalize();
      const k=put(b,p,n,x*1.66,y*.95,0,2);
      if(i&&j)b.indices.push(k-count-2,k-count-1,k,k-count-2,k,k-1);
    }
    for(const sign of [-1,1]){
      const edge=[];
      for(let i=0;i<=16;i++){
        const x=i/8-1;
        edge.push(V(.106*x,-.024*x+sign*(.074-.03*abs(x))*Math.sqrt(1-x*x),.077*s));
      }
      whisker(socket,edge,.014,.028);
    }
  }
  for(const [joint,b] of batches){
    const g=new T.BufferGeometry();
    for(const [key,array,dim] of [['position',b.pos,3],['normal',b.norm,3],['uv',b.uv,2],['coat',b.coat,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,dim));
    g.setIndex(b.indices);
    const mesh=new T.Mesh(g,paint);mesh.name='Winter coat';
    joint.add(mesh);skin.push(mesh);
  }
  function show(t,wind,exposed=0){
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
    for(const o of skin)o.visible=exposed<1;
    paint.uniforms.clock.value=t;
    paint.uniforms.breeze.value=wind;
  }
  show(0,0);
  return {show,hairs,skin};
}
