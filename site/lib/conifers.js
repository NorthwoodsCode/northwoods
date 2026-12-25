import * as T from '../vendor/three.module.min.js';
import {moonlight,seedStream} from './moonlight.js';
import {winterLight} from './winter-light.js';

// UV rectangles in the Poly Haven fir twig atlas, bottom of the stem first.
// Each sprig sits on its own bent pair of triangles along a radial bough.
const shoots=[[.304,.215,.644,.61],[.638,.167,.963,.55],[.635,.627,.949,.969],[.18,.678,.446,.96]];

export function crown(type){
  const random=seedStream(91+type*661);
  const vertices=[],coords=[],data=[],faces=[];
  function point(x,y,z,uv,kind,light,weight){
    vertices.push(x,y,z);coords.push(...uv);data.push(kind,light,weight);
    return vertices.length/3-1;
  }
  const tau=Math.PI*2;
  for(let k=0;k<9;k++){
    const a=tau*k/8;
    // Flared roots narrow into the trunk. Keep the first ring symmetric
    // at the UV seam so it stays closed even on a steep bank.
    const flare=.024+.005*Math.cos(3*a+type);
    const trunk=[[-.055,flare],[.018,flare*.79],[.092,.013],[.44,.009],[.991,.002]];
    for(const [j,[y,r]] of trunk.entries()){
      const n=point(r*Math.sin(a),y,r*Math.cos(a),[k/8,y*6],0,.38+y*.18,0);
      const prev=n-trunk.length;
      if(k&&j)faces.push(prev-1,prev,n-1,n-1,prev,n);
    }
  }
  const total=[79,68,88,83,71,81][type];
  for(let j=0;j<total;j++){
    const u=j/total,angle=2.4*j+random()*.86;
    const whorl=.82+.19*Math.sin(u*36+type)+.091*Math.cos(angle+type);
    const y=.073+u*.91+(type%3===1?.143*(1-u):.019*Math.sin(u*29+type));
    const reach=(.153+random()*.114)*(.057+Math.pow(1-u,.74))*whorl*(type%3===1?.74:1);
    const sag=.24+random()*.29-(type%3===2?.18:0);
    const snow=random()>.19;
    const tilt=.015*(random()-.5);
    const baseLight=.4+.5*random();
    function sprig(t,spread,length,breadth,roll,kind,shade){
      const uv=shoots[Math.floor(random()*shoots.length)];
      const a=angle+spread,dx=Math.cos(a),dz=Math.sin(a);
      const x=t*reach*Math.cos(angle),z=t*reach*Math.sin(angle);
      const h=y-reach*sag*t+tilt*t+(kind===2?.004:0.);
      const index=vertices.length/3;
      const curl=(random()-.5)*length*.59;
      for(let k=0;k<4;k++)for(const sign of [-1,1]){
        const s=k/3;
        const w=breadth*sign*(kind===2?.12+.84*Math.sin(s*3.14):1)+curl*s*(1-s);
        const vertical=roll*w+length*s*(.6*s-sag-.24)+(kind===2?.008*Math.sin(s*3.14):0.);
        point(x+dx*length*s-dz*w,h+vertical,z+dz*length*s+dx*w,
          [sign===1?uv[2]:uv[0],uv[1]+(uv[3]-uv[1])*s],kind,shade,t+s);
      }
      for(let i=index;i<=index+4;i+=2)faces.push(i,i+1,i+2,i+1,i+3,i+2);
    }
    // A woody centre with pendulous side shoots and discontinuous snow.
    sprig(.016,0,reach*.94,reach*.164,.16,1,baseLight);
    for(let k=0;k<6;k++){
      const t=.073+Math.floor(k/2)*.217;
      const spread=(k%2?1:-1)*(.41+random()*.53);
      const length=(1.18-t)*reach*(.48+random()*.35);
      sprig(t,spread,length,length*.416,(random()-.55)*1.32,1,baseLight+random()*.17);
      if(snow&&random()<.64)sprig(t,spread,length*.78,length*.19,.37,2,.54+random()*.34);
    }
    if(snow)sprig(.08,0,reach*.84,reach*.145,-.13,2,.58+random()*.28);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  g.setAttribute('branch',new T.Float32BufferAttribute(data,3));g.setIndex(faces);
  return g;
}

// Keep the chase view clear by removing whole instances in front of Timber.
// Conifer crowns scale with height. Bare branches scale with trunk width.
export function clearCamera(radius='.25+.115*length(instanceMatrix[1].xyz)'){
  return `
    vec2 ray=focus-cameraPosition.xz;
    vec2 delta=instanceMatrix[3].xz-cameraPosition.xz;
    float u=dot(delta,ray)/max(dot(ray,ray),.01);
    float radius=${radius};
    if(u>-.12&&u<.97&&dot(ray,ray)>.01&&length(delta-u*ray)<radius){
      gl_Position=vec4(2.,2.,2.,1.);return;
    }
  `;
}

export function conifers(maps,low,light,focus=null,shake=null){
  const avoid=focus?clearCamera():'';
  const sway=shake?`
    vec2 offset=instanceMatrix[3].xz-shaken.xy;
    float swing=dot(offset,offset)<.04?sin(shaken.z*21.)*exp(-shaken.z*3.1):0.;
    p.x+=swing*.42*position.y;
    p.y-=abs(swing)*.12;
  `:'';
  const uniforms={...light.uniforms,shaken:{value:shake},atlas:{value:maps.needles},mask:{value:maps.needleMask},
    bark:{value:maps.bark},fir:{value:maps.fir}};
  if(focus)uniforms.focus={value:focus};
  const needles=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      ${moonlight}
      uniform vec2 focus;
      uniform vec3 shaken;
      attribute vec3 branch;
      varying vec3 point,part;
      varying vec2 st;
      void main(){
        ${avoid}
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        ${sway}
        vec3 base=instanceMatrix[3].xyz;
        float h=length(instanceMatrix[1].xyz);
        float lean=sin(dot(base.xz,vec2(.31,.77)));
        p.xz+=h*position.y*position.y*vec2(.037*lean,.029*sin(base.z));
        p.xz+=branch.z*(p.xz-base.xz)*.095*lean;
        float gust=sin(weather.x*1.83+base.z*.42)+.6*cos(weather.x*3.2+base.x);
        float shock=exp(-abs(p.z)*.6)*smoothstep(.1,2.,course);
        p.x+=h*position.y*position.y*.014*gust*weather.y;
        p.y+=branch.z*h*(.003*gust*weather.y+.012*shock*sin(p.z*2.7));
        point=p.xyz;part=branch;part.y*=1.+.15*lean;st=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      ${moonlight}
      varying vec3 point,part;
      varying vec2 st;
      uniform sampler2D atlas,mask,bark,clouds;
      void main(){
        vec3 shade;
        float nearLight=clearing(point);
        if(part.x<.5){
          vec3 wood=texture2D(bark,st).rgb;
          float furrow=sin(94.25*st.x+wood.r*3.+st.y*1.9);
          shade=wood*vec3(.56,.47,.39)*(.82+.13*furrow+.14*part.y);
          shade*=.58+.42*smoothstep(.0,.41,st.y);
        }else if(part.x<1.5){
          float coverage=texture2D(mask,st).r;
          if(coverage<.19)discard;
          vec3 leaf=texture2D(atlas,st).rgb;
          shade=vec3(.15,.329,.42)*(.19+leaf.g)*part.y;
          shade+=vec3(.146,.247,.292)*pow(1.-coverage,2.)*nearLight;
        }else{
          if(season>0.)discard;
          float frost=texture2D(clouds,coursePoint(point)*.59+point.y*.47).r;
          float gaps=texture2D(mask,st).r;
          if(frost+.31*gaps<.47)discard;
          shade=vec3(.67,.81,.92)*part.y*(.25+.68*frost+.19*gaps);
        }
        if(season>0.&&part.x>.5)shade*=vec3(.79,1.43,.46);
        float range=distance(point,cameraPosition);
        shade*=.49+.62*nearLight;
        shade+=vec3(.001,.062,.052)*northernLight(point)*part.x;
        shade*=.52+.48*smoothstep(.06,3.3,point.y);
        gl_FragColor=vec4(winterColor(mix(shade,vec3(.091,.18,.261),1.-exp(-.00045*range*range)),range),1.);
      }`
  });
  // Middle and distant stands use the original snow-covered tree cutout.
  const distanceMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,vertexShader:`
      varying vec2 st;
      varying vec3 point;
      uniform vec2 weather,focus;
      uniform vec3 shaken;
      void main(){
        ${avoid}
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        ${sway}
        ${focus?`float drop=smoothstep(58.,74.,distance(focus,instanceMatrix[3].xz));
        p.y-=drop*length(instanceMatrix[1].xyz);`:''}
        p.x+=uv.y*uv.y*.13*weather.y*sin(weather.x*1.43+instanceMatrix[3].z);
        point=p.xyz;st=uv;gl_Position=projectionMatrix*viewMatrix*p;
      }`,fragmentShader:`
      varying vec2 st;
      varying vec3 point;
      uniform sampler2D fir;
      ${winterLight}
      void main(){
        vec4 leaf=texture2D(fir,st);
        if(leaf.a<.37)discard;
        float range=distance(point,cameraPosition);
        vec3 color=leaf.rgb*vec3(.38,.54,.66)*(.65+.35*st.y);
        if(season>0.)color=vec3(.042,.17,.068)*(.48+leaf.g*1.36)*(.61+st.y*.65);
        gl_FragColor=vec4(winterColor(mix(color,vec3(.108,.203,.289),1.-exp(-.00038*range*range)),range),1.);
      }`
  });
  const billboard=new T.PlaneGeometry(.59,1).translate(0,.5,0);
  const geometry=low?[]:[0,1,2,3,4,5].map(crown);
  const m=new T.Object3D();
  return (group,plants)=>{
    const detail=[],simple=[];
    function build(geo,mat,items,crossed){
      if(!items.length)return;
      const mesh=new T.InstancedMesh(geo,mat,items.length*(crossed?2:1));
      let i=0;
      for(const p of items){
        m.position.set(p.x,p.y,p.z);
        m.rotation.set(.048*Math.cos(p.x+p.z),p.angle,.082*Math.sin(p.z));
        const span=crossed?.72+.19*Math.sin(p.angle):1+.16*Math.cos(p.z);
        m.scale.set(p.h*span,p.h,p.h*span);
        m.updateMatrix();mesh.setMatrixAt(i++,m.matrix);
        if(crossed){
          m.rotation.y+=Math.PI/2;m.updateMatrix();mesh.setMatrixAt(i++,m.matrix);
        }
      }
      group.add(mesh);return mesh;
    }
    build(billboard,distanceMaterial,plants.filter((p,i)=>!p.near&&(!low||i%3===0)),true);
    const near=plants.filter(p=>p.near);
    simple.push(build(billboard,distanceMaterial,near,true));
    geometry.forEach((g,i)=>detail.push(build(g,needles,near.filter(p=>p.type===i),false)));
    return visible=>{
      for(const mesh of simple)if(mesh)mesh.visible=!visible||low;
      for(const mesh of detail)if(mesh)mesh.visible=visible;
    };
  };
}
