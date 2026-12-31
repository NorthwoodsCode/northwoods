import {chassisPlane,hubLift} from './suspension.js';
import {displayed,furnishing,pieces} from './county-art.js';
import {canvasStars} from './stars.js';
import {nearbyFloor,drawFloor} from './forest-floor.js';
import {streetPools,humanShade} from './ground-light.js';
import {occupants} from './people.js';
import {canvasPeople} from './people-canvas.js';
import {dartShacks} from './dart-venues.js';
import {seasons,seasonalTree} from './seasons.js';
import {seedStream} from './seed.js';
import {dartboard} from './dartboard.js';
import {fishingSpots} from './ice-fishing.js';
import {paintRamp,rampRows} from './ramp-art.js';
import {airPose} from './stunts.js';
import {rampAt} from './ramps.js';
import {counter,counterStaff} from './shop-art.js';
import {drawPiece,drawBuilding} from './story-graphics.js';
import {snowSections,snowParts} from './snow-jobs.js';
import {accessories,paintCSS} from './garage.js';
import {drawSaucer,pilotSaucer} from './ufo-art.js';
import {drawGhost} from './ghost-art.js';
import {vehicles} from './fleet.js';
import {fragments} from './roadside.js';
import {drawOffroad,offroadCockpit} from './offroad-canvas.js';
import {drawCockpit} from './snowmobile.js';
import {insideHall} from './wittenberg.js';
import {harness} from './highway-art.js';
import {cityFacade,townPads,townSilhouette,townSurface} from './town-canvas.js';
import {visibleAnimal} from './sightings.js';
import {forestAnimal} from './forest-fauna.js';
import {patches,available} from './outfit.js';
import {activeEvent,valveOpen} from './events.js';
import {opponent,hazard} from './combat.js';
import {worksites,powered,gauges} from './steam.js';
import {Matrix4,Vector3,Vector4,Color} from '../vendor/three.module.min.js';
import {revealCrystals,ground as height,shoreDistance,den,destination,distance,aimAt} from './roam.js';
import {scentTrail} from './navigation.js';
import {onPlate,secondPlate} from './relay.js';
import {thinIceAt,current} from './travel.js';
import {onDeck,northPath,pathDistance,cache,lakeHuts,sledMarks} from './waystations.js';
import {clues,pawTrail,gates,shanties,trailDistance} from './lakeland.js';
import {denStyle,scentDuration} from './journal.js';
import {support,mast,posts,runDistance,city,createTile} from './region.js';
import {roamPose} from './valley.js';
import {orbit} from './head.js';
import {createWolf} from './wolf.js';
import {winterWolf} from './pelt.js';

const fishingHuts=[...lakeHuts,...shanties];
// Reuse projected vertices and quantized colors. The companion keeps its own
// skeleton so drawing it never overwrites Timber's riding pose or camera target.
function wolfMeshes(root,belt){
  const meshes=[];
  root.traverse(m=>{
    if(!m.isMesh||!m.visible)return;
    const {alloy,coat,position,lamp}=m.geometry.attributes;
    const accessory=m.parent===belt;
    const cache=new Map(),colors=[];
    for(let j=0;j<position.count;j++){
      const color=new Color();
      let lit;
      if(accessory){
        color.copy(m.material.color);lit=true;
      }else if(coat){
        const kind=coat.getY(j);
        let tone=coat.getX(j);
        if(kind===3){
          const x=position.getX(j),y=position.getY(j);
          const u=(x-orbit.x)/orbit.rx,v=(y-orbit.y)/orbit.ry;
          const stripe=Math.exp(-.08*u*u-.55*(v+.43*u)**2);
          const brow=Math.exp(-.14*u*u-.49*(v-1.45)**2);
          tone=.68*tone+.16-.21*stripe+.18*brow;
        }
        tone=Math.round(tone*24)/24;
        if(kind===6||kind===1)color.setRGB(tone,tone,tone).convertSRGBToLinear();
        else if(m.material.uniforms.white.value)color.setHex(0xe0edfc).multiplyScalar(.23+.49*tone);
        else color.setRGB(tone,tone*.98,tone*.94).convertSRGBToLinear();
      }else{
        color.fromBufferAttribute(alloy,j).convertSRGBToLinear();
        lit=lamp.getX(j);
      }
      const key=color.getHex()+(lit?0x1000000:0);
      if(!cache.has(key))cache.set(key,Array.from({length:12},(_,i)=>
        '#'+color.clone().multiplyScalar(lit?1:.47+i*.21).getHexString()));
      colors.push(cache.get(key));
    }
    meshes.push({m,accessory,colors,vertices:new Float32Array(position.count*3)});
  });
  return meshes;
}

