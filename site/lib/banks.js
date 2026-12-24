import * as T from '../vendor/three.module.min.js';
import {duration} from './mechanics.js';
import {moonlight,seedStream} from './moonlight.js';
import {conifers} from './conifers.js';

const step=T.MathUtils.smoothstep;

// All terrain placement uses the same continuous bank function. The first
// 4.65 metres either side of centre belong to the wolf and the signal posts.
export function shoreline(side,z){
  const lake=step(-z,242,287),river=step(-z,117,149);
  return 6.13+river*.72+lake*9.6+Math.sin(z*.112+side)*.63+
    .31*Math.sin(z*.37+side*3.2)+.19*Math.sin(z*.71+side);
}

export function elevation(x,z){
  const sign=Math.sign(x),offset=Math.abs(x)-shoreline(sign,z);
  const ridge=step(-z,107,141)*(1-step(-z,228,258));
  const wave=.37*Math.sin(z*.35+sign*2.4)+.15*Math.cos(z*.87+x*.79)+.13*Math.sin(x*2.48+z);
  const cliff=step(offset,1.4,6.8)*(1+ridge*(4.2+2.7*Math.sin(z*.11+sign)));
  return -.24+step(Math.abs(x),4.66,5.38)*step(offset,-1.1,1.97)*(.92+wave+.166*Math.sin(1.79*z+x))+cliff+
    .075*Math.sin(x*4.27+z*1.95)+.036*Math.sin(z*5.28-x*3.2)+.083*Math.max(0,offset);
}

const vert=`
  varying vec3 vPoint,n;
  varying vec2 barkUV;
  void main(){
    vec4 p=vec4(position,1.);
    n=normal;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      mat3 transform=mat3(instanceMatrix);
      n=normalize(transform*(n/vec3(dot(transform[0],transform[0]),dot(transform[1],transform[1]),dot(transform[2],transform[2]))));
    #endif
    // Obstacles rotate in object space, unlike the instanced scenery.
    n=mat3(modelMatrix)*n;
    barkUV=uv;
    vPoint=(modelMatrix*p).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(vPoint,1.);
  }`;

export function stoneAndSnow(maps,light,kind='rock'){
  return new T.ShaderMaterial({
    uniforms:{...light,rock:{value:maps.granite},relief:{value:maps.graniteNormal},
      ice:{value:maps.lake},bark:{value:maps.bark}},
    defines:{[kind.toUpperCase()]:1},vertexShader:vert,
    fragmentShader:`
      ${moonlight}
      varying vec3 vPoint,n;
      varying vec2 barkUV;
      uniform sampler2D rock,relief,ice,bark;
      void main(){
        vec3 N=normalize(n);
        vec2 q=coursePoint(vPoint);
        vec2 uv=vec2(.57*q.x+.74*q.y,vPoint.y+.16*q.x-.13*q.y);
        vec2 st=uv;
        // Blend the three projections, never their UVs. A steep face
        // retains its grain around the snowy shoulder of a boulder.
        vec3 weights=pow(abs(N),vec3(4.));
        weights/=dot(weights,vec3(1.));
        vec3 coord=vec3(q.x,vPoint.y,q.y)*.49;
        vec3 albedo=texture2D(rock,coord.zy).rgb*weights.x+
          texture2D(rock,coord.xz).rgb*weights.y+texture2D(rock,coord.xy).rgb*weights.z;
        vec3 bump=texture2D(relief,coord.zy).rgb*weights.x+
          texture2D(relief,coord.xz).rgb*weights.y+texture2D(relief,coord.xy).rgb*weights.z;
        bump=bump*2.-1.;
        float grain=texture2D(ice,st*.56).r;
        float dust=texture2D(ice,st*2.43).g;
        float snow=smoothstep(.40,.81,N.y+.35*bump.x+.73*(grain-.17)+dust*.35);
        #ifdef SOIL
          snow=smoothstep(.24,.7,N.y+.47*bump.x+.19*grain);
        #endif
        #ifdef WOOD
          albedo=texture2D(bark,barkUV*vec2(1.61,3.9)).rgb;
          snow=smoothstep(.25,.59,N.y+.36*grain+.12*bump.x);
        #endif
        vec3 normalFine=normalize(N+vec3(bump.x,bump.y,bump.x*.64)*mix(.74,.23,snow));
        float open=clearing(vPoint);
        float d=max(0.,dot(normalFine,winterKey()));
        float wrap=clamp(normalFine.y*.45+.55,0.,1.);
        vec3 shade=albedo*vec3(.24,.34,.47)*(.41+.69*wrap+1.53*d*open);
        vec3 cap=vec3(.67,.84,.97)*(.21+.25*wrap+.72*d*open)*(.74+.77*grain+.69*dust);
        cap+=vec3(.016,.093,.09)*northernLight(vPoint);
        vec3 color=mix(shade,cap,season>0.?0.:snow);
        color*=.28+.72*smoothstep(-.05,.57,vPoint.y);
        #ifdef SOIL
          float rim=1.-smoothstep(.03,.19,vPoint.y+.19*bump.x);
          color+=rim*vec3(.21,.34,.43)*(.4+grain+open*.35);
        #endif
        float range=distance(vPoint,cameraPosition);
        gl_FragColor=vec4(winterColor(mix(color,vec3(.102,.213,.302),1.-exp(-.00052*range*range)),range),1.);
      }`
  });
}

