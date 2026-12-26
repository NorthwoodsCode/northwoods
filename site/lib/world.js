import {vehicles} from './fleet.js';
import {harness} from './highway-art.js';
import {roamCamera,roamPose,valley} from './valley.js';
import {winterScene,tourCamera,townScene} from './winter-scenes.js';
import {journeyScene} from './journey-scenes.js';
import {companion} from './winter-lights.js';
import {framedSubject} from './woodland.js';
import {winterWolf} from './pelt.js';
import * as T from '../vendor/three.module.min.js';
import {chaseShot,submergedShot,flightRadius,openingShot,createEffects,pawSpray} from './cinema.js';
import {loadModel} from './model.js';
import {graphics} from './quality.js';
import {pressureMarks,fractureGlass,spray} from './ice.js';
import {winterCoat} from './coat.js';
import {optics} from './optics.js';
import {companions} from './trail.js';
import {weaponEffects} from './weapons.js';
import {bodyScale,ease,openingLength,racePose} from './motion.js';
import {createWolf} from './wolf.js';
import {loadTextures,wilderness} from './wilderness.js';
import {clamp,duration,gateAt,lanes} from './mechanics.js';
import {createSoftwareView} from './software.js';

let seed=119;
function random() {
  seed=seed*16807%2147483647;
  return seed/2147483647;
}

// A split across the lake. The jagged rims open in world space and shed
// fragments as the wolf takes off. Its progress is tied to simulation time.
function fracture(route,maps,low){
  const split=new T.Group();route.add(split);
  const edge=Array.from({length:137},(_,i)=>({
    x:i*.125-8.5,z:.23*Math.sin(i*.27)+.22*Math.cos(i*.39)
  }));
  const strip=new T.BufferGeometry();
  const band=new T.Float32BufferAttribute(edge.flatMap(({x,z})=>[x,-.61,z+.12,x,-.61,z-1]),3);
  strip.setAttribute('position',band);
  strip.setAttribute('uv',new T.Float32BufferAttribute(edge.flatMap(({x})=>[x,0,x,1]),2));
  strip.setIndex(edge.slice(1).flatMap((_,i)=>{
    const j=i*2;return [j,j+1,j+2,j+1,j+3,j+2];
  }));
  const water=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{ice:{value:maps.lake},gap:{value:0},age:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        vec3 point=(modelMatrix*vec4(position,1.)).xyz;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform float gap,age;
      uniform sampler2D ice;
      varying vec2 st;
      void main(){
        vec2 p=vec2(st.x,st.y*gap);
        float d=min(st.y,1.-st.y)*gap;
        float wave=texture2D(ice,p*vec2(.28,1.3)+age*.075).g;
        float foam=texture2D(ice,p*vec2(2.,3.)+vec2(0.,wave)).g;
        float glint=smoothstep(.25,.41,wave)*(.1+foam*2.);
        vec3 water=vec3(.022,.067,.091)+vec3(.36,.61,.76)*(glint+wave*.63);
        water+=vec3(.38,.71,.82)*smoothstep(.23,.42,foam)*(.4+wave)*smoothstep(.58,1.17,age);
        float wall=exp(-d*6.)*(.67+wave*2.7);
        water+=vec3(.14,.33,.46)*wall;
        water+=vec3(.68,.88,1.)*exp(-d*24.)*(.11+foam*2.);
        gl_FragColor=vec4(water,1.);
      }`
  });
  split.add(new T.Mesh(strip,water));
  const walls=[0,1].map(side=>{
    const shell=strip.clone();
    const p=shell.attributes.position;
    edge.forEach(({x,z},i)=>{
      p.setXYZ(i*2,x,.025,z+(side?-.058:.058));
      p.setXYZ(i*2+1,x,-.71,z+(side?.13:-.13));
    });
    shell.computeVertexNormals();
    const wall=new T.Mesh(shell,new T.ShaderMaterial({
      uniforms:{ice:{value:maps.lake},grains:{value:maps.inclusions}},side:T.DoubleSide,
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D ice,grains;
        varying vec2 st;
        void main(){
          float haze=texture2D(ice,st*vec2(.46,.21)).r;
          vec3 air=texture2D(grains,st*vec2(.46,.32)).rgb;
          float striation=.06*sin(st.y*42.+haze*10.);
          float a=exp(-st.y*2.)*(.22+haze*1.4+air.r+air.g*.7+striation);
          gl_FragColor=vec4(vec3(.027,.095,.153)+vec3(.52,.83,1.)*a,1.);
        }`
    }));
    split.add(wall);return wall;
  });
  const chips=Array.from({length:390},(_,i)=>({
    origin:edge[i%edge.length],velocity:random()*5.8+1.8,
    size:.012+random()**3*.168,delay:random()*.41,drift:random()-.5
  }));
  const shards=fractureGlass(maps);
  const chip=new T.IcosahedronGeometry(1);
  const points=chip.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i);
    points.setXYZ(i,x*(1.+y*.57),y,points.getZ(i)*(.88-.46*x));
  }
  const pieces=new T.InstancedMesh(chip,shards,chips.length);
  pieces.frustumCulled=false;split.add(pieces);
  const m=new T.Object3D(),splash=spray(split,low);
  return run=>{
    const t=run.time-duration+1.45;
    split.visible=t>0;
    if(t<=0)return;
    splash(t);
    const width=clamp(t*4.5,.01,6.1);
    water.uniforms.gap.value=width;water.uniforms.age.value=t;
    split.position.z=(t-1)*10;
    edge.forEach(({z},i)=>band.setZ(2*i+1,z-width-.12));
    walls[1].position.z=-width;
    chips.forEach(({origin,velocity,size,delay,drift},i)=>{
      const u=t-.58-delay;
      const y=velocity*u-4.905*u*u;
      m.position.set(origin.x+drift*u*2,Math.max(.03,y),origin.z-u*(1.3+velocity));
      m.rotation.set(i+u*6,u*3,i*3);
      const dx=Math.abs(m.position.x-run.position*3.1);
      const r=y>0?size*.68*(1-.85*ease(1.7,3.15,dx)):0;
      m.scale.set(r*(1.12+size*3.6),r*(.17+.04*(i%9)),r*(.47+.06*(i%10)));
      m.updateMatrix();pieces.setMatrixAt(i,m.matrix);
    });
    pieces.instanceMatrix.needsUpdate=band.needsUpdate=true;
  };
}

