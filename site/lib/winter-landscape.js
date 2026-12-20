import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {crown} from './conifers.js';
import {lanternRows,walkLength} from './winter-lights.js';

// Keep a sightline through the valley to the rink and the castle towers.
export function winterGrove(hill){
  const random=seedStream(hill?782:452),trees=[];
  for(let i=0;i<510;i++){
    const z=random()*100-69,x=(random()-.5)*134;
    if(Math.abs(x)<(z>2?12:26)&&z>(hill?-54:-36))continue;
    trees.push({x,z,h:6+14*random()});
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++)for(let i=0;i<18;i++){
      const z=29-i*2.7+random();
      if(side<0&&z>(hill?3:9)&&z<26)continue;
      const bend=Math.max(0,-z)*(hill?.69:1.23);
      const x=side*(5.55+j*3.3+random()*2.1+bend);
      trees.push({x,z,h:3.9+j*2.1+random()*5.5,near:!j&&i%2===1});
    }
  }
  for(let i=0;i<36;i++){
    const x=random()*51-25;
    if(Math.abs(x)<2)continue;
    trees.push({x,z:(hill?-49:-32)-random()*5,h:5+random()*10});
  }
  return trees;
}
export function torchX(hill,side,z){
  return hill&&side<0&&z===walkLength?-6.5:side*(3.35+.35*Math.sin(z*.26));
}

const worldVertex=`
  varying vec3 p;
  void main(){
    vec4 point=modelMatrix*vec4(position,1.);
    p=point.xyz;
    gl_Position=projectionMatrix*viewMatrix*point;
  }`;

