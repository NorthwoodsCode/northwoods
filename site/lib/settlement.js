// Street and trail furniture share geometry and a single light model.
// Each cluster is batched once. Only the moving lift and fire need updates.
import * as T from '../vendor/three.module.min.js';
import {street} from './district.js';
import {shopWindows} from './store-windows.js';
import {streetAt} from './downtown.js';
import {landingPosts,blocks,city,ground,distance,archZ} from './region.js';
import {bridges,crossings,deckHalf,deckWidth,deckY,pathX,cabins,northRoute,liftLine,bottom,wreck,cache,woodStand} from './waystations.js';
import {streetFinish,brick,roadBeam} from './street-detail.js';
import {winterLight} from './winter-light.js';
import {shade} from './optics.js';
import {denStyle} from './journal.js';
import {glow} from './weapons.js';

const {sin,cos,PI}=Math,up=new T.Vector3(0,1,0);
const snow=0xb3cdd8,iron=0x26323a,copper=0xba7545,log=0x805039,dark=0x46291c,amber=0xffba61;
const point=(...p)=>new T.Vector3(...p);
export function batch(parent,light,center,y=ground(center.x,center.z),yaw=0){
  const group=new T.Group();parent.add(group);group.position.set(center.x,y,center.z);group.rotation.y=yaw;
  const m=new T.Object3D(),parts=[[],[],[],[]];
  function store(i,col,finish=0){
    m.updateMatrix();parts[i].push([m.matrix.clone(),new T.Color(col).convertLinearToSRGB(),finish]);
  }
  function box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,finish=0){
    m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,d);store(0,col,finish);
  }
  function rod(x,y,z,r,h,col,rx=0,rz=0){
    m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.scale.set(r,h,r);store(1,col);
  }
  function beam(a,b,r,col){
    const v=point(...b).sub(point(...a));
    m.position.fromArray(a).addScaledVector(v,.5);m.scale.set(r,v.length(),r);
    m.quaternion.setFromUnitVectors(up,v.normalize());store(1,col);
  }
  function round(x,y,z,w,h,d,col){
    m.position.set(x,y,z);m.rotation.set(0,0,0);m.scale.set(w,h,d);store(2,col);
  }
  function cone(x,y,z,r,h,col){
    m.position.set(x,y,z);m.rotation.set(0,0,0);m.scale.set(r,h,r);store(3,col);
  }
  function finish(){
    const shapes=[()=>new T.BoxGeometry(),()=>new T.CylinderGeometry(1,1,1,10),
      ()=>new T.SphereGeometry(1,10,7),()=>new T.ConeGeometry(1,1,12)];
    const paint=new T.ShaderMaterial({
      uniforms:{headlight:light.headlight,lightBar:light.lightBar,roadY:light.roadY,climate:light.climate,season:light.season,sunRay:light.sunRay,shadowDepth:light.shadowDepth,
        sunMatrix:light.sunMatrix,texel:light.texel},
      vertexShader:`
        attribute float finish;
        varying float surface;
        varying vec3 n,p,albedo;
        void main(){
          vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
          p=world.xyz;albedo=instanceColor;surface=finish;
          mat3 basis=mat3(modelMatrix*instanceMatrix);
          n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`
        ${winterLight}
        ${shade}
        ${streetFinish}
        ${roadBeam}
        uniform vec4 headlight;
        uniform float roadY,lightBar;
        varying float surface;
        varying vec3 n,p,albedo;
        void main(){
          float key=max(0.,dot(normalize(n),winterKey()));
          float wood=sin(p.y*77.+p.z*3.+sin(p.x*3.1+p.z*7.));
          float wear=fract(sin(dot(floor(p*vec3(24.,52.,21.)),vec3(43.6,9.83,18.3)))*941.43);
          float stain=sin(6.*p.x+4.*p.z+sin(p.y*1.36));
          vec3 c=albedo*(.48+.18*n.y+.36*key+.043*wood+.064*(wear-.5)+.024*stain)*vec3(.81,.92,1.);
          if(surface>.5)c*=courses(vec2(abs(n.x)>.5?p.z:p.x,p.y),surface,distance(cameraPosition,p));
          if(dot(headlight.zw,headlight.zw)>.5)
            c+=vec3(.65,.44,.22)*albedo*beamAt(p.xz,headlight,lightBar)*lamplight()*(1.-smoothstep(1.,3.6,p.y-roadY));
          if(season>0.&&albedo.b>albedo.r&&albedo.b>.65&&albedo.g>.54&&albedo.r>.4&&n.y>.25){
            c=vec3(.085,.122,.136)*(.52+.51*key+.13*wear+.057*stain);
          }
          if(albedo.r>.97)c+=albedo*vec3(.62,.45,.29)*lamplight()*(.91+.09*sin(3.7*p.y+p.x*.4));
          else c*=mix(sunlight(p+vec3(0.,.035,0.)),1.,.69*climate.z);
          if(abs(p.x)<4.3&&p.z<4.2&&p.z> -14.1&&p.y<4.1){
            float glow=exp(-.31*length(p-vec3(0.,1.,-3.)))+exp(-.4*length(p-vec3(0.,1.,-13.)));
            c+=vec3(.38,.155,.043)*glow*(.4+albedo);
          }
          gl_FragColor=vec4(winterColor(c,distance(cameraPosition,p)),1.);
        }`
    });
    parts.forEach((items,i)=>{
      if(!items.length)return;
      const obj=new T.InstancedMesh(shapes[i](),paint,items.length);
      obj.geometry.setAttribute('finish',new T.InstancedBufferAttribute(Float32Array.from(items,item=>item[2]),1));
      items.forEach(([matrix,color],k)=>{obj.setMatrixAt(k,matrix);obj.setColorAt(k,color);});
      group.add(obj);
    });
    return group;
  }
  return {group,box,rod,beam,round,cone,finish};
}

export function label(parent,text,x,y,z,width){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
  const c=canvas.getContext('2d');
  c.fillStyle='#113136';c.fillRect(0,0,768,96);
  c.strokeStyle='#c78e4a';c.lineWidth=6;c.strokeRect(3,3,762,90);
  c.fillStyle='#ffdfa0';c.textAlign='center';c.font='bold 55px Georgia, serif';c.fillText(text,384,67,708);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(width,width/8),new T.MeshBasicMaterial({map:texture,fog:false}));
  sign.position.set(x,y,z);parent.add(sign);return texture;
}

function bench(b,x,y,z){
  for(const i of [-1,1]){
    b.box(x+i*.87,y+.25,z,.13,.5,.62,iron);
    b.box(x+i*.87,y+.62,z-.26,.1,.91,.1,iron);
  }
  for(let i=0;i<3;i++)b.box(x,y+.52,z-.21+i*.21,2.35,.085,.18,log);
  for(let i=0;i<2;i++)b.box(x,y+.76+i*.24,z-.26,2.35,.2,.09,log);
  b.box(x,y+1.13,z-.26,2.39,.082,.13,snow);
}
function mainStreet(parent,light,textures){
  const district=new T.Group();parent.add(district);
  const shops=[{block:blocks.find(b=>b.lot==='bakery'),side:0,name:'ROSE’S BAKERY'},...street];
  const displays=shopWindows(parent,light,textures,shops);
  const colors=[0x316450,0x9c4331,0x315276,0x813f53,0x9b6127];
  for(const [i,{block,side,name}] of shops.entries()){
    const {x,z}=block;
    const w=side?block.d:block.w;
    const b=batch(district,light,{x:x+side*block.w,z:z+(side?0:block.d)},block.y,side*PI/2);
    const {box,rod}=b;
    box(0,2,.035,w*2,4.1,.12,colors[i],0,0,0,brick);
    for(const sign of [-1,1]){
      const u=sign*w*.53;
      box(u,1.46,.128,w*.69,1.87,.12,iron);
      for(let j=-2;j<=2;j++)box(u+j*w*.17,1.46,.217,.081,2,.11,iron);
      for(const h of [.56,1.98,2.43])box(u,h,.223,w*.71,.08,.1,iron);
      for(let j=-1;j<=1;j++)box(u+j*w*.17,2.21,.26,.225,.225,.043,copper,0,0,PI/4);
      for(const k of [1.23,w-.36]){
        box(sign*k,1.64,.21,.32,3.28,.37,dark);
        box(sign*k,.51,.22,.47,1.02,.51,iron);
        box(sign*k,2.89,.29,.52,.19,.49,copper);
      }
      box(u,.43,.28,w*.74,.19,.45,snow);
      box(sign*1.25,2.19,.54,.24,.4,.24,0xffcf7c);
      for(const y of [1.98,2.4])box(sign*1.25,y,.54,.33,.055,.34,iron);
      b.cone(sign*1.25,2.49,.54,.22,.17,copper);
      for(const k of [-1,1])rod(sign*1.25+.115*k,2.19,.66,.019,.42,iron);
      b.beam([sign*(w-.36),1.96,.24],[sign*(w-.36),2.73,1.24],.039,copper);
    }
    box(0,1.22,.17,1.84,2.5,.14,dark);
    box(0,1.6,.26,1.37,1.46,.08,0x456072);
    box(0,1.65,.33,.079,1.52,.06,copper);rod(.54,1.11,.34,.048,.44,amber);
    for(let j=0;j<21;j++){
      const u=w*((j+.5)/10.5-1);
      box(u,2.94,.65,w/10.45,.13,1.42,j%2?colors[i]:0xe2d1ab,.29);
      box(u,2.62,1.31,w/10.45,.26,.075,j%2?colors[i]:0xe2d1ab);
    }
    box(0,4.17,.18,w*2+.3,.25,.49,snow);
    textures.push(label(b.group,name.toUpperCase(),0,3.65,.24,i===4?9.3:8.1));
    b.finish();
  }
  const plaza=batch(district,light,city);
  for(const sign of [-1,1]){
    bench(plaza,sign*6.8,0,sign<0?8.9:-7.5);
    for(const z of [-6,6]){
      const x=sign*9;
      plaza.rod(x,.31,z,.57,.62,dark);
      for(let j=0;j<4;j++){
        plaza.cone(x,1.08+j*.39,z,.89-j*.14,1.43,0x255043);
        plaza.cone(x,1.22+j*.39,z,.74-j*.14,1.22,snow);
      }
    }
  }
  plaza.finish();
  return s=>{district.visible=distance(s,city)<104;displays(s);};
}

function riverwalk(parent,light){
  const b=batch(parent,light,{x:0,z:0},0),lamps=[];
  for(const bridge of bridges){
    const {x,z}=bridge;
    const h=deckY;
    b.box(x,h-.23,z,deckHalf*2,.38,deckWidth*2,iron);
    if(crossings.includes(bridge)){
      b.box(x,h-.01,z,deckHalf*2,.09,deckWidth*2,0x515c68);
      for(const side of [-1,1]){
        b.box(x,h+.045,z+side*.12,deckHalf*2,.016,.093,0xe5b859);
        b.box(x,h+.06,z+side*2.74,deckHalf*2,.14,.55,snow);
        b.box(x,h+.04,z+side*2.34,deckHalf*2,.018,.11,snow);
      }
    }else for(let j=-52;j<52;j++)
      b.box(x+(j+.5)*.5,h-.012,z,.491,.065,6.16,j%5===0?0x8a8c89:0xa6a8a1);
    for(const side of [-1,1]){
      const v=z+deckWidth*side;
      for(let j=-6;j<=6;j++){
        const u=x+j*4;
        b.box(u,h+1,v,.24,2.4,.25,iron);
        if(j<6){
          b.beam([u,h+.1,v],[u+4,h+2.1,v],.093,copper);
          b.beam([u,h+2.1,v],[u+4,h+.1,v],.093,copper);
        }
        if(j%3===0){
          b.rod(u,h+2.62,v,.12,1.1,iron);
          b.box(u,h+3.23,v,.46,.65,.46,amber);b.cone(u,h+3.7,v,.48,.36,iron);
          b.box(u,h/2,v,.59,h,.59,iron);
        }
      }
      b.box(x,h+2.16,v,52,.22,.26,iron);b.box(x,h+2.31,v,52,.12,.31,snow);
      b.box(x,h+.79,v,52,.15,.22,iron);
    }
    if(!crossings.includes(bridge))continue;
    b.rod(x,h+1.25,z+1.9,.21,2.5,iron);
    for(const y of [.29,1.44,2.5])b.rod(x,h+y,z+1.9,.39,.19,copper);
    b.cone(x,h+2.87,z+1.9,.56,.51,iron);
    lamps.push(glow(b.group));
  }
  for(const bank of [-1,1])for(let z=-399;z<-300;z+=6){
    if(bridges.some(p=>Math.abs(p.z-z)<6))continue;
    const x=pathX(z,bank)+3.3*bank,y=ground(x,z);
    if(streetAt(x,z,7)||blocks.some(p=>Math.abs(x-p.x)<p.w+2&&Math.abs(z-p.z)<p.d+2))continue;
    b.rod(x,y+.49,z,.18,1.25,dark);b.rod(x,y+1.08,z,.2,.16,amber);
    b.rod(x,y+1.21,z,.22,.12,snow);
    if(z%18===-3)bench(b,x+bank*1.7,y,z);
  }
  b.finish();
  return (s)=>{
    b.group.visible=s.z< -167&&Math.abs(s.x-48)<196;
    lamps.forEach((halo,i)=>{
      const p=s.field[2+i];halo(p.x,deckY+2,p.z,p.broken?5:2,p.broken?0x6dfbca:0xffac39,2);
    });
  };
}

function firewoodRack(parent,light,textures){
  const b=batch(parent,light,woodStand),{box,rod}=b;
  const oak=0x93603c,bark=0x4a3026,red=0xb32f20;
  box(0,.76,-.42,2.19,1.38,.12,dark);
  for(const x of [-1.08,.54,1.08]){
    box(x,.79,.34,.114,1.62,.13,oak);
    box(x,.78,-.34,.114,1.58,.14,oak);
  }
  for(const y of [.17,1.44])box(0,y,0,2.27,.136,.89,log);
  box(0,1.55,0,2.44,.12,1.11,iron,-.12);
  box(0,1.64,0,2.45,.1,1.12,snow,-.12);
  // Stagger the rows and let the cut faces stick out by different amounts.
  for(let row=0;row<6;row++)for(let j=0;j<7-row%2;j++){
    const x=-.91+.211*(j+.5*(row%2)),y=.34+.181*row;
    const end=.37+.037*sin(5*j+row*3);
    rod(x,y,end-.34,.107,.68,bark,PI/2);
    rod(x,y,end,.091,.012,j%3?0xe4ac69:0xc88a51,PI/2);
    rod(x+.011,y,end+.009,.043,.009,0xaf7340,PI/2);
  }
  // Lockable steel honor box with a rain hood and deposit slot.
  box(.81,.92,.27,.39,.57,.47,red);
  box(.81,1.245,.31,.46,.068,.56,iron,.13);
  box(.81,1.07,.512,.279,.044,.03,0x131923);
  box(.81,.82,.512,.078,.17,.04,iron);
  rod(.81,.78,.543,.043,.06,0xe69f42,PI/2);
  box(.62,1.8,0,.095,.66,.11,iron);
  function board(x,y,z,w,h,angle,address){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=address?160:268;
    const c=canvas.getContext('2d');
    c.fillStyle=address?'#ad241c':'#edcf98';c.fillRect(0,0,512,canvas.height);
    c.fillStyle=c.strokeStyle=address?'#fff7e8':'#452417';
    c.lineWidth=6;c.strokeRect(11,11,490,canvas.height-22);c.textAlign='center';
    if(address){
      c.font='900 116px sans-serif';c.fillText(woodStand.number,256,122);
    }else{
      c.font='bold 79px sans-serif';c.fillText('FIREWOOD',256,90,444);
      c.font='italic bold 51px sans-serif';c.fillText('BUNDLE',334,185);
      // Paint the dollar sign and 5 with a round marker.
      c.lineWidth=12;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#a12816';
      c.stroke(new Path2D('M98 132 Q47 103 50 146 C54 174 109 148 101 193 Q94 218 43 202 M76 109 L72 225 M190 122 L134 124 L131 165 Q195 144 185 191 Q178 224 125 209'));
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map);
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    face.position.set(x,y,z+.037);face.rotation.z=angle;b.group.add(face);
    box(x,y,z,w+.025,h+.025,.064,address?iron:oak,0,0,angle);
  }
  board(.62,1.965,.095,1.12,.35,0,true);
  board(-.29,1.09,.494,1.05,.55,-.054,false);
  return b.finish();
}

function lodge(parent,light,cabin,index,textures){
  const b=batch(parent,light,cabin),{box,rod,cone}=b;
  box(0,1.74,0,8.7,3.5,6.63,dark);
  for(let j=0;j<11;j++){
    const h=.12+j*.31;
    for(const side of [-1,1]){
      rod(0,h,side*3.29,.17,9.2,j%3===0?dark:log,0,PI/2);
      rod(side*4.29,h,0,.17,7.15,log,PI/2);
    }
  }
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++)rod(0,3.53+.31*j,sign*3.28,.186,8.6-j*1.27,log,0,PI/2);
    box(sign*2.39,4.36,0,5.48,.27,7.92,dark,0,0,-sign*.46);
    box(sign*2.39,4.55,0,5.48,.22,8,snow,0,0,-sign*.46);
    box(sign*2.61,1.79,3.51,2.1,1.64,.15,iron);
    box(sign*2.61,1.79,3.63,1.92,1.42,.14,amber);
    box(sign*2.61,1.79,3.71,2.01,.086,.08,dark);
    box(sign*2.61,1.79,3.71,.09,1.56,.08,dark);
    box(sign*2.61,1,3.7,2.32,.13,.32,snow);
  }
  box(2.63,4.85,-1,.8,3.4,.86,0x73595a);box(2.63,6.57,-1,.97,.19,1,snow);
  box(0,1.28,3.5,1.71,2.56,.24,dark);
  for(let j=-2;j<=2;j++)box(.28*j,1.22,3.64,.266,2.38,.095,log);
  for(const h of [.43,2.03])box(0,h,3.71,1.38,.13,.07,iron);
  b.round(.42,1.2,3.76,.12,.12,.1,copper);
  textures.push(label(b.group,index?'WEST CABIN':'SPRUCE CABIN',0,2.98,3.58,3.58));
  bench(b,-2.77,.01,5.29);
  const flames=[];
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    b.round(1+.92*cos(a),.13,8+.92*sin(a),.33,.28,.29,i%2?iron:0x746769);
    if(i%3===0)b.beam([1+.76*cos(a),.12,8+.72*sin(a)],[1,.83,8],.14,log);
  }
  for(let i=0;i<10;i++){
    const o=new T.Mesh(new T.ConeGeometry(.225,1,7),new T.MeshBasicMaterial({color:i%3?0xff742a:0xffd67c}));
    b.group.add(o);flames.push(o);
  }
  cone(1,.45,8,.63,.65,dark);
  const halo=glow(b.group),windowGlow=glow(b.group);b.finish();
  return (s,t)=>{
    b.group.visible=distance(s,cabin)<114;
    if(!b.group.visible)return;
    const lit=s.field[index].broken;
    windowGlow(-2.6,1.76,3.74,3.8,0xff842b,.62);
    halo(1,.64,8,lit?4.3:1.6,0xffaf58,lit?.78+.18*cos(t*9):.53);
    flames.forEach((o,i)=>{
      o.visible=lit;
      const a=i*2.4;
      o.scale.y=.79+.53*sin(t*7+a)+.26*cos(t*11+i);
      o.position.set(1+.35*cos(a),.37+o.scale.y*.5,8+.35*sin(a));o.rotation.z=sin(t*4+a)*.22;
    });
  };
}

function skiLift(parent,light,textures){
  const b=batch(parent,light,{x:0,z:0},0);
  const towers=liftLine.map(p=>point(p.x,ground(p.x,p.z)+9,p.z));
  const chairs=[];
  for(const [i,p] of towers.entries()){
    const {x,y,z}=p;
    b.rod(x,y-4.5,z,.42,9,iron);b.box(x,y-.33,z,6,.41,.52,copper);
    for(const side of [-1,1]){
      b.beam([x,y-2,z],[x+side*2.4,y-.44,z],.135,iron);
      b.rod(x+side*2.6,y-.27,z,.38,.23,iron,0,PI/2);
      if(i>0){
        const last=towers[i-1];
        b.beam([last.x+side*2.6,last.y,last.z],[x+side*2.6,y,z],.053,iron);
      }
    }
    if(i===0||i===towers.length-1){
      b.box(x,y+.17,z,7.9,.75,4.6,0x983f31);
      b.box(x,y+.68,z,8.02,.29,4.7,snow);
      b.box(x,y-7.56,z,1.43,2.9,1.34,iron);
      b.box(x,y-7.28,z+.698,.82,.51,.12,amber);
      textures.push(label(b.group,'GRANITE PEAK',x,y-.04,z+2.34,7));
    }
  }
  // Two counter-moving sets of chairs share a cable. The return loop
  // arcs around each station rather than popping across to the other side.
  const chair=batch(b.group,light,{x:0,z:0},0);
  chair.rod(0,-1.1,0,.06,2.2,iron);
  chair.box(0,-2.85,0,2.45,.18,.91,0x94352a);chair.box(0,-2.47,.41,2.45,.78,.13,0x9d4333);
  for(const side of [-1,1])chair.beam([0,-1.5,0],[side*1.15,-2.89,0],.058,iron);
  chair.box(0,-2.73,0,2.46,.1,.77,snow);
  const template=chair.finish();
  for(let i=0;i<14;i++){const obj=i?template.clone():template;b.group.add(obj);chairs.push(obj);}
  const lamp=glow(b.group);b.finish();
  return (s,t)=>{
    b.group.visible=distance(s,bottom)<310;
    if(!b.group.visible)return;
    const live=s.book.lift;
    lamp(bottom.x,towers[0].y-7.28,bottom.z+.81,3,live?0x74ffd5:0xff7235,1.24);
    for(const [i,o] of chairs.entries()){
      const phase=(i/7+(live?t*.028:0))%2,side=phase<1?1:-1;
      const u=phase%1,step=Math.min(1,u/.94)*5;
      const j=Math.min(4,Math.floor(step));
      o.position.lerpVectors(towers[side===1?j:5-j],towers[side===1?j+1:4-j],step-j);
      const turn=PI*Math.max(0,(u-.94)/.06);
      o.position.x+=side*2.6*cos(turn);o.position.z-=side*2.6*sin(turn);
      o.rotation.set(.026*sin(t*1.44+i),.29+(side===1?0:PI)+turn,.04*sin(t*2.4+i));
    }
  };
}

function salvage(parent,light){
  const b=batch(parent,light,wreck);
  for(const side of [-1,1]){
    for(let j=-3;j<=3;j++){
      b.rod(j*.53,.47,side*.92,.43,.46,iron,PI/2);
      b.rod(j*.53,.47,side*1.17,.22,.065,copper,PI/2);
    }
    for(let j=-10;j<=10;j++)for(const h of [.09,.87])b.box(j*.18,h,side*.92,.15,.13,.58,dark);
  }
  b.box(0,1.04,0,3.63,.57,1.92,0x904528);
  b.box(-.84,1.84,0,1.59,1.22,1.87,0x8b402a);
  b.box(-.84,1.98,0,1.37,.74,1.93,0x263643);
  b.box(-.84,2.56,0,1.84,.23,2.04,snow);
  b.box(.92,1.52,0,1.8,.57,1.88,0xb06832);b.rod(1.49,2.1,-.51,.11,1.18,dark);
  b.rod(.79,1.47,1,.62,.23,iron,PI/2);
  for(let j=0;j<12;j++)b.box(.79+.53*cos(j*PI/6),1.47+.53*sin(j*PI/6),1.14,.24,.16,.12,copper,0,0,j*PI/6);
  b.rod(.79,1.47,1.16,.21,.12,amber,PI/2);
  const lamp=glow(b.group);b.finish();
  const chest=batch(parent,light,cache);
  chest.box(0,.35,0,1.5,.67,.87,log);
  for(const x of [-.49,.49])chest.box(x,.36,0,.14,.73,.92,copper);
  chest.box(0,.45,.46,.23,.26,.11,amber);
  const shine=glow(chest.group);chest.finish();
  return s=>{
    b.group.visible=distance(s,wreck)<85;
    lamp(.79,1.47,1.32,3,s.field[4].broken?0x62ffe2:0xff9b50,s.book.belt?0:1.24);
    chest.group.visible=distance(s,cache)<54&&s.book.fox===3;
    shine(0,.88,0,3.8,0xffb453,s.book.cache?0:1.35);
  };
}

function northway(parent,light,textures){
  return northRoute.map((p,i)=>{
    const b=batch(parent,light,p);
    for(const side of [-1,1]){
      b.rod(side*2.62,1.52,-1.6,.14,3.49,log);
      b.rod(side*2.62,.27,-1.6,.18,.59,iron);
      b.round(side*2.62,3.29,-1.6,.18,.11,.18,snow);
    }
    b.box(0,2.33,-1.6,5.94,1.68,.25,dark);
    b.box(0,3.22,-1.6,6.12,.17,.48,snow);
    const title=i?'US 51    ·    '+p.name.toUpperCase():'WAUSAU   ·   WIS 29   ·   US 51 ↑';
    const next=i===0?'← Marathon City     Weston  ·  Hatley →':
      i===northRoute.length-1?'✧    NORTH STAR    ✧':'↖   '+northRoute[i+1].name;
    textures.push(label(b.group,title,0,2.72,-1.41,5.8),label(b.group,next,0,1.94,-1.41,5.8));
    b.rod(0,.66,-1.56,.21,1.33,iron);
    b.rod(0,1,-1.38,.36,.18,copper,PI/2);
    b.rod(0,1,-1.26,.23,.12,amber,PI/2);
    // Give each stop a readable silhouette even from across the ice.
    const x=4.98,z=-1.6;
    let wheel;
    if(i===1){
      for(const v of [-2.21,-.96]){
        b.box(x,.24,v,3.6,.48,.22,dark);
        for(const d of [-1,1])b.beam([x+d*1.54,.29,v],[x,1.94,v],.11,log);
      }
      wheel=batch(b.group,light,{x,z},1.94);
      wheel.rod(0,0,0,.27,1.75,iron,PI/2);
      wheel.rod(0,0,.92,.15,.16,copper,PI/2);
      for(let j=0;j<16;j++){
        const a=j*PI/8,u=cos(a),v=sin(a);
        wheel.box(1.61*u,1.61*v,0,.31,.18,1.02,log,0,0,a);
        for(const side of [-.43,.43]){
          wheel.box(1.49*u,1.49*v,side,.15,.63,.12,copper,0,0,a);
          if(j%2===0)wheel.box(.75*u,.75*v,side,1.48,.12,.14,dark,0,0,a);
        }
        wheel.rod(1.49*u,1.49*v,.52,.054,.08,amber,PI/2);
      }
      wheel.finish();
    }else if(i===2){
      for(const side of [-1,1]){
        b.rod(x+side*1.16,.96,z-.3,.13,2.21,log);
        b.box(x+side*1.16,.83,z,.14,.17,1.27,iron);
        b.rod(x,1.84,z-.11,.052,3.18,copper,0,side*.93);
        b.box(x+side*1.18,2.72,z-.11,.27,.73,.1,log,0,0,-side*.93);
      }
      for(let j=-10;j<=10;j++){
        const u=j/10;
        b.box(x+u*1.97,1.11+.41*u*u,z,.21,.43,.1+.87*(1-u*u),0xab3225,0,0,u*.4);
        b.box(x+u*1.97,1.35+.41*u*u,z,.218,.081,.12+.87*(1-u*u),snow,0,0,u*.4);
      }
    }else if(i===3){
      for(const side of [-1,1])for(const end of [-1,1]){
        b.beam([x+side*1.21,0,z+.82*end],[x+side*.82,4.21,z+.6*end],.12,log);
        for(let j=0;j<2;j++)b.beam([x+side*(1.19-.2*j),2*j+.17,z+.78*end],
          [x-side*(.99-.2*j),2*j+2.14,z+.7*end],.078,copper);
      }
      b.box(x,4.24,z,3.15,.24,2.34,dark);
      b.box(x,4.84,z,2.32,1.01,1.56,amber);
      for(let j=-2;j<=2;j++)b.box(x+j*.58,4.84,z,.11,1.02,1.65,iron);
      b.box(x,5.41,z,2.92,.19,2.14,log);
      b.box(x,5.56,z,2.97,.16,2.19,snow);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        b.beam([x,6.65,z],[x+sin(a)*.86,6.65+cos(a)*.86,z],j%2?.039:.074,amber);
      }
      b.rod(x,6.06,z,.056,1.09,copper);
    }
    const lightUp=glow(b.group);b.finish();
    return (s,t)=>{
      b.group.visible=distance(s,p)<84;
      if(wheel)wheel.group.rotation.z=s.book.stamps>i?t*.23:0;
      lightUp(0,1,-1.12,1.84,s.book.stamps>i?0x73ffd7:0xffc367,s.book.stamps===i?1.12:.64);
    };
  });
}

function landingLights(parent,light){
  const b=batch(parent,light,{x:0,z:0},0),lights=[];
  for(const {x,z} of landingPosts){
    const y=ground(x,z);
    b.rod(x,y+.46,z,.079,1.21,dark);
    for(const dy of [.22,.86,1.014])b.rod(x,y+dy,z,.099,.064,iron);
    b.box(x,y+1.05,z,.32,.046,.32,iron);
    b.box(x,y+1.224,z,.226,.318,.226,0xffdc99);
    for(const i of [-1,1])for(const j of [-1,1])
      b.box(x+.121*i,y+1.22,z+.121*j,.024,.35,.024,iron);
    b.box(x,y+1.401,z,.355,.05,.355,iron);
    b.cone(x,y+1.475,z,.214,.137,copper);
    b.round(x,y+1.57,z,.048,.056,.048,iron);
    lights.push({halo:glow(b.group),y,x,z});
  }
  b.finish();
  return (s,t)=>{
    b.group.visible=Math.abs(s.x)<80&&s.z> -64&&s.z<108;
    if(b.group.visible)for(const {halo,x,y,z} of lights)
      halo(x,y+1.23,z,2.6,0xffb356,(1-.92*s.sky.day)*(1.32+.047*sin(6*t+x)));
  };
}

export function settlement(parent,light){
  const landing=landingLights(parent,light);
  const textures=[],town=mainStreet(parent,light,textures);
  const trails=riverwalk(parent,light),lift=skiLift(parent,light,textures),scrap=salvage(parent,light);
  const homes=cabins.map((p,i)=>lodge(parent,light,p,i,textures));
  const firewood=firewoodRack(parent,light,textures);
  const markers=northway(parent,light,textures);
  const den=batch(parent,light,{x:0,z:archZ},ground(0,archZ));
  const cloth=new T.MeshBasicMaterial(),lights=[];
  for(const side of [-1,1]){
    const x=side*5.4;
    den.rod(x,1.79,-2,.102,4.43,copper);
    den.rod(x,3.64,-2,.067,2,iron,0,PI/2);
    const flag=new T.Mesh(new T.BoxGeometry(1.44,1.8,.08),cloth);
    flag.position.set(x,2.53,-2);den.group.add(flag);
    den.box(x,2.61,-1.91,.68,.68,.09,iron,0,0,PI/4);
    den.round(x,2.61,-1.81,.17,.17,.11,amber);
    den.round(x,4.07,-2,.19,.19,.19,amber);lights.push(glow(den.group));
  }
  const garland=batch(den.group,light,{x:0,z:0},0);
  const bulbs=[];
  for(let j=-6;j<=6;j++){
    const x=j*.9,h=3.25+j*j*.018,z=-2;
    if(j<6)garland.beam([x,h,z],[x+.9,3.25+(j+1)**2*.018,z],.035,iron);
    garland.round(x,h-.096,z,.103,.158,.103,ivoryLight(j));
    bulbs.push(glow(garland.group));
  }
  function ivoryLight(j){return j%2?0x73ffde:0xe993ff;}
  garland.finish();den.finish();
  return {draw(s,t){
    town(s);landing(s,t);
    firewood.visible=distance(s,woodStand)<82;
    trails(s);lift(s,t);scrap(s);homes.forEach(draw=>draw(s,t));
    markers.forEach(draw=>draw(s,t));
    const theme=denStyle(s);
    den.group.visible=!!theme&&distance(s,{x:0,z:archZ})<80;
    garland.group.visible=theme?.id==='polar';
    if(garland.group.visible)bulbs.forEach((f,i)=>{
      const j=i-6;
      f(j*.9,3.15+j*j*.018,-1.91,1.31,ivoryLight(j),.78+.24*sin(2*t+j*.78));
    });
    if(theme){
      cloth.color.setHex(theme.color);
      lights.forEach((f,i)=>f(i?5.4:-5.4,4,-2,3.1,theme.color,.94));
    }
  },dispose(){textures.forEach(map=>map.dispose());}};
}