class ShaderError extends Error {}
function hardware(canvas,scene,gl,wolf,offline,maps,software,quality) {
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  // Programs link lazily, often on the first frame after entering Explore.
  // Three normally logs a failed link and continues with an unusable shader.
  renderer.debug.onShaderError=(context,program)=>{
    throw new ShaderError(context.getProgramInfoLog(program)||'Could not link a game shader');
  };
  const route=new T.Group();scene.add(route);

  const marks=pressureMarks(route,wolf,software);
  const crack=fracture(route,maps,software),powder=pawSpray(route,wolf);
  const lens=optics(renderer,scene,quality);
  const pack=companions(route,maps,software,lens.sun);
  const weapons=weaponEffects(route,wolf);
  const landscape=wilderness(route,maps,renderer,scene,software,quality,lens.sun,lens.lighting);
  wolf.finish.horizon.value=maps.horizon;
  wolf.finish.metal.value=maps.alloy;
  wolf.finish.machining.value=maps.machining;
  Object.assign(wolf.finish,lens.sun);
  // The depth prepass belongs to the metal in the inspection cutaway.
  const depth=new T.MeshBasicMaterial({colorWrite:false});
  const parts=[];
  if(!software)wolf.root.traverse(part=>{if(part.isMesh)parts.push(part);});
  for(const part of parts){
    const prepass=new T.Mesh(part.geometry,depth);
    prepass.renderOrder=-10;part.add(prepass);
  }
  const frost=winterCoat(wolf,lens.sun,software);
  const pelt=winterWolf(wolf,lens.sun,software,false,false,maps.mask);
  const belt=harness(wolf);
  const disk=document.createElement('canvas');disk.width=disk.height=128;
  const brush=disk.getContext('2d'),fade=brush.createRadialGradient(64,64,2,64,64,64);
  fade.addColorStop(0,'#ffffff');fade.addColorStop(.46,'#ffffffa8');fade.addColorStop(1,'#ffffff00');
  brush.fillStyle=fade;brush.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0x010611,transparent:true,map:new T.CanvasTexture(disk),opacity:.88,depthWrite:false}));
  shadow.renderOrder=2;shadow.rotation.x=-Math.PI/2;shadow.scale.set(.94,1.95,1);route.add(shadow);
  const pads=wolf.limbs.map(()=>{
    const s=shadow.clone();s.scale.set(.21,.29,1);route.add(s);return s;
  });
  const grid=new T.GridHelper(30,40,0x7298ab,0x2c475b);scene.add(grid);
  let screenW,screenH,budget,area,lastTravel=-1;
  let tour;
  function leaveTour(){tour?.dispose();tour=null;}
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
      leaveTour();lens.dispose();landscape.dispose();area?.dispose();
      scene.traverse(o=>{
        o.skeleton?.dispose();o.geometry?.dispose();
        if(Array.isArray(o.material))for(const material of o.material)material.dispose();
        else o.material?.dispose();
      });
      for(const tex of Object.values(maps))tex.dispose();
      renderer.dispose();renderer.forceContextLoss();
    },
    leaveTour,
    journey(camera,s,reduce){
      resizeBuffer(s.pace>.1,!software);
      const id=['journey',s.ride?'snowmobile':s.place.town.id,s.season,s.light].join('/');
      if(tour?.id!==id){
        leaveTour();
        tour=journeyScene(s,maps,quality.light);tour.id=id;
      }
      tour.update(s,camera,reduce);
      belt.visible=false;wolf.root.visible=!s.close&&!s.firstPerson;
      wolf.finish.snow.value=s.season===0?.32:0;
      wolf.finish.damage.value=0;wolf.finish.signal.value.set(1000,1000);
      if(s.ride){
        roamPose(wolf,{x:0,z:0,heading:Math.PI,pace:0,lift:0,phase:0,turn:s.turn,impact:.5,
          floor:()=>0,vision:true},s.time,.64);
        tour.seat(wolf.root,s);
      }else roamPose(wolf,s,s.time);
      pelt.show(s.time,0,0,quality.light);
      tour.scene.add(wolf.root);
      try{renderer.setRenderTarget(null);renderer.render(tour.scene,camera);}
      finally{scene.add(wolf.root);wolf.root.visible=true;}
      return true;
    },
    landmark(camera,view){
      resizeBuffer(false,true);
      if(tour?.id!==view.stop.id){
        leaveTour();
        tour=townScene(view.stop,maps,quality.light);
      }
      tour.frame(camera,view);
      renderer.setRenderTarget(null);
      renderer.render(tour.scene,camera);
      return true;
    },
    tour(camera,s,reduce){
      resizeBuffer(s.pace>.1||s.riding,true);
      if(tour?.id!==s.id){
        leaveTour();
        tour=winterScene(s.hill,maps,quality.light);tour.id=s.id;
      }
      if(s.friend&&!tour.friend){
        tour.friend=createWolf(false,true);
        tour.coat=winterWolf(tour.friend,lens.sun,true,true,true,maps.mask);
        tour.scene.add(tour.friend.root);
      }
      wolf.root.visible=true;belt.visible=false;
      wolf.finish.snow.value=.38;wolf.finish.damage.value=0;
      pelt.show(s.time,reduce?0:.35,0,quality.light);
      wolf.finish.signal.value.set(1000,1000);
      tour.update(s,reduce);
      if(tour.friend)tour.friend.root.visible=s.friend;
      if(s.friend){
        roamPose(tour.friend,companion(s),s.time,.61);
        tour.coat.show(s.time,0,0,false);
      }
      tour.scene.add(wolf.root);
      try{renderer.setRenderTarget(null);renderer.render(tour.scene,camera);}
      finally{scene.add(wolf.root);}
    },
    explore(camera,s,reduce,photo){
      // Keep a steady drawing buffer through brief stops and reversals.
      if(s.time<lastTravel)lastTravel=-1;
      if(s.pace>.1||s.lift)lastTravel=s.time;
      const moving=!photo&&s.time-lastTravel<.35;
      resizeBuffer(moving,true);
      area??=valley(scene,s,maps,software,lens,quality,renderer);
      area.group.visible=true;belt.visible=s.medallion===2;
      route.visible=grid.visible=false;wolf.root.visible=!vehicles[s.sled?.type]?.cab&&(photo?!s.lens:!s.sled?.firstPerson||!!s.sled.flight||s.sled.rear);
      scene.fog.density=.024;scene.fog.color.set(0x203b53);
      wolf.finish.signal.value.set(1000,1000);
      wolf.finish.damage.value=0;
      wolf.finish.snow.value=s.season?0:s.coatSnow;
      pelt.show(s.time,reduce||s.room?0:.58+s.sky.storm,0,moving&&!s.aim&&quality.tier<3,s.wet,true);
      const marker=area.draw(camera,s,reduce,wolf,photo);
      const {x,y,z}=wolf.root.position;
      lens.shadow(area.group,grid,x,y,z,s.minutes);
      area.reflect(camera,s);
      lens.draw(camera,s.vision&&!photo?(s.time*11)%38:0,s.vision&&!photo);
      return marker;
    },
    draw(camera,run,inspection,opening,reduce,vision,photo,landing,time,exposed){
      belt.visible=false;
      if(area?.group.visible){area.group.visible=false;lens.lighting.landscape(null);}
      if(landing)run={...run,time:duration+landing*(1-.46*landing)};
      const portrait=opening!==null||(!inspection&&!run.time);
      const simplified=software&&!portrait&&!inspection&&!photo&&run.time<duration-1.36;
      resizeBuffer(!inspection&&!photo&&(simplified||opening!==null));
      wolf.root.visible=!vision;
      grid.visible=inspection&&run.time<duration;route.visible=!grid.visible;
      scene.fog.density=opening===null?(portrait?.036:.026):.036+.049*(1-ease(1.6,5.4,opening));
      scene.fog.color.set(0x19364e);
      const i=run.visited;
      wolf.finish.damage.value=run.damage*.16;
      wolf.finish.snow.value=opening!==null?1-.83*ease(4.71,5.64,opening):.17+run.wind*.09;
      const chase=!portrait&&!inspection&&!photo&&quality.tier<4&&run.time<duration-1.4;
      const wind=reduce?0:run.time?1.25+run.wind:run.wind;
      const clock=reduce?0:opening??(run.time?run.time+openingLength:time);
      pelt.show(clock,wind,exposed,chase);
      if(exposed===1)frost.update(clock,wind);
      wolf.finish.signal.value.set((lanes[i]??0)*3.1,inspection||i>=lanes.length?-100:(run.time-gateAt(i))*10);
      pads.forEach((pad,i)=>{
        wolf.limbs[i].foot.getWorldPosition(pad.position);
        pad.visible=pad.position.y<.22;pad.position.y=.011;pad.position.z-=.06;
      });
      marks(run);crack(run);powder(run.time,canvas.height,reduce,run.velocity);
      shadow.position.set(run.position*3.1,.02,0);
      lens.shadow(route,grid,wolf.root.position.x);
      weapons(run,reduce,vision,!inspection&&opening===null);
      if(route.visible){pack(run);landscape(camera,run,opening,clock,reduce,wolf);}
      else lens.lighting.uniforms.course.value=-1;
      const focus=opening===null?0:camera.position.distanceTo(wolf.eyes[0].focus.getWorldPosition(new T.Vector3()));
      lens.draw(camera,vision&&!reduce?(run.time*19)%42:focus,vision,route.visible);
    }
  };
}

