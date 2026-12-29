import * as T from '../vendor/three.module.min.js';
import {support,ground,distance} from './region.js';
import {boards,reflectors,signPanel,routeMarks} from './road-guide.js';

// Interpolate signed distance for fine centre stripes and unsigned
// distance at forks, where the two centreline normals can disagree.
export const highwayPaint=`
  if(highway.x<5.2){
    float lane=highway.x,center=max(abs(highway.y),lane-.42);
    float aa=clamp(.55*fwidth(lane),.022,.14);
    float tires=1.-smoothstep(.06,.31,abs(abs(lane-1.67)-.79)+.08*powder);
    float gravel=lane+.17*(dust-.4)+.075*drift;
    float paint=(1.-smoothstep(.051,.051+aa,abs(center-.128)))*(1.-smoothstep(.83,1.18,lane));
    float edgeLine=1.-smoothstep(.049,.049+aa,abs(lane-3.08));
    vec3 asphalt=vec3(.139,.178,.219)*light*(.81+.54*dust+.26*pale-.23*tires)*paving(q,d,4.);
    float sheen=pow(1.-abs(ray.y),3.)*(.15+.47*climate.z)*(.63+powder);
    asphalt=mix(asphalt,winterHaze()*.54,sheen);
    float wear=.66+.32*pale;
    asphalt=mix(asphalt,vec3(.94,.57,.086)*light,paint*wear*(1.-highway.z));
    asphalt=mix(asphalt,vec3(.91,.95,.91)*light,edgeLine*wear);
    vec3 shoulder=season>0.?vec3(.31,.265,.208)*light:snow*.74;
    asphalt=mix(asphalt,shoulder*(.81+.47*dust),smoothstep(3.26,3.59,gravel));
    if(season==0.){
      float driftLine=smoothstep(3.38,4.15,gravel+.52*powder);
      asphalt=mix(asphalt,snow*(.94-.31*smoothstep(4.23,4.75,gravel)),driftLine);
    }
    color=mix(asphalt,color,smoothstep(4.12,4.95,gravel));
  }`;

export function driveArt(group){
  const poleGeo=new T.BoxGeometry(),faceGeo=new T.PlaneGeometry(4.6,1.7);
  const steel=new T.MeshStandardMaterial({color:0x677b84});
  const posts=new T.InstancedMesh(poleGeo,steel,boards.length*2+reflectors.length);
  const lens=new T.MeshBasicMaterial({color:0xffc563});
  const studs=new T.InstancedMesh(poleGeo,lens,reflectors.length);
  const unit=new T.Object3D();
  function box(batch,i,x,y,z,w,h,d){
    unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.updateMatrix();
    batch.setMatrixAt(i,unit.matrix);
  }
  reflectors.forEach(({x,z},i)=>{
    const y=ground(x,z);
    box(posts,i,x,y+.53,z,.096,1.22,.096);
    box(studs,i,x,y+1.05,z,.119,.165,.119);
  });
  group.add(posts,studs);
  const faces=boards.map((o,i)=>{
    const {x,z,yaw}=o,y=ground(x,z);
    for(const k of [-1,1]){
      const u=x+k*1.49*Math.cos(yaw),v=z-k*1.49*Math.sin(yaw),base=ground(u,v)-.12;
      const h=y+3.64-base;
      box(posts,reflectors.length+2*i+(k+1)/2,u,base+h*.5,v,.12,h,.12);
    }
    const panel=new T.Mesh(faceGeo,new T.MeshBasicMaterial({color:0xffffff}));
    panel.position.set(x+.09*Math.sin(yaw),y+2.95,z+.09*Math.cos(yaw));
    panel.rotation.y=yaw;panel.visible=false;
    group.add(panel);
    return panel;
  });
  // At most seven arrows, two quads each, in a single dynamic draw.
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(7*12*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  const arrows=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffdb52,side:T.DoubleSide}));
  arrows.frustumCulled=false;group.add(arrows);
  function update(s,photo){
    faces.forEach((panel,i)=>{
      const o=boards[i];
      panel.visible=distance(s,o)<88;
      if(panel.visible&&!panel.material.map){
        const map=new T.CanvasTexture(signPanel(o));
        map.colorSpace=T.SRGBColorSpace;
        panel.material.map=map;panel.material.needsUpdate=true;
      }
    });
    let n=0;
    if(!photo)routeMarks(s,quad=>{
      for(const j of [0,1,2,0,2,3]){
        const {x,z}=quad[j];
        pos.setXYZ(n++,x,support(s,x,z)+.147,z);
      }
    });
    arrows.visible=n>0;
    geo.setDrawRange(0,n);pos.needsUpdate=n>0;
  }
  function dispose(){
    for(const face of faces){
      face.material.map?.dispose();face.material.dispose();
    }
    for(const item of [geo,arrows.material,poleGeo,faceGeo,posts,studs,steel,lens])item.dispose();
  }
  return {update,dispose};
}
