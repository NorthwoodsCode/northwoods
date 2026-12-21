import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {sites,paths,roadDistance,highwayX,countyZ,slope,pavilion,rink} from './conover-layout.js';
import {inClearing,snowFloor,snowLine} from './snowmobile.js';

const vertex=`
  varying vec3 p;
  void main(){
    vec4 v=modelMatrix*vec4(position,1.);
    p=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;
  }`;

// Make a branched birch silhouette once per season. Leaf clusters follow
// twig tips so the same crown survives the change to bare winter bark.
function birch(kit,season,local){
  const random=seedStream(227);
  return kit.texture(384,640,c=>{
    function limb(x,y,a,l,n){
      const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
      c.lineCap='round';
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);
      c.strokeStyle='#382d2e';c.lineWidth=n*n*.19+1;c.stroke();
      if(n>3){
        c.lineWidth=n*n*.154;c.strokeStyle='#e9dfc8';c.stroke();
        for(let i=0;i<l/7;i++){
          const u=random();c.fillStyle='#473f3d';c.fillRect(x+(X-x)*u-4,y+(Y-y)*u,random()*6+1,2);
        }
      }
      if(n){
        const b=random()-.5;
        limb(X,Y,a*.82+.32*b,l*.875,n-1);
        for(const sign of [-1,1])limb(X,Y,a*.76+sign*(.34+random()*.6),l*.66,n-1);
      }else if(season){
        const palette=[[],['#98b744','#d0d968','#729633'],['#576623','#7a982d','#3a651f'],['#dd5521','#fca621','#ffcf46']][season];
        for(let j=0;j<5;j++){
          c.fillStyle=palette[Math.floor(random()*3)];c.beginPath();
          c.ellipse(X+random()*19-9,Y+random()*21-10,2+random()*2,4,random()*4,0,7);c.fill();
        }
      }
    }
    // Keep the entire crown inside the texture, including autumn leaves.
    if(local){c.translate(192,640);c.scale(.49,.93);c.translate(-192,-640);}
    limb(192,641,0,124,7);
  });
}

function woodland(kit,maps,s,local,water,low){
  const {scene,part}=kit,r=seedStream(583),trees=[];
  const leafy=birch(kit,s.season,local);
  // Camera-facing crowns retain density when looking along either highway.
  const mat=new T.ShaderMaterial({
    uniforms:{fir:{value:maps.fir},birch:{value:leafy},season:{value:s.season},light:{value:s.light},fog:{value:scene.fog.color.clone().convertLinearToSRGB()}},
    vertexShader:`
      varying vec2 st; varying vec3 p; varying float species;
      void main(){
        st=uv;species=instanceColor.r;
        p=instanceMatrix[3].xyz;
        vec3 right=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
        p+=right*position.x*instanceMatrix[0].x;
        p.y+=position.y*instanceMatrix[1].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st; varying vec3 p; varying float species;
      uniform sampler2D fir,birch;
      uniform float light,season;uniform vec3 fog;
      void main(){
        vec4 a=species>.5?texture2D(birch,st):texture2D(fir,st);
        if(a.a<.38)discard;
        vec3 c=a.rgb;
        if(species<.5 && season>.5)c=vec3(.068,.148,.113)+vec3(.16,.39,.174)*a.g;
        c*=.47+.7*st.y;
        c*=light>1.5?vec3(.42,.53,.71):light>.5?vec3(.98,.75,.58):vec3(.98,1.,.92);
        float d=length(cameraPosition-p);
        gl_FragColor=vec4(mix(c,fog,1.-exp(-${local?'.000102':'.00018'}*d*d)),1.);
      }`
  });
  mat.addEventListener('dispose',()=>leafy.dispose());
  const board=new T.PlaneGeometry(.68,1).translate(0,.5,0);
  const count=local?(low?2400:3700):(low?530:890);
  for(let i=0;i<count;i++){
    const x=r()*(local?302:166)-(local?65:83),z=r()*(local?244:145)-(local?170:79);
    if(s.ride){
      if(inClearing(x,z))continue;
    }else if(local){
      if(roadDistance(x,z)<14)continue;
      if(x>0&&x<24&&z>0&&z<23)continue;
      if(x>-36&&x<0&&Math.abs(z)<19||x>0&&x<68&&z>-62&&z<1)continue;
      if(x<51&&x>0&&Math.abs(z-sites.grade.z)<9)continue;
      if(x>60&&x<205&&z<-80&&z>-133)continue;
      if(x>119&&x<205&&z<-49&&z>=-80)continue;
      if(x>68&&x<127&&z>-101&&z<-41)continue;
    }else if(Math.abs(x)<19&&z>-14&&z<24||water&&z<4&&z>-42)continue;
    const h=6+r()*16,y=s.ride?snowFloor(x,z):local?slope(x,z):0;
    part(x,y-.23,z,h*(.8+r()*.5),h,1,r()<.25?0xffffff:0,0,board,mat);
    trees.push([x,z,h]);
  }
  if(local&&!s.ride){
    // Leave the downhill view open and frame the cleared run on both sides.
    for(const side of [-1,1])for(let i=0;i<42;i++){
      const x=sites.hill.x+side*(10+r()*14),z=-70+r()*29,h=3+r()*12;
      part(x,slope(x,z)-.34,z,h,h,1,i%5?0:0xffffff,0,board,mat);
      trees.push([x,z,h]);
    }
    for(const [x,z,h] of [[73,-95,12],[65,-106,13],[121,-103,11],[121,-87,13],[92,-104,8],[116,-106,9]]){
      part(x,-.12,z,h,h,1,0,0,board,mat);trees.push([x,z,h]);
    }
  }
  return trees;
}

