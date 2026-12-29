import {vehicles} from './fleet.js';
import {insideHall} from './wittenberg.js';
import {harness} from './highway-art.js';
import {roamCamera,roamPose,valley} from './valley.js';
import {framedSubject} from './woodland.js';
import {winterWolf} from './pelt.js';
import * as T from '../vendor/three.module.min.js';
import {loadModel} from './model.js';
import {graphics} from './quality.js';
import {optics} from './optics.js';
import {createWolf} from './wolf.js';
import {loadTextures} from './wilderness.js';
import {createSoftwareView} from './software.js';

class ShaderError extends Error {}
function hardware(canvas,scene,gl,wolf,offline,maps,software,quality,opening) {
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  // Programs link lazily, often on the first frame after entering Explore.
  // Three normally logs a failed link and continues with an unusable shader.
  renderer.debug.onShaderError=(context,program)=>{
    throw new ShaderError(context.getProgramInfoLog(program)||'Could not link a game shader');
  };
  const lens=optics(renderer,scene,quality);
  wolf.finish.horizon.value=maps.horizon;
  wolf.finish.metal.value=maps.alloy;
  wolf.finish.machining.value=maps.machining;
  Object.assign(wolf.finish,lens.sun);
  const pelt=winterWolf(wolf,lens.sun,software,false,false,maps.mask);
  const belt=harness(wolf);
  const film=opening?.createFilm(scene,maps,renderer,lens,quality,wolf,pelt);
  let screenW,screenH,budget,area,lastTravel=-1;
  function resizeBuffer(moving,explore=false){
    const pixels=quality.budget(moving,explore);
    if(pixels===budget)return;
    const ratio=Math.min(Math.max(devicePixelRatio,offline||software?1:1.45),1.6,Math.sqrt(pixels/(screenW*screenH)));
    // Three floors the buffer size but rounds the viewport. Fractional
    // scales can otherwise draw a pixel outside the buffer in Firefox.
    renderer.setDrawingBufferSize(screenW,screenH,ratio);
    renderer.setViewport(0,0,canvas.width/ratio,canvas.height/ratio);
    budget=pixels;
  }
  return {
    resize(w,h){screenW=w;screenH=h;budget=0;},
    dispose(){
      lens.dispose();film?.dispose();area?.dispose();
      scene.traverse(o=>{
        o.skeleton?.dispose();o.geometry?.dispose();
        if(Array.isArray(o.material))for(const material of o.material)material.dispose();
        else o.material?.dispose();
      });
      for(const tex of Object.values(maps))tex.dispose();
      renderer.dispose();renderer.forceContextLoss();
    },
    effects(air,t){film.effects(air,t);},
    film(camera,run,t,poseOnly){
      resizeBuffer(false);
      film.draw(camera,run,t,poseOnly);
    },
    explore(camera,s,reduce,photo){
      // Keep a steady drawing buffer through brief stops and reversals.
      if(s.time<lastTravel)lastTravel=-1;
      if(s.pace>.1||s.lift)lastTravel=s.time;
      const moving=!photo&&s.time-lastTravel<.35;
      resizeBuffer(moving,true);
      area??=valley(scene,s,maps,software,lens,quality,renderer);
      area.group.visible=true;belt.visible=s.medallion===2;
      wolf.root.visible=!vehicles[s.sled?.type]?.cab&&(photo?!s.lens:!s.sled?.firstPerson||!!s.sled.flight||s.sled.rear);
      const {day,gold,storm,mist=0}=s.sky;
      scene.fog.density=insideHall(s)?.002:.023-.009*day+.014*Math.max(storm,mist);
      scene.fog.color.setRGB(.015+.34*day+.19*gold,.044+.42*day+.04*gold,.086+.51*day);
      wolf.finish.signal.value.set(1000,1000);
      wolf.finish.damage.value=0;
      wolf.finish.snow.value=s.season?0:s.coatSnow;
      pelt.show(s.time,reduce||s.room?0:.58+s.sky.storm,0,moving&&!s.aim&&quality.tier<3,s.wet,true);
      const marker=area.draw(camera,s,reduce,wolf,photo);
      const {x,y,z}=wolf.root.position;
      lens.shadow(area.group,x,y,z,s.minutes);
      area.reflect(camera,s);
      lens.draw(camera,s.vision&&!photo?(s.time*11)%38:0,s.vision&&!photo);
      return marker;
    }
  };
}

