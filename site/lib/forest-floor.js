// Small, permeable growth only. Use a separate stream so a visual change
// cannot move a trunk, a parked vehicle or an existing player's route.
import * as T from '../vendor/three.module.min.js';
import {ground,shoreDistance} from './region.js';
import {seedStream} from './seed.js';
import {winterLight} from './winter-light.js';

const {sin,cos,PI}=Math;
export function forestFloor(tile,low){
  const random=seedStream(98761+(tile.x+544)*4871+tile.z);
  const plants=[];
  for(const p of tile.props){
    if(!p.tree||p.h<3.4||p.weston)continue;
    const angle=random()*2*PI,range=p.r+.24+random()*.68;
    const x=p.x+range*cos(angle),z=p.z+range*sin(angle);
    const kind=random()<.28?'branch':random()<.54?'spruce':'bracken';
    const h=.51+.71*random(),y=ground(x,z);
    const log=kind==='branch'&&p.h>6.7&&h>.79&&tile.props.length>8;
    // Lay a windfall across the slope beside its parent tree. Shorten it
    // at a steep crest so both cut ends can rest on the ground.
    const dx=sin(angle)*h*1.85,dz=-cos(angle)*h*1.85;
    const long=log&&Math.abs(ground(x+dx,z+dz)+ground(x-dx,z-dz)-2*y)<.16;
    plants.push({x,z,y,h,angle:long?angle+PI/2:angle,kind,long});
    if(!low)plants.push({x:p.x,y:p.y,z:p.z,h:p.r*2.4,angle,kind:'root'});
  }
  // Sample both sides of the irregular shoreline for exposed stones, rushes
  // and driftwood. Keep clear of the middle of the launch by the den.
  for(let j=0;j<(low?23:66);j++){
    const x=tile.x+(random()-.5)*32,z=tile.z+(random()-.5)*32;
    const edge=shoreDistance(x,z);
    if(edge<.04||edge>1.68||Math.abs(x)<3&&z>0&&z<25)continue;
    plants.push({x,z,y:ground(x,z),kind:random()<.44?'stone':'rush',h:.35+random()*.55,angle:random()*2*PI});
  }
  return plants;
}

