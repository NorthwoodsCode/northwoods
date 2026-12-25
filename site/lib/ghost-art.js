import * as T from '../vendor/three.module.min.js';
import {glow} from './weapons.js';
import {cast} from './people.js';
import {ghostForm,ghostPerson} from './ghost-forms.js';

const {cos,sin}=Math;
const pose=new T.Object3D();
const pool=[],parts=[];

// Each instance is a soft ellipsoid. Sort translucent layers back to
// front in camera space, including the trail left at old world positions.
function layers(p,camera,reduce){
  parts.length=0;
  const f=sin(p.yaw),g=cos(p.yaw),view=camera.matrixWorldInverse.elements;
  function put(x,y,z,w,h,d,color,alpha=1,roll=0,pitch=0){
    const layer=pool[parts.length]??={matrix:new T.Matrix4()};
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    pose.rotation.set(pitch,p.yaw,roll,'YXZ');pose.updateMatrix();
    layer.matrix.copy(pose.matrix);
    layer.depth=x*view[2]+y*view[6]+z*view[10];
    layer.alpha=alpha;layer.color=color;
    parts.push(layer);
  }
  ghostForm(p,(x,y,z,...dims)=>put(p.x+x*g+z*f,p.y+y,p.z+z*g-x*f,...dims));
  if(!reduce)for(const [i,q] of p.trail.entries()){
    const u=i/9,r=.55+u*.82;
    put(q.x+.18*sin(p.phase*2+i),q.y+.2+u*.27,q.z,r,r*.61,r,0x96ecff,.14*(1-u));
  }
  return parts.sort((a,b)=>a.depth-b.depth);
}
export function ghostOpacity(p,vision,reduce){
  const ripple=reduce?0:.051*sin(p.phase*3.4)+.026*sin(p.phase*8.2);
  return p.alpha*((vision?.91:.655)+ripple);
}

// One instanced draw and a soft pool of light per apparition. Allocate
// these lazily so an entire day without an encounter costs no draw calls.
function spirit(parent){
  const geometry=new T.SphereGeometry(.5,12,9),limit=96;
  const opacity=new T.InstancedBufferAttribute(new Float32Array(limit),1);
  geometry.setAttribute('opacityScale',opacity);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float opacityScale;
      varying vec4 paint;
      varying vec3 direction;
      void main(){
        mat3 m=mat3(instanceMatrix);
        vec3 n=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        direction=normalize(normalMatrix*m*n);
        paint=vec4(instanceColor,opacityScale);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 paint;
      varying vec3 direction;
      void main(){
        vec3 n=normalize(direction);
        float rim=pow(1.-abs(n.z),2.);
        vec3 col=paint.rgb*(.83+.17*n.y)+vec3(.32,.76,1.)*rim;
        gl_FragColor=vec4(col,paint.a*(.87+.28*rim));
        #include <colorspace_fragment>
      }`
  });
  const body=new T.InstancedMesh(geometry,material,limit),color=new T.Color();
  const light=glow(parent),figures=cast(body,true);
  body.frustumCulled=false;parent.add(body);
  return (p,camera,vision,reduce)=>{
    figures.begin();body.visible=!!p;
    if(!p){light(0,0,0,1,0,0);return;}
    const alpha=ghostOpacity(p,vision,reduce);
    light(p.x,p.y+1,p.z,2.1,0x67deff,alpha*(vision?.94:.54),.75);
    const human=ghostPerson(p);
    if(human){
      human.distance=camera.position.distanceTo(p);
      const {mesh}=figures.actor(human);
      mesh.material.opacity=alpha;
    }
    body.count=0;
    for(const q of layers(p,camera,reduce)){
      body.setMatrixAt(body.count,q.matrix);
      body.setColorAt(body.count,color.setHex(q.color));
      opacity.setX(body.count++,q.alpha*alpha);
    }
    opacity.needsUpdate=body.instanceMatrix.needsUpdate=body.instanceColor.needsUpdate=true;
  };
}
export function haunting(parent){
  const models=[];
  return (s,camera,reduce)=>{
    const active=s.ghosts?.active;
    while(models.length<(active?.length??0))models.push(spirit(parent));
    for(let i=0;i<models.length;i++)models[i](active?.[i],camera,s.vision,reduce);
  };
}

// Project the three radius vectors, then take the major and minor axes
// of their screen ellipse. Skis, poles and paws turn with the actor.
export function drawGhost(ctx,p,point,camera,vision,reduce,people){
  const alpha=ghostOpacity(p,vision,reduce);
  const [x,y]=point(p.x,p.y+1,p.z);
  const radius=2.1*(point(p.x,p.y,p.z)[1]-y);
  if(!(radius>0))return;
  ctx.save();
  const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,'#79edff83');glow.addColorStop(1,'#87caff00');
  ctx.globalAlpha=alpha;ctx.fillStyle=glow;
  ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
  const human=ghostPerson(p);
  if(human)people.draw(ctx,human,point,camera);
  for(const q of layers(p,camera,reduce)){
    const e=q.matrix.elements,[u,v]=point(e[12],e[13],e[14]);
    let xx=0,xy=0,yy=0;
    for(let i=0;i<12;i+=4){
      const [a,b]=point(e[12]+e[i]/2,e[13]+e[i+1]/2,e[14]+e[i+2]/2);
      xx+=(a-u)**2;xy+=(a-u)*(b-v);yy+=(b-v)**2;
    }
    const gap=Math.hypot(xx-yy,2*xy);
    const w=Math.sqrt((xx+yy+gap)/2),h=Math.sqrt(Math.max(0,(xx+yy-gap)/2));
    ctx.globalAlpha=alpha*q.alpha;
    ctx.fillStyle='#'+q.color.toString(16).padStart(6,'0');
    ctx.beginPath();ctx.ellipse(u,v,w,h,.5*Math.atan2(2*xy,xx-yy),0,Math.PI*2);ctx.fill();
    if(w>3&&h>2){
      ctx.globalAlpha*=.52;ctx.strokeStyle='#c3f7ff';ctx.lineWidth=.8;ctx.stroke();
    }
  }
  ctx.restore();
}
