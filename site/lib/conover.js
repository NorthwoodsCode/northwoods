import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {skyDome,forest} from './winter-landscape.js';
import {fireStation} from './winter-rescue.js';

// Original models in local metres. Each facade faces +Z. These are separate
// viewpoints, not a continuous road or a route to walk along the highway.
// Reference photos and the county aerial are listed in docs/tourism/conover.md.
const trim=0xd8d8cf,ink=0x20283a,cedar=0x845034,snow=0xe8f2ff;

export function lettering({scene,texture},x,y,z,w,h,lines,bg,fg){
  const canvas=texture(1024,Math.max(72,Math.round(1024*h/w)),c=>{
    const height=c.canvas.height;
    if(bg){c.fillStyle=bg;c.fillRect(0,0,1024,height);}
    c.textAlign='center';c.textBaseline='middle';
    const size=height/lines.length;
    c.font='bold '+Math.round(size*.83)+'px sans-serif';
    c.fillStyle=fg;
    lines.forEach((line,j)=>c.fillText(line,512,(j+.54)*size,975));
  });
  canvas.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:canvas,transparent:!bg}));
  panel.position.set(x,y,z);scene.add(panel);
}

export function gable({part},x,y,z,w,rise,d,s,paint){
  const a=Math.atan2(rise,w/2),length=Math.hypot(w/2,rise);
  const shape=new T.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,rise);shape.closePath();
  const end=new T.ShapeGeometry(shape);
  part(x,y,z,1,1,1,paint,0,end);
  for(const side of [-1,1]){
    const u=x+side*w*.25;
    part(u,y+rise*.5,z-d*.5,length+.54*s,.2*s,d,0x263940,-a*side);
    part(u,y+rise*.5+.136*s,z-d*.5,length+.6*s,.145*s,d+.04*s,snow,-a*side);
  }
}
function wallLight({part,lamp,halo},x,y,z,r=1){
  part(x,y+.05*r,z,.44*r,.19*r,.33*r,ink);
  part(x,y-.05*r,z,.37*r,.075*r,.3*r,0xffe4ad,0,undefined,lamp);
  halo(x,y-.15*r,z+.18*r,2.1*r,0xff9d46).material.opacity=.52;
}

// Red vertical siding, five apparatus bays, a light roof with green trim
// and the small personnel entrance at the far right.
export function fireHall(kit,x,y,z,s=1){
  const {part,box,lamp}=kit,red=0xb32423;
  const block=(u,v,t,w,h,d,col,geo,mat)=>part(x+u*s,y+v*s,z+t*s,w*s,h*s,d*s,col,0,geo,mat);
  block(0,2.14,-9.1,26,6.4,18,red);
  for(let j=-53;j<=53;j++)block(j*.242,2.63,-.081,.036,5.34,.1,0x82151a);
  for(const side of [-1,1]){
    for(let j=0;j<74;j++)block(13*side,2.63,-.21-j*.242,.066,5.331,.047,0x82151a);
    block(13.1*side,5.235,-9,.18,.134,18.44,0x15483f);
    for(const t of [-3.61,-10.12,-16.37]){
      block(13.116*side,4.266,t,.318,.19,.482,ink);
      block(13.14*side,4.17,t,.331,.051,.428,0xffe7b3,box,lamp);
      kit.halo(x+13.35*s*side,y+4.087*s,z+t*s,2.71*s,0xff9f43).material.opacity=.55;
    }
  }
  gable(kit,x,y+5.32*s,z+.18*s,26*s,1.32*s,18.8*s,s,red);
  for(const side of [-1,1])part(x+6.5*s*side,y+5.99*s,z+.383*s,13.21*s,.15*s,.146*s,0x145944,-side*.101);
  // The town plan shows the closed doors. Each has two small windows
  // flanking a white placard, with yellow bollards guarding the jambs.
  const post=new T.CylinderGeometry(.5,.5,1,10);
  for(let j=0;j<5;j++){
    const u=-10.16+j*4.64;
    block(u,1.86,.018,4.29,4.83,.195,0x44181e);
    block(u,1.87,.092,4.04,4.66,.109,0x6d5447);
    for(let k=1;k<32;k++)block(u,k*.13,.152,4.031,k%5?.016:.038,.022,0x4a352c);
    block(u,1.78,.181,.34,.489,.04,trim);
    for(const dy of [-.15,-.06,.066,.135])block(u,1.78+dy,.206,.22,.038,.016,dy>0?red:ink);
    for(const side of [-1,1]){
      const pane=u+side*1.26;
      block(pane,1.78,.172,.79,.384,.073,0x170f10,box);
      block(pane,1.78,.216,.66,.286,.044,j===1?0xffbe69:0x35445b,box,lamp);
      block(pane,1.716,.249,.504,.036,.014,0x8098af);
      block(u+side*2.086,.49,.38,.18,1.68,.18,0xffcc42,post);
      block(u+side*2.086,1.326,.38,.18,.09,.18,0xffdd7c,kit.ball);
    }
    if(j%2===0)wallLight(kit,x+u*s,y+4.579*s,z+.209*s,s);
  }
  block(11.329,1.149,.02,1.3,2.57,.179,ink);
  block(11.329,1.151,.135,1.174,2.45,.061,trim);
  block(10.89,1.043,.187,.095,.192,.074,ink,box);
  lettering(kit,x,y+5.69*s,z+.266*s,4.04*s,1.018*s,['CONOVER','FIRE DEPT.'],'#f2eedc','#6d1c1e');
}