// Canvas fallback still projects the articulated rig in 3D. Backface culling,
// quantized flat shading and a painter's sort keep the path independent of WebGL.
export function createSoftwareView(canvas,wolf,maps) {
  const people=canvasPeople(),stars=canvasStars();
  const pelt=winterWolf(wolf,{},true,false,true);
  const meshes=wolfMeshes(wolf.root,harness(wolf));
  const ctx=canvas.getContext('2d'),vp=new Matrix4(),mat=new Matrix4(),clip=new Vector4();
  const v=new Vector3(),light=new Vector3(),moon=new Vector3(-.4,.83,-.32).normalize();
  let w,h,friend;
  function drawCompanion(state,time,reduce){
    if(!friend){
      const rig=createWolf(false,true),coat=winterWolf(rig,{},true,true,true);
      friend={rig,coat,meshes:wolfMeshes(rig.root)};
    }
    roamPose(friend.rig,state,time,.61,reduce);
    friend.coat.show(time,0);
    drawWolf(friend.rig,friend.meshes);
  }
  function point(x,y,z,withDepth=false) {
    // Looking up brings the near ground and parts of parked vehicles
    // behind the eye. Do not flip those vertices back across the sky.
    clip.set(x,y,z,1).applyMatrix4(vp);
    const depth=Math.max(.023,clip.w);
    const screen=[(clip.x/depth+1)*w/2,(1-clip.y/depth)*h/2];
    if(withDepth)screen.push(clip.z/depth);
    return screen;
  }
  // The fallback projects nearby terrain strips and sorted silhouettes in
  // the same camera frame and world coordinates as the collision model.
  function cutaway(s,camera,reduce){
    const {mill,z}=s.room;
    ctx.fillStyle='#151824';ctx.fillRect(0,0,w,h);
    const polygon=(color,...points)=>{
      ctx.fillStyle=color;ctx.beginPath();
      for(const [x,y,z] of points)ctx.lineTo(...point(x,y,z));
      ctx.closePath();ctx.fill();
    };
    const end=mill?-13:-3.9;
    for(let i=end;i<=Math.min(4,z+4);i++){
      const r=i< -4?1.6:4;
      polygon(i%2?'#644134':'#765143',[-r,0,i],[r,0,i],[r,0,i+1],[-r,0,i+1]);
      for(const side of [-r,r]){
        polygon(i%2?'#412923':'#50322c',[side,0,i],[side,3.5,i],[side,3.5,i+1],[side,0,i+1]);
        if(i%2===0)polygon('#ffbc5b',[side,2,i],[side,2.7,i],[side,2.7,i+.3],[side,2,i+.3]);
      }
    }
    if(s.room.door.junction){
      const shape=round=>(x,y,z,width,h,d,col)=>drawPiece(ctx,{x,y,z,width,h,d,col,round},point,0);
      counter(s.room.door,shape(false),shape(true),(name,x,y,z,width)=>
        drawPiece(ctx,{x,y,z,width,h:.78,name,style:'board'},point,0),()=>{
          people.begin();
          for(const p of counterStaff(s,reduce?0:s.time))people.draw(ctx,p,point,camera);
        });
      drawWolf(wolf,meshes,s.medallion===2);return {x:0,y:0,locked:false};
    }
    if(s.room.door.deed){
      const parts=[];
      const box=(x,y,z,width,h,d,col)=>parts.push({x,y,z,width,h,d,col,roll:0});
      for(let i=0;i<15;i++)box(0,i*.3,-4,8.2,.31,.19,i%2?0x754332:0x87523b);
      for(const k of [-1,1]){
        const x=2.57*k;
        box(x,2.15,-3.81,1.73,1.57,.14,0x88c5d8);
        for(const i of [-1,0,1]){
          box(x+i*.86,2.15,-3.72,.1,1.67,.07,0x45261b);
          box(x,2.15+i*.78,-3.72,1.79,.1,.07,0x45261b);
        }
      }
      box(0,2,-3.65,2.51,4.2,.25,0xad5335);
      box(0,2.5,-3.29,.45,3.13,.45,0x2a2830);
      box(0,.87,-3.25,1.7,1.7,1,0x242635);
      box(0,.91,-2.72,1.39,1.02,.08,0xff7624);
      for(let i=-3;i<=3;i++){
        box(.19*i,.72,-2.66,.19,.44+.23*Math.cos(2.21*i),.08,0xffd468);
        box(.19*i,.91,-2.59,.046,1.09,.07,0x3d2626);
      }
      for(let i=-7;i<=7;i++)box(0,.011,.164*i,3.84,.021,.159,i%3?0xad4535:0xd89d69);
      for(const id of pieces)if(displayed(s,id))furnishing(id,box);
      for(const o of parts.sort((a,b)=>a.z-b.z||a.y-b.y))drawBuilding(ctx,o,point,1);
      drawWolf(wolf,meshes,s.medallion===2);return {x:0,y:0,locked:false};
    }
    polygon('#281e21',[-1.6,0,end],[1.6,0,end],[1.6,4,end],[-1.6,4,end]);
    const [u,v]=point(0,1.4,end),r=Math.abs(v-point(0,2.45,end)[1]);
    ctx.strokeStyle=mill&&s.pack.chapter>1?'#7eeacc':'#ffac49';
    ctx.lineWidth=.11*r;ctx.beginPath();ctx.arc(u,v,r,0,2*Math.PI);ctx.stroke();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+r*Math.sin(a),v+r*Math.cos(a));ctx.stroke();
    }
    if(s.room.shop){
      gauges(s,s.room.shop).forEach((value,i)=>{
        const [x,y]=point((i-1)*2.2,1.9,-3.35);
        ctx.fillStyle='#19302e';ctx.strokeStyle=value===s.room.shop.goal[i]?'#62ffda':'#ffc66e';
        ctx.beginPath();ctx.arc(x,y,r*.8,0,2*Math.PI);ctx.fill();ctx.stroke();
        const a=(value-1.5)*.88;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.64*r*Math.sin(a),y-.64*r*Math.cos(a));ctx.stroke();
      });
    }
    ctx.lineWidth=1;drawWolf(wolf,meshes,s.medallion===2);
    return {x:0,y:0,locked:false};
  }
  function lakeside(o,u,v,scale,storm,time){
    ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const disc=(x,y,r,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
    };
    if(o.fixture==='firewood'){
      rect(-1.14,-1.5,2.28,1.5,'#4a2d1c');
      for(let j=0;j<5;j++)for(let i=0;i<6;i++)disc(-.9+i*.25,-.23-j*.24,.11,'#d69c59');
      rect(.6,-1.22,.42,.6,'#b73521');rect(.66,-1.1,.3,.055,'#181925');
      rect(-1.22,-1.66,2.44,.18,'#dfedf4');
      rect(-.9,-1.34,1.19,.57,'#f8dda9');rect(.04,-2.12,1.16,.42,'#b42e23');
      ctx.font='bold 1px sans-serif';ctx.textAlign='center';
      ctx.scale(.3,.3);ctx.fillStyle='#532f1d';ctx.fillText(o.price+' WOOD',-1,-3.14,3.6);
      ctx.fillStyle='white';ctx.fillText(o.number,2.05,-6.01,3.25);
    }else{
      const paint='#'+o.paint.toString(16).padStart(6,'0');
      if(time)for(let i=0;i<9;i++){
        const age=(time*.23+i/9)%1;
        ctx.globalAlpha=.32*(1-age);
        disc(-1.23+(1.9+6*storm)*age**2,-4.3-4.4*age,.18+age,'#cce0ef');
      }
      ctx.globalAlpha=1;
      rect(-1.34,-4.3,.22,1.8,'#1b2630');
      rect(-1.9,-2.65,3.8,2.65,paint);
      ctx.fillStyle=paint;ctx.beginPath();ctx.moveTo(-2,-2.56);ctx.lineTo(0,-3.54);ctx.lineTo(2,-2.56);ctx.fill();
      ctx.strokeStyle='#dae9f2';ctx.lineWidth=.26;
      ctx.beginPath();ctx.moveTo(-2.21,-2.65);ctx.lineTo(0,-3.6);ctx.lineTo(2.21,-2.65);ctx.stroke();
      rect(.41,-2.14,.97,2.14,'#543122');disc(.6,-1.08,.068,'#efba5b');
      if(dartShacks.some(p=>p.hut===o)){
        rect(-1.55,-2.34,1.5,1.62,'#623c28');
        rect(-1.62,-2.46,1.64,.1,'#dae9f2');rect(-1.38,-2.31,1.16,.07,'#ffce80');
        ctx.drawImage(dartboard(),-1.46,-2.2,1.32,1.32);
      }else{
        rect(-1.44,-2.1,1.34,1.08,'#322620');rect(-1.34,-2,1.14,.88,'#ffcf75');
        rect(-.8,-2,.07,.88,'#774327');rect(-1.34,-1.6,1.14,.07,'#774327');
        rect(-1.51,-1.08,1.5,.12,'#dae9f2');
      }
      disc(1.63,-1.82,.52,'#ffb64155');disc(1.63,-1.82,.19,'#fff6b0');
    }
    ctx.restore();
  }
  // Cache a single evergreen silhouette for each snow-free season. Reuse
  // the original alpha detail, including the space between the branches.
  const evergreen=[];
  function fir(season){
    if(!season)return maps.fir.image;
    if(!evergreen[season]){
      const src=maps.fir.image,tree=document.createElement('canvas');
      tree.width=src.width;tree.height=src.height;
      const paint=tree.getContext('2d');
      paint.drawImage(src,0,0);
      paint.globalCompositeOperation='source-atop';
      const tint=paint.createLinearGradient(0,0,0,tree.height);
      tint.addColorStop(0,['','#5a983cbd','#277a38cf','#6d7932bf'][season]);
      tint.addColorStop(.82,'#0a372bcd');
      paint.fillStyle=tint;paint.fillRect(0,0,tree.width,tree.height);
      evergreen[season]=tree;
    }
    return evergreen[season];
  }
  const foliage=new Map();
  function leaves(season,tint){
    const key=season*4+tint;
    if(foliage.has(key))return foliage.get(key);
    const tree=document.createElement('canvas'),r=seedStream(157+key*631);
    tree.width=tree.height=168;
    const c=tree.getContext('2d'),colors=season===3?['#ac3814','#e07418','#dc9a22','#ca4318']:
      season===2?['#275328','#44782d','#55872b','#315e2a']:['#678e32','#a3c641','#87ac42','#ecb3b8'];
    c.fillStyle=colors[tint];
    for(let i=0;i<135;i++){
      const angle=i*2.4,radius=Math.sqrt(r())*62,extent=8+r()*13;
      const x=84+Math.cos(angle)*radius,y=84+Math.sin(angle)*radius;
      c.beginPath();c.ellipse(x,y,extent,.81*extent,angle,0,Math.PI*2);
      c.fill();
      const shade=r()*.32+y*.002-.18;
      c.fillStyle=shade<0?'rgba(255,243,154,'+(-shade)+')':'rgba(10,25,16,'+shade+')';
      c.fill();c.fillStyle=colors[tint];
    }
    foliage.set(key,tree);
    return tree;
  }
  function forest(o,u,v,scale,s,reduce){
    ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
    function stroke(x,y,a,b,r,color){
      ctx.lineWidth=r;ctx.strokeStyle=color;
      ctx.beginPath();ctx.moveTo(x,-y);ctx.lineTo(a,-b);ctx.stroke();
    }
    if(o.focus){
      const color=c=>'#'+c.toString(16).padStart(6,'0');
      ctx.scale(Math.sin(o.heading-s.yaw)<0?-1:1,1);
      ctx.lineCap='round';
      forestAnimal(o,reduce?0:s.time,reduce,(x,y,z,w,h,d,c,angle=0)=>{
        ctx.fillStyle=color(c);ctx.beginPath();ctx.ellipse(x+.16*z,-y,w,h,-angle,0,Math.PI*2);ctx.fill();
      },([x,y,z],[a,b,d],r,c)=>stroke(x+.16*z,y,a+.16*d,b,2*r,color(c)));
    }else if(o.tree){
      const birch=o.kind==='birch',red=o.kind==='pine',crown=red?.54:o.kind==='cedar'?.71:0;
      const bark=birch?'#e4dfcc':red?'#95421e':'#4c372c';
      stroke(0,0,0,o.h,o.r*1.7,bark);
      if(crown)ctx.drawImage(fir(s.season),-o.h*.29*crown,-o.h,o.h*.58*crown,o.h*crown);
      else for(let j=0;j<19;j++){
        const side=j%2?1:-1,t=j/19,y=o.h*(.25+.7*t),x=side*o.h*(.23-.16*t)*(.85+.18*Math.sin(j+o.angle));
        const tip=y+Math.abs(x)*(o.kind==='tamarack'?.27:1.25);
        stroke(0,y,x,tip,o.r*.37,bark);
        stroke(x*.61,y+(tip-y)*.61,x*.51,tip+.42,.051,'#594838');
        if(birch)stroke(.14*Math.sin(j),j*.27,.16*Math.cos(j),j*.27,.04,'#3d342f');
        if(s.season){
          const r=o.h*(.159-.065*t);
          const tree=leaves(s.season,(Math.floor(o.angle*7)+(j%5===1?1:0))&3);
          ctx.drawImage(tree,x*.82-r,-tip-r,r*2,r*2);
        }
      }
    }else if(o.kind==='leaves'||o.kind==='cattails'){
      for(let i=-3;i<=3;i++){
        const x=i*.117,y=o.h*(.88+.16*Math.sin(o.angle+i));
        if(o.kind==='leaves')stroke(x,.01,x+.077,y,.088,s.season===2||s.season===1?'#89ae43':i%2?'#925526':'#bd722d');
        else{
          stroke(x,0,x+.06,y,.023,'#cb9848');
          stroke(x+.06,y*.84,x+.06,y,.067,'#693b21');
        }
      }
    }else if(o.fixture==='barn'){
      ctx.fillStyle='#813021';ctx.fillRect(-5,-3.61,10,3.61);
      ctx.beginPath();ctx.moveTo(-5, -3.6);ctx.lineTo(0,-6);ctx.lineTo(5,-3.6);ctx.fill();
      ctx.fillStyle='#261d1d';ctx.fillRect(-1.51,-3.21,3,3.21);ctx.fillRect(-.67,-5,1.3,1.1);
      for(const side of [-1,1]){
        stroke(0,6,side*5.42,3.51,.34,'#d2dfea');
        stroke(1.57*side,0,1.57*side,3.34,.17,'#b08861');
        ctx.fillRect(side*3.62-.56,-2.66,1.11,1.15);
      }
      stroke(-5,3.36,5,3.36,.22,'#b08861');
      stroke(-1.42,.43,-.47,2.77,.31,'#915330');
    }else if(o.fixture==='windfall'){
      stroke(-3.25,.27,3.25,.27,.57,'#66412f');stroke(-3.22,.56,3.22,.56,.16,'#dbe4ec');
    }else if(o.fixture==='feeder'){
      stroke(0,0,0,1.89,.11,'#643d29');stroke(-.44,1.36,.44,1.36,.11,'#b97e40');
      for(const side of [-1,1])stroke(0,2,side*.47,1.77,.15,'#b93320');
    }
    ctx.restore();
  }
  // Keep a sparse ring of distant trees beyond the collision tiles. Add
  // only a few stands each frame to bound work while driving or travelling.
  let hills=new Map(),forestX,forestZ,pending=[];
  function skyline(s,pads,depth){
    if(s.cx!==forestX||s.cz!==forestZ){
      forestX=s.cx;forestZ=s.cz;
      const keep=new Map();
      pending=[];
      for(let i=s.cx-6;i<=s.cx+6;i++)for(let j=s.cz-6;j<=s.cz+6;j++){
        const ring=Math.max(Math.abs(s.cx-i),Math.abs(s.cz-j));
        if(ring<2)continue;
        const key=i+','+j;
        if(hills.has(key))keep.set(key,hills.get(key));
        else pending.push({i,j,key,ring});
      }
      hills=keep;pending.sort((a,b)=>b.ring-a.ring);
    }
    for(let n=0;n<4&&pending.length;n++){
      const {i,j,key}=pending.pop(),tile=s.tiles.get(key)??createTile(i,j);
      hills.set(key,tile.props.filter(p=>p.tree&&p.h>8).map(({x,z,y,h})=>({x,z,y,h,distantFir:true})));
    }
    for(const stand of hills.values())for(const p of stand){
      const d=depth(p);
      if(d>=73&&d<196)pads.push(p);
    }
  }
  function valley(camera,s,photo,reduce){
    if(s.room)return cutaway(s,camera,reduce);
    const x=camera.position.x,z=camera.position.z;
    // Cinematic framing looks slightly ahead of the driver. Clip the
    // terrain and scenery against the camera's actual viewing direction.
    const axis=camera.matrixWorld.elements,yaw=Math.atan2(-axis[8],axis[10]);
    const dx=Math.sin(yaw),dz=-Math.cos(yaw);
    const depth=p=>(p.x-x)*dx+(p.z-z)*dz;
    const project=(p,offset)=>point(p.x,(p.heading!=null||p.overpass!=null?support(p):height(p.x,p.z))+offset,p.z);
    const {day,gold,storm,aurora,sunX,sunY,sunZ}=s.sky;
    const inside=insideHall(s);
    const rgb=(r,g,b)=>'rgb('+Math.round(r)+' '+Math.round(g)+' '+Math.round(b)+')';
    const rise=Math.max(0,-axis[9])*camera.projectionMatrix.elements[5]*h*.5;
    const sky=ctx.createLinearGradient(0,rise,0,rise+h*.55);
    sky.addColorStop(0,rgb(10+49*day+56*storm,27+92*day,48+142*day-43*storm));
    sky.addColorStop(.48,rgb(26+89*day+83*gold,67+114*day+105*aurora,90+132*day+54*aurora));
    sky.addColorStop(.76,rgb(89+87*day+81*gold,95+94*day,148+76*day-59*gold));
    sky.addColorStop(1,rgb(117+102*day+108*gold,130+97*day,150+90*day-52*gold));
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const [sx,sy,sz]=day>.5?[sunX,sunY,sunZ]:[.47,.314,-.87];
    stars(ctx,camera,s.sky,reduce?0:s.time);
    if(sx*dx+sz*dz>0){
      const [u,v]=point(x+sx*640,camera.position.y+sy*640,z+sz*640);
      const glow=ctx.createRadialGradient(u,v,0,u,v,h*.34);
      glow.addColorStop(0,day>.5?'#ffe3a5cc':'#d9f6ff9c');
      glow.addColorStop(.24,day>.5?'#ffcd884d':'#6bbeff30');
      glow.addColorStop(1,'#b8dafa00');
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=day>.5?'#fff1ca':'#d9ecff';
      ctx.beginPath();ctx.arc(u,v,h*.024,0,Math.PI*2);ctx.fill();
    }
    // Smooth aerial perspective across the terrain strips. Keep drifts
    // and ice veins in world space as the player drives through them.
    const snowTint=[],iceTint=[];
    for(let i=0;i<=48;i++){
      const t=i/48,light=1-t;
      snowTint.push(rgb(49+day*57+light*(41+84*day+63*gold),79+day*57+light*(48+47*day+17*gold),106+day*53+light*(48+33*day)));
      iceTint.push(rgb(28+day*25+light*(16+46*day+46*gold),70+day*42+light*(23+44*day),99+day*55+light*(31+36*day)));
    }
    const grass=seasons[s.season||0].ground;
    const palette=Array.from({length:8},(_,i)=>{
      const light=(.32+.68*day)*(.81+i*.041)*(1-storm*.18);
      return rgb(grass[0]*light+gold*46,grass[1]*light+gold*13,grass[2]*light+26*(1-day));
    });
    const pads=[{...city,pad:true,h:1},{...secondPlate,pad:true,h:1}];
    function pool(x,z,rx,rz,angle,alpha,warm){
      if((x-s.x)**2+(z-s.z)**2<38**2)pads.push({x,z,pool:true,rx,rz,angle,alpha,warm});
    }
    people.begin();
    streetPools(s,pool);
    for(const p of s.props)if(p.tree&&distance(s,p)<35){
      const reach=Math.min(5,p.h*.38);
      pool(p.x-sx*reach,p.z-sz*reach,reach*.62,reach*1.8,Math.atan2(sx,sz),.28*(1-storm),false);
      pool(p.x,p.z,reach*.75,reach*.75,0,.37,false);
    }
    if(!s.sled&&(!photo||!s.lens))pool(s.x,s.z,.87,1.57,-s.heading,.56/(1+s.lift*2),false);
    if(s.stage>0){
      const p=s.companion;
      pool(p.x,p.z,.72,1.31,-p.heading,.51,false);
    }
    skyline(s,pads,depth);
    townPads(s,reduce?0:s.time,pads,photo);
    for(const o of pads)if(o.human)humanShade(o.human,pool,s.sky);
    if(s.ufo)pads.push(s.ufo);
    if(s.ghosts)for(const ghost of s.ghosts.active)pads.push({x:ghost.x,z:ghost.z,ghost});
    for(const row of rampRows)if(distance(s,row)<82)pads.push(row);
    if(s.sled&&!s.sled.flight&&s.sled.type!=='ufo'){
      const f=Math.sin(s.heading),g=Math.cos(s.heading);
      const reach=s.sled.kit?.lights?11:6;
      pads.push({x:s.x+reach*f,z:s.z-reach*g,h:1,beam:true,f,g,reach});
    }
    if(!reduce)fragments(s,(x,z,lift,angle,paint)=>pads.push({x,z,lift,h:.35,angle,paint,chip:true}));
    snowSections(s,(o,snow)=>pads.push({...o,snow,h:1}));
    for(const p of [...s.sleds,...s.motorists]){
      if(p.hidden)continue;
      if(p.type==='ufo'){
        if(distance(s,p)<68)pads.push({...pilotSaucer(p,s.time,reduce),saucer:true});
        continue;
      }
      if(!p.flight&&!p.sinking){
        const {radius,tail}=vehicles[p.type];
        pool(p.x,p.z,radius*1.77,tail*1.45,-p.heading,.61,false);
      }
      if(p!==s.sled||p.flight||!p.firstPerson||p.rear||photo)pads.push({...p,passengers:occupants(s,p,reduce?0:s.time),lift:p.flight?p.flight.y-height(p.x,p.z):-Math.min(1.5,p.sinking||0),machine:true,h:p.role?2.24:vehicles[p.type].height,
        rotor:reduce?0:p.rotor,flash:reduce?0:Math.sin(s.time*9),travel:reduce&&p.type==='boat'?0:p.travel});
    }
    for(const mark of s.snowTracks)if(distance(s,mark)<36)pads.push({...mark,tread:true,h:.1});
    // The huts are visible from the den, beyond the streamed collision tiles.
    for(const spot of fishingSpots)if(distance(s,spot)<85)pads.push(spot);
    for(const hut of fishingHuts)if(distance(s,hut)<213)pads.push(hut);
    if(distance(s,lakeHuts[1])<110)for(let i=1;i<sledMarks.length;i++){
      const p=sledMarks[i],q=sledMarks[i-1];
      // Sort by the near endpoint so the next ice strip cannot cut the line.
      const near=depth(p)<depth(q)?p:q;
      if(depth(near)>1.1&&depth(near)<49)pads.push({...near,track:near===p?q:p});
    }
    for(const p of patches)if(distance(s,p)<43&&available(s,p))pads.push({...p,h:1.15});
    if(s.outfit.camp)pads.push({...s.outfit.camp,h:2.1});
    if(s.events.signal)pads.push({...s.events.signal,action:'signal',h:1.9});
    if(activeEvent(s)){
      const p=s.waypoint;
      pads.push(p.action==='hare'?{...p,species:'Hare',heading:1.28}:{...p,h:p.action==='howl'?3:p.h});
    }
    const patrol=s.boss??s.mission;
    for(const p of worksites)if(distance(s,p)<55)pads.push({...p,h:3.1,work:p});
    for(const p of s.boss?.stacks??[])if(!p.broken)pads.push({...p,stack:true,h:2.5});
    if(patrol)pads.push({...patrol,patrol:true});
    if(s.book.track==='line'&&!s.boss&&destination(s))pads.push({...destination(s),h:1.4,chest:true});
    if(s.book.fox===3)pads.push({...cache,h:1,chest:true});
    if(s.z< -470){
      if(s.trips.hodag<2)pads.push({...clues[s.trips.hodag],h:.75,print:true});
      if(s.trips.tracker<pawTrail.length)pads.push({...pawTrail[s.trips.tracker],h:.75,print:true});
    }
    for(const tile of s.tiles.values())if(distance(s,tile)<50){
      for(const p of nearbyFloor(tile))if(distance(s,p)<26)pads.push({...p,floorPlant:true});
    }
    for(const tile of s.tiles.values())for(const p of tile.cover)
      if(distance(s,p)<(p.kind==='leaves'?15:38))pads.push(p);
    // Sort a long vehicle by its nearest tire, otherwise the next row
    // of snow paints over the bumper and rear axle.
    for(const o of pads)if(o.facadeX!=null){
      const reach=.5*(Math.abs(dx)*(o.width+Math.abs(o.roll)*o.h)+Math.abs(dz)*o.d);
      if(depth(o)-reach<.3)continue;
      // All trim on a wall shares the same depth reference at its centre.
      // Otherwise a wide wall's near corner can paint over its own door.
      o.front=Math.abs(dz)>.54?(o.facadeX-x)*dx+(o.z-z)*dz-.5*Math.abs(dz)*o.d:
        depth(o)-.5*Math.abs(dx)*o.width;
    }
    const sortDepth=p=>p.front!=null?p.front:p.pool?depth(p)+.02:p.machine?Math.max(.5,depth(p)-vehicles[p.type].tail):depth(p);
    const visible=[...s.solids.filter(o=>!o.county&&!o.sled&&!o.metro&&!o.weston&&!o.junction&&!o.casino&&!o.exhibit&&!o.deerCamp&&o.fixture!=='shanty'),...s.deer,...s.crossing,...s.animals.filter(p=>visibleAnimal(s,p)),...pads,{...den,h:2,home:true}]
      .filter(p=>depth(p)>1.1&&(depth(p)<73||p.distantFir||p.w||p===mast||posts.includes(p)))
      .sort((a,b)=>sortDepth(b)-sortDepth(a));
    function silhouette(o){
      if(o.distantFir){
        const [u,v]=point(o.x,o.y-1,o.z),top=point(o.x,o.y+o.h,o.z)[1],size=v-top;
        if(u+size<0||u-size>w||size<2)return;
        ctx.globalAlpha=(196-depth(o))/138;
        ctx.drawImage(fir(s.season),u-size*.295,top,size*.59,size);
        ctx.globalAlpha=1;
        return;
      }
      if(o.tree)o=seasonalTree(o,s.season);
      if(o.pool){
        const y=height(o.x,o.z)+.03;
        const c=Math.cos(o.angle),f=Math.sin(o.angle);
        const [u,v]=point(o.x,y,o.z);
        // A foreshortened shadow below the lens must not cover the sky.
        if(v>h*1.5)return;
        const [a,b]=point(o.x+c,y,o.z-f),[j,k]=point(o.x+f,y,o.z+c);
        ctx.save();ctx.transform((a-u)*o.rx,(b-v)*o.rx,(j-u)*o.rz,(k-v)*o.rz,u,v);
        const grad=ctx.createRadialGradient(0,0,0,0,0,1);
        grad.addColorStop(0,o.warm?'#ffb869':'#09192b');
        grad.addColorStop(1,o.warm?'#ffb86900':'#09192b00');
        ctx.globalAlpha=o.alpha;ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();return;
      }
      if(o.human){
        o.human.y??=height(o.x,o.z);
        people.draw(ctx,o.human,point,camera);return;
      }
      if(o.ghost){drawGhost(ctx,o.ghost,point,camera,s.vision,reduce,people);return;}
      if(o===s.ufo||o.saucer){drawSaucer(ctx,o,point,yaw);return;}
      if(o.rampRow){paintRamp(ctx,o,point);return;}
      if(o.front!=null&&o.piece){drawBuilding(ctx,o,point,inside?1:day);return;}
      if(o.piece){drawPiece(ctx,o,point,yaw);return;}
      if(o.rail||o.broken&&!o.kind&&!o.job&&o.weapon!==0||o.kind==='ice'&&s.relay.lake)return;
      if(o.tree&&depth(o)<depth(s)&&Math.abs((o.x-x)*dz-(o.z-z)*dx)<.25+(s.sled?.44:.115)*o.h)return;
      const lift=o.lift||0;
      const [u,v]=project(o,lift),top=project(o,lift+(o.h??1.6))[1],size=v-top;
      if(size<1||u<-size*2||u>w+size*2)return;
      // A close billboard can cover the entire chase camera on a slope.
      if(o.tree&&s.sled&&size>h*1.35&&Math.abs(u-w*.5)<w*.24+size*.29)return;
      if(o.lantern){
        const shaft=size*.08;
        ctx.fillStyle='#36261f';ctx.fillRect(u-shaft*.5,top+size*.29,shaft,size*.71);
        ctx.fillStyle='#172536';ctx.fillRect(u-shaft,top+.097*size,2*shaft,size*.212);
        ctx.fillStyle='#ffdb8b';ctx.fillRect(u-shaft*.78,top+.116*size,shaft*1.56,size*.178);
        ctx.beginPath();ctx.moveTo(u-shaft*1.45,top+.11*size);
        ctx.lineTo(u,top);ctx.lineTo(u+shaft*1.45,top+.11*size);
        ctx.fillStyle='#3b2924';ctx.fill();
        const glow=ctx.createRadialGradient(u,top+.21*size,1,u,top+.21*size,size*.71);
        glow.addColorStop(0,'#ffeaa8');glow.addColorStop(.2,'#ff9c4680');glow.addColorStop(1,'#ff9c4600');
        ctx.save();ctx.globalAlpha=1-.86*day;ctx.fillStyle=glow;
        ctx.fillRect(u-size,top-size,size*2,size*2);
        ctx.translate(u,v);ctx.scale(1,.205);
        const pool=ctx.createRadialGradient(0,0,0,0,0,1.45*size);
        pool.addColorStop(0,'#ffca859a');pool.addColorStop(1,'#ffad5e00');ctx.fillStyle=pool;
        ctx.fillRect(-size*2,-size*2,size*4,size*4);ctx.restore();
        return;
      }
      if(o.floorPlant){drawFloor(ctx,o,u,v,size,s.season,day,yaw);return;}
      if(o===s.targets[0]&&!revealCrystals(s)){
        ctx.save();ctx.translate(u,v);ctx.scale(size,size);
        for(const [x,h] of [[.21,.7],[-.16,.94],[-.39,.46],[.04,.54]]){
          ctx.fillStyle='#759caf';ctx.beginPath();ctx.moveTo(x-.24,0);
          ctx.lineTo(x-.16,-h*.76);ctx.lineTo(x+.08,-h);ctx.lineTo(x+.22,0);ctx.fill();
          ctx.fillStyle='#c6dfea';ctx.beginPath();ctx.moveTo(x-.16,-h*.76);
          ctx.lineTo(x+.08,-h);ctx.lineTo(x-.12,0);ctx.fill();
        }
        ctx.restore();return;
      }
      if(o.weapon!=null&&s.targets.indexOf(o)>1&&!revealCrystals(s)){
        ctx.fillStyle='#3d4d5d';ctx.beginPath();ctx.ellipse(u,v,size*.4,size*.49,.2,0,Math.PI*2);ctx.fill();
        if(!s.season){ctx.fillStyle='#b6cbd9';ctx.beginPath();ctx.ellipse(u,v-size*.38,size*.26,size*.12,0,0,Math.PI*2);ctx.fill();}
        return;
      }
      if(o.chip){
        ctx.save();ctx.translate(u,v);ctx.rotate(o.angle);ctx.fillStyle='#'+o.paint.toString(16);
        ctx.fillRect(-size*.5,-size*.16,size,size*.32);ctx.restore();return;
      }
      if(o.beam){
        // Project a soft pool onto the snow between depth-sorted rows.
        const y=height(o.x,o.z);
        const [a,b]=point(o.x+o.g,y,o.z+o.f),[c,d]=point(o.x+o.f,y,o.z-o.g);
        ctx.save();ctx.transform((a-u)*o.reach*.5,(b-v)*o.reach*.5,(c-u)*o.reach,(d-v)*o.reach,u,v);
        const light=ctx.createRadialGradient(0,0,0,0,0,1);
        light.addColorStop(0,'#fff4c8');light.addColorStop(1,'#fff4c800');
        ctx.globalAlpha=.42-.31*day;ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2);
        ctx.restore();return;
      }
      if(o.machine||o.tread||o.snow){
        const f=Math.sin(o.heading),g=Math.cos(o.heading),unit=size/o.h;
        const ramp=o.machine&&rampAt(o.x,o.z);
        let {pitch,bank}=o.flight?airPose(o,reduce):{pitch:ramp?Math.atan(ramp.grade*Math.cos(o.heading-ramp.heading)):!reduce&&o.pitch||0,bank:!reduce&&o.bank||0};
        const pivot=o.flight?o.h*.48:0;
        let y=support(o)+lift;
        if(o.machine&&o.home===s.sled?.home&&s.sled&&!ramp&&!o.flight&&vehicles[o.type].base){
          const {nose,tail,bank:tilt}=chassisPlane(o);
          y=(nose+tail)*.5+lift;
          pitch+=Math.atan((nose-tail)/(2*vehicles[o.type].base));bank+=Math.atan(tilt/2);
        }
        const compression=reduce?0:o.compression||0;
        y-=compression;
        const axle=(x,z)=>reduce?0:compression+hubLift(o,-x,z);
        const local=(side,up,along,withDepth=false)=>{
          const a=side*Math.cos(bank)+(up-pivot)*Math.sin(bank);
          const b=(up-pivot)*Math.cos(bank)-side*Math.sin(bank);
          const d=along*Math.cos(pitch)-b*Math.sin(pitch);
          return point(o.x+g*a+f*d,y+pivot+b*Math.cos(pitch)+along*Math.sin(pitch),o.z+f*a-g*d,withDepth);
        };
        function passengers(alpha){
          for(const seat of o.passengers){
            const pose={...seat,x:o.x-g*seat.x+f*seat.z,y:y+seat.y,z:o.z-f*seat.x-g*seat.z,yaw:Math.PI-o.heading};
            people.draw(ctx,pose,point,camera,alpha);
          }
        }
        const stroke=(a,b,r,color)=>{
          ctx.strokeStyle=color;ctx.lineWidth=Math.max(.6,r*unit);
          ctx.beginPath();ctx.moveTo(...local(...a));ctx.lineTo(...local(...b));ctx.stroke();
        };
        ctx.save();ctx.lineCap='round';
        if(o.drifting&&Math.abs(o.slip)>.16&&!reduce){
          const {track,base}=vehicles[o.type];
          for(let i=0;i<12;i++){
            const u=(s.time*2.6+i/12)%1,side=(i%2?1:-1)*(track+u*.5)-u*o.slip*3;
            ctx.fillStyle='rgba(225,244,255,'+(1-u)*Math.abs(o.slip)*.68+')';
            ctx.beginPath();
            ctx.arc(...local(side,.13+u*(1-u)*(2+Math.sin(i*3)),-base-u*o.speed*.22),
              unit*(.09+u*.39),0,2*Math.PI);
            ctx.fill();
          }
        }
        if(o.damage&&!reduce&&!o.flight){
          ctx.fillStyle='rgba(44,49,58,'+o.damage*.12+')';
          for(let i=0;i<7;i++){
            const t=(s.time*.82+i/7)%1;
            ctx.beginPath();
            ctx.arc(...local(.52+t*.3*Math.sin(i*17),o.h*.73+t*2.55,vehicles[o.type].tail*.57-t*o.speed*.21),
              unit*(.12+t*.42),0,2*Math.PI);
            ctx.fill();
          }
        }
        if(o.snow){
          snowParts(o.snow,(side,y,along,w,h,d,paint)=>{
            if(depth(o)<d*.5+1)return;
            const ink='#'+paint.toString(16).padStart(6,'0');
            if(h>w)stroke([side,y-h/2,along],[side,y+h/2,along],w,ink);
            else{
              ctx.fillStyle=ink;ctx.beginPath();
              for(const i of [-1,1])for(const j of [i,-i])ctx.lineTo(...local(side+i*w/2,y+h/2,along+j*d/2));
              ctx.closePath();ctx.fill();
            }
          });
        }else if(o.tread){
          const sides=o.type==='sled'?[-.67,0,.67]:o.width?[-o.width,o.width]:[0];
          const ink='rgba(23,60,82,'+(.24+.35*o.skid)+')';
          for(const side of sides)stroke([side,.035,-.3],[side,.035,.3],o.type==='sled'?(side?.084:.48):.264+.09*o.skid,ink);
        }else if(o.type!=='sled'){
          drawOffroad(ctx,o,local,yaw,unit,o.passengers.length?()=>passengers(.8):null,axle);
        }else{
          const orange=paintCSS(o)||'#f77821',dark='#132b40',lit=o.braking?'#ff4324':'#952715';
          const panel=(color,...corners)=>{
            ctx.beginPath();
            for(const corner of corners)ctx.lineTo(...local(...corner));
            ctx.closePath();ctx.fillStyle=color;ctx.fill();
          };
          ctx.lineCap='butt';
          for(const side of [-.69,.69]){
            const ski=axle(side,1);
            stroke([side,.09+ski,.23],[side-.4*o.turn,.12+ski,2],.14,dark);
            stroke([side,.13+ski,1],[side*.6,.79,.68],.13,'#355366');
          }
          panel('#182e3e',[-.42,.03,-1.55],[.42,.03,-1.55],[.42,.58,-1.55],[-.42,.58,-1.55]);
          stroke([0,.29,-1.26],[0,.35,.91],.68,dark);
          stroke([0,.61,-1.35],[0,.61,1.32],.54,orange);
          stroke([0,.81,-1.14],[0,.81,.28],.39,dark);
          stroke([-.45,.92,1.08],[.45,.92,1.08],.65,orange);
          stroke([-.41,1.32,1.1],[.41,1.32,1.1],.39,'#102b46bd');
          stroke([-.61,1.32,.38],[.61,1.32,.38],.092,dark);
          stroke([-.36,1.02,1.62],[.36,1.02,1.62],.13,'#fff7ce');
          if(f*dx-g*dz>0){
            panel(paintCSS(o)||'#e25712',[-.57,.52,-1.59],[.57,.52,-1.59],[.57,.81,-1.59],[-.57,.81,-1.59]);
            panel('#112338',[-.43,.82,-1.5],[.43,.82,-1.5],[.43,.96,.4],[-.43,.96,.4]);
            stroke([-.35,.65,-1.61],[.35,.65,-1.61],.13,lit);
          }
          if(o.role==='rider')passengers(1);
          if(o.kit)accessories(o,(_,x,y,z,w,h,d,color)=>{
            const ink='#'+color.toString(16).padStart(6,'0');
            panel(ink,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
            panel(ink,[x-w/2,y+h/2,z-d/2],[x+w/2,y+h/2,z-d/2],[x+w/2,y+h/2,z+d/2],[x-w/2,y+h/2,z+d/2]);
          });
          if(o.boost)stroke([0,.29,-1.62],[0,.22,-2.42],.42,'#35dfffaa');
        }
        if(o.call?.active&&!photo){
          const [cx,cy]=local(0,3.32,0),r=Math.max(10,unit*.42);
          ctx.translate(cx,cy);ctx.fillStyle='#ffba4b';ctx.strokeStyle='#152335';ctx.lineWidth=2;
          ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();ctx.stroke();
          ctx.fillStyle='#152335';ctx.fillRect(-r*.16,-r*.66,r*.32,r*.84);ctx.fillRect(-r*.16,r*.34,r*.32,r*.32);
        }
        ctx.restore();return;
      }
      if(townSilhouette(ctx,s,o,u,v,size/o.h,dx,dz))return;
      if(o.focus||o.tree&&o.kind&&o.kind!=='sapling'||o.kind==='leaves'||o.kind==='cattails'||
        o.fixture==='barn'||o.fixture==='windfall'||o.fixture==='feeder'){
        forest(o,u,v,size/(o.h??1.6),s,reduce);
      }else if(o.track){
        ctx.strokeStyle='#b0cee568';ctx.lineWidth=Math.max(.5,size*.041);
        for(const side of [-.54,.54]){
          ctx.beginPath();ctx.moveTo(...point(o.x+side,.026,o.z));
          ctx.lineTo(...point(o.track.x+side,.026,o.track.z));ctx.stroke();
        }
        ctx.lineWidth=1;
      }else if(fishingSpots.includes(o)){
        ctx.save();ctx.translate(u,v);ctx.scale(size/o.h,size/o.h);
        ctx.fillStyle='#10344b';ctx.strokeStyle='#b6e4ed';ctx.lineWidth=.09;
        ctx.beginPath();ctx.ellipse(0,0,.5,.14,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='#153847';ctx.fillRect(-.69,-1.58,.06,1.6);
        ctx.fillStyle='#ff4321';ctx.fillRect(-1.17,-1.56,.5,.36);
        ctx.fillStyle='#fff0a7';ctx.fillRect(-.79,-1.56,.06,.36);
        ctx.fillStyle='#156674';ctx.fillRect(.56,-.4,.42,.42);
        ctx.fillStyle='#fdb055';ctx.fillRect(.54,-.41,.46,.07);
        ctx.strokeStyle='#cc9655';ctx.lineWidth=.06;
        ctx.beginPath();ctx.moveTo(-.86,-.16);ctx.lineTo(0,-.76);ctx.stroke();
        ctx.strokeStyle='#ecf8ff';ctx.lineWidth=.014;ctx.lineTo(0,0);ctx.stroke();
        ctx.restore();
      }else if(o.fixture==='shanty'||o.fixture==='firewood'){
        lakeside(o,u,v,size/o.h,storm,reduce?0:s.time);
      }else if(o.patch!=null||o.camp||o.action&&!o.species){
        ctx.save();ctx.translate(u,v);ctx.scale(size,size);
        const circle=(x,y,r,c)=>{
          ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
        };
        if(o.camp){
          ctx.fillStyle='#a64228';ctx.beginPath();ctx.moveTo(-.75,0);ctx.lineTo(0,-1);
          ctx.lineTo(.75,0);ctx.fill();
          ctx.fillStyle='#38231a';ctx.beginPath();ctx.moveTo(-.39,0);ctx.lineTo(0,-.84);
          ctx.lineTo(.39,0);ctx.fill();
          circle(0,-.62,.054,'#ffae3e');circle(.74,-.12,.142,'#f67b2d');circle(.74,-.09,.09,'#ffdb63');
        }else if(o.material===0){
          for(let j=0;j<3;j++)for(let k=0;k<3-j;k++){
            const x=(k-1+j*.5)*.34,y=-.17-.29*j;
            circle(x,y,.18,'#4c281a');circle(x,y,.129,'#ebb575');
          }
        }else if(o.material===1){
          for(let i=0;i<8;i++){
            const x=.38*Math.sin(i*2.4),y=-.28-i*.09;
            ctx.fillStyle='#462921';ctx.fillRect(x-.014,y,.034,-y);
            circle(x,y,.145,'#325548');circle(x-.06,y,.055,'#eb361b');circle(x+.05,y-.02,.06,'#e62114');
          }
        }else{
          const mast=o.action==='howl'||o.action==='signal',width=mast?.095:o.action==='laser'?.23:.68;
          ctx.fillStyle='#264445';ctx.fillRect(-width/2,-.9,width,.9);
          ctx.fillStyle='#dfa457';
          for(const y of [-.81,-.16])ctx.fillRect(-width*.59,y,width*1.18,.07);
          const c=o.action==='vent'?valveOpen(s)?'#57ffa7':'#f73821':
            ['laser','howl','thaw'].includes(o.action)?'#7ffaff':'#ffac42';
          circle(0,-.88,mast?.094:.19,c);
          if(o.material===2)for(let i=0;i<7;i++){
            ctx.fillStyle='#c56738';ctx.fillRect(-.3+i*.09,-.69,.07,.48);
          }
        }
        ctx.restore();
      }else if(o.stack){
        ctx.fillStyle='#337679';ctx.fillRect(u-size*.21,top,size*.42,size);
        ctx.fillStyle='#d9ae67';
        for(let i=0;i<5;i++)ctx.fillRect(u-size*.23,top+i*size*.2,size*.46,size*.06);
      }else if(o.work){
        ctx.fillStyle=powered(s,o.work)?'#86ffe0':'#ffbe60';
        ctx.fillRect(u-size*.3,top,size*.6,size*.11);
        ctx.fillRect(u-size*.28,top,size*.035,size);
        ctx.fillRect(u+size*.25,top,size*.035,size);
      }else if(o.patrol){
        ctx.save();ctx.translate(u,v);ctx.scale(size,size);
        ctx.fillStyle=o.type==='stag'||o.type==='hunt'||o.type==='hare'?'#e2e9ed':'#154041';
        ctx.beginPath();ctx.ellipse(0,-.49,.47,.34,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=o.enemy||o.type==='hodag'||o.type==='warden'?'#ff5a38':'#ffbe54';
        for(const side of [-1,1]){
          ctx.fillRect(side*.28-.05,-.37,.1,.37);
          ctx.fillRect(side*.19-.06,-.65,.12,.12);
          ctx.fillRect(side*.22-.04,-1,.08,.26);
        }
        ctx.restore();
      }else if(o.pad){
        const pressed=s.relay.city||onPlate(o.x===city.x?s:s.companion,o);
        ctx.strokeStyle=pressed?'#82ffdf':o.x===city.x?'#ffbd53':'#d2f7ff';ctx.lineWidth=Math.max(1,.09*size);
        ctx.beginPath();ctx.ellipse(u,v,size*1.25,size*.32,0,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;
      }else if(o.print){
        ctx.fillStyle='#ffb951';
        ctx.beginPath();ctx.ellipse(u,v,.48*size,.17*size,0,0,Math.PI*2);ctx.fill();
        for(let j=-2;j<=2;j++)ctx.fillRect(u+size*(j*.28-.09),v-size*.37,.18*size,.14*size);
      }else if(o.fixture==='lever'||o.fixture==='gate'){
        const gate=o.fixture==='gate';
        const done=gate?s.trips.iceRun>o.i:s.trips.rail&(1<<o.i);
        ctx.fillStyle='#462a21';ctx.fillRect(u-.05*size,top,.1*size,size);
        ctx.fillStyle=done?'#59ffb4':gate?o.i===s.trips.iceRun?'#ffbf43':'#4ea6ff':'#ff573c';
        ctx.beginPath();ctx.arc(u,top+.11*size,.137*size,0,Math.PI*2);ctx.fill();
        if(gate&&o.x<gates[o.i].x&&depth(gates[o.i])>1.5){
          const [end,y]=project(gates[o.i],o.h);
          ctx.fillRect(u,y,2*(end-u),.04*size);
        }
      }else if(o.fixture==='platform'||o.fixture==='hodag'){
        return; // The depot and foundry silhouettes include these parts.
      }else if(o.species){
        const fox=o.species==='Fox',hare=o.species==='Hare',owl=o.species==='Owl';
        const fur=fox?'#c1541f':hare?'#e4e6df':owl?'#725f51':'#2f2628';
        const scale=size*(fox?.64:hare?.39:owl?.56:1.13);
        ctx.save();ctx.translate(u,v);ctx.scale(Math.sin(o.heading-s.yaw)<0?-scale:scale,scale);
        function oval(x,y,a,b,c,r=0){
          ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,r,0,Math.PI*2);ctx.fill();
        }
        if(owl){
          const flap=Math.sin(o.phase)*.46;
          for(const side of [-1,1])oval(side*.44,-flap*.45,.51,.107,fur,-flap*side);
          oval(0,0,.21,.18,fur);oval(0,-.13,.17,.16,'#cebd9d');
          for(const side of [-1,1])oval(side*.068,-.13,.044,.044,'#201a13');
        }else{
          if(fox){oval(-.66,-.27,.26,.085,fur,-.41);oval(-.89,-.18,.094,.058,'#fff6ee',-.41);}
          oval(0,-.47,.48,fox?.175:.27,fur);
          for(const side of [-1,1]){
            oval(.27*side,-.25,fox?.051:.099,.26,fur,side*Math.sin(o.phase)*Math.min(o.pace*.12,.41));
            oval(.42+side*.071,-.82,.054,hare?.266:.111,fur,-.25);
          }
          oval(.43,-.63,.206,.174,fur);oval(.59,-.58,.116,.069,'#c3997c');oval(.513,-.667,.031,.031,'#080b0c');
        }
        ctx.restore();
      }else if(o.job||o.chest){
        ctx.fillStyle='#453129';ctx.fillRect(u-size*.2,top+.21*size,size*.4,size*.79);
        ctx.fillStyle=o.job==='hearth'&&o.broken?'#ff782c':o.broken?'#7affd8':'#ffb054';
        ctx.beginPath();ctx.arc(u,top+.32*size,.25*size,0,Math.PI*2);ctx.fill();
      }else if(o.post){
        ctx.save();ctx.fillStyle='#122f32';ctx.fillRect(u-.9*size,top,1.8*size,size*.49);
        ctx.fillRect(u-.049*size,top,size*.098,size);
        ctx.fillStyle='#ffce82';ctx.font='bold '+size*.164+'px Georgia';ctx.textAlign='center';
        ctx.fillText(o.name,u,top+size*.31,size*1.71);ctx.restore();
      }else if(o.display){
        ctx.fillStyle='#714431';
        if(o.display===1){
          ctx.beginPath();ctx.arc(u,v-size*.5,size*.47,0,Math.PI*2);ctx.fill();
        }else if(o.display===2){
          ctx.beginPath();ctx.ellipse(u,v-size*.4,size*.79,size*.154,0,0,Math.PI*2);ctx.fill();
        }else ctx.fillRect(u-size*.066,top,size*.132,size);
        ctx.fillStyle=s.book.stamps>o.display?'#83f4d8':'#ffba68';
        ctx.fillRect(u-.12*size,top+size*.05,size*.24,size*.15);
      }else if(o.buck!=null){
        ctx.save();ctx.translate(u,v);
        ctx.scale(Math.sin(o.heading-s.yaw)<0?-size:size,size);
        ctx.strokeStyle='#372f2b';ctx.lineWidth=.037;
        for(const sign of [-1,1])for(const end of [-1,1]){
          const a=.27*end,step=sign*end*Math.sin(o.phase)*Math.min(.16,o.pace*.06);
          ctx.beginPath();ctx.moveTo(a,-.53);ctx.lineTo(a+.04*sign+step,-.02);ctx.stroke();
        }
        ctx.fillStyle=o.type==='stag'?'#f6ffff':'#946d54';ctx.beginPath();ctx.ellipse(0,-.56,.44,.18,0,0,Math.PI*2);ctx.fill();
        ctx.translate(.29,-.62);ctx.rotate(o.mode==='graze'?1.7:0);
        ctx.beginPath();ctx.ellipse(.12,-.16,.088,.28,.61,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(.32,-.35,.157,.08,.3,0,Math.PI*2);ctx.fill();
        if(o.buck)for(const side of [-1,1]){
          ctx.strokeStyle='#d0ac77';ctx.lineWidth=.02;
          ctx.beginPath();ctx.moveTo(.24,-.38);ctx.lineTo(.23+side*.12,-.53);ctx.lineTo(.29+side*.14,-.64);ctx.stroke();
        }
        ctx.restore();
      }else if(o.kind==='fuse'||o.kind==='ice'&&o.broken){
        ctx.fillStyle='#20344a';ctx.fillRect(u-size*.34,top,size*.68,size);
        ctx.strokeStyle=o.kind==='fuse'&&s.relay.city?'#7affd8':'#e6a450';ctx.lineWidth=size*.073;
        ctx.beginPath();ctx.arc(u,top+size*.46,.32*size,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;
        ctx.fillStyle=o.broken?'#ffce68':'#66d9ff';ctx.fillRect(u-size*.11,top+size*.35,size*.22,size*.22);
      }else if(o.tree||o.planter)ctx.drawImage(fir(s.season),u-size*.29,top,size*.58,size);
      else if(o.w){
        const scale=size/o.h,span=scale*(Math.abs(dx)*o.d+Math.abs(dz)*o.w);
        if(o.lot&&size>12){
          cityFacade(ctx,o,u,top,span,size,scale,day,storm,s.season,s.relay.city);
          return;
        }
        ctx.fillStyle=o.cabin||o.fixture?'#674331':'#182c41';ctx.fillRect(u-span,top,span*2,size);
        ctx.fillStyle=s.season?'#42484a':'#8ba9be';ctx.fillRect(u-span,top,span*2,Math.max(1,.32*scale));
        ctx.fillStyle=day>.8&&storm<.2?'#769bb0':'#edb975';
        for(let j=1;j<o.h;j+=3.4)for(let i=1;i<2*span/scale-1;i+=2.7){
          if(Math.sin(o.x+i*51+j*16)>.15)ctx.fillRect(u-span+i*scale,top+j*scale,scale*1.5,scale*1.5);
        }
        if(o.fixture){
          const live={foundry:s.trips.hodag===3,depot:s.trips.rail===7,beacon:s.trips.lights};
          ctx.fillStyle=live[o.fixture]?'#72ffce':'#ffc069';
          ctx.fillRect(u-span,top+size*.09,2*span,.088*size);
          if(o.fixture==='foundry'){
            ctx.fillStyle='#153e3d';ctx.beginPath();ctx.ellipse(u,v-size*.26,size*.38,size*.26,0,0,Math.PI*2);ctx.fill();
            for(const side of [-1,1]){
              ctx.fillStyle='#d49049';ctx.fillRect(u+side*size*.18,v-size*.67,.047*size,.26*size);
              ctx.fillStyle=live.foundry?'#70ffc1':'#09121d';ctx.fillRect(u+side*size*.14,v-size*.35,.07*size,.065*size);
            }
          }
        }
      }else if(o.ledge){
        for(let j=0;j<3;j++){
          const width=size*(1.68-j*.11),left=u-width*.5+size*.052*j;
          ctx.fillStyle=['#344557','#464e5a','#4e5863'][j];
          ctx.fillRect(left,v-size*(j+1)/3,width,size*.35);
          ctx.fillStyle=s.season?'#636755':'#b1cad6';ctx.fillRect(left,v-size*(j+1)/3,width,size*.049);
        }
      }else if(o.tower||o===mast||posts.includes(o)){
        ctx.fillStyle='#0c1928';ctx.fillRect(u-size*.016,top,Math.max(1,size*.032),size);
        ctx.fillStyle=o===mast?(s.relay.lit?'#5effbc':'#ff463c'):'#ffcf8a';
        const light=Math.max(1,size*.045);ctx.fillRect(u-light,top-light,2*light,2*light);
      }else if(o.weapon!=null||o.home){
        ctx.fillStyle=o.home||o.weapon===0?'#ffba5d':'#71eafa';
        if(o.home&&denStyle(s))ctx.fillStyle='#'+denStyle(s).color.toString(16).padStart(6,'0');
        ctx.beginPath();ctx.moveTo(u,top);ctx.lineTo(u+size*.38,top+.56*size);
        ctx.lineTo(u,v);ctx.lineTo(u-size*.38,top+.56*size);ctx.closePath();ctx.fill();
      }else{
        ctx.fillStyle='#233a4b';ctx.beginPath();ctx.ellipse(u,v,size*.89,size,0,0,Math.PI*2);ctx.fill();
      }
    }
    const lateral=p=>(p.z-z)*dx-(p.x-x)*dz;
    const pavement=townSurface(ctx,s,depth,project,lateral,photo,pads.surfaces);
    let previous,next=0,far=980;
    for(let d=980;d>.4;d*=.915){
      const row=[],haze=46*d/(d+66);
      for(let i=-25;i<=25;i++){
        const side=i*d*.094;
        const u=x+d*dx-side*dz,v=z+d*dz+side*dx;
        const shore=shoreDistance(u,v),pos=point(u,height(u,v,shore),v);
        pos.shore=shore;
        if(previous&&i>-25){
          const deck=onDeck(u,v),ice=!deck&&shore<=0;
          const path=deck||northPath(u,v)<2.4||pathDistance(u,v)<2.4||(!ice&&trailDistance(u,v)<2.4);
          const fragile=ice&&thinIceAt(u,v,s.relay.lake);
          const water=ice&&current(u,v);
          const tint=Math.max(0,Math.min(48,Math.round(haze+2.1*Math.sin(.26*u+.1*v)+1.5*Math.cos(.16*v-.15*u))));
          const field=s.season?palette[Math.floor(3.99+2*Math.sin(u*.31+v*.22)+1.9*Math.sin(v*.61))]:
            runDistance(u,v)<0?'#8d8878':snowTint[tint];
          const track=s.season?(deck?'#696e6f':day>.5?'#947455':'#524333'):'#92a5af';
          const a=row.at(-1),b=previous[i+25],c=previous[i+24];
          const coast=!deck&&((a.shore<=0)!==ice||(b.shore<=0)!==ice||(c.shore<=0)!==ice);
          const lake=water?'#11465b':fragile?'#197680':iceTint[tint];
          ctx.fillStyle=ctx.strokeStyle=path?track:ice&&!coast?lake:field;
          ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...pos);ctx.lineTo(...b);ctx.lineTo(...c);
          ctx.closePath();ctx.fill();ctx.stroke();
          if(coast){
            // Interpolate the shoreline inside a quad so a curving bank
            // doesn't stair-step across the whole width of a terrain cell.
            ctx.fillStyle=ctx.strokeStyle=lake;ctx.beginPath();
            let p=c;
            for(const q of [a,pos,b,c]){
              if((p.shore<=0)!==(q.shore<=0)){
                const t=p.shore/(p.shore-q.shore);
                ctx.lineTo(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t);
              }
              if(q.shore<=0)ctx.lineTo(...q);
              p=q;
            }
            ctx.closePath();ctx.fill();ctx.stroke();
          }
        }
        row.push(pos);
      }
      pavement(d,far);far=d;previous=row;
      while(next<visible.length&&sortDepth(visible[next])>=d)silhouette(visible[next++]);
    }
    const veil=inside?0:Math.max(storm,s.sky.mist);
    if(veil>0){
      const mist=ctx.createLinearGradient(0,0,0,h);
      mist.addColorStop(0,'rgba(155,178,196,'+veil*.45+')');
      mist.addColorStop(.43,'rgba(155,178,196,'+veil*.79+')');
      mist.addColorStop(.88,'rgba(155,178,196,0)');
      ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
      if(s.season===2&&!reduce){
        const glow=Math.max(0,Math.cos(.47*s.time+.4*Math.sin(.7*s.time)))**42;
        ctx.fillStyle='rgba(183,213,255,'+glow*storm*.27+')';ctx.fillRect(0,0,w,h*.39);
      }
    }
    const attack=opponent(s)?.attack;
    if(attack){
      ctx.lineWidth=4;ctx.strokeStyle='#ff612e';ctx.fillStyle='rgba(255,64,24,.34)';
      ctx.beginPath();
      for(const edge of attack.line?[1,-1]:[1])for(let i=0;i<=40;i++){
        const [x,z]=hazard(attack,edge===1?i:40-i,40,edge);
        if(depth({x,z})>.6)ctx.lineTo(...project({x,z},.11));
      }
      ctx.closePath();ctx.fill();ctx.stroke();ctx.lineWidth=1;
    }
    if(s.boss?.hp&&s.boss.wave){
      ctx.strokeStyle='#ff8d3f';ctx.lineWidth=5;ctx.beginPath();
      for(let i=0;i<=90;i++){
        const a=i*Math.PI/45,r=s.boss.wave;
        const p={x:s.boss.x+r*Math.sin(a),z:s.boss.z+r*Math.cos(a)};
        if(depth(p)>1)ctx.lineTo(...project(p,.25));
        else ctx.moveTo(...project(p,.25));
      }
      ctx.stroke();ctx.lineWidth=1;
    }
    const goal=destination(s);
    if(!photo&&goal&&!goal.roadTown&&(s.vision||s.time-s.howl<scentDuration(s))){
      ctx.fillStyle='#ffc175';
      for(const p of scentTrail(s,goal)){
        if(depth(p)>1.4)ctx.fillRect(...project(p,.2),4,4);
      }
    }
    for(const shot of s.shots){
      if(s.time-shot.hit>.24)continue;
      ctx.beginPath();ctx.moveTo(...point(shot.x,shot.y,shot.z));
      ctx.lineTo(...point(shot.end.x,shot.end.y,shot.end.z));
      ctx.lineWidth=3;ctx.strokeStyle='#ffb057';ctx.stroke();
    }
    ctx.lineWidth=1;
    if(s.stage>0&&depth(s.companion)>1.25&&distance(s,s.companion)<38){
      drawCompanion(s.companion,s.time,reduce);
    }
    if(s.sled?.firstPerson&&!s.sled.flight&&!s.sled.rear&&!photo){
      ctx.save();
      if(s.sled.type==='sled')drawCockpit(ctx,s.sled,w,h);
      else offroadCockpit(ctx,s.sled,w,h);
      ctx.restore();
    }else if(!vehicles[s.sled?.type]?.cab&&(!photo||!s.lens))drawWolf(wolf,meshes,s.medallion===2);
    const aim=aimAt(s),[u,v]=point(aim.x,aim.y,aim.z);
    return {x:2*u/w-1,y:1-2*v/h,locked:!!aim.lock};
  }
  return {
    explore(camera,s,reduce,photo){
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      return valley(camera,s,photo,reduce);
    },
    resize(width,height){
      const factor=Math.min(1,1100/width);
      canvas.width=w=Math.round(width*factor);canvas.height=h=Math.round(height*factor);
    }
  };
  function drawWolf(rig,parts,showBelt=false){
    if(rig===wolf&&parts===meshes)pelt.show(0,0);
    rig.root.updateMatrixWorld();
    const faces=[];
    for(const {m,accessory,colors,vertices:p} of parts){
      if(accessory&&!showBelt)continue;
      const {position:positions,normal,coat,lamp}=m.geometry.attributes,idx=m.geometry.index.array;
      // Shade in joint space so the highlights stay steady as the camera orbits.
      light.copy(moon).transformDirection(mat.copy(m.matrixWorld).invert());
      mat.multiplyMatrices(vp,m.matrixWorld);
      if(coat&&m.parent===rig.head){
        for(const eye of rig.eyes)queueEye(eye,faces,rig.power.value);
      }
      for(let i=0;i<positions.count;i++){
        v.fromBufferAttribute(positions,i);
        if(m.isSkinnedMesh)m.applyBoneTransform(i,v);
        v.applyMatrix4(mat);
        p[i*3]=(1+v.x)*w*.5;p[i*3+1]=(1-v.y)*h*.5;p[i*3+2]=v.z;
      }
      const {start,count}=m.geometry.drawRange;
      const end=Math.min(idx.length,start+count);
      for(let i=start;i<end;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        if(p[a+2]>1||p[b+2]>1||p[c+2]>1||p[a+2]<-1||p[b+2]<-1||p[c+2]<-1)continue;
        const cross=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]);
        if(cross>-.08)continue;
        const lit=Math.max(0,light.x*normal.array[a]+light.y*normal.array[a+1]+light.z*normal.array[a+2]);
        const tint=Math.min(11,Math.round(coat?2+6*lit:1+10*lit));
        const dark=lamp&&lamp.getX(a/3)>rig.power.value;
        faces.push({z:p[a+2]+p[b+2]+p[c+2],p,a,b,c,color:dark?'#241c19':colors[a/3][tint]});
      }
    }
    faces.sort((a,b)=>b.z-a.z);
    ctx.lineWidth=.48;
    for(const {p,a,b,c,color,eye} of faces){
      if(eye){eye();continue;}
      ctx.fillStyle=ctx.strokeStyle=color;
      ctx.beginPath();ctx.moveTo(p[a],p[a+1]);ctx.lineTo(p[b],p[b+1]);ctx.lineTo(p[c],p[c+1]);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
  }
  // Canvas has only a few triangles across the socket. Project its tangent
  // plane, then depth-sort the whole eye with the muzzle and cheek.
  function queueEye({s,socket,aperture},faces,power){
    const {x,y,z,rx,ry}=orbit;
    const center=v.set(x,y,s*z).applyMatrix4(mat);
    if(Math.abs(center.z)>1)return;
    const cx=(1+center.x)*w*.5,cy=(1-center.y)*h*.5;
    const depth=center.z;
    v.set(x+rx,y-.42*rx,s*(z-1.2*rx)).applyMatrix4(mat);
    const ax=(1+v.x)*w*.5-cx,ay=(1-v.y)*h*.5-cy;
    v.set(x,y+ry,s*z).applyMatrix4(mat);
    const bx=(1+v.x)*w*.5-cx,by=(1-v.y)*h*.5-cy;
    if(s*(ax*by-ay*bx)>-.25)return;
    const open=Math.max(.07,Math.min(1,(power-.05)*3))*socket.scale.y/aperture;
    faces.push({z:3*depth-.0006,eye(){
      ctx.save();ctx.transform(ax,ay,bx,by,cx,cy);
      ctx.beginPath();ctx.moveTo(-1.12,0);
      ctx.quadraticCurveTo(.18,1.16*open,1.07,0);
      ctx.quadraticCurveTo(.05,-1.42*open,-1.12,0);
      ctx.fillStyle='#181613';ctx.fill();ctx.clip();
      if(open>.15){
        for(const [r,color] of [[.49,'#bd8645'],[.27,'#121319'],[.086,'#fbf8e8']]){
          ctx.fillStyle=color;ctx.beginPath();
          ctx.ellipse(r<.1?.16:.06,r<.1?.14:-.02,r*.78,r,0,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.restore();
    }});
  }
}