// One small vertex buffer per cell. The same geometry changes colour with
// the seasons. Flex tips only, leaving logs, roots and rocks planted.
export function understory(uniforms,low){
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 leaf;
      varying vec3 paint;
      uniform vec2 weather;
      ${winterLight}
      void main(){
        vec3 p=position;
        float d=distance(cameraPosition,p);
        float sway=sin(1.54*weather.x+p.x*.74+.61*p.z);
        p.x+=leaf.y*weather.y*sway*.045;
        p.y-=1.45*smoothstep(27.,46.,d);
        vec3 herb=season==3.?vec3(.54,.23,.062):season==2.?vec3(.13,.32,.056):vec3(.34,.46,.121);
        vec3 c=leaf.x<.5?vec3(.20,.085,.029):leaf.x<1.5?vec3(.033,.184,.115):leaf.x<2.5?herb:vec3(.21,.263,.32);
        vec3 frost=leaf.x<1.5?vec3(.62,.781,.9):leaf.x<2.5?vec3(.46,.284,.131):vec3(.59,.709,.79);
        if(season<.5)c=mix(c,frost,leaf.z);
        c*=leaf.w*(.45+.55*climate.x+.24*climate.y);
        paint=winterColor(c,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 paint; void main(){gl_FragColor=vec4(paint,1.);}`
  });
  return (parent,tile)=>{
    const pos=[],leaves=[],faces=[];
    const random=seedStream(5333+(tile.z+1100)*881+tile.x);
    function vertex(x,y,z,kind,flex,snow,tone){
      pos.push(x,y,z);leaves.push(kind,flex,snow,tone);return pos.length/3-1;
    }
    for(const {x,y,z,kind,h,angle,long} of forestFloor(tile,low)){
      if(kind==='branch'){
        const a=cos(angle),b=sin(angle),span=h*(long?1.85:.7);
        const start=pos.length/3;
        for(const side of [-1,1]){
          const u=x+a*side*span,v=z+b*side*span;
          const bottom=ground(u,v)+(long?.107:.048);
          for(let j=0;j<6;j++){
            const am=j*PI/3,r=(side===1?.066:.098)*(long?1.84:1);
            vertex(u-b*r*sin(am),bottom+r*cos(am),v+a*r*sin(am),0,0,cos(am)>.1?.83:0,.84+.18*random());
            const k=start+j,n=start+(j+1)%6;
            if(side===1)faces.push(k,n,k+6,n,n+6,k+6);
          }
        }
        for(const end of [start,start+6]){
          for(let i=1;i<5;i++)faces.push(end,end+i,end+i+1);
        }
        if(long)for(const side of [-1,1]){
          const u=x+a*.62*side,v=z+b*.62*side,w=ground(u,v)+.094;
          const tip=vertex(u-b*side*.42,w+.47,v+a*side*.42,0,0,.4,.92);
          vertex(u-a*.078,w,v-b*.078,0,0,0,.64);
          vertex(u+a*.078,w,v+b*.078,0,0,0,.54);
          vertex(u-b*.065,w+.03,v+a*.065,0,0,0,.37);
          faces.push(tip,tip+1,tip+2,tip,tip+2,tip+3,tip,tip+3,tip+1);
        }
      }else if(kind==='root'||kind==='stone'){
        const root=kind==='root',r=h*(root?1.31:.61);
        const top=vertex(x,y+h*(root?.18:.35),z,3,0,.9,.86);
        for(let j=0;j<8;j++){
          const a=angle+j*PI*.25,dx=cos(a)*r,dz=sin(a)*r*.71;
          const v=vertex(x+dx,y-.13,z+dz,3,0,.19,.34+random()*.27);
          faces.push(top,v,j===7?top+1:v+1);
        }
      }else if(kind==='spruce'){
        for(let layer=0;layer<4;layer++)for(let j=0;j<(low?4:7);j++){
          const a=angle+layer*1.77+j*2*PI/(low?4:7),r=h*(.395-layer*.072)*(.76+random()*.45);
          const v=y+h*(.14+layer*.197),tone=.54+random()*.45;
          const tip=vertex(x,v+h*.28,z,1,.32,.87,tone);
          vertex(x+cos(a-.52)*r*.76,v+.03,z+sin(a-.52)*r*.76,1,.26,.68,tone*.8);
          vertex(x+cos(a)*r,v-.08,z+sin(a)*r,1,.46,.08,tone*.66);
          vertex(x+cos(a+.52)*r*.76,v+.03,z+sin(a+.52)*r*.76,1,.24,.48,tone*.89);
          faces.push(tip,tip+1,tip+2,tip,tip+2,tip+3);
        }
      }else{
        const reeds=kind==='rush';
        for(let j=0;j<(low?9:19);j++){
          const a=angle+j*2.4,r=h*(.24+random()*.55),w=reeds?.013:.042;
          const u=cos(a),v=sin(a),tip=r*(reeds?.64:1.12);
          const k=vertex(x+.19*u-w*v,y-.054,z+.19*v+w*u,2,0,.47,.35);
          vertex(x+.19*u+w*v,y-.054,z+.19*v-w*u,2,0,.47,.37);
          vertex(x+tip*u,y+r*(reeds?1.43:.69),z+tip*v,2,1,.97,.78+random()*.61);
          faces.push(k,k+1,k+2);
        }
      }
    }
    if(!pos.length)return;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('leaf',new T.Float32BufferAttribute(leaves,4));
    geometry.setIndex(faces);
    const scatter=new T.Mesh(geometry,material);
    parent.add(scatter);
    return scatter;
  };
}

const cached=new WeakMap();
export function nearbyFloor(tile){
  if(!cached.has(tile))cached.set(tile,forestFloor(tile,true));
  return cached.get(tile);
}

export function drawFloor(ctx,o,u,v,size,season,day,yaw){
  const w=size*(o.long?.52+1.32*Math.abs(cos(o.angle-yaw)):.63);
  ctx.save();
  ctx.translate(u,v);
  ctx.globalAlpha=.62+.33*day;
  if(o.kind==='stone'||o.kind==='branch'){
    ctx.fillStyle=o.kind==='stone'?'#566571':'#523c31';
    ctx.beginPath();ctx.ellipse(0,0,w,size*.21,0,0,2*PI);ctx.fill();
    if(!season){
      ctx.fillStyle='#aec3d6';
      ctx.beginPath();ctx.ellipse(0,-.15*size,w*.83,.096*size,0,0,2*PI);ctx.fill();
    }
  }else if(o.kind==='spruce'){
    for(let i=0;i<3;i++){
      const y=-size*i*.23,r=w*(.59-.14*i);
      ctx.fillStyle='#183e37';
      ctx.beginPath();ctx.moveTo(-r,y);ctx.lineTo(0,y-size*.51);ctx.lineTo(r,y);ctx.closePath();ctx.fill();
      if(!season){ctx.fillStyle='#b1c6d3';ctx.beginPath();ctx.moveTo(-r,y);ctx.lineTo(0,y-size*.51);ctx.lineTo(r*.14,y-size*.19);ctx.fill();}
    }
  }else{
    ctx.strokeStyle=['#80694a','#809448','#44642b','#a56729'][season]||'#80694a';
    ctx.lineWidth=Math.max(1,size*.023);ctx.beginPath();
    for(let j=0;j<8;j++){
      const x=sin(o.angle+j*2.4-yaw);
      ctx.moveTo(w*x*.3,0);ctx.lineTo(w*x,-size*(o.kind==='rush'?.86:.51)*(.72+.28*sin(j)));
    }
    ctx.stroke();
  }
  ctx.restore();
}
