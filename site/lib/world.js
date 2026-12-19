import * as T from '../vendor/three.module.min.js';
import {openingShot,createEffects} from './cinema.js';
import {ease,openingLength} from './motion.js';
import {createWolf} from './wolf.js';
import {clamp,duration,gateAt,lanes} from './mechanics.js';
import {createSoftwareView} from './software.js';

let seed=119;
function random() {
  seed=seed*16807%2147483647;
  return seed/2147483647;
}

function sky() {
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=900;
  const c=canvas.getContext('2d');
  const bg=c.createLinearGradient(0,0,0,600);
  bg.addColorStop(0,'#020a19');bg.addColorStop(.42,'#16435d');
  bg.addColorStop(.69,'#8cb3c7');bg.addColorStop(1,'#1d415c');
  c.fillStyle=bg;c.fillRect(0,0,1600,900);
  for(let i=0;i<860;i++){
    c.fillStyle='rgba(221,245,255,'+random()+')';
    c.fillRect(random()*1600,random()*340,random()*2,1.5);
  }
  c.globalCompositeOperation='lighter';
  const aurora=c.createLinearGradient(0,-220,4,24);
  aurora.addColorStop(0,'#4a418200');aurora.addColorStop(.75,'#00e6ac4e');
  aurora.addColorStop(.9,'#10dda87f');aurora.addColorStop(1,'#05bc8900');
  for(let k=0;k<2;k++)for(let x=0;x<1600;x++){
    const a=x/147;
    c.save();c.translate(x,132+78*k+50*Math.sin(a+k*.5)+18*Math.cos(2.4*a));
    c.transform(1,0,.25,1,0,0);
    c.globalAlpha=(.25+.28*random()+.26*Math.sin(a*1.8+k))*(k?.65:1);
    c.fillStyle=aurora;c.fillRect(0,-220,1,244);c.restore();
  }
  c.globalCompositeOperation='source-over';
  for(let i=0;i<4;i++){
    c.fillStyle=['#628ca1','#3d647b','#244a60','#102c42'][i];c.beginPath();c.moveTo(0,900);
    for(let x=0;x<=1600;x+=2) {
      const y=302+32*i+42*Math.cos((x-810)/239+i*.21)+13*Math.sin(x/39+i*6)+8*Math.cos(x/18)+random()*8;
      c.lineTo(x,y-(i>1?random()*20:0));
    }
    c.lineTo(1600,900);c.fill();
  }
  return canvas;
}