export function rockShape(low,variant=0){
  // Indexed rings share normals at the seams. Differential erosion
  // rounds the shoulders but leaves thin bands of exposed granite.
  const g=new T.SphereGeometry(1,low?10:19,low?7:13),p=g.attributes.position;
  const phase=variant*2.69;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const strata=Math.sin((y+.19*x-.13*z)*14+phase);
    const r=1+.096*Math.sin(4*x+6*z+2*y+phase)+.102*Math.cos(5*y-3*z+phase)
      +.04*strata+.023*Math.sin(13*x+9*z);
    p.setXYZ(i,(x+.19*y)*r,(.54*y+.24*Math.tanh(y*3.5))*r+.097*x,z*r*(1+.13*variant));
  }
  g.computeVertexNormals();
  const n=g.attributes.normal,v=new T.Vector3(),radial=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(n,i).lerp(radial.fromBufferAttribute(p,i).normalize(),.36).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

export function instances(group,geometry,material,transforms){
  if(!transforms.length)return;
  const mesh=new T.InstancedMesh(geometry,material,transforms.length);
  transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
  group.add(mesh);
  return mesh;
}

const V=(...xyz)=>new T.Vector3(...xyz);

// One batched mesh per bank section. Forks start on the parent curve,
// with a drooping tip and a tapered, uneven bark cross section.
export function woodBuilder(low){
  const position=[],uv=[],indices=[];
  function limb(start,end,r,tip,bend){
    const sides=low?5:8,steps=low?4:8;
    const curve=new T.QuadraticBezierCurve3(start,start.clone().lerp(end,.52).add(bend),end);
    const frames=curve.computeFrenetFrames(steps,false);
    const p=V();
    for(let i=0;i<=steps;i++){
      const t=i/steps,center=curve.getPointAt(t);
      for(let j=0;j<=sides;j++){
        const angle=2*Math.PI*j/sides;
        const width=(r+(tip-r)*t)*(1+.095*Math.cos(3*angle+2*t)+.052*Math.sin(5*angle+12*t));
        p.copy(center).addScaledVector(frames.normals[i],Math.cos(angle)*width)
          .addScaledVector(frames.binormals[i],Math.sin(angle)*width);
        const k=position.length/3;
        position.push(p.x,p.y,p.z);uv.push(j/sides,t*curve.getLength()*.46);
        if(i&&j)indices.push(k-sides-2,k-sides-1,k-1,k-sides-1,k,k-1);
      }
    }
    return curve;
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  return {limb,geometry};
}

function deadwood(logs,random,side,z){
  const x=side*(shoreline(side,z)+1.28),length=2.8+2*random();
  const top=side*(shoreline(side,z-length)+.89+random()*1.8);
  const trunk=V(x,elevation(x,z)-.13,z),end=V(top,elevation(top,z-length)-.09,z-length);
  const tree=logs.limb(trunk,end,.183,.071,V(.15*side,.17,0));
  for(let i=0;i<9;i++){
    const start=tree.getPointAt(.08+i*.096);
    const tip=start.clone().add(V(-side*(.19+.71*random()),random()*.38-.06,-.23-.67*random()));
    tip.y=Math.max(elevation(tip.x,tip.z)-.04,tip.y);
    const fork=logs.limb(start,tip,.049,.008,V(side*.08,.22,-.09));
    const twig=fork.getPointAt(.47);
    logs.limb(twig,tip.clone().add(V(-side*.17,-.21,.34)),.024,.003,V(0,.18,.04));
  }
  for(let i=0;i<6;i++){
    const angle=(i/5-.5)*2.71;
    const toe=trunk.clone().add(V(-side*.78*Math.cos(angle),0,.92*Math.sin(angle)));
    toe.y=elevation(toe.x,toe.z)-.11;
    logs.limb(trunk,toe,.092,.022,V(-side*.108,.39+.091*i,0));
  }
}

function waterfall(parent,x,z,height,side,random,maps,light,low){
  // A continuous shelf curves back into the cliff above hanging icicles.
  const ridge=u=>height-.14*u*u+.36*Math.sin(2.2*u)+.13*Math.sin(u*6);
  const sheet=new T.PlaneGeometry(1,1,low?32:88,low?14:36);
  const positions=sheet.attributes.position;
  for(let i=0;i<positions.count;i++){
    const u=positions.getX(i)*10.5,t=.5+positions.getY(i);
    const ripple=.19*Math.cos(3.85*u+t)+.093*Math.cos(11.74*u-t*4);
    const back=1.85*step(t,.86,1)+.21*u*u*.26;
    const bulge=1.37*(1-step(t,0,.24))+.21*Math.sin(3.8*t+u);
    positions.setXYZ(i,x+side*(back-bulge+ripple-.59),ridge(u)*t-.12,z+u);
  }
  sheet.computeVertexNormals();
  const columns=[],m=new T.Object3D(),count=low?23:82;
  for(let i=0;i<count;i++){
    const u=(i/count-.5)*10,spread=random();
    const lip=ridge(u)*(.54+.28*random());
    const length=lip*(1-.78*spread**4);
    m.position.set(x-side*(.41+.21*Math.sin(3.8*.8+u)+spread*.35-.055*u*u),lip-length*.5,z+u);
    const r=.05+random()**2*.41;
    m.scale.set(r,length,r*1.12);
    m.rotation.set(.027*Math.cos(i),i,-.206*side);
    m.updateMatrix();columns.push(m.matrix.clone());
  }
  const ice=new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:vert,uniforms:{...light,grain:{value:maps.inclusions},ice:{value:maps.lake}},
    fragmentShader:`
      ${moonlight}
      varying vec3 vPoint,n;
      varying vec2 barkUV;
      uniform sampler2D grain,ice;
      void main(){
        vec3 V=normalize(cameraPosition-vPoint);
        vec3 N=normalize(n);
        vec2 uv=vec2(vPoint.z-course,vPoint.y*.132);
        float vein=texture2D(ice,uv*1.48).r;
        float crack=texture2D(grain,uv*.61).r;
        float rim=pow(1.-abs(dot(N,V)),3.);
        float beam=max(0.,dot(N,normalize(vec3(-.67,.3,.68))));
        float edge=smoothstep(.83,1.06,barkUV.y+vein*.45);
        vec3 col=vec3(.041,.164,.257)+vec3(.53,.75,.89)*(vein*.94+crack*.53+rim*.39+beam*.44+edge*.32);
        col*=.41+.47*clearing(vPoint)+.25*smoothstep(0.,6.,vPoint.y);
        gl_FragColor=vec4(mix(col,vec3(.11,.214,.31),smoothstep(23.,63.,distance(vPoint,cameraPosition))),1.);
      }`
  });
  parent.add(new T.Mesh(sheet,ice));
  instances(parent,new T.CylinderGeometry(1,.21,1,low?5:9),ice,columns);
}

