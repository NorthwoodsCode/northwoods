import * as T from '../vendor/three.module.min.js';
import {vehicles,floats} from './fleet.js';
import {blocks,ground} from './region.js';
import {storefronts} from './junction.js';
import {westonLots} from './weston.js';

// Intersect the reflected ray with nearby building shells. Only the cab
// glass needs these tests. The paint uses the softer, distant reflection.
const glazing=`
  float az=atan(r.x,r.z);
  float pines=.105+.044*sin(az*13.)+.094*abs(fract(az*26.)-.5)+.037*sin(az*117.);
  vec3 woods=vec3(.015,.05,.062)*(.65+.52*day);
  reflection=mix(reflection,woods,smoothstep(-.17,-.043,r.y)*(1.-smoothstep(pines-.022,pines+.022,r.y)));
  vec3 origin=cameraPosition-inverseTransformDirection(eyeDir,viewMatrix)*length(vViewPosition);
  vec3 inv=1./(r+vec3(.00001));
  float nearest=55.;
  for(int i=0;i<8;i++){
    if(i>=buildingCount)break;
    vec3 a=(lo[i]-origin)*inv,b=(hi[i]-origin)*inv;
    vec3 entry=min(a,b),exitFace=max(a,b);
    float hit=max(entry.x,max(entry.y,entry.z));
    if(hit>0.&&hit<nearest&&hit<min(exitFace.x,min(exitFace.y,exitFace.z))){
      nearest=hit;
      vec3 q=origin+hit*r-lo[i];
      vec2 cell=vec2(entry.x>entry.z?q.z:q.x,q.y)/vec2(2.45,3.2);
      vec2 pane=abs(fract(cell)-.5);
      float window=(1.-smoothstep(.23,.31,pane.y))*(1.-smoothstep(.24,.34,pane.x));
      vec3 tint=mix(vec3(.74,.31,.07),vec3(.18,.34,.53),day);
      reflection=mix(vec3(.09,.069,.067)*(.23+.77*day),tint,window*.73);
    }
  }
`;

// Reflect the winter horizon in the viewer's direction. Reuse the sky plate
// and current sun instead of rendering six extra cameras for each vehicle.
export function autoFinish(kit,light,horizon){
  const painted=new T.MeshLambertMaterial();
  const buildings=[...blocks,...storefronts,...westonLots];
  const bounds=()=>({value:Array.from({length:8},()=>new T.Vector3())});
  const lo=bounds(),hi=bounds(),buildingCount={value:0};
  let lastX=Infinity,lastZ=Infinity;
  function update(s){
    if(Math.hypot(s.x-lastX,s.z-lastZ)<4)return;
    lastX=s.x;lastZ=s.z;
    const range=o=>Math.hypot(s.x-o.x,s.z-o.z);
    const near=buildings.filter(o=>range(o)<55).sort((a,b)=>range(a)-range(b)).slice(0,8);
    buildingCount.value=near.length;
    near.forEach(({x,z,w,d,h,y=ground(x,z)},i)=>{
      lo.value[i].set(x-w,y,z-d);hi.value[i].set(x+w,y+h,z+d);
    });
  }
  function coat(material,glass){
    material.customProgramCacheKey=()=>glass?'cab-glass':'car-paint';
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{climate:light.climate,sunRay:light.sunRay,plate:{value:horizon}});
      if(glass)Object.assign(shader.uniforms,{lo,hi,buildingCount});
      shader.fragmentShader=`
        uniform vec4 climate;
        uniform vec3 sunRay;
        uniform sampler2D plate;
        ${glass?'uniform vec3 lo[8],hi[8]; uniform int buildingCount;':''}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eyeDir=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
        float grazing=pow(1.-clamp(dot(normal,eyeDir),0.,1.),4.);
        float sky=smoothstep(-.08,.21,r.y);
        float day=climate.x;
        vec3 haze=mix(vec3(.59,.76,.94),vec3(.99,.49,.18),climate.y);
        vec3 reflection=mix(haze,vec3(.09,.32,.64),smoothstep(.08,.76,r.y));
        vec3 peaks=texture2D(plate,vec2(.5+.47*r.x,.56+.52*r.y),1.6).rgb;
        reflection=mix(vec3(.08,.11,.15),reflection,sky)*(.18+.82*day);
        reflection+=peaks*(.12+.37*day);
        ${glass?glazing:''}
        float spec=pow(max(0.,dot(r,sunRay)),132.)*day*(1.-climate.z);
        float polish=${glass?'1.':'smoothstep(.024,.36,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b))'};
        float amount=${glass?'.42+.47*grazing':'polish*(.072+.48*grazing)'};
        outgoingLight=mix(outgoingLight,reflection,amount)+polish*spec*vec3(1.17,.97,.71);
        #include <opaque_fragment>`);
    };
  }
  coat(painted,false);
  function apply(model){
    model.sled.traverse(o=>{if(o.material===kit.solid)o.material=painted;});
    // Each cab owns its tint, so passenger visibility cannot leak into the
    // other cars in the pool. Cockpit view hides this entire group.
    model.windows?.traverse(o=>{
      if(!o.material)return;
      o.material=o.material.clone();coat(o.material,true);
    });
  }
  return {apply,update};
}

