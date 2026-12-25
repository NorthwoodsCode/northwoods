import {cityStreets,squareHalf} from './downtown.js';
import {city} from './geography.js';

// Paint on the same snow mesh that takes the paw prints, shadows and
// headlights. Distances to both axes leave intersections clear of curbs.
export const cityPaint=`
  if(q.x>-86.&&q.x<239.&&q.y>-387.&&q.y< -271.&&edge>0.){
    vec2 street=vec2(32.);
    ${cityStreets.map(p=>{
      const axis=p.w?'x':'y';
      return `{
        vec2 v=abs(q-vec2(${p.x.toFixed(1)},${p.z.toFixed(1)}))-vec2(${p.w.toFixed(1)},${p.d.toFixed(1)});
        street.${axis}=min(street.${axis},max(v.x,v.y));
      }`;
    }).join('')}
    float lane=min(street.x,street.y),corner=max(street.x,street.y);
    if(lane<6.){
      float run=street.x<street.y?q.x:q.y;
      float tire=abs(abs(lane-1.74)-.86);
      float rut=1.-smoothstep(.09,.28,tire+.08*dust);
      vec3 asphalt=snow*vec3(.42,.44,.48)*(.86+.52*powder-.26*rut);
      asphalt*=paving(q,d,4.);
      if(season>0.){
        float wet=climate.z*smoothstep(.05,.5,powder+dust);
        asphalt=mix(asphalt,winterHaze()*.42,wet*.64*pow(1.-abs(ray.y),3.));
      }
      float grit=smoothstep(2.86,3.77,lane+.24*dust+.13*drift);
      float divider=(1.-smoothstep(.049,.09,abs(lane-.12)))*smoothstep(7.5,8.,corner);
      asphalt+=vec3(.54,.32,.067)*divider;
      float zebra=(1.-smoothstep(.83,.93,abs(corner-5.25)))*step(.41,fract(lane*1.18+.24));
      asphalt=mix(asphalt,snow*.98,zebra*.89);
      vec3 walk=snow*(.68+.16*step(.032,fract(run*.58)));
      walk*=1.-.18*step(4.01,lane)*step(lane,4.14);
      walk=mix(walk,snow,smoothstep(5.42,6.,lane));
      color=mix(asphalt,walk,grit);
    }
    vec2 plaza=abs(q-vec2(${city.x}.,${city.z}.));
    float square=max(plaza.x,plaza.y);
    if(!skating&&square<${squareHalf}.){
      float paved=max(smoothstep(16.7,17.,square),1.-smoothstep(1.61,1.78,min(plaza.x,plaza.y)));
      vec2 stone=fract(q*vec2(1.1,2.2));
      float joint=step(.042,min(stone.x,stone.y));
      color=mix(color,snow*vec3(.94,.72,.64)*(.77+.23*joint),paved*.79);
    }
  }`;
