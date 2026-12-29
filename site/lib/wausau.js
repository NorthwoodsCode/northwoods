import {distantStreets} from './metro-pavement.js';
import {flyoverAt} from './metro-crossings.js';
import {buildings as metroBuildings,metroSample,lotAt,forecourt} from './metro.js';
import {eastDistrict,farmAt,plankGap} from './east-land.js';
import {seedStream} from './seed.js';
import * as T from '../vendor/three.module.min.js';
import {blocks,city,ground,terrainHeight,shoreDistance,runDistance,cellSize,createTile,mast,posts} from './region.js';
import {pathDistance,northPath} from './waystations.js';
import {northEdge,trailDistance} from './lakeland.js';
import {roadSample} from './north-roads.js';
import {sledDistance} from './sled-trails.js';
import {instances} from './banks.js';
import {glow} from './weapons.js';
import {winterLight,winterSkyLight} from './winter-light.js';

// Keep the broad colour of the sky plate. Its mirrored mapping stretches
// fine points near the poles, so individual stars come from stars.js.
export const wausauSky=`
  #define WAUSAU_SKY
  ${winterLight}
  ${winterSkyLight}
  uniform sampler2D horizon;
  vec3 mountains(vec3 ray,float blur){
    float a=atan(ray.x,-ray.z);
    float h=clamp(ray.y,0.,1.);
    vec2 st=vec2(.5+.47*sin(a),.68+h*.64);
    vec3 night=textureLod(horizon,st,max(blur,2.5)).rgb;
    vec3 sky=mix(vec3(.24,.44,.56),vec3(.013,.056,.128),smoothstep(-.07,.27,h));
    sky+=night*.63*smoothstep(.07,.32,h);
    vec2 delta=vec2(${city.x}.,${city.z}.)-cameraPosition.xz;
    float glow=exp(-2.9*length(ray.xz-delta/max(length(delta),1.))-6.5*h);
    sky+=vec3(.64,.247,.068)*glow*lamplight();
    vec3 clearDay=mix(vec3(.83,.902,.965),vec3(.087,.348,.69),smoothstep(-.105,.57,h));
    float toward=pow(max(dot(ray.xz,sunRay.xz),0.),3.);
    sky=mix(sky,clearDay,climate.x);
    sky=mix(sky,mix(vec3(.939,.466,.326),vec3(1.,.699,.274),toward),
      climate.y*(.43+.55*toward)*exp(-h*4.6)*(1.-climate.z));
    // Separated ridge lines catch the low sun above the forest canopy.
    float ridge=.065+.019*sin(5.*a+.4)+.013*cos(11.*a)+.004*sin(41.*a)-cameraPosition.y*.00042;
    float pineLine=.038+.012*sin(7.*a+2.)+.007*cos(21.*a)+.004*sin(90.*a)-cameraPosition.y*.00053;
    vec3 mist=winterHaze();
    float rim=climate.y*(.16+toward)*exp(-abs(ridge-ray.y)*28.)*(1.-climate.z);
    sky+=vec3(.83,.349,.116)*rim;
    float mistBand=exp(-abs(h-ridge-.018)*21.)*(1.-climate.z);
    sky+=mix(vec3(.111,.054,.129),vec3(.18,.121,.072),climate.x)*mistBand;
    sky=mix(sky,mist*vec3(.71,.8,.91),.67*(1.-smoothstep(ridge-.002,ridge+.002,ray.y)));
    sky=mix(sky,mist*vec3(.49,.68,.77),.72*(1.-smoothstep(pineLine-.002,pineLine+.002,ray.y)));
    float hills=.014+.014*sin(a*9.)+.009*cos(a*19.)+.006*sin(a*27.+sin(a*7.));
    hills+=.004*sin(a*61.+sin(a*17.))+.003*cos(a*127.)*sin(a*77.);
    hills+=.002*fract(sin(floor(a*760.))*365.85)-cameraPosition.y*.0006;
    vec3 haze=winterColor(vec3(.093,.184,.249),510.)+glow*vec3(.22,.091,.049)*lamplight();
    sky=mix(haze,sky,smoothstep(hills-.004,hills+.004,ray.y));
    sky=mix(sky,winterHaze(),.58*exp(-abs(ray.y-hills)*17.));
    return sky;
  }`;