function cabinWall({part},x,z,w,h,d){
  part(x,h*.5,z-d*.5,w,h,d,cedar);
  const random=seedStream(752);
  for(let j=0;j<h/.2;j++){
    part(x,.093+j*.2,z,w,.183,.115,random()<.5?0x945c38:0x835137);
  }
}

export function windowPane({part,halo,texture,scene},x,y,z,w,h,lit=true){
  part(x,y,z,w+.216,h+.214,.109,0x36251f);
  const map=texture(256,128,c=>{
    const g=c.createLinearGradient(0,0,0,128);
    g.addColorStop(0,lit?'#ffedb9':'#7db8d2');
    g.addColorStop(.39,lit?'#e39145':'#334466');
    g.addColorStop(1,lit?'#63342a':'#171e2a');
    c.fillStyle=g;c.fillRect(0,0,256,128);
    const random=seedStream(1232);
    c.fillStyle='#1a1a2288';
    for(let j=0;j<34;j++)c.fillRect(random()*256,75+random()*37,3+random()*19,59);
    c.fillStyle='#ffffff25';
    c.beginPath();c.moveTo(0,0);c.lineTo(103,0);c.lineTo(210,128);c.lineTo(95,128);c.fill();
    c.fillStyle='#fff5cd';c.fillRect(29,12,69,3);
  });
  const pane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  pane.position.set(x,y,z+.069);scene.add(pane);
  if(w>1.6)part(x,y,z+.082,.055,h,.033,ink);
  part(x,y-h*.5-.035,z+.08,w+.22,.062,.2,snow);
  if(lit)halo(x,y,z+.158,w*1.53,0xff982f).material.opacity=.176;
}

