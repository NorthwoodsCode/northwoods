import * as T from '../vendor/three.module.min.js';

export const shade=`
  uniform sampler2D shadowDepth;
  uniform mat4 sunMatrix;
  uniform float texel;
  float sunlight(vec3 p){
    if(texel==0.)return 1.;
    vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
    if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
    float sum=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      float depth=texture2D(shadowDepth,q.xy+vec2(float(i),float(j))*texel*1.33).r;
      sum+=step(q.z-.002,depth);
    }
    return .48+sum*(.52/9.);
  }`;

export function shadowUniforms(){
  return {sunMatrix:{value:new T.Matrix4()},texel:{value:0},shadowDepth:{value:null}};
}

function target(){
  return new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
}

// The shadow pass follows the rig, independent of the chase camera. The
// orthographic bounds stay small enough to resolve gaps between the plates.
export function optics(renderer,scene,quality){
  const light=new T.OrthographicCamera(-3.4,3.4,3.4,-3.4,.1,16);
  const shadow=target(),frame=target();
  const depth=new T.MeshBasicMaterial({colorWrite:false});
  const sun=shadowUniforms();
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={image:{value:frame.texture},range:{value:frame.depthTexture},
    pixel:{value:new T.Vector2()},focus:{value:0},vision:{value:0}};
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D image,range;
      uniform vec2 pixel;
      uniform float focus,vision;
      varying vec2 st;
      void main(){
        float z=texture2D(range,st).r;
        float depth=.023/(1.-z*(1.-.023/150.));
        float blur=focus>0.&&vision<.5?smoothstep(focus*1.57,focus*5.,depth):0.;
        vec3 base=texture2D(image,st).rgb;
        vec3 sum=vec3(0.),light=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*2.4;
          vec2 d=vec2(cos(a),sin(a))*pixel;
          sum+=texture2D(image,st+d*(.58+blur*(1.+float(i)*.69))).rgb;
          light+=max(vec3(0.),texture2D(image,st+d*(2.+float(i)*1.41)).rgb-.66);
        }
        vec3 color=mix(base,sum/8.,.14+.86*blur)+light*.17;
        color=(color-.25)*1.045+.25;
        color+=vec3(.003,.012,.021)*(1.-color.r);
        if(vision>.5){
          float heat=smoothstep(.025,.59,color.r-color.b);
          float lum=dot(color,vec3(.23,.64,.13));
          color=mix(vec3(.035,.18,.24)+lum*vec3(.21,.73,.69),vec3(1.,.43,.04),heat);
          color+=vec3(.58,.92,1.)*min(.62,45.*length(vec2(dFdx(z),dFdy(z))));
          color+=vec3(.16,.39,.36)*exp(-abs(depth-focus)*1.3);
        }
        gl_FragColor=vec4(color*(1.-.46*dot(st-.5,st-.5)),1.);
      }`
  }));
  pass.frustumCulled=false;
  return {
    sun,
    shadow(route,grid,x){
      const size=[0,0,512,768,1024,1536][quality.tier];
      sun.texel.value=size?1/size:0;
      if(!size)return;
      shadow.setSize(size,size);
      light.position.set(x+3.9,6.3,-4.1);light.lookAt(x,1,0);light.updateMatrixWorld();
      sun.sunMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
      const visible=route.visible,lines=grid.visible;
      route.visible=grid.visible=false;scene.overrideMaterial=depth;
      renderer.setRenderTarget(shadow);renderer.render(scene,light);
      renderer.setRenderTarget(null);scene.overrideMaterial=null;
      route.visible=visible;grid.visible=lines;
      sun.shadowDepth.value=shadow.depthTexture;
    },
    draw(camera,focus,vision){
      if(quality.tier<3&&!vision){renderer.render(scene,camera);return;}
      const {width,height}=renderer.domElement;
      frame.setSize(width,height);
      uniforms.pixel.value.set(1/width,1/height);
      uniforms.focus.value=focus;uniforms.vision.value=vision?1:0;
      renderer.setRenderTarget(frame);renderer.render(scene,camera);
      renderer.setRenderTarget(null);renderer.render(pass,screen);
    },
    dispose(){shadow.dispose();frame.dispose();depth.dispose();pass.geometry.dispose();pass.material.dispose();}
  };
}