function iceTexture() {
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d');
  c.fillStyle='#1e3d55';c.fillRect(0,0,1024,1024);
  for(let i=0;i<55000;i++){
    c.fillStyle=random()<.6?'#83b8cb35':'#071a2859';
    c.fillRect(random()*1024,random()*1024,random()*8,random()*1.6);
  }
  for(let i=0;i<144;i++){
    let x=random()*1024,y=random()*1024;
    const a=random()*Math.PI*2;
    c.beginPath();c.moveTo(x,y);
    for(let j=0;j<8;j++){
      x+=Math.cos(a)*15+random()*14-7;y+=Math.sin(a)*15+random()*14-7;c.lineTo(x,y);
    }
    c.strokeStyle=i%4?'#89aecc44':'#abecff91';c.lineWidth=.38+random()*1.45;c.stroke();
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(12,12);tex.anisotropy=4;
  return tex;
}

function forest(scene) {
  const trees=[],matrix=new T.Object3D();
  for(const side of [-1,1])for(let i=0;i<92;i++){
    trees.push({x:side*(7+random()**1.5*22),z:random()*88-78,h:2.4+random()*6});
  }
  const group=new T.Group();scene.add(group);
  // Each tree has two intersecting crowns of snow-laden branches. Bake the
  // branching pattern once, preserving the gaps between individual sprays.
  const needles=document.createElement('canvas');
  needles.width=384;needles.height=832;
  const c=needles.getContext('2d');
  function stroke(x,y,ex,ey,color,width){
    c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  stroke(192,19,192,832,'#0a1420',6);
  for(let j=0;j<115;j++){
    const t=j/115,y=45+t*671;
    const spread=(7+158*t)*(.27+.73*random());
    const side=j%2?1:-1;
    const ex=192+spread*side,ey=y+(t*.83+.4)*84;
    stroke(192,y,ex,ey,'#0c1d26',6);
    for(let m=0;m<18;m++){
      const p=m/18;
      const a=192+(ex-192)*p,b=y+(ey-y)*p;
      const dx=(3+random()*(9+24*t))*side,dy=13+random()*39;
      stroke(a,b,a+dx,b+dy,'#071a24',9);
      for(let n=0;n<3;n++){
        const u=random(),i=a+dx*u,k=b+dy*u;
        stroke(i,k,i+side*(7+random()*15),k+12+random()*26,'#0d2430',3);
      }
      if(random()<.78){
        stroke(a,b-1,a+dx,b+dy*.58,random()>.5?'#294353':'#213644',7);
        stroke(a,b-4,a+dx*.7,b+dy*.34,random()>.63?'#819bad':'#485f70',3.6);
      }
    }
  }
  const texture=new T.CanvasTexture(needles);
  texture.colorSpace=T.SRGBColorSpace;
  const g=new T.PlaneGeometry(.49,1);
  g.translate(0,.5,0);
  const wood=new T.MeshBasicMaterial({map:texture,alphaTest:.41,side:T.DoubleSide,color:0x90b0c6});
  const pines=new T.InstancedMesh(g,wood,trees.length*2);
  trees.forEach(({x,z,h},i)=>{
    matrix.position.set(x,0,z);matrix.rotation.y=i;matrix.scale.set(h*(.73+random()*.61),h,h);
    matrix.updateMatrix();pines.setMatrixAt(2*i,matrix.matrix);
    matrix.rotation.y+=Math.PI*.5;
    matrix.updateMatrix();pines.setMatrixAt(2*i+1,matrix.matrix);
  });
  group.add(pines);
  const banks=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x33465a,roughness:.95}),trees.length);
  trees.forEach(({x,z,h},i)=>{
    matrix.position.set(x,-.37,z);matrix.scale.set(1.8,h*.13,2.7);
    matrix.rotation.set(0,i,0);matrix.updateMatrix();banks.setMatrixAt(i,matrix.matrix);
  });
  group.add(banks);
  const second=group.clone();scene.add(second);
  return travel=>{group.position.z=travel%88;second.position.z=travel%88-88;};
}

// A split across the lake. The jagged rims open in world space and shed
// fragments as the wolf takes off. Its progress is tied to simulation time.
function fracture(route) {
  const split=new T.Group();route.add(split);
  const pts=Array.from({length:73},(_,i)=>new T.Vector3(i*.25-9,0,random()*.55));
  const edges=pts.flatMap(p=>[p.x,.04,p.z,p.x,.04,p.z-1]);
  const surface=new T.BufferGeometry();
  const band=new T.Float32BufferAttribute(edges,3);
  surface.setAttribute('position',band);
  surface.setIndex(Array.from({length:pts.length-1},(_,i)=>{
    const j=i*2;return [j,j+1,j+2,j+1,j+3,j+2];
  }).flat());
  split.add(new T.Mesh(surface,new T.MeshBasicMaterial({color:0x041828,side:T.DoubleSide})));
  const rim=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xa1f3ff}));
  const far=rim.clone();split.add(rim,far);rim.position.y=far.position.y=.055;
  const pieces=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial({color:0x77cbe4,flatShading:true}),pts.length);
  split.add(pieces);
  const m=new T.Object3D();
  return run=>{
    const t=run.time-duration+1.45;
    split.visible=t>0;
    if(t<=0)return;
    const width=clamp(t*4.5,.01,6.1);
    split.position.z=(t-1)*10;
    far.position.z=-width;
    pts.forEach(({x,z},i)=>{
      band.setZ(2*i+1,z-width);
      const u=clamp((t-.87)*2.1+.16*Math.sin(i*8),0,1);
      m.position.set(x+u*Math.cos(i),.05+u*(1-u)*(1+4*Math.cos(i)**2),z-u*(2+Math.cos(i))-.1);
      m.rotation.set(i+u*6,u*3,i*3);
      m.scale.setScalar((.12+.09*Math.sin(i*9))*Math.sin(u*Math.PI));
      m.updateMatrix();pieces.setMatrixAt(i,m.matrix);
    });
    pieces.instanceMatrix.needsUpdate=band.needsUpdate=true;
  };
}