// Both terrain scales use this colour at their transition. Lamp pools and
// the carved pistes follow the same coordinates as the trees and posts.
export const landscapeColor=`
  ${winterLight}
  uniform vec2 resolution;
  uniform float mirrorWeight;
  uniform sampler2D mirror,lake;
  vec3 foothills(vec3 p,vec3 n,float edge,float ski,float lamp,float d){
    float key=max(0.,dot(normalize(n),winterKey()));
    // Cold sky light in hollows, bright wind crust on sun-facing slopes.
    float flank=clamp(1.-n.y,0.,1.);
    vec3 snow=mix(vec3(.142,.233,.354),vec3(.354,.493,.613),key);
    snow*=1.-.49*flank;
    if(season>0.)snow=(season==3.?vec3(.32,.212,.085):season==1.?vec3(.2,.335,.103):vec3(.069,.27,.095))*(.45+.66*key);
    snow+=(vec3(.32,.243,.138)*ski+vec3(.89,.4,.1)*lamp)*lamplight();
    float frost=texture2D(lake,p.xz*.021).g;
    snow*=.84+frost*.62;
    float folds=texture2D(lake,p.xz*.007+vec2(.21,.37)).g;
    snow*=.93+.29*folds;
    vec3 ice=vec3(.048,.164,.236)+vec3(.16,.27,.32)*frost;
    if(season==0.){
      float bank=1.-smoothstep(0.,5.,abs(edge)+1.3*frost);
      ice+=vec3(.038,.071,.115)+vec3(.092,.131,.182)*bank;
      ice+=vec3(.024,.051,.071)*smoothstep(.21,.42,folds);
    }
    if(edge<1.&&mirrorWeight>0.&&cameraPosition.y>0.){
      vec2 uv=gl_FragCoord.xy/resolution;
      uv.x=1.-uv.x;
      uv.y+=(frost-.17)*.17;
      vec3 reflected=texture2D(mirror,uv).rgb;
      reflected/=1.+climate.x*vec3(.99,.59,.29)+climate.y*vec3(.45,.11,.025);
      ice=mix(ice,reflected,mirrorWeight*.63);
    }
    vec3 color=mix(ice,snow,smoothstep(-1.,1.,edge));
    vec3 haze=mix(vec3(.108,.198,.276),vec3(.221,.342,.457),climate.x);
    return winterColor(mix(color,haze,.74*smoothstep(90.,680.,d)),d);
  }`;

// Bake lighting into the height field instead of a draw or light per pole.
export function relief(x,z,span,n,distant=false,depth=span){
  const geo=new T.PlaneGeometry(span,depth,n,Math.round(n*depth/span)).rotateX(-Math.PI/2).translate(x,0,z);
  const pos=geo.attributes.position,details=new Float32Array(pos.count*3);
  const groomed=distant?null:new Float32Array(pos.count);
  const byway=distant?null:new Float32Array(pos.count*3);
  const lights=posts.filter(p=>Math.max(Math.abs(p.x-x),Math.abs(p.z-z))<span/2+16);
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getZ(i),edge=shoreDistance(u,v);
    // The upper street has its own deck. Paint only WIS 29 underneath.
    const road=(flyoverAt(u,v,2)?metroSample(u,v,Math.PI/2):roadSample(u,v))??null;
    const trail=sledDistance(u,v),y=terrainHeight(u,v,edge,trail,road);
    if(byway){
      byway[3*i]=road?.gap??10;
      byway[3*i+1]=road?.side??10;
      const e=road?.segment,along=e&&road.t*e.length;
      byway[3*i+2]=e&&(e.oneWay||along<e.paintStart||along>e.paintEnd)?1:0;
    }
    if(groomed)groomed[i]=trail;
    pos.setY(i,y-(distant?1.25:0));
    let lamp=0;
    if(edge>0&&lights.length){
      for(const p of lights){
        const r=(p.x-u)**2+(p.z-v)**2;
        if(r<200)lamp+=Math.exp(-r*.036);
      }
    }
    details[3*i]=edge;
    details[3*i+1]=edge>0?Math.max(1-T.MathUtils.smoothstep(runDistance(u,v),-4,3),
      .8*(1-T.MathUtils.smoothstep(Math.min(pathDistance(u,v),northPath(u,v),trailDistance(u,v)),1.5,2.4))):0;
    details[3*i+2]=lamp;
  }
  geo.setAttribute('terrain',new T.BufferAttribute(details,3));
  if(byway)geo.setAttribute('byway',new T.BufferAttribute(byway,3));
  if(groomed)geo.setAttribute('groomed',new T.BufferAttribute(groomed,1));
  geo.computeVertexNormals();
  return geo;
}