export function energyMart(kit){
  const {scene,part,box,lamp,halo}=kit;
  cabinWall(kit,0,0,17.1,3.19,8.6);
  const random=seedStream(524);
  for(let j=0;j<4;j++)for(let i=0;i<38;i++){
    const u=-8.45+.453*i+(j%2)*.18;
    if(Math.abs(u-1.41)<.74||Math.abs(u+3.02)<.77)continue;
    part(u,.112+j*.192,.065,.445,.185,.137,[0x938575,0xb0a197,0x67645c,0xa09985][Math.floor(random()*4)],0,box);
  }
  for(const side of [-1,1]){
    part(0,3.876,-4.26+side*2.48,18.07,.214,5.43,0x4c3028,0,box,undefined,.3*side);
    part(0,4.027,-4.26+side*2.48,18.11,.134,5.41,snow,0,box,undefined,.3*side);
  }
  part(-5.1,4.56,-2.88,.26,1.22,.26,0x838795);
  for(const x of [-3.02,1.41]){
    part(x,1.201,.119,1.181,2.402,.168,trim);
    windowPane(kit,x,1.422,.242,.874,1.703,x>0);
    part(x+.338,1.127,.37,.042,.59,.078,trim);
    wallLight(kit,x,2.756,.25);
  }
  windowPane(kit,-.87,1.737,.142,2.228,1.419);
  lettering(kit,-.833,1.996,.268,.939,.31,['OPEN'],'#452331','#ff9760');
  for(let i=0;i<4;i++)part(-.94,.44+i*.11,.697,1.95,.076,.106,0x865739);
  for(const u of [-1.69,-.19])part(u,.288,.67,.087,.513,.12,ink);
  for(const [x,word] of [[-6.49,'ICE'],[-5.095,'ICE'],[4.85,'PROPANE'],[6.27,'PROPANE']]){
    part(x,.829,.755,1.39,1.68,1.151,trim,0,box);
    part(x,1.705,.778,1.435,.14,1.218,snow,0,box);
    lettering(kit,x,1.287,1.354,1.225,.325,[word],'#e4e7dc',x<0?'#943029':'#31485e');
    if(x>0)for(let k=-4;k<=4;k++)part(x+.129*k,.59,1.343,.028,.94,.05,0x506075);
  }
  // Plain white canopy on dark columns, two pumps and looped hoses.
  const cx=-4.16;
  part(cx,4.545,6.51,7.26,.783,5.31,0xe7e9f0);
  part(cx,4.984,6.51,7.349,.143,5.377,snow,0,box);
  for(const u of [cx-2.46,cx+2.46]){
    part(u,2.1,6.6,.255,4.2,.302,0x4a3831);
    part(u,4.121,7.84,.53,.089,.67,0xfff5ca,0,box,lamp);
    halo(u,4.01,7.84,2,0xffc578).material.opacity=.44;
  }
  part(cx,.071,6.54,6.068,.15,1.255,0x8c8482,0,box);
  for(const u of [cx-.667,cx+.667]){
    part(u,1.068,6.55,1.103,1.89,.634,0x272c34,0,box);
    part(u,.659,6.59,.977,.94,.662,0xcac6bd);
    part(u,1.63,6.887,.77,.466,.127,ink);
    part(u,1.663,6.965,.454,.191,.047,0xb1decb,0,box,lamp);
    for(let j=0;j<3;j++)part(u-.25+j*.25,1.23,6.954,.148,.092,.055,j===2?0xe4c447:0xb8332b);
    const dx=u<cx?-1:1;
    const hose=new T.CatmullRomCurve3([[.497,1.946],[.766,1.513],[.895,.432],[.755,.183],[.516,.59],[.543,1.17]].map(([x,y])=>new T.Vector3(u+dx*x,y,6.98)));
    scene.add(new T.Mesh(new T.TubeGeometry(hose,18,.033,6),new T.MeshLambertMaterial({color:0x171b24})));
  }
  // Suspended lettering and twin steel braces. The fuel board names the
  // grades without advertising prices from the reference photograph.
  const x=5.834,z=7.61,iron=0x423330;
  part(x,2.511,z,.104,5.04,.116,iron);
  part(x+.447,4.96,z,4.15,.089,.117,iron);
  part(x-.764,3.51,z,.059,3.24,.062,iron,.496);
  part(x+.917,2.768,z,.057,2.316,.061,iron,-.89);
  for(const dx of [.553,2.078])part(x+dx,4.843,z,.038,.208,.041,ink);
  const u=x+1.313;
  part(u,4.058,z,1.91,1.47,.094,ink);
  lettering(kit,u,4.55,z+.055,1.853,.397,['ENERGY MART'],'#fff9ed','#ac2014');
  lettering(kit,u,3.866,z+.055,1.853,.975,['– GAS –','OIL • GROCERIES','BEER • LIQUOR'],'#fff9ed','#131922');
  part(x,1.419,z,.992,1.514,.117,iron);
  lettering(kit,x,1.419,z+.072,.919,1.456,['UNLEADED','–  –  –','REGULAR','–  –  –','PREMIUM','–  –  –'],'#f2f1e4','#212735');
}

