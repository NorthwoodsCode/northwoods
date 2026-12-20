import * as T from '../vendor/three.module.min.js';
import {blocks,city,ground,shoreDistance,runDistance,townDistance,cellSize,createTile,mast,posts} from './region.js';
import {instances} from './banks.js';
import {glow} from './weapons.js';

// Keep the stars from the sky plate above a low, wooded horizon. The
// amber skyglow follows the town when crossing the lake or climbing west.
export const wausauSky=`
  uniform sampler2D horizon;
  vec3 mountains(vec3 ray,float blur){
    float a=atan(ray.x,-ray.z);
    float h=clamp(ray.y,0.,1.);
    vec2 st=vec2(.5+.47*sin(a),.68+h*.64);
    vec3 stars=textureLod(horizon,st,blur).rgb;
    vec3 sky=mix(vec3(.24,.44,.56),vec3(.013,.056,.128),smoothstep(-.07,.27,h));
    sky+=stars*.63*smoothstep(.07,.32,h);
    vec2 delta=vec2(${city.x}.,${city.z}.)-cameraPosition.xz;
    float glow=exp(-2.9*length(ray.xz-delta/max(length(delta),1.))-6.5*h);
    sky+=vec3(.64,.247,.068)*glow;
    float hills=.014+.014*sin(a*9.)+.009*cos(a*19.)+.006*sin(a*27.+sin(a*7.));
    hills+=.004*sin(a*61.+sin(a*17.))+.003*cos(a*127.)*sin(a*77.);
    hills+=.002*fract(sin(floor(a*760.))*365.85)-cameraPosition.y*.0006;
    vec3 haze=vec3(.093,.184,.249)+glow*vec3(.22,.091,.049);
    sky=mix(haze,sky,smoothstep(hills-.004,hills+.004,ray.y));
    sky=mix(sky,vec3(.146,.259,.318),.58*exp(-abs(ray.y-hills)*17.));
    return sky;
  }`;

// Both terrain scales use this colour at their transition. Lamp pools and
// the carved pistes follow the same coordinates as the trees and posts.
export const landscapeColor=`
  uniform vec2 resolution;
  uniform float mirrorWeight;
  uniform sampler2D mirror,lake;
  vec3 foothills(vec3 p,vec3 n,float edge,float ski,float lamp,float d){
    float key=max(0.,dot(normalize(n),vec3(.45,.45,-.77)));
    vec3 snow=vec3(.153,.254,.315)*(.68+.69*key);
    snow+=vec3(.32,.243,.138)*ski+vec3(.89,.4,.1)*lamp;
    float frost=texture2D(lake,p.xz*.021).g;
    snow*=.8+frost*.72;
    vec3 ice=vec3(.048,.164,.236)+vec3(.16,.27,.32)*frost;
    if(edge<1.&&mirrorWeight>0.&&cameraPosition.y>0.){
      vec2 uv=gl_FragCoord.xy/resolution;
      uv.x=1.-uv.x;
      uv.y+=(frost-.17)*.17;
      ice=mix(ice,texture2D(mirror,uv).rgb,mirrorWeight*.63);
    }
    vec3 color=mix(ice,snow,smoothstep(-1.,1.,edge));
    return mix(color,vec3(.144,.25,.32),.74*smoothstep(112.,720.,d));
  }`;

// Bake lighting into the height field instead of a draw or light per pole.
export function relief(x,z,span,n,distant=false){
  const geo=new T.PlaneGeometry(span,span,n,n).rotateX(-Math.PI/2).translate(x,0,z);
  const pos=geo.attributes.position,details=new Float32Array(pos.count*3);
  const lights=posts.filter(p=>Math.max(Math.abs(p.x-x),Math.abs(p.z-z))<span/2+16);
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getZ(i),edge=shoreDistance(u,v);
    const y=ground(u,v,edge);
    pos.setY(i,y-(distant?1.25:0));
    let lamp=0;
    if(edge>0&&lights.length){
      for(const p of lights){
        const r=(p.x-u)**2+(p.z-v)**2;
        if(r<200)lamp+=Math.exp(-r*.036);
      }
    }
    details[3*i]=edge;
    details[3*i+1]=edge>0?1-T.MathUtils.smoothstep(runDistance(u,v),-4,3):0;
    details[3*i+2]=lamp;
  }
  geo.setAttribute('terrain',new T.BufferAttribute(details,3));
  geo.computeVertexNormals();
  return geo;
}