function hardware(canvas,scene,gl,wolf,offline) {
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!offline && ext && /SwiftShader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  const route=new T.Group();scene.add(route);
  const runner=software?createWolf(false):null;
  if(runner)scene.add(runner.root);
  const slide=forest(route),crack=fracture(route);
  const ice=iceTexture();
  const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({map:ice,metalness:.15,roughness:.5}));
  floor.rotation.x=-Math.PI/2;floor.position.z=-45;route.add(floor);
  // The mirrored hierarchy shares its geometry with the moving rig.
  const reflection=new T.Group(),mirrors=[];
  reflection.scale.y=-1;route.add(reflection);
  wolf.root.traverse(part=>{
    if(!part.isMesh)return;
    const copy=new T.Mesh(part.geometry,part.material);
    copy.matrixAutoUpdate=false;reflection.add(copy);
    mirrors.push([part,copy]);
  });
  floor.material.transparent=true;
  const path=new T.Group();route.add(path);
  for(const x of [-4.65,-1.55,1.55,4.65]) {
    const line=new T.Mesh(new T.PlaneGeometry(.038,100),new T.MeshBasicMaterial({color:0x83cccc,transparent:true,opacity:.45}));
    line.rotation.x=-Math.PI/2;line.position.set(x,.012,-42);path.add(line);
  }
  const lamps=new T.PointLight(0xfe9f37,22,8);route.add(lamps);
  const gates=lanes.map(()=>{
    const g=new T.Group();route.add(g);
    for(const r of [1.35,1.47]){
      const arch=new T.Mesh(new T.TorusGeometry(r,r===1.35?.068:.022,6,48),new T.MeshBasicMaterial({color:0xffb557}));
      g.add(arch);
    }
    const token=new T.Mesh(new T.OctahedronGeometry(.29),new T.MeshBasicMaterial({color:0xffe58c}));g.add(token);
    return g;
  });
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
    draw(camera,run,inspection,opening){
      const portrait=opening!==null||(!inspection&&!run.time);
      const simplified=!!runner&&!portrait&&!inspection;
      const pixels=software?(simplified?185000:335000):2350000;
      if(pixels!==budget){
        renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,offline||software?1:1.28),1.45,Math.sqrt(pixels/(screenW*screenH))));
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
          runner.pose(run.time*1.42,ease(0,.32,run.time)*(1-.85*lift),0,lift);
        }
      }
      grid.visible=inspection;route.visible=!inspection;
      path.visible=!portrait;
      const light=opening===null?1:ease(1.2,6.25,opening);
      scene.fog.density=portrait?.094-.038*light:.042;
      scene.fog.color.set(portrait?0x18394b:0x345872);
      floor.material.color.set(portrait?0x7caccf:0xffffff);
      floor.material.roughness=portrait?.72:.52;
      reflection.visible=portrait&&!software;
      if(reflection.visible)for(const [source,copy] of mirrors){
        copy.matrix.copy(source.matrixWorld);copy.matrixWorldNeedsUpdate=true;
      }
      floor.material.opacity=reflection.visible?.755:1;
      pads.forEach((pad,i)=>{
        wolf.limbs[i].foot.getWorldPosition(pad.position);
        pad.visible=pad.position.y<.22;pad.position.y=.011;pad.position.z-=.06;
      });
      slide(run.time*10);crack(run);
      ice.offset.y=run.time;
      shadow.position.set(run.position*3.1,.02,0);
      gates.forEach((g,i)=>{
        const z=(run.time-gateAt(i))*10;
        g.visible=(opening===null||opening>7.9)&&z<1 && z>-70 && i>=run.visited;
        g.position.set(lanes[i]*3.1,1.22,z);
        g.children[2].rotation.y=run.time*3;
      });
      if(run.visited<gates.length)lamps.position.copy(gates[run.visited].position);
      lamps.visible=run.visited<gates.length;
      renderer.render(scene,camera);
    }
  };
}