// Geometry is shared between all thirty-metre sections. Each section has
// a single world anchor and can be culled in both the mirror and main pass.
export function shore(banks,maps,low,lighting){
  const soil=stoneAndSnow(maps,lighting.uniforms,'soil');
  const stone=stoneAndSnow(maps,lighting.uniforms);
  const wood=stoneAndSnow(maps,lighting.uniforms,'wood');
  const rocks=[0,1,2].map(i=>rockShape(low,i));
  const trees=conifers(maps,low,lighting);
  const m=new T.Object3D(),chunks=[];
  for(let start=24;start>-duration*10-100;start-=30){
    const center=start-15,group=new T.Group(),boulders=[],logs=woodBuilder(low),plants=[];
    const random=seedStream(917+start*start+7*start);
    for(const side of [-1,1]){
      const land=new T.PlaneGeometry(24,30,low?13:39,low?20:64).rotateX(-Math.PI/2);
      const p=land.attributes.position;
      for(let i=0;i<p.count;i++){
        const z=p.getZ(i)+center;
        const x=side*(Math.max(4.66,shoreline(side,z)-1.57)+12+side*p.getX(i));
        p.setXYZ(i,x,elevation(x,z),z);
      }
      land.computeVertexNormals();group.add(new T.Mesh(land,soil));
      const gorge=center<-103&&center>-240;
      for(let j=0;j<39;j++){
        const z=start-random()*30;
        const cliff=gorge&&j<13;
        const rim=shoreline(side,z);
        const r=cliff?1.94+random()*2.83:.15+random()**2*1.25;
        const d=cliff?2.52+r+random()*1.4:random()*3.64-.45;
        const x=side*Math.max(4.88+r,rim+d);
        m.position.set(x,Math.max(-.19,elevation(x,z)-r*.37),z);
        m.scale.set(r,r*(cliff?1.63:.54+random()*.58),r*(.85+random()*.57));
        m.rotation.set(.27*(random()-.5),random()*6.28,.09*side);
        m.updateMatrix();
        if(!low||cliff||r>.6)boulders.push(m.matrix.clone());
      }
      deadwood(logs,random,side,start-random()*26);
      const gap=center<-257;
      for(let i=0;i<58;i++){
        const z=start-(i+random())*30/58;
        const near=i%5===0;
        const d=near?.41+random()*3.12:3.11+random()*15.67;
        const x=side*(shoreline(side,z)+d);
        const h=(near?(i%3===0?1.71+random()*2.81:6.3+random()*6.84):5.45+random()*10.22)*(gap?.77:1);
        const y=Math.max(-.122,elevation(x,z))-.15;
        const type=Math.floor(random()*6);
        if(Math.abs(z+182)<5.6&&side===-1&&d<4.7)continue;
        if(gap&&i%4===0)continue;
        plants.push({x,y,z,h,type,near,angle:random()*6.283});
        if(near||i%3===0)lighting.crown(x,y,z,h,h*(type%3===1?.157:.215));
      }
    }
    if(start===-156){
      waterfall(group,-8.53,-182,7.6,-1,random,maps,lighting.uniforms,low);
      for(let j=0;j<8;j++){
        m.position.set(-11.79,3.57,-186+j*1.29);m.rotation.set(.017,j*.09,-.06);
        m.scale.set(3.38,6.41,2.96);m.updateMatrix();boulders.push(m.matrix.clone());
        const u=j*1.29-4;
        m.position.set(-9.58,7.51-.14*u*u+.36*Math.sin(2.2*u),-182+u);
        m.scale.set(2.55,1.21+random(),1.78);m.updateMatrix();boulders.push(m.matrix.clone());
      }
    }
    rocks.forEach((rock,j)=>instances(group,rock,stone,boulders.filter((_,i)=>i%3===j)));
    group.add(new T.Mesh(logs.geometry(),wood));
    const select=trees(group,plants);
    group.userData.center=center;
    banks.add(group);chunks.push({group,center,select,plants});
  }
  return chunks;
}
