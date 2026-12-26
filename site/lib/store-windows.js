// The floor behind the glass and the displays near it move by different
// amounts as the viewer goes by. Keep the two layers in a single atlas.
import * as T from '../vendor/three.module.min.js';
import {apron,shops} from './junction.js';
import {distance} from './region.js';

const bakery=0,tavern=1,garage=2,market=3,outfitter=4,office=5;
const goods={bakery,stories:tavern,motors:garage,badger:market,trade:outfitter,
  fuel:garage,dealer:garage,grocer:market,bar:tavern,arms:outfitter,
  attraction:outfitter,mall:market,strip:market,sheriff:office,hospital:office,bank:office,motel:office};
const cream='#ffe8a4',brass='#c98539',ink='#201c26',teal='#225454',red='#ac3523';
function displays(){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=1152;
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function oval(x,y,w,h,color,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fill();
  }
  function bottle(x,y,k,i){
    const col=[teal,'#8c4829','#534338',red,'#687343'][i%5];
    rect(x-4*k,y-47*k,8*k,26*k,col);rect(x-5*k,y-48*k,10*k,4*k,brass);
    oval(x,y-29*k,10*k,7*k,col);rect(x-10*k,y-29*k,20*k,29*k,col);
    rect(x-8*k,y-24*k,16*k,15*k,cream);rect(x-4*k,y-21*k,8*k,5*k,red);
    rect(x-7*k,y-29*k,2*k,23*k,'#fff5ca80');
  }
  for(let id=0;id<6;id++){
    c.save();c.translate(id%3*512,Math.floor(id/3)*288);
    c.beginPath();c.rect(0,0,512,288);c.clip();
    const wall=c.createLinearGradient(0,0,0,288);
    wall.addColorStop(0,ink);wall.addColorStop(.42,id===office?'#92a79e':'#b56938');wall.addColorStop(1,'#372433');
    rect(0,0,512,288,wall);
    for(let i=0;i<512;i+=22)rect(i,0,2,288,'#1f102439');
    for(const x of [10,334])for(const y of [102,158,214]){
      rect(x,y,168,9,ink);rect(x,y,168,2,brass);
      for(let i=0;i<6;i++){
        const px=x+15+i*27;
        if(id===tavern)bottle(px,y,.73+(i%3)*.13,i+y);
        else{
          const h=21+(i*13+y)%23;
          rect(px-11,y-h,22,h,[ink,teal,red,brass][(i+y)%4]);
          rect(px-8,y-h+5,16,6,cream);
        }
      }
    }
    rect(188,72,136,94,brass);rect(192,76,128,86,id===office?teal:ink);
    c.fillStyle=cream;c.textAlign='center';c.font='bold 26px Georgia, serif';
    c.fillText(['BREAD','ON TAP','SERVICE','FRESH','TRAILS','OFFICE'][id],256,119,117);
    for(const w of [78,56,87])rect(256-w/2,125+(w%5)*5,w,2,cream);
    for(const x of [130,382]){
      const light=c.createRadialGradient(x,62,3,x,62,98);
      light.addColorStop(0,'#ffca60ec');light.addColorStop(1,'#ffaa3400');
      rect(x-98,-36,196,196,light);
      rect(x-2,0,4,43,ink);oval(x,54,14,13,'#fffcd1');
      oval(x,47,27,12,teal);rect(x-30,51,60,5,brass);
    }
    c.restore();
    c.save();c.translate(id%3*512,576+Math.floor(id/3)*288);
    rect(0,214,512,74,'#512c24');rect(0,211,512,9,brass);rect(0,211,512,3,cream);
    for(let x=0;x<512;x+=34)rect(x,222,4,66,'#382128');
    if(id===bakery){
      for(const y of [159,211])for(let i=0;i<6;i++){
        const x=46+i*84;
        oval(x,y-16,39,18,'#bd5724');oval(x,y-21,37,15,'#f8ad49');
        for(let j=-1;j<=1;j++)oval(x+j*16,y-25,4,10,cream,.55);
        rect(x-42,y-4,84,5,brass);
      }
    }else if(id===garage){
      for(const x of [116,256,396]){
        for(const [r,col] of [[61,ink],[43,'#e6d2ae'],[38,'#363546'],[14,brass]])oval(x,151,r,r,col);
        for(let i=0;i<5;i++){
          const a=i*2*Math.PI/5;
          oval(x+26*Math.sin(a),151-26*Math.cos(a),5,17,'#bcc9ca',a);
        }
      }
    }else if(id===outfitter){
      for(const x of [95,380])for(let i=0;i<2;i++){
        c.save();c.translate(x+i*29,212);c.rotate(i?.16:-.19);
        oval(0,-136,12,19,red);rect(-12,-136,24,136,red);
        for(const y of [-112,-99,-32])rect(-12,y,24,6,cream);
        rect(-7,-81,14,39,ink);c.restore();
      }
      rect(206,160,100,51,teal);rect(206,168,100,7,brass);
      oval(256,145,19,27,cream);rect(228,162,56,9,ink);rect(238,121,36,9,ink);
    }else if(id===office){
      for(const x of [64,448]){
        for(let j=-2;j<=2;j++)oval(x+14*j,148+4*j*j,11,42,teal,j*.39);
        rect(x-23,177,46,35,red);rect(x-26,174,52,9,brass);
      }
      rect(214,151,84,47,ink);rect(245,198,22,14,ink);
    }else for(let i=0;i<10;i++){
      const x=38+i*48;
      if(id===tavern)bottle(x,211,1.15+(i%4)*.29,i);
      else {
        const h=48+((i*5)%4)*11;
        rect(x-21,211-h,42,h,[red,teal,brass][i%3]);rect(x-17,220-h,34,19,cream);
        oval(x,229-h,6,6,red);
      }
    }
    c.restore();
  }
  return canvas;
}

