import {CylinderGeometry} from '../vendor/three.module.min.js';
import {ramps} from './ramps.js';
import {terrainHeight} from './region.js';

// Planks, reflective edge blocks and flags use the same cross sections
// in the instanced scene and the depth-sorted Canvas view.
const orange=0xff681c,white=0xeafaff,iron=0x243444;
function boards(r){
  const rows=[],half=r.width/2,n=r.length*2;
  const snow=r.id==='den',wood=r.id==='logs'||r.id==='lake',road=r.id==='road';
  const colors=snow?[0xd1e6f2,0xe3f4ff]:wood?[0x94623e,0xb88450]:[0x425461,0x506471];
  for(let i=0;i<n;i++){
    const t=(i+.5)/2,x=r.x+r.dx*t,z=r.z+r.dz*t,y=r.base+r.grade*t;
    const parts=[];
    function add(side,h,w,height,d,color,slope=false,lit=false,round=false){
      parts.push({x:x-side*r.dz,y:y+h,z:z+side*r.dx,w,height,d,color,slope,lit,round});
    }
    const fill=snow?.22+t*r.grade:.22;
    add(0,-fill/2,r.width,fill,.502,colors[i%2],true);
    if(r.id==='logs'){
      const stack=Math.floor((y-terrainHeight(x,z))/.46);
      for(let j=0;j<stack;j++)add(0,-.42-j*.46,r.width+.18,.44,.46,0x664126,false,false,true);
    }
    for(const sign of [-1,1]){
      const edge=sign*(half-.13);
      add(edge,.035,.26,.08,.51,i%4<2?orange:white,true,true);
      add(sign*.96,.014,.43,.025,.51,snow?0x94b5ca:wood?0x6e503d:iron,true);
      if(!snow&&(i%4===3||i===0)){
        const post=y-terrainHeight(x-edge*r.dz,z+edge*r.dx);
        if(post>.23)add(edge,-post/2,.24,post,.28,wood?0x71482b:iron);
      }
      if(i===0||i===n-1){
        add(edge,1,.078,2,.078,iron);
        add(edge,1.48,.09,.29,.09,white,false,true);
        add(edge+sign*.38,1.83,.79,.41,.07,orange,false,true);
        add(edge+sign*.38,1.83,.13,.42,.08,white,false,true);
      }
      if(r.id==='freight'){
        add(sign*half,-.2,.12,.36,.53,0x822725,true);
        if(i===12||i===15){
          const hub=.58+terrainHeight(x-edge*r.dz,z+edge*r.dx)-y;
          add(edge,hub,.54,1.16,1.16,0x151c25,false,false,true);
          add(edge+sign*.24,hub,.12,.58,.58,0xb5c3cd,false,false,true);
        }
      }
      if(wood&&i%3===2)add(sign*1.9,.026,.86,.048,.48,white,true);
      if(road&&i%3===0)add(sign*2.32,.026,.72,.042,.24,orange,true,true);
      // Two wide arrowheads pointing at the lip.
      const v=i%8;
      if(v>=2&&v<=6)add(sign*(6-v)*.25,.046,.64,.036,.53,snow?iron:orange,true,true);
    }
    rows.push({x,z,parts,r,rampRow:true});
  }
  return rows;
}
export const rampRows=ramps.flatMap(boards);
export function buildRamps(kit,group){
  const round=new CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2);
  for(const {r,parts} of rampRows){
    for(const p of parts){
      const angle=p.slope?Math.atan(r.grade):0;
      kit.part(p.x,p.y,p.z,p.w,p.height,p.d/Math.cos(angle),p.color,0,p.round?round:kit.cube,
        p.lit?kit.lamp:kit.solid,-angle,Math.PI-r.heading);
    }
  }
  kit.build(group);
}
export function paintRamp(ctx,row,point){
  const {r,parts}=row;
  for(const p of parts){
    const vertex=(i,j,k)=>{
      const side=i*p.w/2,d=k*p.d/2;
      return point(p.x+r.dx*d-r.dz*side,p.y+j*p.height/2+(p.slope?r.grade*d:0),p.z+r.dz*d+r.dx*side);
    };
    ctx.fillStyle='#'+p.color.toString(16).padStart(6,'0');
    ctx.beginPath();
    if(p.slope){
      for(const i of [-1,1])for(const k of [i,-i])ctx.lineTo(...vertex(i,1,k));
    }else{
      for(const i of [-1,1])for(const j of [i,-i])ctx.lineTo(...vertex(i,j,i));
    }
    ctx.closePath();ctx.fill();
  }
}
