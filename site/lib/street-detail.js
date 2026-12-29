// Material tags travel with a box in the existing draw batch. One unit is
// one metre, so adjacent courses and seams line up across separate pieces.
export const siding=1,brick=2,shingles=3,asphalt=4,slab=5,circle=6;
// The dog models use 7 and 8. Crops have their own instanced geometry.
export const loam=9,leaves=10,stalks=11;
export const streetFinish=`
  float speck(vec2 cell){
    vec3 v=fract(cell.xyx*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float courses(vec2 p,float kind,float d){
    if(kind<.5||d>34.)return 1.;
    float close=1.-smoothstep(8.,34.,d);
    if(kind<1.5){
      float board=fract(p.y*4.8);
      float grain=sin(p.y*130.+1.8*sin(3.*p.x+p.y));
      return 1.+close*(.095-.12*board-.29*(1.-smoothstep(.0,.15,board))+.023*grain);
    }
    vec2 uv=p*(kind<2.5?vec2(2.87,6.45):vec2(2.1,4.6));
    uv.x+=.5*mod(floor(uv.y),2.);
    vec2 joint=abs(fract(uv)-.5);
    float seam=smoothstep(.42,.49,max(joint.x,joint.y));
    return 1.+close*((kind<2.5?.38:-.31)*seam+.25*(speck(floor(uv))-.5));
  }
  float paving(vec2 p,float d,float kind){
    if(d>32.)return 1.;
    vec2 uv=p+vec2(.017*sin(p.y*3.1),.019*sin(p.x*4.3));
    float grit=speck(floor(p*22.))-.5;
    float variation=speck(floor(p*1.7))-.5;
    vec2 joint=abs(fract(uv/(kind>4.5?1.62:6.4))-.5);
    float crack=kind>4.5?smoothstep(.485,.497,max(joint.x,joint.y)):
      smoothstep(.493,.5,joint.x)*smoothstep(.05,.42,joint.y);
    return 1.+(1.-smoothstep(8.,32.,d))*(.048*variation-.22*crack+
      .23*grit*(1.-smoothstep(4.,14.,d)));
  }
`;

// Cross the seams between the terrain shader and raised pavement panels
// without losing the vehicle's headlight beam.
export const roadBeam=`
  float beamAt(vec2 q,vec4 lamp,float bar){
    vec2 delta=q-lamp.xy;
    float reach=dot(delta,lamp.zw);
    float side=abs(dot(delta,vec2(-lamp.w,lamp.z)));
    float beam=smoothstep(1.4,3.,reach)*(1.-smoothstep(5.+bar*6.,21.+bar*13.,reach));
    return beam*(1.-smoothstep(.55,1.,side/(.88+max(0.,reach)*(.33+bar*.085))));
  }
`;

export function finishBoxes(material,light){
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{climate:light.climate,season:light.season,
      roadY:light.roadY,headlight:light.headlight,lightBar:light.lightBar});
    const vary='varying vec4 place; varying vec3 axis; varying vec2 panel;\n';
    shader.vertexShader=vary+'attribute float finish;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      place=vec4((modelMatrix*instanceMatrix*vec4(position,1.)).xyz,finish);
      axis=abs(normal);panel=position.xz;`);
    shader.fragmentShader=vary+streetFinish+roadBeam+`
      uniform vec4 climate,headlight;
      uniform float season,lightBar,roadY;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(place.w>5.5&&place.w<6.5&&dot(panel,panel)>.25)discard;
      if(place.w>.5){
        float range=distance(cameraPosition,place.xyz);
        float wet=season>0.?climate.z:0.;
        if(place.w>8.5){
          vec2 q=place.xz;
          float furrow=sin(14.*q.x+.48*sin(3.*q.y)+.51*sin(q.x*4.));
          float clods=speck(floor(q*4.2))-.5;
          float grit=speck(floor(q*29.))-.5;
          outgoingLight*=1.+(.08*furrow+.32*clods)*(1.-smoothstep(15.,55.,range))
            +.32*grit*(1.-smoothstep(4.,15.,range))-.21*wet;
        }else if(place.w<3.5){
          vec2 uv=axis.y>.5?place.zx:vec2(axis.x>.5?place.z:place.x,place.y);
          outgoingLight*=courses(uv,place.w,range);
        }else{
          outgoingLight*=paving(place.xz,range,place.w>5.5?4.:place.w)*(1.-.41*wet);
          float sheen=pow(1.-abs(normalize(cameraPosition-place.xyz).y),4.);
          outgoingLight+=vec3(.109,.16,.21)*wet*sheen;
        }
        outgoingLight*=.78+.22*climate.x;
        if(place.w>3.5)outgoingLight+=vec3(.015,.024,.042)*(1.-climate.x);
        outgoingLight+=vec3(.95,.67,.35)*beamAt(place.xz,headlight,lightBar)*
          (.065+.41*(1.-climate.x))*(1.-smoothstep(1.,3.8,place.y-roadY));
      }
      #include <opaque_fragment>`);
  };
}