export async function createWorld(host,{offline=false,mode="Auto"}={}) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.023,150);
  const opening=offline?await import('./opening.js'):null;
  const canvas=document.createElement('canvas');
  host.replaceChildren(canvas);
  canvas.style.position='absolute';
  host.style.background='radial-gradient(ellipse at 48% 44%,#284257,#071321 70%)';
  scene.fog=new T.FogExp2(0x48657d,.042);
  const skyLight=new T.HemisphereLight(0xeaf9ff,0x5d82ab,2),sources=[];
  scene.add(skyLight);
  for(const [color,strength,x,y,z] of [[0xa0dcff,3,-3,6,-4],[0xfdd9bf,2,4,4,3],[0x71c9ff,2,0,2,4]]){
    const sun=new T.DirectionalLight(color,strength);sun.position.set(x,y,z);scene.add(sun);
    sources.push({sun,color,strength,x,y,z});
  }
  // Standard materials on people, architecture and cars should share
  // the landscape's daylight. Interiors have their own lights.
  function daylight(sky){
    const {day=1,gold=0,storm=0}=sky??{};
    skyLight.intensity=sky ? 1.18+day*.64 : 2;
    for(const [i,{sun,strength,color,x,y,z}] of sources.entries()){
      sun.position.set(x,y,z);sun.color.setHex(color);sun.intensity=strength;
      if(!sky)continue;
      sun.intensity*=.29+.50*day*(1-.37*storm);
      if(i===0&&day>.03){
        sun.position.set(sky.sunX,Math.max(.26,sky.sunY),sky.sunZ);
        sun.color.setRGB(1,.92-.46*gold,.81-.55*gold);
      }else if(!i) sun.color.setHex(0x95bdff);
    }
  }
  let view,gl;
  try{
    gl=canvas.getContext('webgl2',{alpha:true,antialias:offline});
  }catch{/* Canvas fallback below. */}
  let gpu=gl?.getParameter(gl.RENDERER);
  // Firefox exposes the renderer directly. Chromium's generic WebKit
  // string needs the extension to distinguish SwiftShader from hardware.
  if(gpu==='WebKit WebGL'){
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    if(ext)gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  }
  const software=!offline&&/SwiftShader|llvmpipe|software/i.test(gpu);
  const quality=graphics(mode,software,offline);
  const [maps,model]=await Promise.all([loadTextures(!!gl,quality.light),gl?loadModel(quality.light):null]);
  if(gl?.isContextLost())gl=null;
  host.dataset.model=model?(quality.light?'lite':'full'):'procedural';
  let wolf=gl?createWolf(true,quality.light,model):createWolf(false);scene.add(wolf.root);
  try{if(gl)view=hardware(canvas,scene,gl,wolf,offline,maps,quality.light,quality,opening);}catch(e){console.warn('Switching to software rendering.',e);}
  function fallback(){
    host.dataset.model='procedural';
    if(gl){scene.remove(wolf.root);gl=null;wolf=createWolf(false);scene.add(wolf.root);}
    const alt=document.createElement('canvas');
    alt.style.position='absolute';canvas.replaceWith(alt);
    view=createSoftwareView(alt,wolf,maps);host.dataset.renderer='software';
  }
  if(view)host.dataset.renderer='webgl';
  else fallback();
  const v=new T.Vector3();
  let w=0,h=0;
  function lost(){if(host.dataset.renderer==='webgl'){fallback();w=0;}}
  canvas.addEventListener('webglcontextlost',lost);
  function resize(){
    if(w===host.clientWidth&&h===host.clientHeight)return;
    w=host.clientWidth;h=host.clientHeight;view.resize(w,h);
    camera.aspect=w/h;
  }
  return {
    quality,
    dispose(){canvas.removeEventListener('webglcontextlost',lost);view.dispose?.();},
    // Only the offline video export loads the opening scene.
    drawOpening(run,t,poseOnly){resize();view.film(camera,run,t,poseOnly);},
    effects(air,t){view.effects(air,t);},
    draw(...args){
      try{return this.render(...args);}
      catch(error){
        if(!gl||offline||!(error instanceof ShaderError||gl.isContextLost()))throw error;
        console.warn('Switching to software rendering.',error);
        canvas.removeEventListener('webglcontextlost',lost);
        view.dispose();fallback();w=0;
        return this.render(...args);
      }
    },
    render(s,reduce,photo){
      resize();
      daylight(s.room||insideHall(s)?null:s.sky);
      roamPose(wolf,s.room??s,s.time,undefined,reduce);
      roamCamera(camera,s,photo,reduce);
      wolf.root.updateMatrixWorld();
      const marker=view.explore(camera,s,reduce,photo);
      if(photo&&!s.room)marker.subject=framedSubject(s,camera.position,(x,y,z)=>v.set(x,y,z).project(camera));
      return marker;
    }
  };
}