// Only the northern lights portion of the panorama belongs in Wisconsin.
// The direction is world space so the moon stays put on camera turns.
export function skyDome(scene,uniforms){
  const sky=new T.Mesh(new T.SphereGeometry(118,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,vertexShader:worldVertex,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D horizon,stone;
      uniform float time;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float a=atan(d.x,-d.z),v=max(d.y,0.);
        vec2 uv=vec2(.46+.42*a+.007*sin(5.*a+time*.16),.512+.97*v-.095*a);
        vec3 curtain=texture2D(horizon,vec2(uv.x,clamp(uv.y,.55,.998))).rgb;
        float glow=exp(-8.*v);
        vec3 color=mix(vec3(.016,.045,.121),vec3(.39,.51,.76),exp(-4.6*v));
        color+=vec3(.56,.107,.011)*glow;
        color+=curtain*smoothstep(.55,.69,uv.y)*(1.-smoothstep(.95,1.,uv.y))*.94;
        vec3 moon=normalize(vec3(.266,.312,-1.));
        float r=distance(d,moon);
        color+=vec3(.49,.68,.85)*(.48*exp(-r*8.)+.43*exp(-r*34.));
        float rock=texture2D(stone,(d.xy-moon.xy)*15.).r;
        color=mix(color,vec3(1.,.97,.86)*(.75+.51*rock),1.-smoothstep(.029,.031,r));
        gl_FragColor=vec4(color,1.);
      }`
  }));
  sky.renderOrder=5;
  sky.onBeforeRender=(_renderer,_scene,camera)=>{
    sky.position.copy(camera.position);sky.updateMatrixWorld();
  };
  scene.add(sky);
}

const haze=`
  vec3 mist(vec3 color,vec3 p){
    float d=distance(cameraPosition,p);
    return mix(color,vec3(.372,.466,.648),1.-exp(-.00032*d*d));
  }`;

export function forest(trees,floor,part,uniforms,maps,light){
  const random=seedStream(273),plane=new T.PlaneGeometry(.62,1).translate(0,.5,0);
  const foliage=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexShader:`
      varying vec2 st;
      varying vec3 p;
      void main(){
        vec4 point=instanceMatrix*vec4(position,1.);
        p=point.xyz;st=uv;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 p;
      uniform sampler2D fir;
      ${haze}
      void main(){
        vec4 leaf=texture2D(fir,st);
        if(leaf.a<.32)discard;
        vec3 color=leaf.rgb*vec3(.64,.79,1.)*(.44+.71*st.y);
        gl_FragColor=vec4(mist(color,p),1.);
      }`
  });
  const detailed=!light&&maps.needles;
  const boughs=detailed?[0,1,2].map(crown):[];
  const needles=detailed&&new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexShader:`
      varying vec2 st;
      varying vec3 p,kind;
      attribute vec3 branch;
      void main(){
        vec4 point=instanceMatrix*vec4(position,1.);
        p=point.xyz;st=uv;kind=branch;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      varying vec3 kind,p;
      varying vec2 st;
      uniform sampler2D bark,atlas,mask,stone;
      ${haze}
      void main(){
        vec3 color;
        if(kind.x<.5)color=texture2D(bark,st).rgb*vec3(.34,.42,.54);
        else{
          float cover=texture2D(mask,st).r;
          if(kind.x<1.5){
            if(cover<.19)discard;
            color=vec3(.12,.285,.37)*(.22+texture2D(atlas,st).g)*kind.y;
          }else{
            float frost=texture2D(stone,p.xz+p.y*.55).r;
            if(frost+.24*cover<.43)discard;
            color=vec3(.62,.76,.99)*kind.y*(.32+.68*frost);
          }
        }
        gl_FragColor=vec4(mist(color,p),1.);
      }`
  });
  for(const {x,z,h,near} of trees){
    const y=floor(z),a=random()*3.14,w=h*(.69+random()*.44);
    if(near&&detailed)part(x,y,z,w,h,w,0xffffff,0,boughs[Math.floor(random()*3)],needles,0,a);
    else{
      part(x,y,z,w,h,w,0xffffff,0,plane,foliage,0,a);
      if(Math.abs(x)<20||!light)part(x,y,z,w,h,w,0xffffff,0,plane,foliage,0,a+1.57);
    }
  }
}

// Bake soft occlusion into the snow once. Every footprint follows the
// slope, with no coplanar shadow cards floating over the hill.
function shadeMap(trees,hill){
  const c=document.createElement('canvas');
  c.width=c.height=1024;
  const pen=c.getContext('2d');
  pen.fillStyle='#fff';pen.fillRect(0,0,1024,1024);
  pen.scale(10,10);pen.translate(51.2,65);
  const brush=pen.createRadialGradient(0,0,.08,0,0,1);
  brush.addColorStop(0,'black');brush.addColorStop(1,'transparent');
  function spot(x,z,w,d,opacity,angle=0){
    pen.save();pen.translate(x,z);pen.rotate(angle);pen.scale(w,d);
    pen.fillStyle=brush;pen.globalAlpha=opacity;pen.fillRect(-1,-1,2,2);pen.restore();
  }
  for(const {x,z,h} of trees){
    spot(x,z,h*.4,h*.39,.89);
    spot(x-h*.27,z+h*.51,h*.19,h*.94,.47,.49);
  }
  for(let i=0;i<lanternRows;i++)for(const side of [-1,1]){
    const z=walkLength*(1-i/(lanternRows-1)),x=torchX(hill,side,z);
    spot(x,z,.57,.54,.96);spot(x-.36,z+.85,.19,1.52,.54,.43);
  }
  if(hill){
    for(let j=0;j<7;j++)spot(-4.56,22.4-j,2.65,2.37,.99);
    spot(-2.15,22.7,.68,.42,1);spot(-2.5,23.28,.46,1.4,.59,.31);
  }else{
    spot(0,-13,19,3,.86);
  }
  spot(-8,14,6,5,.91);
  const map=new T.CanvasTexture(c);map.flipY=false;return map;
}

const snowFragment=`
  varying vec3 p;
  uniform sampler2D stone,grain,shade;
  uniform float rows,light;
  ${haze}
  void main(){
    vec2 q=p.xz;
    float z=q.y,x=abs(q.x);
    vec3 ripple=texture2D(grain,q*vec2(.32,.49)).rgb-.5;
    float dust=texture2D(stone,q*1.16).r-.5;
    float waves=texture2D(stone,q*.104+ripple.xy*.009).g-.43;
    float sparkle=texture2D(grain,q*2.4).x;
    float ao=texture2D(shade,(q+vec2(51.2,65.))/102.4).r;
    float groomed=1.-smoothstep(1.95,3.3,x+waves*.75);
    float relief=(dot(ripple.xy,vec2(.39,.47))+waves*.54+dust*.19)*(1.-.34*groomed);
    vec3 color=mix(vec3(.161,.253,.437),vec3(.56,.687,.886),ao*.9+relief);
    color+=vec3(.057,.075,.089)*(groomed+waves*.3);
    #ifdef HILL
      // Two depressed runner grooves with a blue cut and moonlit lip.
      float line=abs(q.x-.56*sin(max(z,0.)*.47))-.42+dust*.014;
      float width=max(.011,fwidth(line));
      float cut=1.-smoothstep(.019,.046+width,abs(line));
      float ridge=1.-smoothstep(.008,.024+width,abs(line-.049));
      color+=(ridge*.117-cut*.181)*min(1.,.071/width);
      // Headlights spread across the snow, in truck-local coordinates.
      vec2 t=(q-vec2(-4.56,22.));
      float beam=(abs(t.x)-1.1)/(.46+.38*max(0.,t.y));
      color+=vec3(.74,.37,.089)*smoothstep(.05,1.8,t.y)*exp(-.87*beam*beam-t.y*.28);
      color+=light*vec3(.26,.197,.12)*exp(-.007*dot(q+vec2(0.,31.),q+vec2(0.,31.)));
    #else
      vec2 pool=vec2((x-5.8)*.18,(z+12.)*.15);
      color+=light*mix(vec3(.04,.38,.54),vec3(.38,.13,.54),smoothstep(3.,7.,x))*exp(-dot(pool,pool));
    #endif
    // Only the two closest pairs can visibly light this patch.
    float row=(24.-z)/4.;
    for(int i=0;i<2;i++){
      float k=floor(row)+float(i);
      float dz=24.-k*4.;
      float dx=3.35+.35*sin(dz*.26);
      #ifdef HILL
        if(k==0.&&q.x<0.)dx=6.5;
      #endif
      vec2 d=vec2(x-dx,z-dz);
      if(k>=0.&&k<rows)color+=vec3(.79,.302,.056)*exp(-.51*dot(d,d))*(.49+.7*ao);
    }
    color+=.43*smoothstep(.776,.931,sparkle)*ao;
    gl_FragColor=vec4(mist(color,p),1.);
  }`;

export function winterLandscape(scene,hill,floor,part,maps,light){
  const trees=winterGrove(hill),shade=shadeMap(trees,hill);
  const uniforms={horizon:{value:maps.horizon},fir:{value:maps.fir},atlas:{value:maps.needles},
    bark:{value:maps.bark},mask:{value:maps.needleMask},stone:{value:maps.granite},
    grain:{value:maps.graniteNormal},shade:{value:shade},time:{value:0},light:{value:0},rows:{value:0}};
  skyDome(scene,uniforms);
  forest(trees,floor,part,uniforms,maps,light);
  const snow=new T.PlaneGeometry(140,116,light?178:280,light?160:232);
  snow.rotateX(-Math.PI/2);snow.translate(0,0,-19);
  const positions=snow.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    const bank=T.MathUtils.smoothstep(Math.abs(x),2.45,5);
    const drift=.39+.17*Math.cos(x*.83+z*.54)+.15*Math.sin(z*1.26-x*.39)+.084*Math.cos(x*2.15+z*1.34);
    const flat=hill?T.MathUtils.smoothstep(z,-29,-23):1;
    // Level the packed pull-off under the engine, feathering into the bank.
    const pad=hill?1-T.MathUtils.smoothstep(Math.max(Math.abs(x+4.56)-1.8,Math.abs(z-19.8)-3.35),0,1.55):0;
    positions.setY(i,T.MathUtils.lerp(floor(z)+bank*drift*flat-.02,floor(22)+.051,pad));
  }
  const ground=new T.ShaderMaterial({uniforms,defines:hill?{HILL:1}:{},vertexShader:worldVertex,fragmentShader:snowFragment});
  scene.add(new T.Mesh(snow,ground));
  return {
    update(s,reduce){
      uniforms.time.value=reduce?0:s.time;
      uniforms.rows.value=s.rows;uniforms.light.value=s.light;
    },
    dispose(){shade.dispose();}
  };
}
