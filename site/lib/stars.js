import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';
import {cloudLayers} from './winter-light.js';

const {sin,cos,sqrt,PI}=Math;
const smooth=T.MathUtils.smoothstep;
const moon=new T.Vector3(.47,.314,-.87).normalize();
const tints=['#badbff','#e0edff','#ffeed5'];

// Sample equal areas of the hemisphere and concentrate some of the
// fainter stars along a tilted band. Both renderers share the same sky.
export function starField(){
  const random=seedStream(27491),count=4800;
  const position=new Float32Array(count*3),light=new Float32Array(count*3);
  for(let i=0;i<count;){
    const a=random()*PI*2,y=.075+.925*random(),r=sqrt(1-y*y);
    const x=r*sin(a),z=-r*cos(a);
    const band=i>=3500;
    if(band&&Math.abs(.72*x-.65*y-.24*z)>.035+.17*random())continue;
    const glare=moon.x*x+moon.y*y+moon.z*z;
    // Extinction near the horizon and scattered moonlight wash out dim points.
    const clear=smooth(y,.08,.22)*(1-smooth(glare,.973,.9994));
    const power=random()**4*(band?.39:1);
    const tint=random();
    position.set([x,y,z],3*i);
    light.set([clear*(.16+1.08*power),tint<.21?0:tint<.86?1:2,random()*PI*2],3*i);
    i++;
  }
  return {position,light};
}

export function starlight({day,snow=0,rain=0,mist=0,storm=0}){
  return (1-smooth(day,0,.46))*(1-smooth(Math.max(snow+rain,mist,storm),0,.87));
}

export function nightStars(parent,lighting){
  const {position,light}=starField();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(position,3));
  geo.setAttribute('stellar',new T.BufferAttribute(light,3));
  const uniforms={clouds:lighting.clouds,weather:lighting.weather,climate:lighting.climate,
    visibility:{value:0},scale:{value:1}};
  // One batch sits at the far depth, behind trees and rooftops. Removing
  // translation from the view also keeps the reflection aligned on the ice.
  const stars=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${cloudLayers}
      attribute vec3 stellar;
      uniform sampler2D clouds;
      uniform vec2 weather;
      uniform vec4 climate;
      uniform float visibility,scale;
      varying vec3 radiance;
      void main(){
        vec3 dir=mat3(viewMatrix)*position;
        gl_Position=projectionMatrix*vec4(dir,1.);
        gl_Position.z=gl_Position.w;
        float power=stellar.x;
        gl_PointSize=(2.6+3.7*power)*scale;
        float veil=skyClouds(position,clouds,weather.x,climate.z).z;
        float pulse=1.+.075*sin(stellar.z+weather.x*(.9+.26*stellar.z));
        vec3 tint=stellar.y<.5?vec3(.73,.86,1.):stellar.y<1.5?vec3(.88,.93,1.):vec3(1.,.93,.84);
        radiance=tint*power*visibility*pulse*(1.-veil);
      }`,
    fragmentShader:`
      varying vec3 radiance;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float r=dot(q,q);
        gl_FragColor=vec4(radiance,exp(-32.*r)+.085*exp(-12.*r));
      }`
  }));
  stars.frustumCulled=false;stars.renderOrder=-10;parent.add(stars);
  return (sky,height)=>{
    uniforms.visibility.value=starlight(sky);
    uniforms.scale.value=T.MathUtils.clamp(height/870,.83,1.65);
    stars.visible=uniforms.visibility.value>0;
  };
}

export function canvasStars(){
  const {position,light}=starField();
  return (ctx,camera,sky,time)=>{
    const opacity=starlight(sky);
    if(!opacity)return;
    const {width,height}=ctx.canvas,m=camera.matrixWorld.elements;
    const focal=height*.5*camera.projectionMatrix.elements[5];
    ctx.save();
    for(let i=0;i<position.length;i+=3){
      const x=position[i],y=position[i+1],z=position[i+2];
      const depth=-(m[8]*x+m[9]*y+m[10]*z);
      if(depth<=0)continue;
      const u=width*.5+focal*(m[0]*x+m[1]*y+m[2]*z)/depth;
      const v=height*.5-focal*(m[4]*x+m[5]*y+m[6]*z)/depth;
      if(u<0||u>width||v<0||v>height)continue;
      const phase=light[i+2],power=light[i],radius=.54+.59*power;
      ctx.globalAlpha=Math.min(1,opacity*power*(1+.075*sin(phase+time*(.9+.26*phase))));
      ctx.fillStyle=tints[light[i+1]];
      ctx.beginPath();ctx.arc(u,v,radius,0,2*PI);ctx.fill();
    }
    ctx.restore();
  };
}