export function homeCenter(kit){
  const {part,box,ball}=kit,blue=0x0765a0;
  cabinWall(kit,0,-.287,7.52,4.43,8.65);
  part(0,3.332,.443,7.76,1.998,2.09,blue);
  part(0,4.368,.45,7.966,.17,2.126,snow,0,box);
  lettering(kit,0,3.371,1.526,6.07,1.572,['JENSEN-AKINS','H O M E   C E N T E R'],'','#fffce9');
  for(const side of [-1,1]){
    const u=side*9.401;
    cabinWall(kit,u,0,11.217,4.273,side===1?32:17);
    gable(kit,u,4.21,1.436,11.29,1.452,side===1?34:19,1,trim);
    part(u,3.919,.618,11.22,.798,1.64,trim);
    lettering(kit,u,3.925,1.462,10.516,.622,[side<0?'HARDWARE     LUMBER     RENTAL CENTER':'APPLIANCES     GARDEN     PAINT'],'','#15171c');
    for(let i=0;i<4;i++)part(u-5.44+i*3.625,1.769,1.21,.156,3.573,.172,0x655344);
    windowPane(kit,u,1.732,.177,3.01,1.589);
    part(side*.532,1.187,-.106,1.051,2.355,.225,blue);
    windowPane(kit,side*.532,1.267,.045,.818,1.756);
    wallLight(kit,side*2.434,2.244,.23);
    for(const dx of [5.139,8.306,12.67]){
      for(let j=0;j<5;j++)for(let i=-1;i<=1;i++){
        part(side*dx+i*.573+(j%2)*.106,.171+j*.169,2.031,.621,.19,.927,
          dx===5.139?0xdab340:0x8da296,0,box);
      }
      part(side*dx,.958,2.031,1.818,.126,.965,snow,0,box);
    }
    // Extruded aluminium dock sections and empty lift cradles line the yard.
    for(let i=0;i<3;i++){
      const x=side*(8.55+i*3.175),z=6.273+(i%2)*1.44;
      for(const y of [.387,.697,2.681]){
        part(x,y,z,2.924,.085,.074,0x9daab3);
        for(const sign of [-1,1])part(x+sign*1.419,y,z+.901,.073,.075,1.842,trim);
      }
      for(const sign of [-1,1]){
        part(x+sign*1.419,1.355,z,.09,2.716,.084,trim);
        part(x+sign*1.419,1.356,z+1.791,.092,2.712,.093,trim);
        part(x+sign*.797,1.568,z,2.105,.094,.062,trim,sign*.942);
      }
    }
  }
  part(11.33,2.035,6.41,.221,4.118,.239,ink);
  part(11.33,3.61,6.414,2.587,2.427,.182,ink);
  lettering(kit,11.33,4.157,6.533,2.464,1.147,['JENSEN-AKINS','HOME CENTER'],'#e2eef3','#164160');
  lettering(kit,11.33,3.018,6.533,2.464,.994,['HARDWARE','& APPLIANCE'],'#166790','#ffffff');
  // A small rental trailer, with its tongue pointing down the yard.
  for(const dz of [4.29,5.791]){
    part(3.85,.724,dz,3.193,.456,.072,ink);
    part(3.85,.961,dz,3.249,.064,.093,trim);
    const wheel=new T.CylinderGeometry(.5,.5,1,18);
    part(3.96,.379,dz,.756,.231,.756,0x111622,0,wheel,undefined,Math.PI/2);
    part(3.96,.379,dz+.129,.392,.064,.392,trim,0,wheel,undefined,Math.PI/2);
  }
  part(3.827,.5,5.041,3.172,.142,1.55,ink);
  part(6.128,.41,5.041,1.763,.117,.121,ink);
  part(7.051,.431,5.041,.216,.153,.167,trim,0,ball);
}