export function createWorld(host,{offline=false}={}) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.023,150);
  const fx=createEffects();
  const backdrop=sky(), canvas=document.createElement('canvas');
  host.replaceChildren(backdrop,canvas);
  for(const c of [backdrop,canvas])c.style.position='absolute';
  host.style.background='radial-gradient(ellipse at 48% 44%,#284257,#071321 70%)';
  scene.fog=new T.FogExp2(0x48657d,.042);
  scene.add(new T.HemisphereLight(0xeaf9ff,0x5d82ab,2));
  for(const [color,strength,x,y,z] of [[0xa0dcff,3,-3,6,-4],[0xfdd9bf,2,4,4,3],[0x71c9ff,2,0,2,4]]){
    const sun=new T.DirectionalLight(color,strength);sun.position.set(x,y,z);scene.add(sun);
  }
  let view,gl;
  try{gl=canvas.getContext('webgl2',{alpha:true,antialias:offline});}catch{/* Canvas fallback below. */}
  let wolf=createWolf(!!gl);scene.add(wolf.root);
  try{if(gl)view=hardware(canvas,scene,gl,wolf,offline);}catch(e){console.warn('Switching to software rendering.',e);}
  function fallback(){
    if(gl){scene.remove(wolf.root);gl=null;wolf=createWolf(false);scene.add(wolf.root);}
    const alt=document.createElement('canvas');
    alt.style.position='absolute';canvas.replaceWith(alt);
    view=createSoftwareView(alt,wolf.root);host.dataset.renderer='software';
  }
  if(view)host.dataset.renderer='webgl';
  else fallback();
  const v=new T.Vector3();
  let w=0,h=0,yaw=.28,pitch=.17,spread=.68;
  canvas.addEventListener('webglcontextlost',()=>{if(host.dataset.renderer==='webgl'){fallback();w=0;}});
  return {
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
      backdrop.style.visibility=inspection?'hidden':'inherit';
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
        const angle=bank*(a<1?.72:1.4);
        const x=run.position*3.1;
        wolf.root.scale.setScalar(.74);wolf.root.position.set(x,0,0);
        wolf.root.rotation.y=Math.PI/2-(run.lane-run.position)*.24;
        const leap=clamp((run.time-duration+1.1)/1.1,0,1);
        const lift=Math.sin(leap*Math.PI*.52);
        wolf.pose(opening??(run.time?run.time*1.42:t),ease(0,.32,run.time)*(1-.85*lift),0,lift,opening);
        const focus=openingShot(wolf,camera,opening??openingLength);
        if(q>0){
          camera.fov+=((a<.74?67:52)-camera.fov)*q;
          const distance=a<.74?7.9-1.9*bank:5.2-1.23*bank;
          const trail=x*.82+Math.sin(angle)*distance;
          camera.position.lerp(v.set(trail,2.53-.71*bank,Math.cos(angle)*distance),q);
          camera.lookAt(focus.lerp(v.set(x*(.69+.31*bank),1.05+.4*bank,-3.75*(1-bank)),q));
        }
        if(opening!==null)fx.emit(wolf,opening);
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();wolf.root.updateMatrixWorld();
      view.draw(camera,run,inspection,opening);
      if(inspection)return wolf.pins.map(pin=>{
        pin.getWorldPosition(v).project(camera);
        return [(1+v.x)*w*.5,(1-v.y)*h*.5];
      });
    }
  };
}
