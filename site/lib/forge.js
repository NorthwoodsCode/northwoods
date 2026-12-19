import * as T from '../vendor/three.module.min.js';

// Mesh construction stays in the local frame of each joint. Hundreds of screws,
// shutters and scales are batched into one indexed draw per moving rigid part.
const V=(x,y,z)=>new T.Vector3(x,y,z);
const unit=V(0,1,0);
export const iron=0x253043, carbon=0x0b111b, steel=0x51647b, silver=0x94a7b7,
  copper=0xad582f, brass=0xdd9654, amber=0xff9b24, white=0xffeb9c;

function finish(){
  // A tile of two independent noise channels for the direction of machining
  // and the much coarser dusting of ice. Generated once, sampled in part space.
  let seed=3791;
  const map=new Uint8Array(256*256*4);
  for(let i=0;i<map.length;i++){seed=(seed*16807)%2147483647;map[i]=seed%256;}
  const texture=new T.DataTexture(map,256,256);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return new T.ShaderMaterial({
    uniforms:{grain:{value:texture},power:{value:12}},
    vertexShader:`
      attribute vec3 alloy;
      attribute float lamp;
      varying vec3 normalW, world, local, tint;
      varying float circuit;
      void main(){
        local=position;
        normalW=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        tint=alloy;
        circuit=lamp;
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float power;
      varying vec3 normalW, world, local, tint;
      varying float circuit;
      void main(){
        vec2 uv=local.xy+vec2(.53,-.88)*local.z;
        vec3 dust=texture2D(grain,uv*1.4).xyz;
        float cut=texture2D(grain,uv*vec2(.085,3.7)).r;
        float wear=texture2D(grain,uv*.23).g;
        vec3 N=normalize(normalW+ .129*(dust-.5)+vec3(.024,.053,.03)*(cut-.5));
        vec3 V=normalize(cameraPosition-world);
        vec3 R=reflect(-V,N);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float sky=smoothstep(-.24,.65,N.y);
        float polish=.78+cut*.29;
        float lit=max(0.,dot(N,vec3(-.46,.7,-.55)));
        float bright=max(tint.r,max(tint.g,tint.b));
        float shine=(.29+bright*.78)*polish;
        // Soft boxes reflected across curved chamfers, a cool sky and the warm
        // band of reflected light at the level of the ice.
        vec3 env=mix(vec3(.045,.072,.1),vec3(.16,.29,.4),smoothstep(-.2,.5,R.y));
        env+=vec3(.68,.87,1.)*pow(max(0.,dot(R,normalize(vec3(.47,.89,.13)))),29.);
        env+=vec3(.79,.94,1.)*pow(max(0.,dot(R,normalize(vec3(-.6,.72,-.4)))),24.);
        env+=vec3(.89,.57,.31)*pow(max(0.,dot(R,normalize(vec3(.75,.25,-.6)))),37.);
        env+=vec3(.5,.75,.88)*pow(1.-abs(R.y-.06)*.90,18.)*.44;
        vec3 col=tint*(.16+.39*sky+.37*lit)*polish;
        col+=env*shine*(mix(vec3(.75),tint,.55)+rim*.48);
        col+=vec3(.43,.77,1.)*rim*(.26+.72*sky);
        float frost=smoothstep(.57,.819,wear*.41+dust.r*.59)*smoothstep(.38,.9,N.y);
        col=mix(col,vec3(.79,.9,1.),frost*.88);
        col*=.74+.37*wear;
        col*=.63+.37*smoothstep(.02,.54,world.y);
        if(circuit>0.){
          float on=smoothstep(circuit,circuit+.19,power);
          col=mix(tint*.095,tint*vec3(1.35,1.09,1.12),on);
        }
        gl_FragColor=vec4(col,1.);
      }`
  });
}

