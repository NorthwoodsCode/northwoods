import * as T from '../vendor/three.module.min.js';
import {shade} from './optics.js';
import {obstacles} from './trail.js';
import {forestLife} from './wildlife.js';
import {shore} from './banks.js';
import {moonlight} from './moonlight.js';
import {duration,gateAt,lanes} from './mechanics.js';

import {environment} from './environment.js';
import {drift,strata,underside,reflectCamera} from './ice.js';

// Keep both renderers usable if a WebP is blocked or never finishes.
// The loader can still replace the temporary image when a late file arrives.
function substitute(key){
  const image=document.createElement('canvas');
  image.width=64;image.height=key==='fir'?112:64;
  const c=image.getContext('2d');
  if(key==='fir'){
    for(let i=0;i<4;i++){
      const w=12+i*6,y=2+i*19;
      c.fillStyle='#183946';c.beginPath();c.moveTo(32,y);
      c.lineTo(32+w,y+49);c.lineTo(32-w,y+49);c.fill();
    }
  }else{
    const colors={horizon:'#446884',lake:'#5389ac',graniteNormal:'#8080ff',bark:'#503329',
      needles:'#254338',needleMask:'#111',mask:'#aaa',inclusions:'#303030'};
    c.fillStyle=colors[key]??'#888';c.fillRect(0,0,64,64);
  }
  return image;
}

export async function loadTextures(gl=true,light=false){
  const loader=new T.TextureLoader();
  const maps={};
  const names=['horizon','fir','lake','alloy','machining','inclusions'];
  if(gl)names.push('granite','graniteNormal','bark','mask');
  if(gl&&!light)names.push('needles','needleMask');
  await Promise.all(names.map(key=>new Promise(resolve=>{
    const timer=setTimeout(replace,12000);
    function ready(){clearTimeout(timer);resolve();}
    function replace(){
      if(!map.image){
        map.image=substitute(key);map.needsUpdate=true;
        console.warn('Using a temporary texture for '+key);
      }
      ready();
    }
    const map=loader.load(new URL('../assets/'+key+'.webp',import.meta.url).href,ready,undefined,replace);
    if(key!=='fir')map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    if(key==='machining'||key==='inclusions'){
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=4;
    }
    if(key==='lake'||key==='mask')map.anisotropy=4;
    if(key==='needles'||key==='needleMask')map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
    maps[key]=map;
  })));
  return maps;
}