export function background(group,maps,focus,low,water){
  const distant=new T.Mesh(relief(0,0,1152,low?192:288,true),new T.ShaderMaterial({
    uniforms:{focus:{value:focus},lake:water.lake,mirror:water.mirror,mirrorWeight:water.mirrorWeight,resolution:water.resolution},
    vertexShader:`
      attribute vec3 terrain;
      varying vec3 p,n,detail;
      void main(){
        p=position;n=normal;detail=terrain;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p,n,detail;
      uniform vec2 focus;
      ${landscapeColor}
      void main(){
        float d=distance(p.xz,focus);
        if(d<48.)discard;
        gl_FragColor=vec4(foothills(p,n,detail.x,detail.y,detail.z,d),1.);
      }`
  }));
  group.add(distant);
  // Lightweight distant crowns, one billboard per tree. Only the streamed
  // tiles carry the detailed branches, contact shadows and collision state.
  const crowns=new T.ShaderMaterial({
    uniforms:{fir:{value:maps.fir},focus:{value:focus}},
    vertexShader:`
      varying vec2 st;
      varying float haze;
      uniform vec2 focus;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        float d=distance(p.xz,focus);
        float h=instanceMatrix[1].y*smoothstep(60.,83.,d);
        haze=smoothstep(78.,660.,d);
        vec4 center=viewMatrix*vec4(p,1.);
        center.xy+=h*vec2(position.x*.51,uv.y);
        st=uv;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform sampler2D fir;
      varying vec2 st;
      varying float haze;
      void main(){
        vec4 c=texture2D(fir,st);
        if(c.a<.28)discard;
        vec3 leaf=vec3(.021,.066,.096)+vec3(.153,.22,.268)*c.g;
        gl_FragColor=vec4(mix(leaf,vec3(.136,.234,.298),haze*.85),1.);
      }`
  });
  const card=new T.PlaneGeometry(1,1),m=new T.Matrix4();
  const range=Math.ceil(512/cellSize);
  for(let cx=-range;cx<range;cx+=8)for(let cz=-range;cz<range;cz+=8){
    const trees=[];
    for(let i=cx;i<cx+8;i++)for(let j=cz;j<cz+8;j++){
      const {props}=createTile(i,j);
      for(let k=0;k<props.length;k+=low?2:1)if(props[k].tree)trees.push(props[k]);
    }
    const stand=new T.InstancedMesh(card,crowns,trees.length);
    trees.forEach((p,i)=>stand.setMatrixAt(i,m.makeScale(1,p.h,1).setPosition(p.x,p.y-1.4,p.z)));
    stand.computeBoundingSphere();stand.boundingSphere.radius+=14;group.add(stand);
  }
}

function downtown(group,maps){
  const buildings=[],caps=[],m=new T.Object3D();
  function add(batch,x,y,z,w,h,d){
    m.position.set(x,y,z);m.scale.set(w,h,d);m.updateMatrix();batch.push(m.matrix.clone());
  }
  for(const b of blocks){
    const {x,y,z,w,h,d}=b;
    add(buildings,x,y+h/2-.8,z,2*w,h+1.6,2*d);
    add(caps,x,y+h+.2,z,2*w+.48,.4,2*d+.48);
    add(buildings,x+1,y+h+1,z,6,2,5);
    if(b.high){
      add(buildings,x,y+h+2,z,12,4,12);
      add(caps,x,y+h+4,z,12.4,.48,12.4);
      add(buildings,x,y+h+6,z,7,4,7);
      add(caps,x,y+h+8,z,7.4,.4,7.4);
    }
  }
  const box=new T.BoxGeometry();
  const facade=new T.ShaderMaterial({
    uniforms:{stone:{value:maps.granite},restored:{value:0}},
    vertexShader:`
      varying vec3 n,p,size;
      varying vec2 st;
      void main(){
        p=(instanceMatrix*vec4(position,1.)).xyz;
        n=normal;st=uv;
        size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D stone;
      uniform float restored;
      varying vec3 n,p,size;
      varying vec2 st;
      float hash(vec2 p){return fract(sin(dot(p,vec2(43.7,117.5)))*4237.68);}
      void main(){
        float d=distance(cameraPosition,p);
        float glass=step(28.,size.y);
        vec2 face=vec2(abs(n.z)>.5?size.x:size.z,size.y);
        vec2 grid=st*max(vec2(1.),floor((face+.01)/vec2(2.45,3.2)));
        vec2 cell=fract(grid);
        float room=hash(floor(grid)+floor(size.xy+.01)*12.);
        float lit=step(.53-restored*.3,room);
        float wear=texture2D(stone,st*face*.45).g;
        vec3 wall=mix(vec3(.119,.108,.117),vec3(.038,.107,.16),glass);
        wall*=.42+wear+.24*n.z;
        vec2 brick=st*face*vec2(2.7,6.);
        brick.x+=.5*mod(floor(brick.y),2.);
        vec2 mortar=smoothstep(vec2(.03),vec2(.092),fract(brick));
        wall+=vec3(.03,.033,.031)*(1.-mortar.x*mortar.y)*(1.-glass)*(1.-smoothstep(8.,28.,d));
        vec3 warm=mix(vec3(1.,.42,.085),vec3(1.,.81,.49),room);
        vec3 windowColor=mix(vec3(.014,.042,.063)+vec3(.07,.15,.2)*st.y,warm*(.65+.52*room),lit);
        vec2 opening=abs(cell-.5);
        float pane=step(opening.x,.32+.1*glass)*step(opening.y,.265+.08*glass);
        float bar=step(.021,opening.x)*step(.026,abs(cell.y-.62));
        float glassArea=mix(pane*bar,.36+.21*glass,smoothstep(115.,460.,d));
        windowColor*=.56+.44*cell.y;
        windowColor+=vec3(.03,.06,.09)*step(room,.53)*(.52+.28*sin(9.*cell.y+room));
        vec3 color=mix(wall,windowColor,glassArea*step(3.,size.y));
        color+=vec3(.095,.109,.116)*step(cell.y,.04);
        color*=.39+.61*smoothstep(.5,2.,st.y*face.y);
        color=mix(color,vec3(.033,.044,.057),1.-smoothstep(1.93,2.,st.y*face.y));
        color+=vec3(.11,.14,.16)*step(abs(cell.y-.19),.022)*step(opening.x,.38);
        if(n.y>.5)color=vec3(.25,.39,.51);
        gl_FragColor=vec4(mix(color,vec3(.15,.214,.299),.54*smoothstep(56.,685.,d)),1.);
      }`
  });
  instances(group,box,facade,buildings);
  instances(group,box,new T.MeshBasicMaterial({color:0x789ab1,fog:false}),caps);
  return facade.uniforms.restored;
}

