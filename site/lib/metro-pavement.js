import * as T from '../vendor/three.module.min.js';
import {edges} from './metro.js';
import {bridgeY,flyoverAt} from './metro-crossings.js';
import {ground} from './region.js';
import {winterLight} from './winter-light.js';

// The fine terrain shader paints the street immediately under the tyres.
// Beyond the near tiles use a continuous ribbon, including the paint, so
// narrow roads don't break into patches on the coarse horizon mesh.
export function distantStreets(group,sky){
  const vertices=[],stripes=[],indices=[];
  for(const {a,u,v,width,length,oneWay,name,paintStart,paintEnd} of edges){
    const steps=Math.ceil(length/4);
    for(let i=0;i<=steps;i++){
      const x=a.x+u*i/steps,z=a.z+v*i/steps;
      const base=vertices.length/3;
      for(const k of [-1,1]){
        const X=x-k*v*width/length,Z=z+k*u*width/length;
        const deck=flyoverAt(X,Z);
        vertices.push(X,(deck?.name===name?bridgeY:ground(X,Z))+.052,Z);
        const along=i*length/steps;
        stripes.push(k*width,oneWay?-width:width,Math.min(along-paintStart,paintEnd-along));
      }
      if(i)indices.push(base-2,base,base-1,base-1,base,base+1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('stripes',new T.Float32BufferAttribute(stripes,3));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms:sky,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 p;
      attribute vec3 stripes;
      varying vec3 lane;
      void main(){
        p=position;lane=stripes;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      ${winterLight}
      varying vec3 p;
      varying vec3 lane;
      void main(){
        float d=length(cameraPosition.xz-p.xz);
        if(d<26.)discard;
        float v=abs(lane.x);
        float a=clamp(.5*fwidth(v),.05,.5);
        vec3 color=vec3(.066,.091,.117);
        float paint=smoothstep(-.45,.45,lane.z);
        if(lane.y>0.)color+=vec3(.36,.23,.053)*(1.-smoothstep(.08,.08+a,v))*(1.-smoothstep(55.,130.,d))*paint;
        color+=vec3(.24)*(1.-smoothstep(.06,.06+a,abs(v-abs(lane.y)+.45)))*(1.-smoothstep(54.,110.,d))*paint;
        color*=.34+.66*climate.x;
        gl_FragColor=vec4(winterColor(color,d),smoothstep(26.,43.,d)*(1.-smoothstep(195.,500.,d)));
      }`
  });
  group.add(new T.Mesh(geometry,material));
}