const vertex=`
  varying vec3 point;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;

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
  // All sixteen gates share three batches. One draw per material per
  // visible gate, including the reflection pass.
  for(const material of [metal,lamp,flare]){
    const pieces=template.children.filter(o=>o.material===material);
    const attrs={position:[],normal:[],uv:[]};
    for(const o of pieces){
      const g=o.geometry.toNonIndexed().translate(...o.position.toArray());
      for(const key of Object.keys(attrs))attrs[key].push(...g.attributes[key].array);
      template.remove(o);
    }
    const geometry=new T.BufferGeometry();
    for(const [key,values] of Object.entries(attrs))
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3));
    template.add(new T.Mesh(geometry,material));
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

export function winterSky(maps,low,lighting,focus={value:0},skyField=environment){
  const wind=lighting.uniforms.weather;
  const sky=new T.Mesh(new T.SphereGeometry(123,low?24:48,low?12:24),new T.ShaderMaterial({
    uniforms:{horizon:{value:maps.horizon},focus,wind,...lighting.uniforms},side:T.BackSide,depthWrite:false,vertexShader:vertex,
    fragmentShader:`
      varying vec3 point;
      ${skyField}
      ${moonlight}
      uniform sampler2D clouds;
      uniform float focus; uniform vec2 wind;
      void main(){
        vec3 ray=normalize(point-cameraPosition);
        vec3 sky=mountains(ray,focus);
        #ifdef WAUSAU_SKY
        sky=winterClouds(ray,sky,clouds,wind.x);
        #else
        float a=atan(ray.x,-ray.z)*4.;
        float curtain=.34+.066*sin(a+wind.x*.27)+.021*cos(a*3.-wind.x*.31);
        float band=ray.y-curtain;
        float ripple=.49+.24*sin(a*5.+wind.x*.41)+.21*cos(a*18.+sin(a)*16.);
        sky+=vec3(.06,.64,.48)*ripple*exp(-abs(band)*8.)*smoothstep(-.043,.09,band)*wind.y;
        // A high cloud deck crosses the moon and partly veils the peaks.
        vec2 cloudUV=ray.xz/(.21+max(0.,ray.y))*.23+vec2(-.003,.001)*wind.x;
        float cover=texture2D(clouds,cloudUV).r*.72+texture2D(clouds,cloudUV*2.8).r*.28;
        float veil=smoothstep(.44,.71,cover)*smoothstep(.015,.15,ray.y);
        float angle=length(ray-moonRay);
        float phase=exp(-5.*angle)+.86*exp(-22.*angle);
        sky=mix(sky,vec3(.12,.217,.32)+vec3(.174,.241,.29)*phase,veil*.62);
        sky+=vec3(.62,.81,1.)*(phase*.41+1.-smoothstep(.023,.028+focus*.005,angle))*(1.-veil*.68);
        #endif
        gl_FragColor=vec4(sky*(1.-.067*focus),1.);
      }`
  }));
  sky.renderOrder=10;
  return sky;
}

export function wilderness(route,maps,renderer,scene,low,quality,sun,lighting){
  if(low)maps.lake.anisotropy=1;
  const focus={value:0},wind=lighting.uniforms.weather;
  route.add(winterSky(maps,low,lighting,focus));
  const track=new T.Group();route.add(track);
  const snowPatch=drift(track,maps,sun,low);
  const banks=new T.Group();track.add(banks);
  const chunks=shore(banks,maps,low,lighting);
  const life=forestLife(track,chunks,lighting.uniforms,low);
  const hazards=obstacles(track,maps,lighting.uniforms);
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
  for(const side of [-1,1])for(const x of (low?[9.2]:[8.3,14.7])){
    const bank=new T.Mesh(new T.PlaneGeometry(120,6),haze);
    bank.rotation.y=Math.PI/2;bank.position.set(side*x,2.9,-35);route.add(bank);
  }
  const reflection=new T.WebGLRenderTarget(1,1);
  const mirror=new T.PerspectiveCamera(),toward=new T.Vector3();
  const uniforms={
    ...sun,inclusions:{value:maps.inclusions},ignition:{value:0},split:{value:new T.Vector2(0,0)},lake:{value:maps.lake},mirror:{value:reflection.texture},resolution:{value:new T.Vector2()},
    distanceRun:{value:0},signal:{value:new T.Vector2()},nextSignal:{value:new T.Vector2()},
    flash:{value:new T.Vector3()}
  };
  const ice=new T.Mesh(new T.PlaneGeometry(160,160).rotateX(-Math.PI*.5),new T.ShaderMaterial({
    defines:low?{FROSTED:1}:{},uniforms,vertexShader:vertex,
    fragmentShader:`
      ${shade}
      ${strata}
      ${moonlight}
      uniform sampler2D lake,mirror;
      uniform vec2 split;
      uniform vec2 resolution,signal,nextSignal;
      uniform vec3 flash;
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
        #ifdef FROSTED
          vec3 veins=texture2D(inclusions,p*.228).rgb;
          surface+=vec3(.41,.78,.94)*dot(veins,vec3(.79,.42,.44))*(1.-frost*.63);
        #else
          surface+=strata(p,view,scratches,frost);
        #endif
        vec3 fine=normalize(vec3(.28*scratches.x,1.,.31*scratches.y));
        vec3 ray=reflect(-view,fine);
        float key=pow(max(0.,dot(ray,normalize(vec3(.77,.22,.58)))),67.);
        surface+=vec3(.54,.77,1.)*key*(.24+slab.r+.4*frost);
        float amber=spill(signal,view)+spill(nextSignal,view);
        surface+=vec3(1.,.42,.078)*amber*clamp(.21+scratches.x*3.,.1,.6);
        if(flash.z>0.){
          vec2 d=point.xz-flash.xy;
          float spark=beam(d,view)+exp(-dot(d,d)*.63);
          surface+=vec3(1.,.34,.046)*flash.z*spark*(.35+slab.g);
        }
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
        float shaft=clearing(point);
        surface*=.74+.31*shaft;
        surface+=vec3(.064,.117,.164)*shaft*pow(max(dot(ray,moonRay),0.),15.);
        surface+=vec3(.0,.041,.038)*northernLight(point);
        gl_FragColor=vec4(surface,1.);
      }`
  }));
  ice.position.z=-44;route.add(ice);
  const ceiling=underside(route,uniforms);
  const draw=(camera,run,opening,clock,reduce,wolf)=>{
    const show=opening===null;
    focus.value=show?0:4.8*(1.-T.MathUtils.smoothstep(opening,1.6,5.4));
    const travel=run.time*10;
    const shot=run.shots.at(-1);
    const strength=shot&&show?Math.max(0,1-Math.abs(run.time-shot.hitAt)/.48):0;
    if(strength)uniforms.flash.value.set(shot.endX,travel-shot.distance,strength*(reduce?.28:1));
    else uniforms.flash.value.z=0;
    snowPatch(travel,wolf);
    uniforms.ignition.value=show?0:T.MathUtils.smoothstep(opening,.13,.61);
    haze.uniforms.clock.value=run.time;
    haze.visible=quality.tier<3;
    wind.value.set(clock,reduce?0:.43+.39*run.wind+.26*Math.sin(clock*.61));
    lighting.uniforms.course.value=travel;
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
    life(run.time,uniforms.resolution.value.y,reduce);
    const below=camera.position.y<0;
    const {x,y}=uniforms.resolution.value,scale=below?.94:quality.reflection;
    reflection.setSize(Math.ceil(x*scale),Math.ceil(y*scale));
    reflectCamera(mirror,camera,toward);
    for(const {group,center,select} of chunks){
      const d=center+travel;
      group.visible=d>-(low?58:94)&&d<(camera.position.z<0?89:42);
      if(group.visible)select(quality.tier>=2&&Math.abs(d)<(quality.tier===2?28:58));
    }
    ice.visible=ceiling.visible=false;
    if(below){
      renderer.setRenderTarget(reflection);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);ceiling.visible=true;
      return;
    }
    // In software WebGL the clear ice becomes a frosted sky reflection.
    // Keep the two lamps but avoid drawing the entire rig and forest twice.
    const frosted=quality.light;
    if(frosted)for(const obj of scene.children)if(obj.isGroup&&obj!==route){
      obj.userData.visibleBeforeReflection=obj.visible;obj.visible=false;
    }
    banks.visible=!frosted;
    // For frosted ice the lake shader already adds both gate lights.
    track.visible=!frosted;
    renderer.setRenderTarget(reflection);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(null);ice.visible=true;banks.visible=track.visible=true;
    if(frosted)for(const obj of scene.children)if(obj.isGroup&&obj!==route)obj.visible=obj.userData.visibleBeforeReflection;
  };
  draw.dispose=()=>reflection.dispose();
  return draw;
}