export function cityAndSlopes(group,maps){
  const restored=downtown(group,maps);
  const metal=new T.MeshBasicMaterial({color:0x182e3c,fog:false});
  const rods=[],lamps=[],m=new T.Object3D();
  const up=new T.Vector3(0,1,0);
  function beam(a,b,width){
    const v=new T.Vector3().subVectors(b,a);
    m.position.lerpVectors(a,b,.5);m.scale.set(width,v.length(),width);
    m.quaternion.setFromUnitVectors(up,v.normalize());m.updateMatrix();rods.push(m.matrix.clone());
  }
  const {x,y,z,h}=mast;
  const corner=(i,j)=>new T.Vector3(x+(i&1?1:-1)*(1.5-j*.13),y+j*3,z+(i&2?1:-1)*(1.5-j*.13));
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
    beam(corner(i,j),corner(i,j+1),.15);
    beam(corner(i,j),corner(i^1,j+1),.074);
    beam(corner(i,j),corner(i^2,j+1),.074);
  }
  beam(new T.Vector3(x,y+22,z),new T.Vector3(x,y+h,z),.3);
  for(const p of posts){
    const base=new T.Vector3(p.x,p.y-1.65,p.z),top=new T.Vector3(p.x,p.y+p.h,p.z);
    beam(base,top,.19);
    beam(base,new T.Vector3(p.x,p.y+.7,p.z),.43);
    beam(top,new T.Vector3(p.x,p.y+p.h+.37,p.z),.79);
    m.position.copy(top);m.position.y-=.22;m.rotation.set(0,0,0);m.scale.set(.62,.52,.62);m.updateMatrix();
    lamps.push(m.matrix.clone());
  }
  const beamShape=new T.BoxGeometry();
  instances(group,beamShape,metal,rods);
  instances(group,beamShape,new T.MeshBasicMaterial({color:0xffdb98,fog:false}),lamps);
  instances(group,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      void main(){
        vec4 p=viewMatrix*instanceMatrix[3];
        p.xy+=position.xy*(2.6+.009*abs(p.z));
        st=position.xy;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        float r=length(st);
        gl_FragColor=vec4(1.,.62,.24,exp(-6.*r)+.75*exp(-88.*r*r));
      }`
  }),lamps);
  const beacon=glow(group),half=glow(group),summit=glow(group),square=glow(group);
  return (t,s)=>{
    restored.value=s.relay.city?1:0;
    const lit=s.relay.lit,power=lit?2.4:1.48+.9*Math.cos(3*t);
    beacon(x,y+h,z,lit?21:5,lit?0x64ffdc:0xff2912,power);
    half(x,y+15,z,lit?10:3.2,lit?0x5effbc:0xff301b,power*.81);
    summit(x,y+4,z,9,0x51ffca,lit?1.5:0);
    square(city.x+2,8,city.z-4,7,0x4fffc4,s.relay.city?1.4:0);
  };
}
