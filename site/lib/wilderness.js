import * as T from '../vendor/three.module.min.js';
import {shade} from './optics.js';
import {spruce,obstacles} from './trail.js';
import {duration,gateAt,lanes} from './mechanics.js';

import {environment} from './environment.js';
import {drift,strata,underside} from './ice.js';

export async function loadTextures(){
  const loader=new T.TextureLoader();
  const maps={};
  await Promise.all(['horizon','fir','lake','alloy','machining','inclusions'].map(async key=>{
    const map=await loader.loadAsync(new URL('../assets/'+key+'.webp',import.meta.url).href);
    if(key!=='fir')map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    if(key==='machining'||key==='inclusions'){
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=4;
    }
    if(key==='lake')map.anisotropy=4;
    maps[key]=map;
  }));
  return maps;
}

const vertex=`
  varying vec3 point;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;

function edge(z){
  const river=T.MathUtils.smoothstep(-z,118,149);
  const lake=T.MathUtils.smoothstep(-z,235,273);
  return 6.95+1.3*river+lake*7;
}
function ridge(x,z){
  const d=Math.abs(x)-edge(z)-1.14*Math.sin(z*.205)-1.2*Math.sin(z*.63+x*.43)-.8*Math.cos(z*1.4);
  const noise=Math.sin(z*.36+x)+.57*Math.sin(x*1.32-z*.77)+.35*Math.cos(z*2.3-x*3.75);
  return -.5+Math.min(1,Math.max(0,(d+1.5)*.36))*(1.03+.34*noise)+Math.max(0,d)*.048;
}

function shore(route,maps,low,wind){
  let seed=576;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const terrain=new T.MeshStandardMaterial({color:0x688499,map:maps.lake,roughness:.94});
  const forest=new T.MeshBasicMaterial({map:maps.fir,alphaTest:.32,side:T.DoubleSide,color:0x364e69});
  const plane=new T.PlaneGeometry(.62,1).translate(0,.5,0);
  const m=new T.Object3D();
  // Distinct banks for the entire course. Chunking lets the frustum cull
  // sections behind the runner and avoids any seam or tree reset on a turn.
  const cluster=low?null:spruce(random,wind);
  for(let start=24;start>-duration*10-100;start-=30)for(const side of [-1,1]){
    const land=new T.PlaneGeometry(19,30,low?16:32,low?30:60).rotateX(-Math.PI*.5);
    land.translate(side*14,0,start-15);
    const {position,uv}=land.attributes;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i);
      position.setY(i,ridge(x,z));uv.setXY(i,x*.31,z*.31);
    }
    land.computeVertexNormals();
    const ground=new T.Mesh(land,terrain);route.add(ground);
    const trees=new T.InstancedMesh(plane,forest,low?30:108);
    for(let i=0;i<trees.count;i+=2){
      const x=(edge(start-15)+random()**1.5*12)*side,z=start-random()*30;
      const h=(2.75+7.3*random()**1.7)*Math.min(1,.3+Math.abs(x)*.046);
      m.position.set(x,Math.max(-.12,ridge(x,z))-.09,z);
      m.scale.set(h*(.58+random()*.52),h,1);
      m.rotation.set(0,random()*Math.PI,.08*random()-.04);
      m.updateMatrix();trees.setMatrixAt(i,m.matrix);
      m.rotation.y+=Math.PI/2;m.updateMatrix();trees.setMatrixAt(i+1,m.matrix);
    }
    trees.userData.center=ground.userData.center=start-15;
    route.add(trees);
    if(!low){
      const stand=cluster(start>-220?8:4);
      stand.userData.center=start-15;
      for(let i=0;i<stand.count;i++){
        const z=start-30*(i+random())/stand.count;
        const x=side*(edge(z)+random()*3.56);
        const height=4.6+random()*6.8;
        m.position.set(x,Math.max(-.35,ridge(x,z))-.19,z);
        m.rotation.set(0,random()*6,(random()-.5)*.129);
        m.scale.set(height*.89,height,height*.89);m.updateMatrix();stand.setMatrixAt(i,m.matrix);
      }
      route.add(stand);
    }
  }
}

function signals(route,maps){
  const metal=new T.MeshStandardMaterial({color:0x7388a0,map:maps.alloy,roughness:.42,metalness:.48});
  const lamp=new T.MeshBasicMaterial({color:0xffc165});
  const flare=new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        vec2 p=st-vec2(.5,.42);
        float d=length(p*vec2(4.8,2.2));
        float shine=exp(-d*4.)+.35*exp(-d*1.8)+.24*exp(-29.*abs(p.x)-abs(p.y)*5.);
        vec3 gold=mix(vec3(1.,.35,.037),vec3(1.,.82,.42),exp(-d*12.));
        gl_FragColor=vec4(gold,shine*smoothstep(0.,.1,st.y));
      }`
  });
  const template=new T.Group();
  for(const side of [-1,1]){
    const x=1.3*side;
    function post(y,r,top,h,material){
      const p=new T.Mesh(new T.CylinderGeometry(top,r,h,10),material);
      p.position.set(x,y,0);template.add(p);
    }
    post(.14,.215,.135,.28,metal);post(.68,.097,.069,1.26,metal);
    post(.285,.138,.135,.023,lamp);post(1.49,.056,.055,.5,lamp);
    post(1.78,.095,.077,.085,metal);
    for(const y of [1.34,1.61,1.68])post(y,.075,.075,.023,metal);
    const plume=new T.Mesh(new T.PlaneGeometry(4.1,4.2),flare);
    plume.position.set(x,1.15,.13);template.add(plume);
  }
  const gates=lanes.map((lane,i)=>{
    const gate=template.clone();
    gate.position.set(lane*3.1,0,-gateAt(i)*10);
    route.add(gate);return gate;
  });
  return (run,show)=>gates.forEach((g,i)=>{
    const z=g.position.z+run.time*10;
    g.visible=show&&z>-49&&z<4;
  });
}

