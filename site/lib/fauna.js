import * as T from '../vendor/three.module.min.js';
import {ground,distance} from './region.js';

// Sections run from the base of the tail to the breast. Rounded flanks,
// a tucked belly and dark dorsal fur read as one continuous silhouette.
function trunk(){
  const sections=[
    [-.765,.02,.085,.087],[-.697,.051,.192,.174],[-.55,.012,.301,.236],
    [-.39,.021,.284,.227],[-.213,.04,.228,.19],[-.05,.009,.253,.203],
    [.15,-.017,.284,.225],[.32,-.021,.33,.237],[.475,.005,.298,.212],
    [.574,.043,.202,.168],[.64,.077,.076,.087]
  ];
  const path=new T.CatmullRomCurve3(sections.map(([x,y,h])=>new T.Vector3(x,y,h)));
  const pos=[],rgb=[],idx=[],tint=new T.Color(),rings=36,sides=24;
  for(let i=0;i<=rings;i++){
    const k=i/rings*(sections.length-1),j=Math.min(sections.length-2,Math.floor(k));
    const width=T.MathUtils.lerp(sections[j][3],sections[j+1][3],k-j);
    const {x,y,z:h}=path.getPoint(i/rings);
    for(let a=0;a<sides;a++){
      const dy=cos(a*2*PI/sides),dz=sin(a*2*PI/sides);
      pos.push(x,y+h*dy,width*dz);
      tint.setHex(0x876248).lerp(new T.Color(0x422d29),Math.max(0,dy)**2)
        .lerp(new T.Color(0xe7d9bb),T.MathUtils.smoothstep(-dy,.65,1));
      rgb.push(tint.r,tint.g,tint.b);
      if(i){
        const b=i*sides+a,c=i*sides+(a+1)%sides;
        idx.push(b-sides,c-sides,b,c-sides,c,b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function winterHair(vertexColors=false){
  const mat=new T.MeshStandardMaterial({vertexColors,roughness:.96});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hide;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhide=position;');
    shader.fragmentShader='varying vec3 hide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 strand=vec2(hide.x+.53*hide.y,hide.z+hide.y-.16*hide.x);
      float fibre=fract(sin(dot(floor(strand*vec2(143.,412.)),vec2(17.13,29.71)))*4693.3);
      float speckle=fract(sin(dot(floor(strand*vec2(321.,246.)),vec2(43.1,11.6)))*1234.);
      diffuseColor.rgb*=.66+.42*fibre+.28*speckle;
    `);
  };
  return mat;
}

// One draw per shared geometry across all visible herds.
const {sin,cos,PI}=Math;
export function whiteTails(parent){
  const fur=winterHair(),bodies=new T.InstancedMesh(trunk(),winterHair(true),6);
  const shapes=new T.InstancedMesh(new T.SphereGeometry(1,14,10),fur,6*80);
  const bone=new T.InstancedMesh(new T.CylinderGeometry(.42,1,1,8),fur,6*44);
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(2,1).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(.004,.018,.041,.57*(1.-smoothstep(.0,.51,length(st-.5))));}`
  }),6);
  for(const batch of [shapes,bone,bodies,shadows]){
    batch.frustumCulled=false;parent.add(batch);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  const part=new T.Object3D(),body=new T.Object3D(),head=new T.Object3D();
  const color=new T.Color(),up=new T.Vector3(0,1,0),normal=new T.Vector3();
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),transform=new T.Matrix4();
  const cream=0xede1cf,belly=0xbba18a,dark=0x443933,hoof=0x211b1a,coat=0x886042,back=0x694832;
  let frame;
  function place(batch,c){
    part.updateMatrix();transform.multiplyMatrices(frame,part.matrix);
    batch.setMatrixAt(batch.count,transform);batch.setColorAt(batch.count++,color.setHex(c));
  }
  function oval(x,y,z,w,h,d,c,angle=0){
    part.position.set(x,y,z);part.scale.set(w,h,d);
    part.rotation.set(0,0,angle);place(shapes,c);
  }
  function link(from,to,width,c,tapered=false){
    a.fromArray(from);b.fromArray(to);
    axis.subVectors(b,a);const length=axis.length();
    part.position.lerpVectors(a,b,.5);part.quaternion.setFromUnitVectors(up,axis.normalize());
    part.scale.set(width,length*(tapered?1.1:.64),width);
    place(tapered?bone:shapes,c);
  }
  function draw(p,t,still){
    const {x,z,heading}=p,y=ground(x,z),size=p.buck?1.13:.96;
    const phase=p.phase,running=Math.min(1,p.pace/6),grazing=p.mode==='graze';
    const stride=Math.min(1,p.pace/1.5);
    const rise=still?0:stride*(.026+.064*running)*sin(2*phase);
    body.position.set(x,y,z);body.scale.setScalar(size);
    const ahead=ground(x+sin(heading)*.55,z-cos(heading)*.55);
    const behind=ground(x-sin(heading)*.55,z+cos(heading)*.55);
    body.rotation.set(0,PI/2-heading,Math.atan((ahead-behind)/1.1),'YXZ');
    body.updateMatrix();frame=body.matrix;
    normal.set(ground(x-.55,z)-ground(x+.55,z),1.1,ground(x,z-.55)-ground(x,z+.55)).normalize();
    part.position.set(x,y+.048,z);part.quaternion.setFromUnitVectors(up,normal);part.rotateY(PI/2-heading);
    part.scale.setScalar(size);part.updateMatrix();shadows.setMatrixAt(shadows.count++,part.matrix);
    const hip=.91+rise,shoulder=.89+rise;
    part.position.set(0,hip,0);part.rotation.set(0,0,0);part.scale.setScalar(1);
    place(bodies,0xffffff);
    oval(-.705,hip,0,.072,.151,.145,cream,-.29);
    oval(-.777,hip+.02+running*.148,0,.15,.043,.056,running>.4?cream:back,1.18-2.17*running);
    for(const side of [-1,1])for(const front of [false,true]){
      const pulse=phase+(front?0:PI)+ (side<0?PI-running*2.28:0);
      const step=stride*(.23+.19*running)*sin(pulse);
      const limb=front?.4:-.49,legY=front?shoulder:hip;
      const footX=limb+step,lat=.137*side;
      const lift=Math.max(0,cos(pulse))*(.117+running*.18)*stride;
      const contact=a.set(footX,0,lat).applyMatrix4(frame);
      const footY=.044+lift+(ground(contact.x,contact.z)-contact.y)/size;
      const kneeX=limb+(front?-.028:.115)+step*.38+lift*.25;
      const hockX=limb+(front?.012:-.088)+step*.6+lift*(front?.49:-.54);
      const top=[limb,legY+.04,lat],knee=[kneeX,.61+rise+lift*.5,lat];
      const hock=[hockX,.354+lift*.82,lat],ankle=[footX-.032,footY+.091,lat];
      link(top,knee,front?.092:.134,coat);
      link(knee,hock,front?.054:.071,coat,true);
      oval(...knee,.052,.064,.046,coat);
      link(hock,ankle,.032,dark);
      oval(...hock,.037,.044,.034,back);
      link(ankle,[footX,footY,lat],.027,back);
      oval(footX,footY,lat,.063,.048,.039,hoof,-.22);
    }
    const nod=grazing?-.99+.062*sin(t*2+p.id):p.mode==='alert'?1.05:.74-.39*running+.049*sin(t*2+phase);
    const base=[.463,shoulder+.104,0],poll=[.463+.663*cos(nod),shoulder+.104+.663*sin(nod),0];
    link(base,poll,.153,coat);
    link([.585,shoulder+.075,0],[poll[0]+.04,poll[1]-.068,0],.109,belly);
    head.position.fromArray(poll);
    head.rotation.set(0,.136*sin(t*1.7+p.id),grazing?-1.14:-.3-.11*running);
    head.updateMatrix();head.matrixWorld.multiplyMatrices(frame,head.matrix);frame=head.matrixWorld;
    oval(.057,.015,0,.192,.146,.121,coat);
    oval(.108,.114,0,.117,.048,.092,back,-.32);
    oval(.203,-.023,0,.162,.097,.088,coat,-.16);
    oval(.241,-.083,0,.113,.045,.076,cream,-.09);
    oval(.35,-.052,0,.054,.047,.072,hoof);
    for(const side of [-1,1]){
      oval(.124,.037,.105*side,.056,.041,.021,belly);
      oval(.131,.041,.116*side,.026,.025,.015,0x0c0a08);
      oval(.142,.05,.129*side,.007,.006,.005,cream);
      const tip=[-.134,.285,side*.217];
      link([-.023,.094,side*.052],tip,.062,back);
      link([.01,.11,side*.06],[tip[0]+.025,.275,side*.218],.046,belly);
      if(!p.buck)continue;
      const beam=[[.047,.118,.06],[-.014,.259,.129],[.024,.377,.231],[.146,.437,.314],[.286,.497,.303],[.354,.546,.26]];
      for(const v of beam)v[2]*=side;
      for(let i=1;i<beam.length;i++)link(beam[i-1],beam[i],.026-.003*i,0xc1a684,true);
      for(const j of [1,2,3,4]){
        const [u,v,w]=beam[j];link(beam[j],[u-.035,v+.193-.028*(j-2)**2,w+.037*side],.015,0xdbbf93,true);
      }
    }
  }
  return (s,reduce)=>{
    shapes.count=bone.count=bodies.count=shadows.count=0;
    for(const p of s.deer){
      if(distance(s,p)>54||shadows.count===6)continue;
      draw(p,reduce?0:s.time,reduce);
    }
    for(const batch of [shapes,bone,bodies,shadows]){
      batch.visible=batch.count>0;batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
    }
  };
}