// The software renderer draws a straight-on view of the same two layers.
let sheet;
export function paintDisplay(c,lot,x,y,w,h,power){
  const id=goods[lot];
  if(id==null)return;
  sheet??=displays();
  const u=id%3*512,v=Math.floor(id/3)*288;
  c.drawImage(sheet,u+85,v+48,342,192,x,y,w,h);
  c.drawImage(sheet,u,v+576,512,288,x,y,w,h);
  if(!power){c.fillStyle='#0f243acf';c.fillRect(x,y,w,h);}
}

export function shopWindows(parent,light,textures,street){
  const map=new T.CanvasTexture(sheet??=displays());
  map.colorSpace=T.SRGBColorSpace;textures.push(map);
  const material=new T.ShaderMaterial({
    uniforms:{display:{value:map},climate:light.climate},
    vertexShader:`
      attribute vec2 shop;
      varying vec2 st;
      varying vec2 detail; varying vec3 eye;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        vec3 v=cameraPosition-p.xyz;
        eye=vec3(dot(v,normalize(instanceMatrix[0].xyz)),v.y,dot(v,instanceMatrix[2].xyz));
        detail=shop;st=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D display;
      uniform vec4 climate;
      varying vec2 st;
      varying vec2 detail; varying vec3 eye;
      vec4 layer(vec2 p,float row){
        vec2 tile=vec2(mod(detail.x,3.),3.-floor(detail.x/3.)-row);
        return texture2D(display,(tile+clamp(p,vec2(.015),vec2(.985)))/vec2(3.,4.));
      }
      void main(){
        vec3 v=normalize(eye);
        vec2 slope=v.xy/max(.32,v.z);
        vec4 back=layer(.5+.65*(st-.5)-slope*vec2(.21,.32),0.);
        vec4 front=layer(st-slope*vec2(.044,.078),2.);
        vec3 room=mix(back.rgb,front.rgb,front.a);
        float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
        float day=climate.x;
        room*=mix(vec3(.065,.1,.17)+day*.48,vec3(1.46,1.23,.94)-day*.36,detail.y);
        room*=.64+.36*smoothstep(0.,.11,edge);
        float shine=smoothstep(.91,1.,sin(13.*v.x+2.*st.y+3.*st.x));
        vec3 sky=vec3(.13,.26,.37)*(.09+day)*(.56+.44*st.y+.28*shine);
        gl_FragColor=vec4(room*(.45+.55*v.z)+sky*(.24+.68*pow(max(0.,1.-v.z),2.)),1.);
      }`
  });
  const geo=new T.PlaneGeometry(),capacity=2*(street.length+shops.length);
  const pane=new T.InstancedMesh(geo,material,capacity);
  const detail=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  geo.setAttribute('shop',detail);
  pane.frustumCulled=false;parent.add(pane);
  const m=new T.Object3D();
  function add(x,y,z,w,h,yaw,id,power){
    m.position.set(x,y,z);m.rotation.y=yaw;m.scale.set(w,h,1);m.updateMatrix();
    detail.setXY(pane.count,id,power?1:0);pane.setMatrixAt(pane.count++,m.matrix);
  }
  return s=>{
    pane.count=0;
    visibleDisplays(s,street,add);
    pane.visible=pane.count>0;
    if(pane.visible)pane.instanceMatrix.needsUpdate=detail.needsUpdate=true;
  };
}

export function visibleDisplays(s,street,add){
  for(const {block:p,side} of street){
    if(distance(s,p)>75)continue;
    const w=side?p.d:p.w;
    for(const k of [-1,1]){
      const u=k*w*.53;
      add(p.x+(side?p.w+.195:u),p.y+1.46,p.z+(side?-u:p.d+.195),
        w*.69,1.87,side*Math.PI/2,goods[p.lot]??office,p.lot!=='trade'||s.relay.city);
    }
  }
  if(apron(s.x,s.z)>=60)return;
  for(const o of shops){
    if(distance(s,o)>64)continue;
    const id=goods[o.id]??office;
    add(o.x-3.13,11.48,190.65,3.25,1.96,0,id,!s.junction.outage);
    // Match the destructible pane on the right; a broken window stays empty.
    const glass=s.scenery.find(p=>p.junction&&p.smash==='glass'&&p.x===o.x+3);
    if(glass&&!glass.broken)add(glass.x+.13,glass.y+1.49,glass.z-.95,3.26,1.94,0,id,!s.junction.outage);
  }
}