export function forge(detail){
  const material=finish(), batches=new Map(), shapes=new Map();
  const steps=detail?16:8;
  function joint(parent,name,x=0,y=0,z=0){
    const pivot=new T.Group();
    pivot.name=name;pivot.position.set(x,y,z);parent.add(pivot);
    return pivot;
  }
  function add(parent,geometry,color,pos,rotation,scale,delay=0){
    if(!batches.has(parent))batches.set(parent,{pos:[],norm:[],index:[],color:[],lamp:[]});
    const b=batches.get(parent);
    const m=new T.Matrix4().compose(pos,rotation,scale);
    const n=new T.Matrix3().getNormalMatrix(m);
    const p=V(),a=geometry.attributes,offset=b.pos.length/3;
    const red=(color>>16)/255,green=((color>>8)&255)/255,blue=(color&255)/255;
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(m);b.pos.push(p.x,p.y,p.z);
      p.fromBufferAttribute(a.normal,i).applyNormalMatrix(n);b.norm.push(p.x,p.y,p.z);
      b.color.push(red,green,blue);b.lamp.push(delay);
    }
    for(const i of geometry.index.array)b.index.push(i+offset);
  }
  function shape(id,build){
    if(!shapes.has(id))shapes.set(id,build());
    return shapes.get(id);
  }
  function bulb(node,color,p,axes,delay=0){
    const geo=shape('sphere',()=>new T.SphereGeometry(1,steps,steps/2));
    add(node,geo,color,V(...p),new T.Quaternion(),V(...axes),delay);
  }
  function tube(node,color,start,end,r,tip=r,delay=0,n=steps){
    const a=V(...start),d=V(...end).sub(a),length=d.length();
    const g=shape('bar'+n+':'+tip/r,()=>new T.CylinderGeometry(tip/r,1,1,n));
    add(node,g,color,a.addScaledVector(d,.5),new T.Quaternion().setFromUnitVectors(unit,d.normalize()),V(r,length,r),delay);
  }
  function rim(node,color,p,r,width,delay=0,arc=Math.PI*2,angle=0){
    const n=Math.max(6,Math.ceil((detail?48:16)*arc/(Math.PI*2)));
    const g=shape('rim'+width/r+':'+arc,()=>new T.TorusGeometry(1,width/r,detail?6:4,n,arc));
    add(node,g,color,V(...p),new T.Quaternion().setFromAxisAngle(V(0,0,1),angle),V(r,r,r),delay);
  }
  function cable(node,color,path,r,delay=0){
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
    const g=new T.TubeGeometry(curve,detail?12:4,r,detail?6:4,false);
    add(node,g,color,V(),new T.Quaternion(),V(1,1,1),delay);
  }
  // Rings run from -X to +X. Each defines height, two radii and optional Z.
  function profile(sections,n,sharp=false){
    const vertices=[],indices=[];
    for(const [i,[x,y,h,w,z=0]] of sections.entries()){
      for(let j=0;j<n;j++){
        const t=(j+(sharp?0:.5))*2*Math.PI/n;
        const ridge=sharp&&j===0?1.33:1;
        vertices.push(x,y+h*ridge*Math.cos(t),z+w*Math.sin(t));
        if(i){
          const a=i*n+j,b=i*n+(j+1)%n;
          indices.push(a-n,b-n,a,b-n,b,a);
        }
      }
    }
    const last=(sections.length-1)*n;
    for(let j=1;j<n-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function hull(node,color,sections,n=steps,delay=0){
    add(node,profile(sections,n),color,V(),new T.Quaternion(),V(1,1,1),delay);
  }
  function blade(node,color,root,tip,out,width,depth,delay=0){
    const x=V(...root).sub(V(...tip)),length=x.length();
    x.normalize();
    const z=x.clone().cross(V(...out)).normalize(),y=z.clone().cross(x);
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
    const g=shape('quill',()=>profile([
      [0,0,.035,.012],[.17,.28,.29,.36],[.48,.49,.69,.736],
      [.74,.34,.97,1],[.96,0,.79,.77],[1,-.2,.44,.55]
    ],detail?8:6,true));
    add(node,g,color,V(...tip),q,V(length,depth,width),delay);
  }
  function assemble(){
    for(const [node,b] of batches){
      const geo=new T.BufferGeometry();
      for(const [name,v,d] of [['position',b.pos,3],['normal',b.norm,3],['alloy',b.color,3],['lamp',b.lamp,1]]){
        geo.setAttribute(name,new T.Float32BufferAttribute(v,d));
      }
      geo.setIndex(b.index);
      const part=new T.Mesh(geo,material);part.name=node.name+' shell';node.add(part);
    }
    batches.clear();shapes.clear();
    return material.uniforms.power;
  }
  return {joint,hull,tube,rim,cable,bulb,blade,assemble};
}
