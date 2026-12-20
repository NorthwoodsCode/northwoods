import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {trailHeight,walkLength,lanternRows} from './winter-lights.js';
import {sky} from './winter-prints.js';

export function tourCamera(camera,s){
  const narrow=Math.max(0,1-camera.aspect);
  const distance=6.85+narrow*7;
  const slope=(s.floor(0,s.z+2)-s.floor(0,s.z-2))/4;
  const y=s.floor(0,s.z);
  const crest=s.hill?T.MathUtils.smoothstep(5-s.z,0,5):0;
  camera.position.set(s.x+Math.sin(s.angle)*distance, y+2.64+crest*1.55+Math.max(0,slope)*3+narrow,
    s.z+Math.cos(s.angle)*distance);
  camera.lookAt(s.x*.55,y+1.88-crest*1.05+narrow*.41,s.z-3);
  camera.near=.07;camera.far=146;camera.fov=(s.hill?61:69)+narrow*31;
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
export function winterScene(hill){
  const scene=new T.Scene(),rnd=seedStream(hill?782:452);
  const floor=z=>trailHeight(hill,z);
  const backdrop=texture(1000,560,c=>sky(c));
  scene.background=backdrop;scene.fog=new T.FogExp2(0x7f8dc0,.017);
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
  const paws=shadow(2.8,4,.94),pal=shadow(2.5,3.2,.86);
  // Batch rigid parts into a handful of draw calls per town.
  const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,9),ball=new T.SphereGeometry(.5,12,8);
  const solid=new T.MeshLambertMaterial(),lamp=new T.MeshBasicMaterial(),batches=new Map();
  function part(x,y,z,w,h,d,col,roll=0,geo=cube,mat=solid,tilt=0,yaw=0){
    if(!batches.has(mat))batches.set(mat,new Map());
    const group=batches.get(mat);
    if(!group.has(geo))group.set(geo,[]);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'));
    group.get(geo).push([new T.Matrix4().compose(new T.Vector3(x,y,z),rot,new T.Vector3(w,h,d)),new T.Color(col)]);
  }
  const bulb=(x,y,z,r,col)=>part(x,y,z,r,r,r,col,0,ball,lamp);
  const snow=new T.PlaneGeometry(156,120,184,192);snow.rotateX(-Math.PI/2);snow.translate(0,0,-19);
  const positions=snow.attributes.position,colors=[];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i),side=Math.max(Math.abs(x)-3.4,0);
    const drift=Math.min(side/6,1)*(.42+.3*Math.cos(x*.6+z*.32)+.23*Math.sin(z*.55-x*.28));
    positions.setY(i,floor(z)+drift-.025);
    const col=new T.Color(0x94aace).lerp(new T.Color(0xf4f6ff),.23+.21*Math.sin(x*.37+z*.44)+rnd()*.11);
    if(Math.abs(x)<2.8&&z>0)col.lerp(new T.Color(0xecdecc),.33);
    colors.push(col.r,col.g,col.b);
  }
  snow.setAttribute('color',new T.Float32BufferAttribute(colors,3));snow.computeVertexNormals();
  scene.add(new T.Mesh(snow,new T.MeshLambertMaterial({vertexColors:true})));
  function fir(x,z,h){
    const y=floor(z);
    part(x,y+h*.25,z,.032*h,h*.5,.032*h,wood);
    for(let j=0;j<6;j++){
      const r=(.44-j*.058)*h,mid=y+h*(.26+j*.12);
      part(x,mid,z,r,.31*h,r,0x163047,0,cone);
      part(x,mid+h*.034,z,r*.91,.29*h,r*.91,j%2?0x94abd1:0xadbfe2,0,cone);
    }
  }
  for(let i=0;i<288;i++){
    const z=rnd()*99-68,x=(rnd()-.5)*138;
    if(Math.abs(x)<(z>2?12:27)&&z>(hill?-54:-36))continue;
    fir(x,z,5+14*rnd());
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const z=26-i*3;
      if(side<0&&z>10&&z<24)continue;
      fir(side*(6+rnd()*3+Math.max(0,-z)*.84),z,5+6*rnd());
    }
  }
  function cabin(x,z,scale,paint){
    const y=floor(z)+.16,k=scale;
    part(x,y+1.52*k,z,5*k,3*k,4*k,paint);
    for(let i=0;i<10;i++)part(x,y+(.24+i*.3)*k,z,5.15*k,.052*k,4.08*k,wood);
    part(x,y+1.15*k,z+2.07*k,1*k,2.25*k,.12*k,wood);
    for(const sign of [-1,1]){
      const u=x+1.6*k*sign;
      part(u,y+1.65*k,z+2.1*k,1.03*k,1.15*k,.125*k,0xffbf6c,0,cube,lamp);
      part(u,y+1.65*k,z+2.18*k,.07*k,1.15*k,.1*k,wood);
      part(u,y+1.65*k,z+2.18*k,1.03*k,.07*k,.1*k,wood);
      halo(u,y+1.65*k,z+2.32*k,3.7*k,0xff903d);
      part(x+1.38*k*sign,y+3.45*k,z,3.32*k,.38*k,4.94*k,white,-sign*.46);
    }
    for(let j=0;j<7;j++)part(x,y+(3+j*.15)*k,z,(4.8-j*.65)*k,.17*k,4*k,paint);
    part(x+1.55*k,y+3.53*k,z,.62*k,2*k,.7*k,wood);
  }
  cabin(-8,14,1.33,hill?0xa63837:0x246671);
  for(let i=0;i<7;i++)cabin(-24+8*i,(hill?-46:-24)-rnd()*6,1.1+rnd()*.42,i%2?0x27665f:0x96363b);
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
  sign(hill?'CONOVER   •   DEPOT':'EAGLE RIVER',-6.44,17.36);
  if(hill){
    // Parked engine and a greeter beside the start. Keep Timber's lane clear.
    const x=-4.58,z=21.92,y=floor(z)+.12,red=0xd32824,chrome=0xb9c5cf;
    const truck=(dx,dy,dz,w,h,d,color)=>part(x+dx,y+dy,z+dz,w,h,d,color);
    truck(0,1.42,-2.32,2.86,1.85,4.6,red);
    truck(0,2.26,-1.16,2.86,1.74,2.34,red);
    truck(0,2.73,-1.17,2.91,.84,2.41,white);
    truck(0,2.36,-1.14,2.96,.77,2.42,metal);
    truck(0,2.36,.085,.08,.82,.07,chrome);
    truck(0,.63,.12,3.12,.29,.38,chrome);
    truck(0,1.05,.06,1.55,.66,.18,metal);
    for(let i=0;i<5;i++)truck(0,.81+i*.12,.16,1.42,.043,.05,chrome);
    for(const side of [-1,1]){
      truck(side*1.31,.45,-1,.44,1,.91,metal);
      truck(side*1.31,.45,-3.85,.44,1,.91,metal);
      truck(side*1.55,2.31,-.29,.2,.42,.18,chrome);
      truck(side*1.47,1.45,-2.33,.1,.15,4.53,0xffd16e);
      truck(side*1.46,1.9,-3.55,.1,.54,1.93,chrome);
      for(const dx of [.95,1.22])bulb(x+dx*side,y+1.01,z+.13,.23,0xffe8b5);
      halo(x+1.1*side,y+1.01,z+.24,1.37,0xffba63);
      part(x+.89*side,y+3.27,z-.65,.72,.23,.3,0xff3c24,0,cube,lamp);
    }
    const name=texture(512,96,c=>{
      c.fillStyle='#b71d20';c.fillRect(0,0,512,96);
      c.fillStyle='#fff2c0';c.font='600 67px Barlow, sans-serif';c.textAlign='center';
      c.fillText('CONOVER FIRE',256,70,482);
    });
    const label=new T.Mesh(new T.PlaneGeometry(2.58,.49),new T.MeshBasicMaterial({map:name}));
    label.position.set(x,y+1.67,z+.07);scene.add(label);
    const u=-2.28;
    for(const side of [-1,1]){
      part(u+side*.158,y+.33,z,.24,.74,.31,metal);
      part(u+side*.158,y+.19,z,.26,.095,.33,0xffd945);
      part(u+side*.158,y-.01,z+.05,.28,.2,.43,metal);
      part(u+side*.392,y+1,z,.19,.7,.29,metal,side===1?-.77:-.21);
    }
    part(u,y+.98,z,.64,.79,.49,metal);
    for(const dy of [.72,1.23])part(u,y+dy,z,.66,.093,.51,0xffdf53);
    part(u,y+1.53,z,.41,.48,.42,0xc68768,0,ball);
    part(u,y+1.76,z,.57,.44,.54,0xffbc18,0,ball);
    part(u,y+1.68,z,.74,.089,.71,0xffcf21);
    part(u,y+1.82,z+.26,.15,.19,.04,metal);
    part(u+.58,y+1.39,z,.19,.56,.22,metal,.15);
    part(u+.55,y+1.61,z,.21,.1,.25,0xffdf53);
    part(u+.51,y+1.78,z,.2,.32,.2,metal,0,ball);
  }
  const lamps=[];
  for(const side of [-1,1])for(let i=0;i<lanternRows;i++){
    const z=walkLength*(1-i/(lanternRows-1)),y=floor(z);
    const x=hill&&side<0&&i===0?-6.24:side*(3.35+.35*Math.sin(z*.26));
    part(x,y+.57,z,.16,1.37,.16,wood);
    const glass=hill?new T.MeshBasicMaterial():lamp;
    part(x,y+1.34,z,.35,.5,.35,0xffde8e,0,cube,glass);
    part(x,y+1.71,z,.77,.37,.77,metal,0,cone);
    const shine=halo(x,y+1.38,z+.21,2.5,0xffac47);
    if(hill)lamps.push({i,glass,shine});
    if(!hill&&side===1)part(x-.63,y+.21,z,.87,.44,.67,0x83ddfa);
  }
  // The sled follows the grade of the same snow mesh as the paw contacts.
  const sled=new T.Group(),skaters=[];scene.add(sled);
  function plank(x,y,z,w,h,d,color){
    const m=new T.Mesh(cube,new T.MeshLambertMaterial({color}));
    m.scale.set(w,h,d);m.position.set(x,y,z);sled.add(m);return m;
  }
  if(hill){
    for(const side of [-1,1]){
      plank(.42*side,.075,0,.085,.095,2.52,0x8d201f);
      plank(.42*side,.2,-1.32,.085,.12,.47,0xff3724).rotation.x=.56;
      for(const dz of [-.67,.7])plank(.42*side,.21,dz,.09,.35,.11,0xb32823);
      for(let i=-48;i<58;i++){
        const z=i*.5,tilt=-Math.atan(floor(z+.5)-floor(z-.5));
        const x=side*.42+(z>0?.56*Math.sin(z*.47):0);
        part(x,floor(z)+.006,z,.074,.02,.55,0x687fab,0,cube,solid,tilt,z>0?.255*Math.cos(z*.47):0);
      }
    }
    for(let j=-2;j<=2;j++)plank(j*.216,.4,0,.19,.088,2.28,j%2?0xf33624:0xff5237);
    for(const z of [-.73,.78])plank(0,.33,z,1.13,.084,.17,birch);
    const y=floor(-35);
    part(0,y+.62,-35,26,.16,14,0x89cbe6);
    for(let i=0;i<17;i++)part((rnd()-.5)*20,y+.708,-30-rnd()*10,2+rnd()*4,.01,.06,0xc8ecfe);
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
      const legs=[];
      for(const side of [-1,1]){
        legs.push(piece(cube,metal,side*.14,.38,.15,.76,.18));
        piece(ball,tint,side*.33,1.06,.19,.6,.2).rotation.z=side*.58;
      }
      person.scale.setScalar(.86+rnd()*.21);
      skaters.push({person,legs});
    }
    cabin(16.5,-34,1.23,0xae3a31);cabin(-17,-33,1.24,0x215e69);
  }
  const ice=texture(128,64,c=>{
    const grad=c.createLinearGradient(0,0,15,64);
    for(const [v,col] of [[0,'#ffffff'],[.13,'#d6f8ff'],[.68,'#93b6eb'],[1,'#6086c9']])grad.addColorStop(v,col);
    c.fillStyle=grad;c.fillRect(0,0,128,64);
    for(let i=0;i<32;i++){
      c.fillStyle='#ffffff27';c.beginPath();c.moveTo(rnd()*128,rnd()*64);
      c.lineTo(rnd()*128,64);c.lineTo(128,rnd()*64);c.fill();
    }
    c.strokeStyle='#edffff';c.lineWidth=3;c.strokeRect(1,1,126,62);
  });
  const walls=[0x77dfff,0xb18fff,0x6fcfff].map(()=>new T.MeshBasicMaterial({map:ice}));
  const keystone=new T.Mesh(cube,walls[0]);
  if(!hill){
    function wall(x,z,n,m,idx,base=0){
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
        if(j===m-1&&i%2)continue;
        const col=new T.Color().setScalar(.72+.28*rnd());
        part(x+(i-(n-1)/2)*.9,base+.3+j*.6,z,.88,.58,2.34,col,0,cube,walls[idx]);
      }
    }
    wall(0,-15,5,3,0,4.8);
    for(const side of [-1,1]){
      wall(3.48*side,-14.87,3,10,0);
      wall(6.45*side,-14.2,5,15,1);
      wall(11.5*side,-15,7,8,2);
      part(side*6.45,9.9,-14,.08,3,.08,metal);
      part(side*6.45+.8,10.83,-14,1.63,.81,.12,0xe4454d,-.09);
      for(let j=0;j<3;j++){
        part(side*6.45,2.2+j*2.2,-12.99,.43,1.14,.12,0x283574);
        halo(side*6.45,1.7+j*2.2,-12.8,5.7,0x643fff,true);
      }
      for(let j=0;j<5;j++){
        const a=j*Math.PI/10;
        part(side*Math.cos(a)*2.43,2.1+Math.sin(a)*2.43,-13.69,.86,.74,2.38,0xd6ffff,a*side,cube,walls[0]);
      }
      halo(side*2.45,1.55,-12,6.4,0x32c5ff,true);
      halo(side*9.5,1.4,-13,7,0x536dff,true);
      part(side*4.1,.07,-9,1.37,.13,2.27,0xb0eaff);
    }
    keystone.position.set(0,4.58,-13.68);keystone.scale.set(.75,.84,2.42);scene.add(keystone);
    halo(0,4.58,-12.3,3,0x8aefff,true);
    halo(0,1.3,-16,5,0xffaa48,true);
  }
  for(const [mat,batch] of batches)for(const [geo,instances] of batch){
    const mesh=new T.InstancedMesh(geo,mat,instances.length);
    instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    scene.add(mesh);
  }
  const light=new T.PointLight(0xa9dfff,0,34,1.5);
  light.position.set(0,hill?2:4,hill?-31:-8);scene.add(light);
  const flakes=new T.BufferGeometry();
  flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1600},()=>[rnd()*60-30,rnd()*31-5,rnd()*86-55]).flat(),3));
  const snowflakes=new T.Points(flakes,new T.PointsMaterial({color:white,transparent:true,opacity:.68,size:.055}));
  scene.add(snowflakes);
  return {scene,dispose(){dispose(scene);backdrop.dispose();ice.dispose();},
    update(s,reduce){
      for(const {i,glass,shine} of lamps){
        shine.visible=i<s.rows;
        glass.color.setHex(shine.visible?0xffffff:0x4c648d);
      }
      snowflakes.position.y=reduce?0:-(s.time*.72%18);
      skaters.forEach(({person,legs},i)=>{
        const time=reduce?0:s.time,angle=i*Math.PI*.25+time*.24;
        person.position.set(9*Math.sin(angle),floor(-35)+.71,-35+4*Math.cos(angle));
        person.rotation.y=angle;person.rotation.z=-.08+.06*Math.cos(time*4+i);
        legs.forEach((leg,j)=>{leg.rotation.z=(j?1:-1)*(.36+.25*Math.cos(time*4+i));});
      });
      glow.visible=s.light>0;
      glow.children.forEach(m=>m.material.opacity=s.light*.76);
      light.intensity=s.light*(hill?310:86);
      keystone.visible=s.lit;
      walls.forEach((m,i)=>m.color.setHex(0x95afc0).lerp(new T.Color([0x66edff,0xc190ff,0x859bff][i]),Math.min(1,Math.max(0,s.light*2-i*.5))));
      const moving=s.stage==='ride'||s.ride===1;
      sled.visible=hill;sled.position.set(moving?0:1.34,floor(moving?s.z:-.18),moving?s.z:-.18);
      sled.rotation.x=-Math.atan(floor(sled.position.z+.5)-floor(sled.position.z-.5));
      paws.position.set(s.x,floor(s.z)+.047,s.z);paws.rotation.x=-Math.PI/2+sled.rotation.x;
      pal.visible=s.friend;pal.position.set(s.x-1.28,floor(s.z+.82)+.056,s.z+.82);
    }};
}
