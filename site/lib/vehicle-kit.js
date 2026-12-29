import * as T from '../vendor/three.module.min.js';

function roundedBlock(radius=.09){
  const g=new T.BoxGeometry(1,1,1,4,4,4);
  const {position,normal}=g.attributes,v=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    n.copy(v).clampScalar(-.25,.25).multiplyScalar(2-4*radius);
    v.sub(v.clone().clampScalar(-.25,.25)).normalize();
    n.addScaledVector(v,radius);
    position.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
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
export function vehicleKit(){
  const scene=new T.Group();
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
  // Batch rigid parts into a handful of draw calls per vehicle.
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