function land(kit,maps,s,trees,local,water,clock){
  const {scene,texture}=kit;
  // Bake contact shadows, driveways and trail surfaces in map space.
  const sheet=texture(1536,1280,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,1536,1280);
    c.scale(5,5);c.translate(72,173);
    const soft=c.createRadialGradient(0,0,0,0,0,1);
    soft.addColorStop(0,'#000');soft.addColorStop(1,'#0000');
    function shade(x,z,w,d,a,alpha){
      c.save();c.translate(x,z);c.rotate(a);c.scale(w,d);c.fillStyle=soft;
      c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore();
    }
    function pad(x,z,w,d){c.fillStyle='#ff0000';c.fillRect(x,z,w,d);}
    if(s.ride){
      const print=(side,width,color)=>{
        c.beginPath();for(const p of snowLine(side))c.lineTo(p.x,p.z);
        c.closePath();c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();
      };
      print(0,15,'#a4b8c9');print(0,12.8,'#f0f5ff');
      for(const side of [-3.25,0,3.25]){
        for(const ski of [-.62,.62])print(side+ski,.24,'#bfcfe7');
        c.setLineDash([.17,.25]);print(side,.69,'#c5dcf4');c.setLineDash([]);
      }
    }else if(local){
      const {mart,hardware,center,hall,grade}=sites;
      const m=mart.object,b=hardware.object,h=hall.object,a=center.object;
      pad(m.x-2,m.z-11,-9-m.x,23);pad(10,b.z-18,b.x-9,39);
      pad(a.x-21,a.z-15,43,18);pad(h.x-17,h.z-19,35,20);
      function trace(points,width,paint){
        c.beginPath();for(const p of points)c.lineTo(p.x,p.z);
        c.strokeStyle=paint;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
      }
      for(const dz of [-9,10])trace([{x:-2,z:dz*1.32},{x:-10,z:dz}],5,'#ff0000');
      for(const dz of [-15,18])trace([{x:3,z:b.z+dz},{x:13,z:b.z+dz}],6,'#ff0000');
      for(const x of [a.x-9,h.x+8])trace([{x,z:countyZ(x)},{x,z:countyZ(x)+15}],8,'#ff0000');
      for(const path of paths)trace(path,2.9,'#ff8888');
      trace([grade,grade.object,{x:49,z:grade.z}],5,'#ff8888');
      trace([{x:90,z:-131},{x:90,z:-110},{x:85,z:-102},{x:81,z:-91}],5,'#ff7777');
      // Continuous aprons across the driveways and a small parking row.
      pad(h.x-16,h.z-22,33,6);
      pad(a.x-15,a.z-20,30,6);
      pad(b.x-21,b.z-16,5,33);
      for(let i=0;i<4;i++){
        shade(b.x-7,b.z+(i<2?-1:1)*(9+i%2*4),4.4,3,0,.82);
        shade(a.x-11+i*3.3,a.z-2,2,.53,0,.88);
      }
      shade(m.x,0,11,15,0,.88);shade(b.x,b.z,11,24,0,.88);
      shade(m.x+7,4,8,7,0,.64);shade(a.x,a.z+9,27,22,0,.81);
      shade(h.x,h.z,21,11,0,.9);shade(h.x+5,h.z-6,4,10,0,.82);
      shade(pavilion.x,pavilion.z,12,10,0,.77);
      shade(rink.x,rink.z,12,15,0,.44);
      c.save();
      c.fillStyle='#0006';c.shadowColor='#0007';c.shadowBlur=5;
      for(const [x,z,w,d] of [[m.x+4,0,7.3,8.6],[b.x-3,b.z+9,9,11],[b.x-3,b.z-9,9,11],
        [pavilion.x-1,pavilion.z+2,11,14],[rink.x-16,rink.z+1,7,9],[h.x-3,h.z+2,27,7],
        [h.x+2,h.z-5,5,10],[a.x-3,a.z+2,24,7]]){
        c.fillRect(x-w/2,z-d/2,w,d);
      }
      for(const side of [-1,1])for(const dz of [-9,9]){
        const x=rink.x+side*9,z=rink.z+dz;
        trace([{x,z},{x:x-6,z:z+4.6}],.2,'#0007');
      }
      c.restore();
      // Painted cracks and apron seams share the map transform with the
      // driveways. Irregular branches keep the asphalt from looking tiled.
      const r=seedStream(451);
      for(const [x,z,w,d] of [[h.x,h.z-9,33,16],[a.x,a.z-6,25,10],[b.x-10,b.z,16,32],[m.x+7,0,11,20]]){
        for(let n=0;n<19;n++){
          const u=x+(r()-.5)*w,v=z+(r()-.5)*d;
          trace(Array.from({length:9},(_,j)=>({x:u+j*.29,z:v+r()*.55+j*.31})),.08,'#8e0000');
        }
      }
    }else{
      c.fillStyle='#ff8888';c.fillRect(-3,0,6,50);
      shade(0,-1,13,8,0,.78);
    }
    for(const [x,z,h] of trees){
      shade(x,z,h*.36,h*.35,0,.92);shade(x-h*.28,z+h*.32,h*.18,h*.65,.74,.49);
    }
  });
  sheet.flipY=false;
  const ground=new T.PlaneGeometry(312,260,local?175:8,local?156:86).rotateX(-Math.PI/2).translate(80,0,-45);
  const v=ground.attributes.position;
  const edges=new T.Float32BufferAttribute(new Float32Array(v.count*3),3);
  ground.setAttribute('roadEdges',edges);
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i);
    edges.setXYZ(i,x-highwayX(z),z-countyZ(x),z-countyZ(x,false));
    const road=roadDistance(x,z);
    const verge=local&&road>4&&road<7&&Math.abs(z)>15&&(x<0||z<-55&&z>-114&&x<61)&&Math.abs(z-sites.grade.z)>6;
    let h=s.ride?snowFloor(x,z):local?slope(x,z):0;
    if(verge&&!s.ride)h+=.39*Math.sin((road-4)*1.047)*(s.season?-.17:1);
    if(water&&z<3)h=-Math.min(.7,(3-z)*.41);
    v.setY(i,h);
  }
  const surface=new T.ShaderMaterial({uniforms:{
    gravel:{value:maps.granite},grain:{value:maps.graniteNormal},sheet:{value:sheet},
    season:{value:s.season},light:{value:s.light},local:{value:local&&!s.ride},fog:{value:scene.fog.color.clone().convertLinearToSRGB()}},
    vertexShader:`
      attribute vec3 roadEdges;
      varying vec3 edges,p;
      void main(){
        edges=roadEdges;
        vec4 v=modelMatrix*vec4(position,1.);
        p=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;
      }`,fragmentShader:`
    varying vec3 p,edges;
    uniform sampler2D gravel,grain,sheet;
    uniform float season,light;uniform bool local;uniform vec3 fog;
    void main(){
      vec2 q=p.xz;
      float broad=texture2D(gravel,q*.082).r-.54;
      float dust=texture2D(grain,q*1.4).r-.5;
      float noise=broad*.65+dust*.41;
      vec2 ink=texture2D(sheet,(q+vec2(72.,173.))/vec2(307.2,256.)).rg;
      vec3 field=vec3(.79,.85,.94);
      if(season==1.)field=mix(vec3(.43,.48,.27),vec3(.81,.85,.88),smoothstep(.12,.22,noise));
      if(season==2.)field=vec3(.34,.48,.202);
      if(season==3.)field=vec3(.61,.387,.164)+dust*vec3(.54,.16,.01);
      vec3 path=season==0.?vec3(.651,.711,.78):vec3(.666,.54,.398);
      float surface=1.-ink.g/max(.001,ink.r);
      field=mix(field,path,smoothstep(.04,.58,surface+noise*.45));
      field=mix(field,vec3(.379,.403,.435),smoothstep(.8,.984,surface+noise*.23));
      if(local)field+=texture2D(grain,q*.24).g*.062-.031;
      float us=abs(edges.x);
      float k=abs(edges.x>0.?edges.y:edges.z);
      float d=local?min(us,k):100.;
      float shoulder=smoothstep(3.95,4.32,d)*(1.-smoothstep(4.6,5.7,d+noise));
      field=mix(field,season==0.?vec3(.58,.61,.65):vec3(.56,.49,.406),shoulder*.86);
      vec3 tar=vec3(.222,.236,.26)-.049*exp(-7.*pow(abs(abs(d-1.87)-.79),2.));
      tar+=vec3(.03,.025,.02)*texture2D(grain,q*.29).r;
      float aa=max(.014,fwidth(d)*.65);
      float junction=local&&us<6.&&k<5.6?1.:0.;
      tar=mix(tar,vec3(1.,.74,.22),(1.-smoothstep(.05,.06+aa,abs((junction>.5?us:d)-.122))));
      tar=mix(tar,vec3(.88),(1.-junction)*(1.-smoothstep(.05,.065+aa,abs(d-3.54))));
      vec3 c=mix(tar,field,smoothstep(3.9,4.36,d+noise*.45))+noise*.48;
      if(local){
        float snow=season==0.?1.:0.;
        float slush=smoothstep(2.25,4.3,d+noise);
        if(d>4.)c*=.9+.1*smoothstep(4.,5.8,d);
        else c=mix(c,vec3(.66,.684,.73),snow*slush*.61);
        float rut=abs(abs(d-1.87)-.79);
        c*=1.-.17*(1.-smoothstep(.075,.22,rut))*snow*(1.-junction);
        // Long narrow packed tracks cut down the snow at the crest.
        float run=abs(q.x-${rink.x}.+sin(q.y*.23)*.42);
        float track=abs(mod(run,2.25)-1.12);
        float slopeMask=smoothstep(-79.,-74.,q.y)*(1.-smoothstep(-57.,-52.,q.y))*(1.-smoothstep(5.,7.,run));
        c*=1.-snow*.14*slopeMask*(1.-smoothstep(.04,.18,abs(track-.28)));
      }
      c*=.4+.6*ink.r;
      c*=light>1.5?vec3(.42,.52,.71):light>.5?vec3(.99,.78,.68):vec3(1.);
      gl_FragColor=vec4(mix(c,fog,1.-exp(-${local?'.000102':'.00018'}*dot(p-cameraPosition,p-cameraPosition))),1.);
    }`});
  surface.addEventListener('dispose',()=>sheet.dispose());
  scene.add(new T.Mesh(ground,surface));
  if(!water)return;
  const lake=new T.ShaderMaterial({uniforms:{clock,lake:{value:maps.granite},ice:{value:!s.season},light:{value:s.light}},vertexShader:vertex,
    fragmentShader:`
      varying vec3 p;uniform sampler2D lake;uniform bool ice;uniform float clock,light;
      void main(){
        float a=texture2D(lake,p.xz*.053).r;
        float b=texture2D(lake,p.xz*vec2(.117,.63)+clock*.055).r;
        float waves=texture2D(lake,p.xz*vec2(.34,2.23)-clock*.105).g;
        float ripples=(waves-.47)*.67+(b-.46)*.94;
        float deep=smoothstep(3.,36.,-p.z+11.*ripples+7.*a);
        vec3 c=ice?vec3(.48,.637,.73)+a*.25:mix(vec3(.07,.31,.34),vec3(.55,.727,.81),.32+deep*.57+ripples);
        if(!ice){
          c+=smoothstep(.136,.46,ripples)*vec3(.74,.63,.55);
          c*=.96-.42*smoothstep(21.,40.,-p.z+ripples*18.);
          c+=.082*sin(14.*length(p.xz)+waves*3.-clock*2.)*exp(-length(p.xz)*.32);
        }
        c*=light>1.5?vec3(.4,.52,.73):light>.5?vec3(1.,.77,.68):vec3(1.);
        gl_FragColor=vec4(c,1.);
      }`});
  const plane=new T.Mesh(new T.PlaneGeometry(166,44).rotateX(-Math.PI/2),lake);
  plane.position.set(0,-.155,-19.48);scene.add(plane);
  const rnd=seedStream(821);
  for(let j=0;j<132;j++){
    const x=(j%2?1:-1)*(3.3+rnd()*23),z=2.46-1.3*rnd()+.62*Math.sin(x);
    kit.part(x,-.18,z,.41+rnd()*.79,.29+rnd()*.81,.593,0x7c7169,rnd()*.43,kit.ball);
    if(j%3)continue;
    for(let i=0;i<7;i++){
      const h=.39+rnd()*.89,u=x+i*.123;
      kit.part(u,h*.5-.21,z,.036,h,.036,s.season===2?0x7a953e:0xb99a62,.135*rnd());
      kit.part(u-.045,h-.22,z,.067,.28,.063,0x6a4529,0,kit.ball);
    }
  }
  for(let i=0;i<10;i++){
    kit.part(8,.099,-i*1.08+2.012,2.37,.176,1.048,0xa47140);
    if(i%3===0)for(const sign of [-1,1])kit.part(8+1.14*sign,.121,2-i*1.08,.17,1.29,.17,0x684328);
  }
}

