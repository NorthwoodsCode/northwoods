import * as T from '../vendor/three.module.min.js';
import {chaseShot,openingShot,createEffects,pawSpray} from './cinema.js';
import {bodyScale,ease,gallopRate,openingLength} from './motion.js';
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
function fracture(route,maps){
  const split=new T.Group();route.add(split);
  const edge=Array.from({length:137},(_,i)=>({
    x:i*.125-8.5,z:.23*Math.sin(i*.27)+.22*Math.cos(i*.39)+random()*.21
  }));
  const strip=new T.BufferGeometry();
  const band=new T.Float32BufferAttribute(edge.flatMap(({x,z})=>[x,.014,z,x,.014,z-1]),3);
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
        vec3 water=vec3(.016,.051,.083)+vec3(.31,.57,.76)*(glint+wave*.38);
        float wall=exp(-d*6.)*(.67+wave*2.7);
        water+=vec3(.14,.33,.46)*wall;
        water+=vec3(.68,.88,1.)*exp(-d*24.)*(.11+foam*2.);
        gl_FragColor=vec4(water,1.);
      }`
  });
  split.add(new T.Mesh(strip,water));
  const chips=Array.from({length:390},(_,i)=>({
    origin:edge[i%edge.length],velocity:random()*3.8+1.05,
    size:.008+random()**3*.113,delay:random()*.41,drift:random()-.5
  }));
  const shards=new T.MeshStandardMaterial({
    color:0x7eabc6,map:maps.lake,roughness:.22,transparent:true,opacity:.84,flatShading:true
  });
  const pieces=new T.InstancedMesh(new T.IcosahedronGeometry(1),shards,chips.length);
  pieces.frustumCulled=false;split.add(pieces);
  const m=new T.Object3D();
  return run=>{
    const t=run.time-duration+1.45;
    split.visible=t>0;
    if(t<=0)return;
    const width=clamp(t*4.5,.01,6.1);
    water.uniforms.gap.value=width;water.uniforms.age.value=t;
    split.position.z=(t-1)*10;
    edge.forEach(({z},i)=>band.setZ(2*i+1,z-width));
    chips.forEach(({origin,velocity,size,delay,drift},i)=>{
      const u=t-.58-delay;
      const y=velocity*u-4.905*u*u;
      m.position.set(origin.x+drift*u*2,Math.max(.03,y),origin.z-u*(.5+velocity));
      m.rotation.set(i+u*6,u*3,i*3);
      const r=y>0?size:0;
      m.scale.set(r*1.7,r*.46,r*.84);
      m.updateMatrix();pieces.setMatrixAt(i,m.matrix);
    });
    pieces.instanceMatrix.needsUpdate=band.needsUpdate=true;
  };
}

function hardware(canvas,scene,gl,wolf,offline,maps,software) {
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  const route=new T.Group();scene.add(route);
  const runner=software?createWolf(false,true):null;
  if(runner)scene.add(runner.root);
  const crack=fracture(route,maps),powder=pawSpray(route,wolf);
  const landscape=wilderness(route,maps,renderer,scene,software);
  for(const rig of [wolf,runner]){
    if(!rig)continue;
    rig.finish.horizon.value=maps.horizon;
    rig.finish.metal.value=maps.alloy;
  }
  // Reject hidden layers of the interleaved collar and cheek plates before
  // the expensive material pass, especially in the opening macro shot.
  const depth=new T.MeshBasicMaterial({colorWrite:false});
  const parts=[];
  if(!software)wolf.root.traverse(part=>{if(part.isMesh)parts.push(part);});
  for(const part of parts){
    const prepass=new T.Mesh(part.geometry,depth);
    prepass.renderOrder=-10;part.add(prepass);
  }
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
  let screenW,screenH,budget;
  return {
    resize(w,h){screenW=w;screenH=h;budget=0;},
    draw(camera,run,inspection,opening,reduce){
      const portrait=opening!==null||(!inspection&&!run.time);
      const simplified=!!runner&&!portrait&&!inspection&&run.time<duration-1.36;
      const pixels=software?(simplified?179000:opening===null?377000:249000):2950000;
      if(pixels!==budget){
        renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,offline||software?1:1.45),1.6,Math.sqrt(pixels/(screenW*screenH))));
        renderer.setSize(screenW,screenH,false);budget=pixels;
      }
      if(runner){
        runner.root.visible=simplified;
        wolf.root.visible=!simplified;
        if(simplified){
          runner.root.position.copy(wolf.root.position);
          runner.root.rotation.copy(wolf.root.rotation);
          runner.root.scale.copy(wolf.root.scale);
          const lift=Math.sin(clamp((run.time-duration+1.1)/1.1,0,1)*Math.PI*.52);
          runner.pose(run.time*gallopRate,ease(0,.32,run.time)*(1-.85*lift),0,lift);
        }
      }
      grid.visible=inspection;route.visible=!inspection;
      scene.fog.density=opening===null?(portrait?.036:.026):.036+.049*(1-ease(1.6,5.4,opening));
      scene.fog.color.set(0x19364e);
      const i=run.visited;
      for(const rig of [wolf,runner]){
        if(!rig)continue;
        rig.finish.signal.value.set((lanes[i]??0)*3.1,inspection||i>=lanes.length?-100:(run.time-gateAt(i))*10);
      }
      pads.forEach((pad,i)=>{
        wolf.limbs[i].foot.getWorldPosition(pad.position);
        pad.visible=pad.position.y<.22;pad.position.y=.011;pad.position.z-=.06;
      });
      crack(run);powder(run.time,canvas.height,reduce);
      shadow.position.set(run.position*3.1,.02,0);
      if(!inspection)landscape(camera,run,opening);
      renderer.render(scene,camera);
    }
  };
}

export async function createWorld(host,{offline=false,onStep}={}) {
  const maps=await loadTextures();
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.023,150);
  const fx=createEffects();
  const canvas=document.createElement('canvas');
  host.replaceChildren(canvas);
  canvas.style.position='absolute';
  host.style.background='radial-gradient(ellipse at 48% 44%,#284257,#071321 70%)';
  scene.fog=new T.FogExp2(0x48657d,.042);
  scene.add(new T.HemisphereLight(0xeaf9ff,0x5d82ab,2));
  for(const [color,strength,x,y,z] of [[0xa0dcff,3,-3,6,-4],[0xfdd9bf,2,4,4,3],[0x71c9ff,2,0,2,4]]){
    const sun=new T.DirectionalLight(color,strength);sun.position.set(x,y,z);scene.add(sun);
  }
  let view,gl;
  try{
    gl=canvas.getContext('webgl2',{alpha:true,antialias:offline});
  }catch{/* Canvas fallback below. */}
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  const software=!offline&&ext&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  let wolf=createWolf(!!gl,software);scene.add(wolf.root);
  try{if(gl)view=hardware(canvas,scene,gl,wolf,offline,maps,software);}catch(e){console.warn('Switching to software rendering.',e);}
  function fallback(){
    if(gl){scene.remove(wolf.root);gl=null;wolf=createWolf(false);scene.add(wolf.root);}
    const alt=document.createElement('canvas');
    alt.style.position='absolute';canvas.replaceWith(alt);
    view=createSoftwareView(alt,wolf.root,maps);host.dataset.renderer='software';
  }
  if(view)host.dataset.renderer='webgl';
  else fallback();
  const v=new T.Vector3();
  const down=new Set();
  let w=0,h=0,yaw=.28,pitch=.17,spread=.68;
  canvas.addEventListener('webglcontextlost',()=>{if(host.dataset.renderer==='webgl'){fallback();w=0;}});
  return {
    idleInterval:software?Infinity:66,
    rotate(dx,dy){yaw+=dx*.009;pitch=clamp(pitch+dy*.007,-.26,.82);},
    toggleArmor(){spread=spread>0?0:.68;return spread>0;},
    effects(air,opening){fx.overlay(air,wolf,camera,opening);},
    draw(run,inspection,time,active,reduce,opening=null) {
      if(w!==host.clientWidth || h!==host.clientHeight){
        w=host.clientWidth;h=host.clientHeight;view.resize(w,h);
        camera.aspect=w/h;
      }
      const a=camera.aspect;
      const t=reduce?0:time;
      if(inspection){
        wolf.root.position.set(0,0,0);wolf.root.rotation.y=0;wolf.root.scale.setScalar(1);
        wolf.pose(t,0,spread);
        const radius=Math.max(6.1,6.55/a);
        const center=1.36-Math.max(.34,(.48-(a<.8?.38:.425))*radius);
        camera.fov=47;camera.position.set(radius*Math.sin(yaw)*Math.cos(pitch),center+radius*Math.sin(pitch),radius*Math.cos(yaw)*Math.cos(pitch));
        camera.lookAt(0,center,0);
      } else {
        const q=reduce?1:ease(0,1.49,run.time);
        const bank=reduce||host.dataset.renderer==='software'?0:T.MathUtils.smoothstep(run.time,duration-1.4,duration);
        const x=run.position*3.1;
        wolf.root.scale.setScalar(bodyScale);wolf.root.position.set(x,0,0);
        wolf.root.rotation.y=Math.PI/2-(run.lane-run.position)*.24;
        const leap=clamp((run.time-duration+1.1)/1.1,0,1);
        const lift=Math.sin(leap*Math.PI*.52);
        wolf.pose(opening??(run.time?run.time*gallopRate:t),ease(0,.32,run.time)*(1-.85*lift),0,lift,opening);
        const focus=openingShot(wolf,camera,opening??openingLength);
        if(q>0)chaseShot(camera,focus,run,q,bank,reduce);
        if(opening!==null)fx.emit(wolf,opening);
      }
      for(const leg of wolf.limbs){
        if(!active||!leg.planted)down.delete(leg);
        else if(!down.has(leg)){down.add(leg);onStep?.(leg.s);}
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();wolf.root.updateMatrixWorld();
      view.draw(camera,run,inspection,opening,reduce);
      if(inspection)return wolf.pins.map(pin=>{
        pin.getWorldPosition(v).project(camera);
        return [(1+v.x)*w*.5,(1-v.y)*h*.5];
      });
    }
  };
}
