import * as T from '../vendor/three.module.min.js';
import {seedStream} from './moonlight.js';

// Build the body along +X. The elbow leads the wrist on the downstroke,
// with the six outermost flight feathers trailing the leading edge.
function raven(){
  const points=[],wings=[];
  function triangle(a,b,c,wing=0){
    points.push(...a,...b,...c);wings.push(wing,wing,wing);
  }
  const profile=[[-.34,.03,.012,.016],[-.22,.02,.024,.094],[-.1,0,.082,.079],
    [.08,.02,.098,.091],[.16,.084,.059,.068],[.229,.085,.052,.049],[.32,.073,.006,.005]];
  function ring(i,j){
    const [x,y,h,w]=profile[i],a=j*Math.PI/4;
    return [x,y+h*Math.cos(a),w*Math.sin(a)];
  }
  for(let i=1;i<profile.length;i++)for(let j=0;j<8;j++){
    const a=ring(i-1,j),b=ring(i,j),c=ring(i,j+1),d=ring(i-1,j+1);
    triangle(a,b,c);triangle(c,d,a);
  }
  for(const side of [-1,1]){
    const outline=[[.052,-.124,.122],[.21,-.177,.088],[.38,-.15,.18],[.6,-.065,.093],[.65,.016,.063]];
    for(let i=1;i<outline.length;i++){
      const edge=(k,j)=>[outline[k][j],.043,side*outline[k][0]];
      triangle(edge(i-1,1),edge(i,1),edge(i,2),1);
      triangle(edge(i,2),edge(i-1,2),edge(i-1,1),1);
    }
    for(let i=0;i<6;i++){
      const z=.72-.008*i*i,x=.059-i*.049;
      triangle([.085,.043,.43*side],[x,.035,z*side],[x-.048,.043,(z-.06)*side],1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('wing',new T.Float32BufferAttribute(wings,1));
  return g;
}

export function ravenFlock(track){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{age:{value:0}},
    vertexShader:`
      uniform float age;
      attribute float wing;
      varying vec3 point;
      void main(){
        vec3 p=position;
        if(wing>.5){
          float phase=age*(18.+instanceMatrix[1].y*2.)+instanceMatrix[3].z*3.;
          float beat=1.-.78*smoothstep(1.4,2.8,age);
          vec2 turn=.19+beat*vec2(.94,.93)*sin(phase-vec2(.0,.84));
          vec2 span=vec2(min(.32,abs(p.z)),max(0.,abs(p.z)-.32));
          p.y+=dot(span,sin(turn));
          p.z=sign(p.z)*dot(span,cos(turn));
        }
        point=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        vec3 feather=vec3(.012,.019,.033)+vec3(.056,.1,.15)*max(n.y,0.);
        gl_FragColor=vec4(mix(feather,vec3(.14,.28,.39),smoothstep(8.,42.,distance(cameraPosition,point))),1.);
      }`
  });
  const birds=new T.InstancedMesh(raven(),material,8),m=new T.Object3D();
  birds.frustumCulled=false;track.add(birds);
  return (age,x,y,z,side)=>{
    birds.visible=age>=0&&age<4.6;
    if(!birds.visible)return;
    material.uniforms.age.value=age;
    for(let j=0;j<birds.count;j++){
      const a=Math.max(0,age-.098*j);
      m.position.set(x+side*(.87*Math.sin(j)-a*(4.6+.93*Math.sin(7*j))),
        y+.54*Math.sin(j*4)+1.1*a+1.3*(1-Math.exp(-2*a)),
        z-j*.95+a*(.65+1.31*Math.sin(j*3.7)));
      m.rotation.set(.19*Math.cos(a*2+j),side>0?Math.PI+.18:-.18,.21+.44*Math.exp(-2*a));
      m.scale.setScalar(.8+.21*Math.cos(j*2));
      m.updateMatrix();birds.setMatrixAt(j,m.matrix);
    }
    birds.instanceMatrix.needsUpdate=true;
  };
}

// Each source sits on the inner edge of a nearby crown. Sample everything
// from course distance, including release time, to support paused orbits.
export function forestLife(track,chunks,light,low){
  const birds=ravenFlock(track);
  const fly=t=>{
    const side=t<14?1:-1,start=side>0?8.65:18.37;
    birds(t-start,side*8,1.39,-start*10-23.8,side);
  };
  const random=seedStream(293),points=[],motion=[];
  for(const {plants} of chunks)for(const p of plants){
    if(!p.near||p.h<6||p.y>1.6||random()>.27)continue;
    const x=p.x-Math.sign(p.x)*p.h*.14,y=p.y+p.h*.24;
    for(let i=0;i<(low?24:77);i++){
      points.push(x+random()*.77-.38,y+random()*.46,p.z+random()*.39);
      motion.push(random(),random(),random());
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('drift',new T.Float32BufferAttribute(motion,3));
  const powder=new T.Points(g,new T.ShaderMaterial({
    uniforms:{...light,resolutionY:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float course,resolutionY;
      uniform vec2 weather;
      attribute vec3 drift;
      varying float intensity;
      void main(){
        float a=(position.z+course)*.1+.53-drift.z*.19;
        vec3 p=position;
        p.y-=a*a*4.9;
        p.z+=a*(drift.y-.5)*2.;
        p.x+=a*(weather.y*1.4+drift.x-.5-sign(p.x)*1.8);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        intensity=smoothstep(.0,.12,a)*smoothstep(.1,1.,p.y)*(.83-.61*drift.y);
        gl_PointSize=clamp((.013+.074*pow(drift.y,6.))*resolutionY/max(.15,-v.z),1.,26.);
        if(a<0.||p.y<.1)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        float alpha=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.76,.89,1.,intensity*alpha);
      }`
  }));
  powder.frustumCulled=false;track.add(powder);
  // Brief eyeshine well outside the lanes. Each pair blinks as the
  // wolf approaches, then disappears into the branches.
  const glints=[],trees=chunks.flatMap(c=>c.plants).filter(p=>p.near&&p.h>5&&p.y<1);
  const eye=new T.SphereGeometry(.034,6,4);
  for(const z of [-57,-142,-220]){
    const side=z===-142?1:-1;
    const nearby=trees.filter(p=>p.x*side>0);
    const tree=nearby.sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z))[0];
    if(!tree)continue;
    const shine=new T.MeshBasicMaterial({color:0xffb96c,transparent:true,depthWrite:false});
    const pair=new T.Group();track.add(pair);
    pair.position.set(tree.x-.53*side,tree.y+.94,tree.z);
    pair.rotation.y=-side*.55;
    for(const x of [-.099,.099]){
      const lens=new T.Mesh(eye,shine);lens.position.x=x;pair.add(lens);
    }
    glints.push({pair,shine});
  }
  return (time,height,reduce)=>{
    for(const {pair,shine} of glints){
      const d=-pair.position.z-time*10;
      pair.visible=!reduce&&d>1&&d<20;
      const fade=T.MathUtils.smoothstep;
      shine.opacity=.83*fade(d,1,5)*(1-fade(d,13,20))*fade(Math.abs(d-8),.28,.93);
    }
    fly(reduce?0:time);
    powder.visible=!reduce&&time>0;
    powder.material.uniforms.resolutionY.value=height;
  };
}