export function landscape(kit,maps,s,local,low){
  const {scene}=kit,night=s.light===2,late=s.light===1;
  const clock={value:0},water=['phelps','minocqua','boulder-junction'].includes(s.place.id);
  scene.fog=new T.FogExp2(night?0x617aa6:late?0xf1b296:0xbad5df,local?.0104:.0134);
  scene.children.find(o=>o.isHemisphereLight).intensity=night?1:1.85;
  const sun=scene.children.find(o=>o.isDirectionalLight);
  sun.position.set(8,late?3:10,-6);sun.intensity=night?.91:2.4;
  sun.color.setHex(late?0xffa568:night?0xb6caff:0xffedcc);
  const sky=new T.Mesh(new T.SphereGeometry(134,36,16),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{light:{value:s.light},clock,cloud:{value:maps.granite},horizon:{value:maps.horizon}},
    vertexShader:vertex,fragmentShader:`
      varying vec3 p;uniform float light,clock;uniform sampler2D cloud,horizon;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float h=max(0.,d.y);
        vec3 zenith=light>1.5?vec3(.02,.045,.13):light>.5?vec3(.213,.247,.46):vec3(.097,.39,.68);
        vec3 low=light>1.5?vec3(.35,.46,.69):light>.5?vec3(1.,.596,.38):vec3(.822,.902,.939);
        vec3 color=mix(zenith,low,exp(-3.7*h));
        vec2 uv=d.xz/(h+.08)*.19+clock*.003;
        float c=texture2D(cloud,uv).r*.69+texture2D(cloud,uv*3.).g*.31;
        color=mix(color,light>1.5?zenith:vec3(1.,.94,.88),smoothstep(.41,.73,c)*smoothstep(0.,.23,h)*.79);
        float r=distance(d,normalize(vec3(-.76,light==1.?.14:.39,-.32)));
        if(light>1.5){
          color+=texture2D(horizon,vec2(d.z,.55+h*.86)).rgb*smoothstep(0.,.17,h)*(1.-smoothstep(.39,.53,h));
        }
        color+=vec3(1.,.84,.53)*(.6*exp(-r*7.)+1.-smoothstep(.028,.031,r));
        gl_FragColor=vec4(color,1.);
      }`
  }));
  sky.renderOrder=4;scene.add(sky);
  const trees=woodland(kit,maps,s,local,water,low);
  land(kit,maps,s,trees,local,water,clock);
  const random=seedStream(64),flakes=new T.BufferGeometry();
  const dots=Array.from({length:low?320:880},()=>[(random()-.5)*32,random()*17,(random()-.5)*32]);
  const position=new T.Float32BufferAttribute(dots.flat(),3);flakes.setAttribute('position',position);
  const weather=new T.Points(flakes,new T.PointsMaterial({color:s.season===3?0xffa930:0xfff9ed,size:s.season===3?.068:.032,transparent:true,opacity:.66}));
  weather.visible=s.season===0||s.season===3;scene.add(weather);
  return (p,camera)=>{
    clock.value=p.time;sky.position.copy(camera.position);
    if(!weather.visible)return;
    weather.position.set(p.x,p.floor(p.x,p.z),p.z);
    for(let i=0;i<dots.length;i++){
      const [x,y,z]=dots[i];
      position.setXYZ(i,x+.5*Math.sin(p.time+i),(y+17-(p.time*1.25)%17)%17,z);
    }
    position.needsUpdate=true;
  };
}