export function wilderness(route,maps,renderer,scene,low,quality,sun){
  if(low)maps.lake.anisotropy=1;
  const focus={value:0},wind={value:new T.Vector2()};
  const sky=new T.Mesh(new T.SphereGeometry(123,48,24),new T.ShaderMaterial({
    uniforms:{horizon:{value:maps.horizon},focus,wind},side:T.BackSide,depthWrite:false,vertexShader:vertex,
    fragmentShader:`
      varying vec3 point;
      ${environment}
      uniform float focus; uniform vec2 wind;
      void main(){
        vec3 ray=normalize(point-cameraPosition);
        vec3 sky=mountains(ray,focus);
        float a=atan(ray.x,-ray.z)*4.;
        float curtain=.34+.066*sin(a+wind.x*.27)+.021*cos(a*3.-wind.x*.31);
        float band=ray.y-curtain;
        float ripple=.49+.24*sin(a*5.+wind.x*.41)+.21*cos(a*18.+sin(a)*16.);
        sky+=vec3(.06,.64,.48)*ripple*exp(-abs(band)*8.)*smoothstep(-.043,.09,band)*wind.y;
        gl_FragColor=vec4(sky*(1.-.067*focus),1.);
      }`
  }));
  sky.renderOrder=10;route.add(sky);
  const track=new T.Group();route.add(track);
  const snowPatch=drift(track,maps,sun,low);
  const banks=new T.Group();track.add(banks);
  shore(banks,maps,low,wind);
  const hazards=obstacles(track,maps);
  const gates=signals(track,maps);
  // Layered ground mist, with a softer edge where it crosses the banks.
  const haze=new T.ShaderMaterial({
    uniforms:{ice:{value:maps.lake},clock:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:vertex,
    fragmentShader:`
      uniform sampler2D ice;
      uniform float clock;
      varying vec3 point;
      void main(){
        vec2 p=point.xz-vec2(0.,clock*10.);
        float billow=texture2D(ice,p*.042+point.y*.18).g;
        float edge=1.-smoothstep(.06,2.5+billow*4.,point.y);
        float fade=smoothstep(4.,14.,length(point-cameraPosition));
        gl_FragColor=vec4(.45,.64,.77,fade*edge*(.067+billow*.56));
      }`
  });
  for(const side of [-1,1])for(const x of (low?[10.5]:[7.8,12.5,18.9])){
    const bank=new T.Mesh(new T.PlaneGeometry(120,6),haze);
    bank.rotation.y=Math.PI/2;bank.position.set(side*x,2.9,-35);route.add(bank);
  }
  const reflection=new T.WebGLRenderTarget(1,1);
  const mirror=new T.PerspectiveCamera(),toward=new T.Vector3();
  const uniforms={
    ...sun,inclusions:{value:maps.inclusions},ignition:{value:0},split:{value:new T.Vector2(0,0)},lake:{value:maps.lake},mirror:{value:reflection.texture},resolution:{value:new T.Vector2()},
    distanceRun:{value:0},signal:{value:new T.Vector2()},nextSignal:{value:new T.Vector2()}
  };
  const ice=new T.Mesh(new T.PlaneGeometry(160,160).rotateX(-Math.PI*.5),new T.ShaderMaterial({
    uniforms,vertexShader:vertex,
    fragmentShader:`
      ${shade}
      ${strata}
      uniform sampler2D lake,mirror;
      uniform vec2 split;
      uniform vec2 resolution,signal,nextSignal;
      uniform float distanceRun;
      varying vec3 point;
      float beam(vec2 delta,vec3 sight){
        float crossTrack=abs(delta.x*sight.z-delta.y*sight.x);
        float along=dot(delta,-sight.xz);
        float shine=exp(-abs(along)*.37-abs(crossTrack)*4.);
        return shine*(.24+.76*smoothstep(-1.,.34,along));
      }
      float spill(vec2 gate,vec3 sight){
        vec2 d=point.xz-gate;
        return beam(d-vec2(1.3,0.),sight)+beam(d+vec2(1.3,0.),sight);
      }
      void main(){
        vec3 view=normalize(cameraPosition-point);
        vec2 p=point.xz-vec2(0.,distanceRun);
        float rim=.23*sin((point.x+8.5)*2.16)+.22*cos((point.x+8.5)*3.12);
        float seam=point.z-split.x-rim;
        if(split.y>0.&&abs(point.x)<8.48&&seam<0.&&seam>-split.y)discard;
        vec2 uv=p*.116;
        vec3 slab=texture2D(lake,uv+vec2(.031,.24)).rgb;
        vec3 powder=texture2D(lake,mat2(.3,.95,-.95,.3)*uv*.53).rgb;
        float frost=smoothstep(.17,.46,slab.g+.5*(powder.g-.165));
        vec2 st=gl_FragCoord.xy/resolution;
        st.x=1.-st.x;
        vec2 scratches=vec2(slab.g-.175,powder.g-.17)*.71;
        st+=scratches*vec2(.052,.23);
        vec2 smear=vec2(.001,.003+.023*frost);
        vec3 reflected=texture2D(mirror,st).rgb*.46;
        reflected+=.27*(texture2D(mirror,st+smear).rgb+texture2D(mirror,st-smear).rgb);
        float fresnel=.27+.48*pow(1.-view.y,3.);
        vec3 deep=slab*vec3(.58,.88,1.07)+vec3(.0,.012,.036);
        deep*=.84+(powder.g-.1)*2.;
        vec3 surface=mix(deep,reflected*vec3(.86,.95,1.),fresnel*(1.-.7*frost));
        surface+=vec3(.44,.62,.75)*frost*.55;
        surface+=strata(p,view,scratches,frost);
        vec3 fine=normalize(vec3(.28*scratches.x,1.,.31*scratches.y));
        vec3 ray=reflect(-view,fine);
        float key=pow(max(0.,dot(ray,normalize(vec3(.77,.22,.58)))),67.);
        surface+=vec3(.54,.77,1.)*key*(.24+slab.r+.4*frost);
        float amber=spill(signal,view)+spill(nextSignal,view);
        surface+=vec3(1.,.42,.078)*amber*clamp(.21+scratches.x*3.,.1,.6);
        float mist=smoothstep(18.,82.,length(cameraPosition-point));
        surface=mix(surface,vec3(.088,.191,.275),mist*.8);
        surface+=vec3(.051,.097,.133)*smoothstep(4.,20.,length(cameraPosition-point));
        float front=smoothstep(0.,17.,distanceRun-${(duration*10-27).toFixed(1)});
        float fissure=abs(seam+max(.0,split.y)*.5+.23*sin(point.x*13.+powder.g*6.));
        float reach=clamp(front*12.-abs(point.x),0.,1.);
        surface+=vec3(.29,.69,1.)*reach*exp(-fissure*18.);
        float edgeDistance=min(abs(seam),abs(seam+split.y));
        float breaking=texture2D(inclusions,p*vec2(.153,.44)).r*front;
        surface+=vec3(.42,.84,1.)*exp(-edgeDistance*1.61)*(breaking+front*.19);
        if(texel>0.)surface*=sunlight(point);
        gl_FragColor=vec4(surface,1.);
      }`
  }));
  ice.position.z=-44;route.add(ice);
  const ceiling=underside(route,uniforms);
  const draw=(camera,run,opening)=>{
    const show=opening===null;
    focus.value=show?0:4.8*(1.-T.MathUtils.smoothstep(opening,1.6,5.4));
    const travel=run.time*10;
    snowPatch(travel);
    uniforms.ignition.value=show?0:T.MathUtils.smoothstep(opening,.13,.61);
    haze.uniforms.clock.value=run.time;
    wind.value.set(run.time+run.wind*7,.37+.39*run.wind+.32*Math.sin(run.time*.23));
    hazards(travel);
    const t=run.time-duration+1.45;
    uniforms.split.value.set((t-1)*10,Math.max(0,Math.min(t*4.5,6.1)));
    track.position.z=travel;uniforms.distanceRun.value=travel;
    gates(run,show);
    for(const [i,u] of [[run.visited,uniforms.signal],[run.visited+1,uniforms.nextSignal]]){
      if(show&&i<lanes.length)u.value.set(lanes[i]*3.1,travel-gateAt(i)*10);
      else u.value.set(1000,1000);
    }
    // Reflect the camera through Y=0. Inverting its up vector also reverses
    // the horizontal axis, undone when sampling the target on the lake.
    renderer.getDrawingBufferSize(uniforms.resolution.value);
    const below=camera.position.y<0;
    const {x,y}=uniforms.resolution.value,scale=below?.94:quality.reflection;
    reflection.setSize(Math.ceil(x*scale),Math.ceil(y*scale));
    mirror.copy(camera);mirror.position.y*=-1;
    camera.getWorldDirection(toward);toward.y*=-1;
    mirror.up.set(0,-1,0);mirror.lookAt(toward.add(mirror.position));
    for(const part of banks.children)part.visible=Math.abs(part.userData.center+travel)<(low?55:86);
    ice.visible=ceiling.visible=false;
    if(below){
      renderer.setRenderTarget(reflection);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);ceiling.visible=true;
      return;
    }
    // In software WebGL the clear ice becomes a frosted sky reflection.
    // Keep the two lamps but avoid drawing the entire rig and forest twice.
    if(low)for(const obj of scene.children)if(obj.isGroup&&obj!==route){
      obj.userData.visibleBeforeReflection=obj.visible;obj.visible=false;
    }
    banks.visible=!low;
    renderer.setRenderTarget(reflection);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(null);ice.visible=true;banks.visible=true;
    if(low)for(const obj of scene.children)if(obj.isGroup&&obj!==route)obj.visible=obj.userData.visibleBeforeReflection;
  };
  draw.dispose=()=>reflection.dispose();
  return draw;
}
