import * as T from '../vendor/three.module.min.js';
import {seedStream} from './seed.js';

// A periodic volume follows the eye. World coordinates and integrated
// wind keep the same flakes in view across turns, gusts and camera zooms.
export function snowfall(parent,low){
  const random=seedStream(447),count=low?4600:12000;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:count*3},()=>random()*24),3));
  const uniforms={time:{value:0},drift:{value:0},strength:{value:0},height:{value:0},mode:{value:0}};
  const mesh=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,drift,strength,height,mode;
      varying float alpha,tilt,phase;
      void main(){
        float weight=fract(position.y*21.634);
        phase=weight*16.+time*2.2;
        vec3 p=position;
        float rate=mode==4.?10.4:mode==2.?0.:mode>0.?.61:1.;
        p.y-=time*(.92+weight*1.42)*rate;
        p.x+=drift*(.74+.36*weight)*(mode==2.?.11:1.)+.23*sin(position.z*4.+time*1.29);
        if(mode>0.&&mode<4.){p.x+=.51*sin(phase);p.y+=.23*cos(phase);}
        p.z+=.28*cos(position.x+time*.79);
        p=mod(p-cameraPosition+12.,24.)-12.;
        float d=length(p);
        vec3 v=mat3(viewMatrix)*p;
        alpha=smoothstep(.82,2.3,d)*(1.-smoothstep(8.,12.,d))*(.48+.48*weight);
        tilt=viewMatrix[0].x*strength;
        gl_Position=projectionMatrix*vec4(v,1.);
        float size=(.011+.026*weight)*(mode==4.?6.:mode==3.?3.4:mode>0.?1.8:1.);
        gl_PointSize=clamp(size*height/max(1.,-v.z),1.4,mode>0.?24.:12.);
      }`,
    fragmentShader:`
      uniform float mode;
      varying float alpha,tilt,phase;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(mode==4.){
          q.x=(q.x+q.y*.24*tilt)*8.;
          gl_FragColor=vec4(.73,.87,.94,alpha*.44*(1.-smoothstep(.03,.49,length(q))));
          return;
        }
        if(mode==2.){
          gl_FragColor=vec4(1.,.93,.34,alpha*(.6+.4*cos(phase))*(1.-smoothstep(.1,.5,length(q))));
          return;
        }
        if(mode>0.){
          q=mat2(cos(phase),-sin(phase),sin(phase),cos(phase))*q;
          q.x*=1.5+abs(cos(phase));
          vec3 leaf=mode==1.?vec3(1.,.75,.81):mix(vec3(.92,.225,.04),vec3(1.,.68,.08),.5+.5*cos(phase));
          gl_FragColor=vec4(leaf,alpha*(1.-smoothstep(.34,.49,length(q))));
          return;
        }
        q.x-=q.y*.8*tilt;
        q.x*=1.+abs(tilt);
        gl_FragColor=vec4(.82,.917,1.,alpha*(1.-smoothstep(.02,.48,length(q))));
      }`
  }));
  mesh.frustumCulled=false;mesh.renderOrder=11;parent.add(mesh);
  return {mesh,draw(s,reduce,height){
    mesh.visible=!reduce;
    uniforms.height.value=height;
    uniforms.time.value=s.time;
    uniforms.drift.value=s.drift;
    uniforms.strength.value=s.sky.storm*(s.sky.sheltered?.28:1);
    const mode=uniforms.mode.value=s.sky.snow?0:s.sky.rain>.05?4:s.season||0;
    const amount=mode===0?.047+.953*s.sky.snow:mode===4?s.sky.rain*.52:
      mode===2?.011*(1-s.sky.day):mode===1?.017:.029;
    geo.setDrawRange(0,Math.round(count*amount));
  }};
}
