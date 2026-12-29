import {campAnimals} from './camp-art.js';
import {storyDeer} from './story-scenes.js';
import * as T from '../vendor/three.module.min.js';
import {ground as surface,distance} from './region.js';
import {sightings,visibleAnimal} from './sightings.js';
import {forestAnimal} from './forest-fauna.js';
import {wildlife} from './waystations.js';
import {shortFur} from './short-fur.js';

// Sections run from the base of the tail to the breast. Rounded flanks,
// a tucked belly and dark dorsal fur read as one continuous silhouette.
function trunk(fox=false,explore=false){
  const sections=fox?[
    [-.485,-.02,.042,.047],[-.43,-.008,.128,.119],[-.311,0,.199,.153],
    [-.188,.018,.178,.135],[-.057,.033,.147,.121],[.092,.007,.164,.132],
    [.224,.016,.206,.156],[.31,.035,.218,.147],[.394,.1,.184,.13],
    [.43,.193,.143,.121],[.455,.255,.139,.134],[.505,.259,.141,.136],
    [.556,.249,.119,.112],[.61,.222,.074,.074],[.702,.199,.047,.053],[.743,.2,.016,.038]
  ]:[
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
      if(fox){
        const bib=T.MathUtils.smoothstep(x,.22,.43);
        const cheek=explore?.26*T.MathUtils.smoothstep(x,.4,.54)*(1-T.MathUtils.smoothstep(x,.56,.7)):0;
        tint.setHex(0xb35d2a).lerp(new T.Color(0x653420),Math.max(0,dy)**3*.61)
          .lerp(new T.Color(0xeddbb9),T.MathUtils.smoothstep(-dy+cheek,.75-bib*.66,.93-bib*.57));
      }else tint.setHex(0x876248).lerp(new T.Color(0x422d29),Math.max(0,dy)**2)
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
export function drawWildlife(parent,ground=surface,explore=false){
  const hair=explore?shortFur:winterHair;
  const fur=hair(),bodies=new T.InstancedMesh(trunk(),hair(true),8);
  const capacity=9+wildlife.length+sightings.length;
  const pelts=new T.InstancedMesh(trunk(true,explore),bodies.material,wildlife.length);
  const ears=new T.InstancedMesh(new T.ConeGeometry(1,1,10),fur,wildlife.length*4);
  const shapes=new T.InstancedMesh(new T.SphereGeometry(1,14,10),fur,capacity*80);
  const bone=new T.InstancedMesh(new T.CylinderGeometry(.42,1,1,8),fur,capacity*44);
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(2,1).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(.004,.018,.041,.57*(1.-smoothstep(.0,.51,length(st-.5))));}`
  }),capacity);
  const groups=[shapes,bone,bodies,pelts,ears,shadows];
  for(const batch of groups){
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
  function pose({x,z,heading,lift},size,shadow=size){
    const y=ground(x,z);
    body.position.set(x,y+(lift||0),z);body.scale.setScalar(size);
    const ahead=ground(x+sin(heading)*.55,z-cos(heading)*.55);
    const behind=ground(x-sin(heading)*.55,z+cos(heading)*.55);
    body.rotation.set(0,PI/2-heading,lift?0:Math.atan((ahead-behind)/1.1),'YXZ');
    body.updateMatrix();frame=body.matrix;
    normal.set(ground(x-.55,z)-ground(x+.55,z),1.1,ground(x,z-.55)-ground(x,z+.55)).normalize();
    part.position.set(x,y+.048,z);part.quaternion.setFromUnitVectors(up,normal);part.rotateY(PI/2-heading);
    part.scale.setScalar(shadow);part.updateMatrix();shadows.setMatrixAt(shadows.count++,part.matrix);
  }
  function draw(p,t,still){
    if(explore&&still)t=0;
    const size=p.buck?1.13:.96;
    const pale=p.type==='stag',corrupt=p.type==='elk';
    const coat=pale?0xf5f5e7:corrupt?0x483552:0x886042,back=pale?0xd1dfe1:0x694832;
    const phase=p.phase,running=Math.min(1,p.pace/6),grazing=p.mode==='graze';
    const stride=Math.min(1,p.pace/1.5);
    const rest=explore&&!still?1-stride:0;
    const breath=rest*sin(2.46*t+p.id);
    const rise=still?0:stride*(.026+.064*running)*sin(2*phase)+.009*breath;
    pose(p,size);
    const hip=.91+rise,shoulder=.89+rise;
    part.position.set(0,hip,0);part.rotation.set(0,0,0);part.scale.setScalar(1);
    if(pale||corrupt)oval(0,hip,0,.74,.302,.24,coat);
    else place(bodies,0xffffff);
    oval(-.705,hip,0,.072,.151,.145,cream,-.29);
    const flick=rest*Math.max(0,sin(t*1.61+p.id))**12;
    oval(-.777,hip+.02+running*.148+.044*flick,0,.15,.043,.056,running>.4?cream:back,1.18-2.17*running+.49*flick);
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
      if(explore){
        const width=front?.115:.158;
        oval(limb-(front?.044:.011),legY-.054,lat,width,.244,.106,coat,step*.46);
        oval(limb+.018,legY-.191,lat,width*.76,.152,.086,coat,step*.49);
      }
      link(top,knee,front?.092:.134,coat);
      link(knee,hock,front?.054:.071,coat,true);
      oval(...knee,.052,.064,.046,coat);
      link(hock,ankle,.032,dark);
      oval(...hock,.037,.044,.034,back);
      link(ankle,[footX,footY,lat],.027,back);
      oval(footX,footY,lat,.063,.048,.039,hoof,-.22);
    }
    const watch=explore&&!still?p.watch??0:0;
    const bearing=(p.goal??p.heading)-p.heading;
    const turn=watch*T.MathUtils.clamp(Math.atan2(sin(bearing),cos(bearing)),-.88,.88);
    const grazingAngle=-.99+.062*sin(t*2+p.id);
    const nod=p.mode==='alert'&&p.watch!=null&&!still?grazingAngle+(1.05-grazingAngle)*watch:
      grazing?grazingAngle:p.mode==='alert'?1.05:.74-.39*running+.049*sin(t*2+phase);
    const base=[.463,shoulder+.104,0],poll=[.463+.663*cos(nod),shoulder+.104+.663*sin(nod),0];
    link(base,poll,.153,coat);
    link([.585,shoulder+.075,0],[poll[0]+.04,poll[1]-.068,0],.109,belly);
    head.position.fromArray(poll);
    const listen=rest*Math.max(0,sin(.81*t+p.id))**4;
    head.rotation.set(.081*listen,(.136*sin(t*1.7+p.id)+.36*listen)*(1-watch)-turn,
      grazing?-1.14:-.3-.11*running+.073*listen);
    head.updateMatrix();head.matrixWorld.multiplyMatrices(frame,head.matrix);frame=head.matrixWorld;
    oval(.057,.015,0,.192,.146,.121,coat);
    oval(.108,.114,0,.117,.048,.092,back,-.32);
    oval(.203,-.023,0,.162,.097,.088,coat,-.16);
    oval(.241,-.083,0,.113,.045,.076,cream,-.09);
    oval(.35,-.052,0,.054,.047,.072,hoof);
    const blink=explore&&!still?1-.95*Math.max(0,cos(1.7*t+p.id))**92:1;
    for(const side of [-1,1]){
      oval(.124,.037,.105*side,.056,.041,.021,belly);
      if(explore){
        oval(.13,.04,.118*side,.04,.023*blink,.015,dark,-.28);
        oval(.133,.042,.128*side,.024,.02*blink,.01,0x935720);
        oval(.144,.077,.099*side,.049,.009,.009,belly,-.26);
        oval(.178,.018,.102*side,.051,.011,.012,back,-.27);
        oval(.294,-.055,.058*side,.076,.045,.032,cream,-.14);
        oval(.377,-.043,.052*side,.016,.01,.013,0x090b10,.48);
        oval(.291,-.085,.064*side,.069,.004,.015,hoof,-.065);
      }
      const depth=explore?.135:.116;
      oval(.131,.041,depth*side,.026,(explore?.014:.025)*blink,.015,corrupt?0xff5025:0x0c0a08);
      oval(.142,.041+.009*blink,(depth+.013)*side,.007,.006*blink,.005,cream);
      const twitch=rest*Math.max(0,sin(2.4*t+p.id+side))**18;
      const tip=[-.134+.098*twitch+.17*watch,.285-.052*twitch+.041*watch,side*(.217+.065*twitch-.082*watch)];
      link([-.023,.094,side*.052],tip,.062,back);
      link([.01,.11,side*.06],[tip[0]+.025,tip[1]-.01,tip[2]+side*.001],.046,belly);
      if(explore)link([.038,.137,side*.086],[tip[0]+.057,tip[1]-.033,tip[2]],.031,cream);
      if(!p.buck)continue;
      const beam=[[.047,.118,.06],[-.014,.259,.129],[.024,.377,.231],[.146,.437,.314],[.286,.497,.303],[.354,.546,.26]];
      for(const v of beam)v[2]*=side;
      for(let i=1;i<beam.length;i++)link(beam[i-1],beam[i],.026-.003*i,0xc1a684,true);
      for(const j of [1,2,3,4]){
        const [u,v,w]=beam[j];link(beam[j],[u-.035,v+.193-.028*(j-2)**2,w+.037*side],.015,0xdbbf93,true);
      }
    }
  }
  function owl(p,still){
    pose(p,1);
    const wing=still?0:sin(p.phase)*.43;
    oval(0,0,0,.31,.16,.15,belly);
    oval(-.29,.02,0,.22,.043,.14,back,-.14);
    oval(.23,.12,0,.17,.18,.18,coat);
    for(const side of [-1,1]){
      const elbow=[.123,wing*.56+.065,.38*side];
      link([.01,.03,.09*side],elbow,.095,coat);
      link(elbow,[-.09,wing,.73*side],.066,back,true);
      for(let i=0;i<11;i++){
        const q=i/10;
        link([.095,.041+wing*q,side*(.13+.5*q)],
          [-.25+.083*q,.032+wing*(q+.12),side*(.15+.64*q)],.046,i%3?coat:belly);
      }
      oval(.365,.135,.08*side,.047,.117,.093,cream);
      oval(.402,.145,.077*side,.027,.049,.044,0xeeae37);
      oval(.419,.145,.077*side,.016,.036,.029,hoof);
    }
    link([.386,.115,0],[.435,.032,0],.033,dark,true);
  }
  function mammal(p,t,still){
    if(explore&&still)t=0;
    const bear=p.species==='Bear',hare=p.species==='Hare',fox=!bear&&!hare;
    const size=bear?1.65:hare?.56:1;
    pose(p,size);
    const stride=still?0:Math.min(1,p.pace/2),beat=sin(p.phase);
    const hop=hare?Math.max(0,beat)*stride*.33:0;
    const breathe=explore&&!still?.009*(1-stride)*sin(t*(hare?6:3)+p.phase):0;
    const y=(bear?.53:hare?.38:.47)+hop+.024*stride*sin(p.phase*2)+breathe;
    const blink=explore&&!still?1-.94*Math.max(0,cos(1.58*t+p.phase))**88:1;
    const skin=bear?0x302723:hare?0xe5e1d8:0xa05124,cap=bear?0x221f20:hare?0xbdaea3:0xb86031;
    const throat=bear?0x533d33:cream;
    if(fox){
      part.position.set(0,y,0);part.scale.setScalar(1);part.rotation.set(0,0,0);place(pelts,0xffffff);
      const sway=.112*sin(t*2+p.phase);
      link([-.29,y,0],[-.86,.26,sway],.118,skin);
      link([-.76,.28,sway],[-1.06,.24+stride*.14,sway*1.6],.076,cream);
      if(explore)link([-.48,y-.027,sway*.35],[-.866,.26,sway],.131,skin);
    }else{
      oval(0,y,0,bear?.57:.425,bear?.344:.258,bear?.305:.201,skin);
      oval(-.25,y,0,.219,bear?.32:.209,bear?.273:.159,skin);
      if(hare)oval(-.446,y+.03,0,.102,.096,.09,cream);
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const legX=end*.26,z=side*(bear?.163:.08),pulse=p.phase+(side*end<0?PI:0);
      const step=hare?beat*stride*end*.17:stride*sin(pulse)*.17;
      const pawX=legX+step+(hare&&end<0?.13:0);
      const touch=a.set(pawX,0,z).applyMatrix4(frame);
      const pawY=.041+hop+Math.max(0,cos(pulse))*.085*stride+(ground(touch.x,touch.z)-touch.y)/size;
      const knee=[legX+step*.46-end*.054,y*.49+hop*.51,z];
      link([legX,y,z],knee,bear?.147:hare&&end<0?.132:.073,skin);
      link(knee,[pawX,pawY,z],bear?.094:fox?.034:.046,fox?dark:skin);
      oval(pawX+.024,pawY,z,hare?.127:.065,.041,bear?.076:.042,fox?hoof:cap);
    }
    if(fox){
      oval(.731,y+.206,0,.035,.029,.044,hoof);
      for(const side of [-1,1]){
        part.position.set(.428,y+.413,side*.109);
        const swivel=explore&&!still?.25*Math.max(0,sin(3*t+side))**12:0;
        part.rotation.set(side*(.33+swivel),0,.19-swivel);part.scale.set(.061,.22,.079);place(ears,dark);
        part.position.x+=.022;part.position.y-=.012;part.scale.set(.049,.177,.058);place(ears,0xc08663);
        if(explore){
          oval(.559,y+.307,side*.088,.032,.008,.01,belly,-.27);
          oval(.565,y+.284,side*.097,.029,.021*blink,.018,0xd58a2f);
        }
        oval(.566,y+.285,side*.099,.021,.018*blink,.019,hoof);
        oval(.578,y+.285+.007*blink,side*.11,.005,.005*blink,.005,cream);
      }
      return;
    }
    const h=y+(bear?.159:.253)+.019*sin(t*2+p.phase);
    link([.19,y,0],[.432,h,0],bear?.211:.154,skin);
    link([.35,y-.076,0],[.49,h-.02,0],.103,throat);
    oval(.45,h,0,.18,.161,.15,skin);
    oval(.48,h+.055,0,.14,.12,.147,cap);
    oval(.599,h-.032,0,hare?.092:.156,.082,.093,bear?0x99735d:cream,-.19);
    oval(hare?.673:.734,h-.054,0,.037,.034,.05,hare?0x865957:hoof);
    for(const side of [-1,1]){
      if(hare){
        const tilt=.32+.62*stride+.097*sin(t*1.6+side);
        oval(.414-.209*sin(tilt),h+.23,.078*side,.056,.236,.054,cap,tilt);
        oval(.433-.2*sin(tilt),h+.218,.098*side,.044,.202,.037,0xd9aea1,tilt);
      }else oval(.365,h+.127,side*.113,.066,.074,.049,skin);
      if(explore){
        oval(.562,h+.046,.112*side,.047,.037,.022,hare?cream:throat);
        if(bear)oval(.395,h+.135,side*.133,.044,.047,.039,throat);
        else for(let j=-1;j<=1;j++)link([.629,h-.058,.068*side],[.599,h-.046+.043*j,.23*side],.004,belly,true);
      }
      oval(.563,h+.044,.117*side,.033,.029*blink,.025,hoof);
      oval(.581,h+.044+.011*blink,.134*side,.009,.008*blink,.007,cream);
    }
  }
  return (s,reduce)=>{
    for(const batch of groups)batch.count=0;
    for(const p of s.crossing)if(distance(s,p)<54)draw(p,reduce?0:s.time,reduce);
    for(const p of s.deer){
      if(distance(s,p)>54||shadows.count===6)continue;
      draw(p,reduce?0:s.time,reduce);
    }
    const local=storyDeer(s,reduce?0:s.time);
    if(local)draw(local,reduce?0:s.time,reduce);
    for(const animal of campAnimals(s,reduce?0:s.time)){
      if(animal.species==='Bear')mammal(animal,reduce?0:s.time,reduce);
      else draw(animal,reduce?0:s.time,reduce);
    }
    for(const p of s.animals)if(distance(s,p)<54&&visibleAnimal(s,p)){
      if(p.focus){
        pose(p,1,p.focus*1.65);
        forestAnimal(p,reduce?0:s.time,reduce,oval,link);
      }else if(p.species==='Owl')owl(p,reduce);
      else mammal(p,reduce?0:s.time,reduce);
    }
    if(s.waypoint?.event&&s.waypoint.action==='hare'&&s.stage!==2&&!s.boss){
      mammal({...s.waypoint,species:'Hare',heading:1.28,pace:0,phase:0,lift:0,id:0},s.time,reduce);
    }
    const m=s.mission;
    if(m&&!s.boss&&distance(s,m)<54){
      const p={...m,phase:m.phase??0,pace:m.pace??0,id:0,buck:true,mode:'alert'};
      if(m.type==='hare'||m.type==='hunt')mammal({...p,species:'Hare'},s.time,reduce);
      if(m.type==='stag'||m.type==='elk')draw(p,s.time,reduce);
    }
    for(const batch of groups){
      batch.visible=batch.count>0;batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
    }
  };
}
