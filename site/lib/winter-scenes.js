import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {trailHeight,walkLength,lanternRows} from './winter-lights.js';
import {winterLandscape,torchX} from './winter-landscape.js';
import {conoverScene,fireHall} from './conover.js';
import {lakeIce} from './winter-ice.js';
import {fireStation,roundedBlock} from './winter-rescue.js';

export function tourCamera(camera,s){
  const narrow=Math.max(0,1-camera.aspect);
  // On narrow screens frame both Timber and the parked engine. Ease back
  // to the centre before the camera reaches the first lantern pair.
  const start=s.hill?T.MathUtils.smoothstep(s.z,17,24):0;
  const distance=6.85+narrow*(7+start*1.66);
  const fov=(s.hill?61:69)+narrow*31;
  const span=(distance+1.5)*camera.aspect*Math.tan(fov*Math.PI/360);
  const offset=start*T.MathUtils.clamp(6.48-span*.97,0,2.34);
  const slope=(s.floor(0,s.z+2)-s.floor(0,s.z-2))/4;
  const y=s.floor(0,s.z);
  const crest=s.hill?T.MathUtils.smoothstep(5-s.z,0,5):0;
  camera.position.set(s.x-offset+Math.sin(s.angle)*distance, y+2.64+crest*1.55+Math.max(0,slope)*3+narrow,
    s.z+Math.cos(s.angle)*distance);
  camera.lookAt(s.x*.55-offset,y+1.88-crest*1.05+narrow*.41,s.z-3);
  camera.near=.07;camera.far=146;camera.fov=fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function texture(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function dispose(group){
  const unique=new Set();
  group.traverse(m=>{
    if(m.isInstancedMesh)m.dispose();
    if(m.skeleton)unique.add(m.skeleton);
    for(const obj of [m.geometry,m.material,m.material?.map])if(obj)unique.add(obj);
  });
  for(const obj of unique)obj.dispose();
}
export function winterKit(){
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(0x647ca5,.014);
  scene.add(new T.HemisphereLight(0xbfdcff,0x71659c,1.42));
  const sun=new T.DirectionalLight(0xffded7,1.85);sun.position.set(-9,12,-7);scene.add(sun);
  const disk=texture(128,128,c=>{
    const fade=c.createRadialGradient(64,64,0,64,64,64);
    for(const [k,a] of [[0,1],[.15,.66],[.5,.18],[1,0]])fade.addColorStop(k,'rgba(255,255,255,'+a+')');
    c.fillStyle=fade;c.fillRect(0,0,128,128);
  });
  const wood=0x503238,birch=0xac7851,metal=0x20243c,white=0xe4eeff;
  const glow=new T.Group();scene.add(glow);
  function halo(x,y,z,d,color,lit=false){
    const o=new T.Sprite(new T.SpriteMaterial({map:disk,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    o.position.set(x,y,z);o.scale.set(d,d,1);(lit?glow:scene).add(o);
    return o;
  }
  function shadow(w,d,opacity){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      color:0x172041,map:disk,opacity,transparent:true,depthWrite:false}));
    m.rotation.x=-Math.PI/2;scene.add(m);return m;
  }
  // Batch rigid parts into a handful of draw calls per town.
  const box=roundedBlock(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8);
  const solid=new T.MeshLambertMaterial(),lamp=new T.MeshBasicMaterial(),batches=new Map();
  function part(x,y,z,w,h,d,col,roll=0,geo=cube,mat=solid,tilt=0,yaw=0){
    if(!batches.has(mat))batches.set(mat,new Map());
    const group=batches.get(mat);
    if(!group.has(geo))group.set(geo,[]);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'));
    group.get(geo).push([new T.Matrix4().compose(new T.Vector3(x,y,z),rot,new T.Vector3(w,h,d)),new T.Color(col)]);
  }
  function build(group){
    for(const [mat,batch] of batches)for(const [geo,instances] of batch){
      const mesh=new T.InstancedMesh(geo,mat,instances.length);
      instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
      group.add(mesh);
    }
    batches.clear();
  }
  return {scene,halo,glow,wood,birch,metal,white,shadow,box,cube,ball,solid,lamp,part,build,texture,dispose:()=>dispose(scene)};
}
export function townScene(stop,maps,low){
  return conoverScene(winterKit(),stop,maps,low);
}
export function winterScene(hill,maps,low){
  const kit=winterKit(),rnd=seedStream(hill?782:452);
  const {scene,halo,glow,wood,birch,metal,white,shadow,box,cube,ball,solid,lamp,part,build}=kit;
  const floor=z=>trailHeight(hill,z);
  const paws=shadow(2.8,4,.94),runners=shadow(2.05,4,.84),pal=shadow(2.5,3.2,.86);
  // Keep this layer separate for the transparent Canvas fallback render.
  const crew=new T.Group();scene.add(crew);
  const wave=hill&&fireStation({scene:crew,part,halo,texture,floor,box,cube,ball,lamp});
  build(crew);
  const bulb=(x,y,z,r,col)=>part(x,y,z,r,r,r,col,0,ball,lamp);
  const landscape=winterLandscape(scene,hill,floor,part,maps,low);
  const siding=new T.MeshLambertMaterial({map:maps.bark.clone()});
  siding.map.repeat.set(3,.31);
  function cabin(x,z,scale,paint){
    const y=floor(z)+.16,k=scale;
    part(x,y+1.2*k,z,5*k,3.6*k,4*k,paint);
    for(let i=0;i<14;i++)part(x,y+(.16+i*.209)*k,z,(i%2?5.33:5.12)*k,.197*k,4.135*k,paint,0,cube,siding);
    for(let j=0;j<3;j++)part(x,y+(.08*j-.05)*k,z+(2.85-j*.25)*k,1.63*k,.187*k,.446*k,wood);
    part(x,y+2.428*k,z+2.387*k,2.1*k,.117*k,1.202*k,white,0,box,solid,.183);
    part(x,y+1.694*k,z+2.182*k,.602*k,.681*k,.035*k,0xff9d4b,0,cube,lamp);
    part(x,y+1.15*k,z+2.07*k,1*k,2.25*k,.12*k,wood);
    for(const sign of [-1,1]){
      const u=x+1.6*k*sign;
      part(x+sign*.837*k,y+1.16*k,z+2.786*k,.14*k,2.37*k,.14*k,wood);
      part(u,y+1.65*k,z+2.1*k,1.246*k,1.334*k,.122*k,wood);
      part(u,y+1.65*k,z+2.155*k,1.03*k,1.15*k,.073*k,0xffbf6c,0,cube,lamp);
      part(u,y+1.052*k,z+2.185*k,1.269*k,.098*k,.296*k,white,0,box);
      part(u,y+1.65*k,z+2.18*k,.07*k,1.15*k,.1*k,wood);
      part(u,y+1.65*k,z+2.18*k,1.03*k,.07*k,.1*k,wood);
      halo(u,y+1.65*k,z+2.32*k,3.7*k,0xff903d);
      part(x+1.38*k*sign,y+3.315*k,z,3.32*k,.26*k,4.94*k,wood,-sign*.46);
      part(x+1.38*k*sign,y+3.52*k,z,3.39*k,.267*k,5.07*k,white,-sign*.46,box);
      for(let j=1;j<=13;j++){
        const u=x+j*.212*k*sign,v=y+(3.863-j*.106)*k;
        bulb(u,v,z+2.503*k,.086*k,j%3?0xffce71:0xfff7c2);
        if(rnd()<.41)part(u,v+.25*k,z+2.504*k,.04*k,(.25+rnd()*.41)*k,.03*k,white);
      }
    }
    for(let j=0;j<7;j++)part(x,y+(3+j*.15)*k,z,(4.8-j*.65)*k,.17*k,4*k,paint);
    part(x+1.55*k,y+3.53*k,z,.62*k,2*k,.7*k,wood);
  }
  if(hill)fireHall(kit,-12.2,floor(14)+.05,15.63,.582);
  else cabin(-8,14,1.33,0x246671);
  for(const x of [-24,-13,-4,9,22]){
    if(hill||Math.abs(x)>6)cabin(x,(hill?-46:-24)-rnd()*7,.89+rnd()*.56,rnd()>.43?0x27665f:0x96363b);
  }
  function sign(text,x,z){
    const map=texture(512,104,c=>{
      c.fillStyle='#163445';c.fillRect(0,0,512,104);c.strokeStyle='#fee7bb';c.lineWidth=4;c.strokeRect(6,6,500,92);
      c.fillStyle='#fee7bb';c.font='600 56px Barlow, sans-serif';c.textAlign='center';c.fillText(text,256,73,475);
    });
    const plank=new T.Mesh(new T.PlaneGeometry(4.9,1),new T.MeshBasicMaterial({map}));
    plank.position.set(x,floor(z)+3.36,z);scene.add(plank);
    for(const dx of [-1.92,1.92])part(x+dx,floor(z)+1.9,z-.09,.15,4.1,.14,wood);
    part(x,floor(z)+3.94,z,5.2,.16,.46,white);
  }
  if(!hill)sign('EAGLE RIVER',-6.44,17.36);
  const lamps=[],ice=lakeIce(maps,hill);
  const post=new T.CylinderGeometry(.43,.5,1,10);
  const frame=new T.CylinderGeometry(.48,.36,1,8);
  const cap=new T.CylinderGeometry(.132,.5,1,8);
  const hoop=new T.TorusGeometry(.107,.013,5,15);
  const olive=0x362c2c;
  for(const side of [-1,1])for(let i=0;i<lanternRows;i++){
    const z=walkLength*(1-i/(lanternRows-1)),y=floor(z);
    const x=torchX(hill,side,z);
    part(x,y+.48,z,.154,1.25,.154,wood,0,post);
    part(x,y+.97,z,.204,.076,.204,olive,0,post);
    part(x,y+1.066,z,.39,.136,.39,metal,0,frame);
    const glass=hill?new T.MeshBasicMaterial():lamp;
    part(x,y+1.32,z,.398,.386,.398,0xffe3a7,0,frame,glass);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
      part(x+dx*.177,y+1.32,z+dz*.177,.025,.409,.025,olive,-.118*dx,cube,solid,.118*dz);
    }
    part(x,y+1.523,z,.521,.047,.521,metal,0,frame);
    part(x,y+1.624,z,.574,.176,.574,olive,0,cap);
    part(x,y+1.662,z,.461,.134,.461,white,0,cap);
    part(x,y+1.73,z,.142,.068,.142,metal,0,post);
    part(x,y+1.838,z,1,1,1,metal,0,hoop);
    const shine=halo(x,y+1.33,z+.21,2.82,0xff9d41);
    shine.material.opacity=.68;
    if(hill)lamps.push({i,glass,shine});
    if(!hill&&side===1)part(x-.69,y+.248,z,.87,.51,.67,white,0,box,ice);
  }
  // The sled follows the grade of the same snow mesh as the paw contacts.
  const sled=new T.Group(),skaters=[];scene.add(sled);
  function plank(x,y,z,w,h,d,color){
    const m=new T.Mesh(box,new T.MeshPhongMaterial({color}));
    m.scale.set(w,h,d);m.position.set(x,y,z);sled.add(m);return m;
  }
  if(hill){
    // Curled steel runners, a slatted ash deck, crossbars and pull cord.
    function tube(points,r,color){
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const m=new T.Mesh(new T.TubeGeometry(path,24,r,8),new T.MeshPhongMaterial({color}));
      sled.add(m);
    }
    for(const side of [-1,1]){
      const x=.42*side;
      tube([[x,.055,1.26],[x,.055,-1.04],[x,.095,-1.27],[x,.258,-1.42],[x,.41,-1.34],[x,.413,-1.04]],.044,0xd6251d);
      for(const dz of [-.67,.7])plank(x,.21,dz,.074,.35,.087,0xb32823).rotation.x=dz*.23;
    }
    for(let j=-2;j<=2;j++){
      plank(j*.216,.4,0,.194,.077,2.28,j%2?0xe84a1c:0xbd1e19);
      for(const z of [-.73,.78])plank(j*.216,.443,z,.04,.014,.04,0xecd2a7);
    }
    for(const z of [-.73,.78])plank(0,.33,z,1.13,.084,.17,birch);
    plank(0,.451,-1.04,1.39,.076,.152,0xd29556);
    tube([[-.61,.47,-1.04],[-.59,.18,-1.56],[0,.065,-1.85],[.59,.18,-1.56],[.61,.47,-1.04]],.023,0x9c693d);
    const y=floor(-35);
    part(0,y+.62,-35,26,.16,14,white,0,cube,ice);
    for(let j=-8;j<=8;j++){
      part(j*1.5,y+1.32,-27.85,.041,1.22,.041,0x919aa6);
      part(j*1.5,y+.749,-27.75,1.49,.146,.08,0xe2ae56);
    }
    for(const side of [-1,1]){
      part(side*13,y+1,-35,.25,1.8,14,white);
      part(0,y+1,-35+side*7,26,1.8,.25,white);
      part(0,y+1.91,-35+side*7,26,.1,.3,0xb13e39);
      for(const z of [-27,-42]){
        const x=side*(z===-27?11:8);
        part(x,y+5,z,.18,10,.18,metal);part(x,y+10,z,2.1,.16,.3,metal);
        for(const dx of [-.69,0,.69]){
          bulb(x+dx,y+9.78,z,.51,0xffefbb);halo(x+dx,y+9.78,z+.3,5,0xffb648,true);
        }
      }
    }
    for(let i=0;i<8;i++){
      const person=new T.Group();scene.add(person);
      const piece=(geo,color,x,dy,w,h,d)=>{
        const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}));
        mesh.scale.set(w,h,d);mesh.position.set(x,dy,0);person.add(mesh);return mesh;
      };
      const tint=[0xc53236,0x19314f,0xeaa234,0x1b6666][i%4];
      piece(ball,tint,0,1.09,.58,.88,.47);
      piece(ball,0xc18462,.06,1.59,.36,.4,.37);
      piece(ball,metal,.06,1.74,.43,.26,.43);
      piece(ball,white,.05,1.89,.12,.12,.12);
      piece(ball,white,0,1.39,.46,.14,.44);
      const feet=shadow(1.94,1.15,.82);
      const legs=[];
      for(const side of [-1,1]){
        const leg=new T.Group();leg.position.set(side*.119,.83,0);person.add(leg);
        const trouser=piece(box,metal,0,-.355,.16,.746,.199);
        const boot=piece(box,0x181526,0,-.735,.171,.157,.31);
        boot.position.z=.043;leg.add(trouser,boot);legs.push(leg);
        piece(ball,tint,side*.33,1.06,.19,.6,.2).rotation.z=side*.58;
      }
      person.scale.setScalar(.86+rnd()*.21);
      skaters.push({person,legs,feet});
    }
    cabin(16.5,-34,1.23,0xae3a31);cabin(-17,-33,1.24,0x215e69);
  }
  const keystone=new T.Mesh(box,ice);
  if(!hill){
    function wall(x,z,n,m,base=0){
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
        if(j===m-1&&i%2)continue;
        const col=new T.Color().setScalar(.83+.23*rnd());
        part(x+(i-(n-1)/2)*.9,base+.3+j*.6,z+.056*rnd(),.897,.603,2.34,col,0,box,ice);
      }
    }
    wall(0,-15,5,3,4.8);
    for(const side of [-1,1]){
      wall(3.48*side,-14.87,3,10);
      wall(6.45*side,-14.2,5,15);
      wall(11.5*side,-15,7,8);
      part(side*6.45,9.9,-14,.08,3,.08,metal);
      part(side*6.45+.8,10.83,-14,1.63,.81,.12,0xe4454d,-.09);
      for(let j=0;j<3;j++){
        part(side*6.45,2.2+j*2.2,-12.99,.43,1.14,.12,0x283574);
        halo(side*6.45,1.7+j*2.2,-12.8,5.7,0x643fff,true);
      }
      for(let j=0;j<5;j++){
        const a=j*Math.PI/10;
        part(side*Math.cos(a)*2.43,2.1+Math.sin(a)*2.43,-13.69,.86,.74,2.38,0xd6ffff,a*side,box,ice);
      }
      halo(side*2.45,1.55,-12,6.4,0x32c5ff,true);
      halo(side*9.5,1.4,-13,7,0x536dff,true);
      part(side*4.1,.07,-9,1.37,.13,2.27,0xb0eaff);
    }
    keystone.position.set(0,4.58,-13.68);keystone.scale.set(.75,.84,2.42);scene.add(keystone);
    halo(0,4.58,-12.3,3,0x8aefff,true);
    halo(0,1.3,-16,5,0xffaa48,true);
  }
  build(scene);
  const light=new T.PointLight(0xa9dfff,0,34,1.5);
  light.position.set(0,hill?2:4,hill?-31:-8);scene.add(light);
  const flakes=new T.BufferGeometry();
  flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1600},()=>[rnd()*60-30,rnd()*31-5,rnd()*86-55]).flat(),3));
  const snowflakes=new T.Points(flakes,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`
      uniform float time;
      varying float opacity;
      void main(){
        float speed=fract(position.z*37.);
        vec3 p=position;
        p.x+=sin(time*.56+p.z)*.68;
        p.y=mod(p.y-time*(.46+.53*speed),31.)-7.;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((22.+26.*speed)/-v.z,1.,9.);
        opacity=smoothstep(.52,3.,-v.z)*(.26+.48*speed);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        gl_FragColor=vec4(.89,.93,1.,opacity*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
      }`
  }));
  scene.add(snowflakes);
  return {scene,crew,dispose(){dispose(scene);landscape.dispose();},
    update(s,reduce){
      landscape.update(s,reduce);
      if(wave)wave(s.time,reduce);
      for(const {i,glass,shine} of lamps){
        shine.visible=i<s.rows;
        glass.color.setHex(shine.visible?0xffffff:0x697cac);
      }
      snowflakes.material.uniforms.time.value=reduce?0:s.time;
      skaters.forEach(({person,legs,feet},i)=>{
        const time=reduce?0:s.time,angle=i*Math.PI*.25+time*.24;
        person.position.set(9*Math.sin(angle),floor(-35)+.71,-35+4*Math.cos(angle));
        feet.position.copy(person.position);feet.position.y+=.009;
        person.rotation.y=angle+1.57;person.rotation.z=-.08+.06*Math.cos(time*4+i);
        legs.forEach((leg,j)=>{leg.rotation.z=(j?1:-1)*(.18+.139*Math.cos(time*4+i));leg.rotation.x=(j?1:-1)*.392*Math.sin(time*4+i);});
      });
      glow.visible=s.light>0;
      glow.children.forEach(m=>m.material.opacity=s.light*.76);
      light.intensity=s.light*(hill?310:86);
      keystone.visible=s.lit;
      ice.uniforms.power.value=s.light;
      const moving=s.stage==='ride'||s.ride===1;
      sled.visible=hill;sled.position.set(moving?0:1.34,floor(moving?s.z:-.18),moving?s.z:-.18);
      sled.rotation.x=-Math.atan(floor(sled.position.z+.5)-floor(sled.position.z-.5));
      runners.visible=hill;
      runners.position.copy(sled.position);runners.position.y+=.036;
      runners.rotation.x=-Math.PI/2+sled.rotation.x;
      paws.position.set(s.x,floor(s.z)+.047,s.z);paws.rotation.x=-Math.PI/2-Math.atan(floor(s.z+.5)-floor(s.z-.5));
      pal.rotation.x=paws.rotation.x;
      pal.visible=s.friend;pal.position.set(s.x-1.28,floor(s.z+.82)+.056,s.z+.82);
    }};
}
