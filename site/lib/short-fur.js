import * as T from '../vendor/three.module.min.js';

// Work in metres relative to each moving part, so the fur follows a twitch
// or a stride without sliding, and a tiny paw gets finer hairs than a flank.
export function shortFur(vertexColors=false){
  const fur=new T.MeshStandardMaterial({vertexColors,roughness:.92});
  fur.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      hide=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`);
    shader.fragmentShader=`
      varying vec3 hide;
      float fibre(vec2 cell){
        vec3 u=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
        u+=dot(u,u.yzx+19.19);
        return fract((u.x+u.y)*u.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 flow=vec2(hide.x+.42*hide.z-.37*hide.y,hide.y+.23*hide.x+.47*hide.z);
      flow.x+=.008*sin(39.*flow.y+16.*flow.x);
      float footprint=length(fwidth(flow));
      float clumps=fibre(floor(flow*vec2(148.,49.)))-.5;
      float hairs=fibre(floor(flow*vec2(530.,91.)))-.5;
      float guard=fibre(floor((flow+vec2(.19*flow.y,0.))*vec2(709.,185.)))-.5;
      // Broad overlapping locks survive beyond the individual guard hairs.
      float lock=fibre(floor((flow+vec2(.014*sin(flow.y*18.),0.))*vec2(53.,16.)))-.5;
      float grain=.19*lock*(1.-smoothstep(.008,.036,footprint))+.22*clumps*(1.-smoothstep(.003,.015,footprint))
                 +(.43*hairs+.33*guard)*(1.-smoothstep(.001,.007,footprint));
      diffuseColor.rgb*=1.+grain;
    `).replace('#include <opaque_fragment>',`
      float fringe=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),3.);
      vec3 nap=mix(vec3(.74,.84,1.),vec3(1.,.87,.65),.5+.5*normal.y);
      outgoingLight+=nap*(.047+.46*diffuseColor.rgb)*fringe*(.89+grain);
      #include <opaque_fragment>`);
  };
  return fur;
}