export async function createWorld(host,{offline=false,onStep,mode="Auto"}={}) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.023,150);
  const fx=createEffects();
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
  // the landscape's daylight. Leave the indoor and arcade light rigs alone.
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
  try{if(gl)view=hardware(canvas,scene,gl,wolf,offline,maps,quality.light,quality);}catch(e){console.warn('Switching to software rendering.',e);}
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
  const down=new Set();
  let w=0,h=0,yaw=.28,pitch=.17,spread=.68,target=.68,clock=0,flight=false;
  let photoYaw=1.27,photoPitch=.16,zoom=1;
  const failed=new Set();
  function lost(){if(host.dataset.renderer==='webgl'){fallback();w=0;}}
  canvas.addEventListener('webglcontextlost',lost);
  // The seven numbered assemblies share a material. Update the circuit
  // state at the draw boundary, including for the reflected copy.
  const groups=[wolf.eyes.map(e=>e.iris.parent),[wolf.head],
    [wolf.limbs[1].upper],[wolf.body],wolf.plates.map(p=>p.plate),
    [wolf.limbs[1].knee],[wolf.limbs[3].knee]];
  const circuits=new Map();
  groups.forEach((group,i)=>group.forEach(part=>{
    const targets=i===0||i>4?[]:[part];
    if(!targets.length)part.traverse(p=>{if(p.isGroup)targets.push(p);});
    for(const target of targets)for(const mesh of target.children)circuits.set(mesh,i);
  }));
  wolf.root.traverse(mesh=>{
    if(!mesh.material?.uniforms?.health)return;
    mesh.onBeforeRender=(_renderer,_scene,_camera,_geo,material)=>{
      if(!material.uniforms?.health)return;
      const health=failed.has(circuits.get(mesh))?0:1;
      if(health!==material.uniforms.health.value){
        material.uniforms.health.value=health;
        material.uniformsNeedUpdate=true;
      }
    };
  });
  return {
    quality,
    leaveTour(){view.leaveTour?.();},
    get animating(){return Math.abs(spread-target)>.004;},
    idleInterval:quality.light?Infinity:66,
    dispose(){canvas.removeEventListener('webglcontextlost',lost);view.dispose?.();},
    rotate(dx,dy,photo=false){
      if(photo){photoYaw+=dx*.009;photoPitch=clamp(photoPitch+dy*.007,-.2,.94);}
      else {yaw+=dx*.009;pitch=clamp(pitch+dy*.007,-.19,.82);}
    },
    zoom(by){zoom=clamp(zoom+by,.64,1.65);},
    toggleArmor(){target=target?0:.68;return target>0;},
    fault(i,broken){if(broken)failed.add(i);else failed.delete(i);},
    reset(){
      wolf.root.rotation.set(0,0,0,'XYZ');
      for(const leg of wolf.limbs)leg.lock=null;
      failed.clear();flight=false;target=spread=.68;yaw=.28;pitch=.17;
    },
    effects(air,opening){fx.overlay(air,wolf,camera,opening);},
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
    render(run,inspection,time,active,reduce,opening=null,options={}) {
      const {photo=false,landing=0}=options;
      const vision=options.vision&&!photo&&run.time<duration-1.5&&!inspection;
      if(w!==host.clientWidth || h!==host.clientHeight){
        w=host.clientWidth;h=host.clientHeight;view.resize(w,h);
        camera.aspect=w/h;
      }
      daylight(options.explore&&!options.explore.room?options.explore.sky:null);
      if(options.journey)return view.journey?.(camera,options.journey,reduce)??false;
      if(options.landmark)return view.landmark?.(camera,options.landmark)??false;
      if(options.tour){
        const s=options.tour;
        tourCamera(camera,s);
        roamPose(wolf,s,s.time);
        if(s.ride)wolf.root.position.y+=.46;
        return view.tour(camera,s,reduce);
      }
      if(options.explore){
        const s=options.explore;
        roamPose(wolf,s.room??s,s.time,undefined,reduce);
        roamCamera(camera,s,photo,reduce);
        wolf.root.updateMatrixWorld();
        const marker=view.explore(camera,s,reduce,photo);
        if(photo&&!s.room)marker.subject=framedSubject(s,camera.position,(x,y,z)=>v.set(x,y,z).project(camera));
        return marker;
      }
      camera.far=150;
      const a=camera.aspect,x=3.1*run.position;
      const t=reduce?0:time;
      const airborne=inspection&&run.time>=duration;
      const dt=clamp(time-clock,0,.18);clock=time;
      if(airborne&&!flight){
        flight=true;yaw=a<1?.72:1.4;pitch=0;spread=0;target=.68;
      }
      if(inspection){
        if(landing)target=0;
        spread=reduce?target:spread+(target-spread)*(1-Math.exp(-dt*(landing?13:4)));
      }
      if(inspection&&!airborne){
        wolf.root.position.set(0,0,0);wolf.root.rotation.y=0;wolf.root.scale.setScalar(1);
        wolf.pose(t,0,spread);
        const radius=Math.max(6.1,6.55/a);
        const center=1.36-Math.max(.34,(.48-(a<.8?.38:.425))*radius);
        camera.fov=47;camera.position.set(radius*Math.sin(yaw)*Math.cos(pitch),center+radius*Math.sin(pitch),radius*Math.cos(yaw)*Math.cos(pitch));
        camera.lookAt(0,center,0);
      }else if(airborne||photo){
        racePose(wolf,run,airborne?spread:0,landing);
        const angle=photo?photoYaw:yaw,up=photo?photoPitch:pitch;
        const narrow=a<.74;
        const center=1.03+wolf.root.position.y+(airborne?.18:0);
        const radius=(photo?zoom:1)*flightRadius(a);
        camera.fov=narrow?67:52;
        camera.position.set(x+radius*Math.sin(angle)*Math.cos(up),Math.max(.19,center+radius*Math.sin(up)),radius*Math.cos(angle)*Math.cos(up));
        camera.lookAt(x,center,0);
      }else{
        const q=reduce?1:ease(0,1.0,run.time);
        const bank=reduce||host.dataset.renderer==='software'?0:T.MathUtils.smoothstep(run.time,duration-1.4,duration);
        if(run.time)racePose(wolf,run);
        else{
          wolf.root.scale.setScalar(bodyScale);wolf.root.position.set(x,0,0);
          wolf.root.rotation.y=Math.PI/2;wolf.pose(opening??t,0,0,0,opening);
        }
        const focus=openingShot(wolf,camera,opening??openingLength);
        if(q>0)chaseShot(camera,focus,run,q,bank,reduce);
        // No input targets remain after the final signal. Keep the
        // accessible, first-person and photo cameras uninterrupted.
        const until=duration-run.time;
        if(!vision&&!reduce&&gl&&!quality.light&&until<2.74&&until>1.39)
          submergedShot(camera,run,(2.74-until)/1.35);
        if(vision){
          camera.fov=a<.8?88:74;
          camera.position.set(x,1.28+wolf.root.position.y+(reduce?0:.035*Math.sin(run.time*14)),0);
          camera.lookAt(x*.75,1,-11);
        }
        if(opening!==null){
          fx.emit(wolf,opening);
          if(offline&&options.poseOnly)return;
        }
      }
      if(inspection&&failed.size){
        if(failed.has(1))wolf.head.rotation.z-=.33;
        if(failed.has(2))wolf.limbs[1].upper.rotation.z-=.72;
        if(failed.has(3))wolf.power.value=1.68;
        if(failed.has(4))wolf.plates[3].plate.position.y+=.46;
        if(failed.has(5))wolf.limbs[1].knee.rotation.z+=.95;
        if(failed.has(6))wolf.limbs[3].knee.rotation.z-=.86;
      }
      for(const leg of wolf.limbs){
        if(!active||!leg.planted)down.delete(leg);
        else if(!down.has(leg)){down.add(leg);onStep?.(leg.s);}
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();wolf.root.updateMatrixWorld();
      // The diagnostic scan is the only place that reveals the mechanism.
      const exposed=inspection?(failed.size&&!landing?1:ease(.028,.625,spread)):0;
      view.draw(camera,run,inspection,opening,reduce,vision,photo,landing,t,exposed);
      if(inspection)return wolf.pins.map(pin=>{
        pin.getWorldPosition(v).project(camera);
        return [(1+v.x)*w*.5,(1-v.y)*h*.5];
      });
    }
  };
}