// White condensation emerges at the actual side pipes on the Viper.
// Electric, unpowered and airborne vehicles have no exhaust plume.
const outlets={viper:[.975,.23,.65],sedan:[.61,.26],suv:[.69,.32],cruiser:[.61,.26],
  pickup:[.81,.36],plow:[.81,.36],utv:[.42,.29],atv:[.28,.34],sled:[.37,.28],motorbike:[.28,.32]};
export function drivingMist(group,low){
  const count=low?20:56;
  const geometry=new T.PlaneGeometry();
  const mist=new T.InstancedMesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 disc;
      varying float fade;
      void main(){
        disc=position.xy*2.;
        vec4 p=viewMatrix*instanceMatrix[3];
        p.xy+=position.xy*instanceMatrix[0].x;
        fade=instanceMatrix[1].y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 disc;
      varying float fade;
      void main(){
        float a=max(0.,1.-dot(disc,disc));
        gl_FragColor=vec4(.74,.86,.97,fade*a*a);
      }`
  }),count+14);
  mist.frustumCulled=false;group.add(mist);
  mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const m=new T.Matrix4();
  return (s,reduce)=>{
    const p=s.sled;
    mist.visible=false;mist.count=0;
    if(!p||reduce||p.flight||p.sinking||p.type==='ufo')return;
    const {tail,track,air}=vehicles[p.type],f=Math.sin(p.heading),g=Math.cos(p.heading);
    const outlet=!s.season&&outlets[p.type];
    const water=floats(p);
    const spray=p.pace>1&&!air&&(water||!s.season||s.sky.rain>.1);
    if(!spray&&!outlet)return;
    function particle(back,side,h,size,alpha){
      const x=p.x-back*f+g*side,z=p.z+back*g+f*side;
      m.makeScale(size,alpha,1);m.setPosition(x,ground(x,z)+h,z);
      mist.setMatrixAt(mist.count++,m);
    }
    if(outlet){
      const [offset,height,exhaust=tail]=outlet;
      const sideExit=p.type==='viper';
      for(let i=0;i<14;i++){
        const u=(s.time*1.36+i/14)%1;
        const side=(sideExit&&i%2?-1:1)*(offset+(sideExit?.54:.13)*u)+.076*Math.sin(i*11)*u;
        particle(exhaust+u*(.67+p.speed*.3),side,height+.35*u*u,.18+u*.69,
          .24*(1-u)/(1+p.pace*.15));
      }
    }
    if(spray){
      const plow=p.type==='plow'&&p.blade&&p.speed>0;
      const skid=p.drifting?Math.abs(p.slip):0;
      const strength=Math.min(1,p.pace/(plow?8:18)+skid*.65);
      const depth=water||plow||p.surface?.powder?1:s.season?.28:.61;
      for(let i=0;i<count;i++){
        const u=(s.time*(1.68+.48*Math.sin(i*57))+i/count)%1;
        const fine=i%3===0;
        const side=(i%2?1:-1)*((plow?1.22:track)+u*(.63+.58*Math.sin(i*33)))-u*p.slip*3;
        const back=(plow?-3.25:tail-.48)+u*p.speed*.24;
        const h=.08+4*u*(1-u)*(.66+.48*Math.cos(14*i))*depth*strength;
        particle(back,side,h,fine?.044+.055*u:.22+u*(.58+skid),strength*(1-u)*depth*(fine?1:.48));
      }
    }
    mist.visible=true;mist.instanceMatrix.needsUpdate=true;
  };
}