function roadside(kit,id){
  const {part,scene}=kit,rnd=seedStream(911);
  const drift=new T.SphereGeometry(.5,18,11);
  const p=drift.attributes.position;
  for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j),t=p.getZ(j);
    p.setY(j,v*(1+.154*Math.cos(13*u+t*7)+.091*Math.sin(t*22)));
  }
  drift.computeVertexNormals();
  const station=id==='hall',z=id==='mart'?15.69:18.67;
  for(const side of [-1,1]){
    // Ploughed edges are broken at the two driveway openings.
    for(let j=0;j<64;j++){
      const u=rnd()*31;
      if(!station&&u>6&&u<12)continue;
      const x=side*(station?16+rnd():u);
      const t=station?u-13:z-5.38-rnd()*.826;
      part(x,-.096,t,2.08+rnd()*3.1,.51+rnd()*.81,1.68+rnd(),0xd3dfef,.08*Math.cos(x*4),drift);
    }
  }
  if(station)return;
  const pole=new T.CylinderGeometry(.41,.5,1,9);
  for(const x of [-15.15,14.2]){
    part(x,5,z-4.426,.291,10.526,.291,0x685141,0,pole);
    part(x,9.27,z-4.426,.171,.22,2.252,0x84634b);
    for(const dz of [-.87,0,.87])part(x,9.55,z-4.426+dz,.16,.372,.16,ink,0,pole);
  }
  for(const dz of [-.87,0,.87]){
    const cable=new T.CatmullRomCurve3([-15.15,-.475,14.2].map((x,j)=>new T.Vector3(x,j===1?8.63:9.664,z-4.426+dz)));
    scene.add(new T.Mesh(new T.TubeGeometry(cable,16,.019,4),new T.MeshBasicMaterial({color:ink})));
  }
}

function pavement({scene},maps,id){
  const surface=new T.ShaderMaterial({
    uniforms:{gravel:{value:maps.granite},grain:{value:maps.graniteNormal},
      highway:{value:id==='hall'?99:id==='mart'?15.69:18.67},mart:{value:id==='mart'}},
    vertexShader:`
      varying vec2 q;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        q=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform sampler2D gravel,grain;
      uniform float highway;
      uniform bool mart;
      void main(){
        float d=abs(q.y-highway);
        float broad=texture2D(gravel,q*.086).r-.52;
        float powder=texture2D(gravel,q*vec2(.7,.32)).g-.4;
        float fine=texture2D(grain,q*1.41).r-.5;
        float x=abs(q.x);
        float snow= smoothstep(.66,1.,x/(mart?11.:17.)+broad*.36+fine*.17);
        snow=max(snow,smoothstep(4.52,5.42,d+broad*1.13+fine*.13)
          *(1.-smoothstep(4.91,6.48,d))*(1.-smoothstep(1.95,3.25,abs(x-9.))));
        snow=max(snow,smoothstep(3.91,5.1,q.y-highway+broad));
        float asphalt=1.-smoothstep(3.82,4.41,d+fine*.39);
        float tracks=exp(-6.*pow(abs(abs(d-1.712)-.79),2.));
        vec3 color=mix(vec3(.337,.374,.459),vec3(.135,.166,.225)-tracks*.045,asphalt);
        color=mix(color,vec3(.69,.77,.943),snow*(1.-asphalt));
        float aa=max(.016,fwidth(d)*.62);
        color=mix(color,vec3(.95,.686,.272),1.-smoothstep(.045,.052+aa,abs(d-.134)));
        color=mix(color,vec3(.794,.829,.87),1.-smoothstep(.055,.065+aa,abs(d-3.49)));
        color+=fine*.298+broad*.44+powder*.179;
        color+=vec3(.42,.47,.51)*smoothstep(.018,.16,broad*.54+powder*.56+fine*.16+snow*.07)*(1.-asphalt);
        float ridge=abs(d-5.38);
        color*=1.-.36*exp(-ridge*ridge*.51)*smoothstep(2.8,3.5,abs(x-9.));
        color*=.64+.36*smoothstep(-.28,1.54,q.y);
        color+=vec3(.39,.185,.068)*exp(-abs(q.x)*.74-abs(q.y-1.)*.35);
        if(mart){
          float pool=length((q-vec2(-4.16,6.51))*vec2(.217,.35));
          color+=vec3(.41,.318,.213)*exp(-pool*pool);
          color*=.54+.46*smoothstep(.001,.92,length((q-vec2(-4.16,6.54))*vec2(.23,1.)));
        }
        if(highway>90.){
          vec2 b=q-vec2(-5.52,7.);
          float tires=abs(abs(b.x)-1.21);
          color*=1.-.22*(1.-smoothstep(.08,.23,tires+broad*.06))*smoothstep(-5.,1.,b.y);
          color*=.316+.684*smoothstep(.31,1.41,length(b*vec2(.47,.204)));
          color+=vec3(.54,.246,.063)*exp(-tires*tires*.83-abs(b.y-3.69)*.54);
        }
        gl_FragColor=vec4(mix(color,vec3(.5,.61,.73),smoothstep(26.,66.,length(q))),1.);
      }`
  });
  const plane=new T.Mesh(new T.PlaneGeometry(172,171),surface);
  plane.rotation.x=-Math.PI/2;scene.add(plane);
}