export function background(group,maps,focus,low,water){
  const sky={climate:water.climate,sunRay:water.sunRay,season:water.season};
  const distant=new T.Mesh(relief(0,-252,1152,low?192:288,true,1656),new T.ShaderMaterial({
    uniforms:{...sky,focus:{value:focus},lake:water.lake,mirror:water.mirror,mirrorWeight:water.mirrorWeight,resolution:water.resolution},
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
  distantStreets(group,sky);
  // Distant skirts cover the enlarged world without growing the detailed
  // 5x5 tile window. Match the original mesh borders at X=576 and Z=576.
  for(const [x,z,w,d] of [[2304,-640,3456,2432],[1728,1280,4608,1408],[0,-1468,1152,776]]){
    const mesh=new T.Mesh(relief(x,z,w,w/(low?16:8),true,d),distant.material);
    group.add(mesh);
  }
  // Lightweight distant crowns, one billboard per tree. Only the streamed
  // tiles carry the detailed branches, contact shadows and collision state.
  const crowns=new T.ShaderMaterial({
    uniforms:{...sky,fir:{value:maps.fir},focus:{value:focus}},
    vertexShader:`
      varying vec2 st;
      varying float haze,range;
      uniform vec2 focus;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        float d=distance(p.xz,focus);
        range=d;
        float h=instanceMatrix[1].y*smoothstep(60.,83.,d);
        haze=smoothstep(78.,660.,d);
        vec4 center=viewMatrix*vec4(p,1.);
        center.xy+=h*vec2(position.x*.51,uv.y);
        st=uv;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform sampler2D fir;
      ${winterLight}
      varying vec2 st;
      varying float haze,range;
      void main(){
        vec4 c=texture2D(fir,st);
        if(c.a<.28)discard;
        vec3 leaf=vec3(.018,.063,.087)+vec3(.205,.29,.334)*c.g;
        if(season>0.)leaf=vec3(.024,.084,.065)+vec3(.065,.18,.043)*c.g;
        leaf*=.73+.36*st.y;
        leaf+=vec3(.084,.091,.074)*climate.x*st.y*st.y;
        gl_FragColor=vec4(winterColor(mix(leaf,vec3(.136,.234,.298),haze*.85),range),1.);
      }`
  });
  const card=new T.PlaneGeometry(1,1),m=new T.Matrix4();
  const range=Math.ceil(512/cellSize);
  for(let cx=-range;cx<range;cx+=8)for(let cz=Math.floor(northEdge/cellSize);cz<range;cz+=8){
    const trees=[];
    for(let i=cx;i<cx+8;i++)for(let j=cz;j<cz+8;j++){
      const {props}=createTile(i,j);
      for(let k=0;k<props.length;k+=low?2:1)if(props[k].tree&&!['birch','maple','oak','tamarack'].includes(props[k].kind))trees.push(props[k]);
    }
    const stand=new T.InstancedMesh(card,crowns,trees.length);
    trees.forEach((p,i)=>stand.setMatrixAt(i,m.makeScale(1,p.h,1).setPosition(p.x,p.y-1.4,p.z)));
    stand.computeBoundingSphere();stand.boundingSphere.radius+=14;group.add(stand);
  }
  // Beyond the original valley, stream only the visible ring of distant
  // crowns. Reuse the batches when crossing a 128 m boundary. Close trees
  // and collision continue to come from the 25 detailed terrain tiles.
  const patches=new Map(),pool=[];
  let lastI,lastJ;
  return s=>{
    const i=Math.floor(s.x/128),j=Math.floor(s.z/128);
    if(i===lastI&&j===lastJ)return;
    lastI=i;lastJ=j;
    const radius=low?2:3;
    for(const [id,p] of patches)if(Math.abs(p.i-i)>radius||Math.abs(p.j-j)>radius){
      p.mesh.visible=false;pool.push(p.mesh);patches.delete(id);
    }
    for(let u=i-radius;u<=i+radius;u++)for(let v=j-radius;v<=j+radius;v++){
      if(u<4&&v<4)continue;
      const id=u+v*128;
      if(patches.has(id))continue;
      const count=low?100:200;
      let mesh=pool.pop();
      if(!mesh){mesh=new T.InstancedMesh(card,crowns,count);group.add(mesh);}
      const random=seedStream(1+Math.abs((u*92837111)^(v*689287499)));
      mesh.count=0;
      for(let k=0;k<count;k++){
        const x=(u+random())*128,z=(v+random())*128;
        if(farmAt(x,z,2)||forecourt(x,z)||lotAt(x,z,5)||metroSample(x,z)?.gap<8||
           shoreDistance(x,z)<3||plankGap(x,z)<5||eastDistrict(x,z)&&random()<.78)continue;
        mesh.setMatrixAt(mesh.count++,m.makeScale(1,6+random()*8,1).setPosition(x,ground(x,z)-1.6,z));
      }
      mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=14;
      patches.set(id,{i:u,j:v,mesh});
    }
  };
}

// Roof caps, poles and lamp glass have to disappear into the same
// snow as the walls behind them, even on the direct rendering path.
function trim(climate,color){
  return new T.ShaderMaterial({
    uniforms:{climate,paint:{value:new T.Color(color)}},
    vertexShader:`
      varying float range;
      void main(){
        vec4 p=viewMatrix*instanceMatrix*vec4(position,1.);
        range=length(p.xyz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      ${winterLight}
      varying float range;
      uniform vec3 paint;
      void main(){gl_FragColor=vec4(winterColor(paint,range),1.);}`
  });
}
function downtown(group,maps,{climate,sunRay,season}){
  const buildings=[],caps=[],m=new T.Object3D();
  function add(batch,x,y,z,w,h,d){
    m.position.set(x,y,z);m.scale.set(w,h,d);m.updateMatrix();batch.push(m.matrix.clone());
  }
  for(const b of blocks){
    if(b.lot==='clinic')continue; // Green siding and roof in downtownArt.
    const {x,y,z,w,h,d}=b;
    add(buildings,x,y+h/2-.8,z,2*w,h+1.6,2*d);
    add(caps,x,y+h+.2,z,2*w+.48,.4,2*d+.48);
    if(!b.high)add(buildings,x+1,y+h+1,z,6,2,5);
  }
  const box=new T.BoxGeometry();
  const facade=new T.ShaderMaterial({
    uniforms:{stone:{value:maps.granite},restored:{value:0},climate,sunRay,season},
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
      ${winterLight}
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
        float room=hash(floor(grid)+floor(size.xy+.01)*12.+floor(n.xz*5.+.5));
        float lit=step(.53-restored*.3,room);
        float wear=texture2D(stone,st*face*.45).g;
        float masonry=hash(floor(size.xy*3.+.01));
        vec3 brickTint=mix(vec3(.21,.079,.054),vec3(.35,.247,.156),masonry);
        vec3 wall=mix(brickTint,vec3(.038,.107,.16),glass);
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
        vec3 daylight=vec3(.09,.199,.28)+vec3(.19,.253,.312)*st.y+.059*room;
        daylight=mix(daylight,vec3(.035,.15,.27)+vec3(.19,.34,.43)*st.y+.036*room,glass);
        // Reflect the horizon in the upper glass and recess each sill.
        vec3 view=normalize(cameraPosition-p);
        float raking=pow(1.-abs(dot(view,n)),3.);
        daylight=mix(daylight,winterHaze(),.38*raking);
        float frame=max(opening.x-(.32+.1*glass),opening.y-(.265+.08*glass));
        float nearWall=1.-smoothstep(24.,67.,d);
        wall*=1.-.49*nearWall*(1.-smoothstep(.008,.046,frame));
        float blind=step(.61,room)*smoothstep(.5,.78,cell.y)*nearWall;
        windowColor*=1.-blind*(.23+.15*sin(cell.y*128.));
        windowColor=mix(daylight,windowColor,.12+.88*lamplight());
        windowColor*=1.-nearWall*(.4*smoothstep(-.049,.001,frame)+.13*step(.64,cell.y));
        wall+=warm*lit*lamplight()*.17*exp(-abs(frame)*12.)*nearWall;
        wall+=vec3(.169,.148,.119)*climate.x*max(dot(n,sunRay),0.);
        vec3 color=mix(wall,windowColor,glassArea*step(3.,size.y));
        color+=vec3(.095,.109,.116)*step(cell.y,.04);
        color*=.39+.61*smoothstep(.5,2.,st.y*face.y);
        color=mix(color,vec3(.033,.044,.057),1.-smoothstep(1.93,2.,st.y*face.y));
        color+=vec3(.11,.14,.16)*step(abs(cell.y-.19),.022)*step(opening.x,.38);
        if(n.y>.5)color=vec3(.25,.39,.51);
        gl_FragColor=vec4(winterColor(mix(color,vec3(.15,.214,.299),.54*smoothstep(56.,685.,d)),d),1.);
      }`
  });
  instances(group,box,facade,buildings);
  const roof=trim(climate,0x789ab1);
  roof.uniforms.season=season;
  const slate=new T.Color(0x444950),snow=new T.Color(0x789ab1);
  roof.onBeforeRender=()=>roof.uniforms.paint.value.copy(season.value?slate:snow);
  instances(group,box,roof,caps);
  // Cull whole neighbourhoods before vertex processing. Individual
  // windows come from the same facade shader as the older downtown blocks.
  // Carry the gable silhouette beyond the detailed-house radius. Both
  // sloped planes meet at the same height as the nearby shingle panels.
  const chunks=new Map(),gables=[],ends=[];
  for(const p of metroBuildings){
    if(p.title||p.kind==='barn'||p.kind==='silo')continue;
    const id=Math.floor(p.x/192)+32*Math.floor(p.z/192);
    if(!chunks.has(id))chunks.set(id,[]);
    chunks.get(id).push(p);
  }
  for(const district of chunks.values()){
    buildings.length=caps.length=0;
    for(const p of district){
      const {x,z,w,h,d}=p,y=ground(x,z);
      add(buildings,x,y+h/2-.45,z,2*w,h+.9,2*d);
      add(caps,x,y+h+.13,z,2*w+.35,.26,2*d+.35);
      if(x>1900&&w*d<18&&h<6.5){
        add(ends,x,y+h+.23,z,2*w,w*.38+.11,2*d);
        for(const k of [-1,1]){
          m.rotation.z=-k*.37;
          add(gables,x+k*w*.5,y+h+.29+w*.19,z,w*1.14,.16,2*d+.52);
        }
        m.rotation.z=0;
      }
    }
    instances(group,box,facade,buildings);
    instances(group,box,roof,caps);
  }
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([
    -.5,0,.5, .5,0,.5, 0,1,.5, .5,0,-.5, -.5,0,-.5, 0,1,-.5
  ],3));
  instances(group,triangle,trim(climate,0x926c52),ends);
  instances(group,box,roof,gables);
  return facade.uniforms.restored;
}

export function cityAndSlopes(group,maps,light){
  const restored=downtown(group,maps,light);
  const metal=trim(light.climate,0x182e3c);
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
  instances(group,beamShape,trim(light.climate,0xffdb98),lamps);
  instances(group,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{climate:light.climate},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      varying float range;
      void main(){
        vec4 p=viewMatrix*instanceMatrix[3];
        range=length(p.xyz);
        p.xy+=position.xy*(2.6+.009*abs(p.z));
        st=position.xy;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float range;
      ${winterLight}
      void main(){
        float r=length(st);
        float power=lamplight()*exp(-.019*range*climate.w);
        gl_FragColor=vec4(1.,.62,.24,power*(exp(-6.*r)+.75*exp(-88.*r*r)));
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