// Fit the full frontage in portrait as well as landscape. Changing stops
// changes viewpoint immediately, and the camera only moves with input.
export function streetCamera(camera,{stop,angle,zoom}){
  const span=stop.width*1.31,distance=stop.width*1.08;
  const fov=2*Math.atan(Math.max(span/camera.aspect,stop.height*2.83)/(2*distance*zoom));
  camera.fov=T.MathUtils.radToDeg(fov);camera.near=.1;camera.far=148;
  camera.position.set(distance*Math.sin(angle),3.36,distance*Math.cos(angle)+1.7);
  camera.lookAt(0,stop.height*.471,1.7);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

export function conoverScene(kit,stop,maps,low){
  const {scene,part,build,halo,shadow}=kit,id=stop.id;
  const rnd=seedStream(8523);
  scene.fog.density=.008;
  const light=new T.DirectionalLight(0xffdfbb,1.74);
  light.position.set(5,6,4);scene.add(light);
  const uniforms={fir:{value:maps.fir},horizon:{value:maps.horizon},stone:{value:maps.granite},time:{value:0}};
  skyDome(scene,uniforms);
  const trees=[];
  for(let i=0;i<(low?198:340);i++){
    const x=rnd()*118-59,z=rnd()*69-58;
    if(z>-(id==='mart'?11:23)&&Math.abs(x)<(id==='mart'?11:19))continue;
    trees.push({x,z,h:6+rnd()*(id==='mart'?12:18)});
  }
  forest(trees,()=>0,part,uniforms,maps,true);
  pavement(kit,maps,id);roadside(kit,id);
  if(id==='mart')energyMart(kit);
  else if(id==='hardware'){
    homeCenter(kit);
    shadow(6,3,.9).position.set(4.339,.018,5.03);
  }else{
    fireHall(kit,0,0,0);
    build(scene);
    const crew=new T.Group();
    crew.position.set(-.96,-.04,-13.2);
    scene.add(crew);
    const glow=(x,y,z,...args)=>halo(x+crew.position.x,y+crew.position.y,z+crew.position.z,...args);
    fireStation({...kit,scene:crew,floor:()=>0,halo:glow});
    build(crew);
    shadow(6.2,11,.97).position.set(-5.52,.028,6.31);
    shadow(1.23,.91,.93).position.set(-3.11,.029,9.5);
  }
  build(scene);
  return {scene,id,frame:streetCamera,dispose:kit.dispose};
}
