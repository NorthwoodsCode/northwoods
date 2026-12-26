// Architectural detail around the two ends of the downtown walk.
// The solid shells, signs and stage footprints come from the street plan.
import * as T from '../vendor/three.module.min.js';
import {siding} from './street-detail.js';
import {batch,label} from './settlement.js';
import {clinic} from './town-sites.js';
import {blocks,ground,distance,city} from './region.js';
import {signs,stage,squareTrees} from './downtown.js';

const stone=0xe0c396,cream=0xefd8ae,shade=0x896849,gold=0xca923e,glass=0x20394b,
  steel=0x172737,snow=0xc4dfed,lit=0xffd891,red=0x9f2220,wood=0x87412b;
const {PI,cos,sin}=Math;

function counseling(parent,light,textures){
  const p=blocks.find(b=>b.lot==='clinic');
  const b=batch(parent,light,{x:p.x,z:p.z+p.d},p.y);
  const {box,round,rod,cone}=b;
  const pine=0x15604a,sage=0x47966f,white=0xf5f9ec,frame=0x113c36;
  const width=2*p.w,depth=2*p.d;
  box(0,p.h/2-.25,-p.d,width,p.h+.5,depth,pine,0,0,0,siding);
  // Clapboard, white corner boards and a snow-capped cornice.
  for(let i=0;i<19;i++)box(0,.49+i*.26,.024,width,.035,.054,sage);
  for(const [y,h,overhang,tint] of [[.22,.44,.12,white],[3.2,.14,.14,white],
    [5.14,.14,.16,white],[5.38,.33,.33,white],[5.6,.16,.41,snow]]){
    box(0,y,-p.d,width+overhang,h,depth+overhang,tint);
  }
  for(const side of [-1,1]){
    const x=side*3.49;
    for(const z of [0,-depth])box(side*p.w,2.71,z,.28,5.43,.28,white);
    // Paired windows with transoms, frosted panes and evergreen boxes.
    box(x,1.69,.09,3.08,2.49,.21,white);
    for(const offset of [-.71,.71]){
      box(x+offset,1.7,.217,1.33,2.21,.065,frame);
      box(x+offset,1.7,.26,1.21,2.08,.04,0xffcb88);
      box(x+offset,1.27,.29,1.21,1.24,.04,0x9abdb3);
      for(const y of [1.9,2.26])box(x+offset,y,.34,1.3,.065,.062,white);
      box(x+offset,2.53,.34,.052,.53,.062,white);
    }
    box(x,.5,.22,3.34,.27,.59,frame);
    box(x,.68,.22,3.41,.105,.62,snow);
    for(let i=-3;i<=3;i++){
      const px=x+i*.418;
      round(px,.74,.36,.28,.135,.2,pine);
      round(px,.83,.37,.18,.068,.15,snow);
      round(px+.09,.77,.53,.043,.044,.043,red);
    }
    box(side*1.03,1.37,.18,.22,2.74,.28,white);
    box(side*1.51,2.04,.23,.31,.64,.23,frame);
    box(side*1.51,2.04,.36,.234,.5,.18,lit);
    // A shallow porch keeps the walking route and the traffic lane open.
    b.beam([side*1.06,2.17,.25],[side*1.06,2.77,1.02],.06,white);
    const end=side*5.3;
    rod(end,.28,.26,.27,.56,frame);
    cone(end,.99,.26,.39,1.45,pine);
    cone(end,1.21,.26,.31,1.1,snow);
  }
  box(0,1.37,.1,1.94,2.74,.26,frame);
  box(0,1.28,.26,1.53,2.56,.14,white);
  box(0,1.6,.35,1.27,1.64,.044,glass);
  box(0,1.32,.38,1.27,.88,.04,0x8cb8b3);
  rod(.57,1.14,.43,.038,.48,gold);
  box(0,2.8,.67,2.75,.18,1.41,frame);
  box(0,2.96,.67,2.84,.16,1.49,snow);
  // Three balancing stones and two lines of type stay legible at street level.
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=300;
  const c=canvas.getContext('2d');
  c.fillStyle='#0c4437';c.fillRect(0,0,1536,300);
  c.strokeStyle='#e9f4de';c.lineWidth=8;c.strokeRect(6,6,1524,288);
  for(const [x,y,w,h,color] of [[165,215,97,25,'#e6f6db'],[181,152,73,30,'#91caa3'],[152,87,47,25,'#edbe78']]){
    c.beginPath();c.ellipse(x,y,w,h,-.05,0,PI*2);c.fillStyle=color;c.fill();
  }
  c.fillStyle='#fffff4';c.textAlign='center';
  c.font='bold 140px Georgia,serif';c.fillText('Grounding Stone',891,157,1152);
  c.font='bold 64px sans-serif';c.fillText('C O U N S E L I N G',891,246);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  textures.push(map);
  const sign=new T.Mesh(new T.PlaneGeometry(7.96,1.55),new T.MeshBasicMaterial({map}));
  sign.position.set(0,4.16,.23);b.group.add(sign);
  box(0,4.16,.11,8.04,1.63,.2,white);
  return b.finish();
}

function theater(parent,light,textures){
  const p=blocks.find(b=>b.lot==='grand');
  const b=batch(parent,light,{x:p.x-p.w,z:p.z},p.y,-PI/2),{box,rod,round}=b;
  // Limestone bays, fanlights and recessed doors face west onto Fourth.
  box(0,8,.12,24,16,.36,stone);
  for(const y of [.55,4.6,5.1,12.5,13.1,15,15.7]){
    box(0,y,.36,24.3,.32,.57,y===.55?shade:cream);
    box(0,y+.21,.41,24.4,.1,.62,snow);
  }
  for(let i=-2;i<=2;i++){
    const x=4.1*i;
    box(x,7.74,.33,3.18,5.1,.14,shade);
    rod(x,10,.34,1.59,.16,shade,PI/2);
    rod(x,10,.46,1.35,.17,glass,PI/2);
    box(x,7.79,.48,2.7,4.55,.18,glass);
    for(const side of [-1,1]){
      box(x+side*.63,7.87,.61,1.1,4.13,.07,lit);
      box(x+side*.63,7.84,.67,.06,4.22,.09,steel);
      box(x+side*.67,1.65,.4,1.27,3.3,.27,wood);
      box(x+side*.67,1.87,.55,.96,2.22,.08,glass);
      box(x+side*.24,1.1,.63,.06,.62,.12,gold);
    }
    for(const y of [6.54,8.6,9.93])box(x,y,.68,2.7,.11,.13,steel);
    for(let j=0;j<11;j++){
      const a=PI*(j+.5)/11;
      box(x+1.56*cos(a),10+1.56*sin(a),.53,.3,.42,.28,cream,0,0,a);
      if(j%2)b.beam([x,10,.64],[x+1.31*cos(a),10+1.31*sin(a),.64],.039,gold);
    }
    box(x,10, .74,2.7,.12,.12,gold);
    for(let j=-2;j<=2;j++)box(x+j*.66,14,.44,.46,1.19,.16,shade);
  }
  for(let i=-3;i<=2;i++){
    const x=(i+.5)*4.1;
    box(x,6.4,.45,.75,12.6,.53,cream);
    for(const y of [.56,3.4,5.45,11.8,12.19])box(x,y,.61,1.04,.34,.61,stone);
    for(const sx of [-.2,0,.2])box(x+sx,8.6,.72,.065,5.8,.12,stone);
  }
  // Lit projecting marquee, including the two returns seen from the street.
  box(0,3.85,2.03,13.05,1.25,3.3,red);
  for(const y of [3.23,4.47]){
    box(0,y,2.05,13.54,.16,3.56,gold);
    for(let j=-25;j<=25;j++)round(j*.257,y,3.87,.076,.076,.076,lit);
    for(const side of [-1,1])for(let j=0;j<=12;j++)round(6.78*side,y,.61+j*.254,.077,.077,.077,lit);
  }
  box(0,4.61,2.04,13.63,.16,3.63,snow);
  for(let j=-8;j<=8;j++)for(const z of [1.3,2.32,3.33])box(j*.73,3.12,z,.17,.09,.17,lit);
  textures.push(label(b.group,'G  R  A  N  D',0,3.86,3.73,9.04));
  for(const side of [-1,1]){
    const x=side*8.25;
    box(x,1.94,.73,2.34,2.5,.32,steel);
    box(x,1.94,.92,2.11,2.31,.12,side===1?0x246b74:red);
    for(let i=0;i<8;i++)box(x,2.13,1,.08,1.54,.05,lit,0,0,i*PI/8);
    box(x,1.21,1,1.85,.13,.08,gold);
    b.beam([side*5.84,4.6,3.59],[side*5.84,8.13,.36],.048,steel);
  }
  return b.finish();
}
function tower(parent,light,textures){
  const p=blocks.find(b=>b.high),b=batch(parent,light,p,p.y);
  const {box,rod}=b;
  for(const sign of [-1,1]){
    for(const x of [-9.76,-6.3,6.3,9.76]){
      box(x,p.h/2,sign*p.d,.67,p.h+.52,.52,cream);
    }
    for(const z of [-4.88,0,4.88]){
      box(sign*p.w,p.h/2,z,.57,p.h+.6,.58,stone);
    }
  }
  for(const y of [1,5.6,6.1,20,37,41.6,43]){
    box(0,y,0,20.8,.37,11.66,stone);box(0,y+.25,0,20.9,.13,11.8,snow);
  }
  for(let i=-3;i<=3;i++){
    box(i*1.72,2.4,5.67,1.58,4.8,.23,glass);
    box(i*1.72,3.73,5.83,1.41,1.53,.12,lit);
  }
  box(0,3.32,6.5,11.6,.41,2.72,steel);
  textures.push(label(b.group,'DUDLEY TOWER',0,4.78,5.96,8.61));
  // Four planes of blue glass meet above the limestone cornice.
  const roof=new T.Mesh(new T.ConeGeometry(Math.SQRT2,9,4,1,false,PI/4),
    new T.MeshStandardMaterial({color:0x32678a,emissive:0x0d2338,roughness:.38,flatShading:true}));
  roof.scale.set(9.8,1,5.43);roof.position.y=48;b.group.add(roof);
  for(const k of [-1,1]){
    for(let i=-3;i<=3;i++)b.beam([3.26*i,43.5,k*5.43],[0,52.5,0],.075,stone);
    for(let i=-1;i<=1;i++)b.beam([9.8*k,43.5,i*2.71],[0,52.5,0],.068,stone);
    for(let j=1;j<5;j++){
      const a=1-j/5;
      box(0,43.5+j*1.8,k*5.43*a,19.65*a,.1,.14,steel);
      box(k*9.8*a,43.5+j*1.8,0,.14,.1,10.9*a,steel);
    }
  }
  rod(0,54,0,.1,3.5,cream);b.round(0,55.8,0,.18,.18,.18,0xff3019);
  return b.finish();
}
function bandshell(parent,light,textures){
  const b=batch(parent,light,stage,ground(stage.x,stage.z),PI),{box,rod}=b;
  box(0,.24,0,14,.52,5.2,shade);box(0,.55,0,14.2,.13,5.3,snow);
  for(let i=-16;i<=16;i++)box(i*.395,2.2,-2.38,.36,3.36,.19,i%3?wood:shade);
  for(const side of [-1,1]){
    rod(side*6.4,2.79,1.6,.15,4.95,steel);
    b.beam([side*6.4,2.84,1.6],[side*5,4.99,2.16],.113,steel);
    box(side*5.46,1.48,.11,1.06,1.74,1.08,steel);
    for(const y of [1.13,1.96])rod(side*5.46,y,.68,.355,.1,glass,PI/2);
  }
  box(0,4.71,0,15,.23,6.38,glass,-.16);
  box(0,4.91,0,15.1,.19,6.46,snow,-.16);
  for(let i=-12;i<=12;i++)b.round(i*.55,4.69,2.56,.08,.108,.08,lit);
  textures.push(label(b.group,'WAUSAU  •  400 BLOCK',0,3.05,-2.21,8.2));
  return b.finish();
}

// Leafless street trees frame the plaza without obscuring the marquee.
function trees(b){
  for(const {x,z} of squareTrees){
    const y=ground(x,z),bark=0x573d30;
    b.rod(x,y+.22,z,.65,.47,steel);b.rod(x,y+.47,z,.69,.11,snow);
    b.rod(x,y+1.67,z,.16,3.34,bark);
    for(let j=0;j<9;j++){
      const a=j*2.4+x*.32,h=y+2.46+j*.13,r=1.52-j*.095;
      const tip=[x+r*cos(a),h+1.47,z+r*sin(a)];
      b.beam([x,h,z],tip,.069,bark);
      for(const side of [-1,1]){
        const u=a+side*.83;
        const twig=[tip[0]+.59*cos(u),tip[1]+.85+.31*cos(a),tip[2]+.59*sin(u)];
        b.beam(tip,twig,.034,bark);
        b.beam(twig,[twig[0]+.28*cos(a),twig[1]+.48,twig[2]+.28*sin(a)],.018,bark);
      }
      if(j%2)b.round(...tip,.086,.105,.086,lit);
    }
  }
}
function westBank(parent,light,textures){
  const p=blocks.find(b=>b.lot==='west');
  const b=batch(parent,light,{x:p.x-p.w,z:p.z},p.y,-PI/2);
  b.box(0,3,.04,12,5.9,.16,0x873821);
  for(const side of [-1,1]){
    b.box(side*5.78,3,.2,.41,6,.34,stone);
    for(let i=0;i<3;i++)
      b.box(side*(1.8+i*1.45),1.15,.21,1.29,1.64,.19,glass);
  }
  for(const h of [2.21,5.83]){
    b.box(0,h,.22,12.4,.3,.43,shade);
    b.box(0,h+.19,.24,12.45,.13,.51,snow);
  }
  textures.push(label(b.group,'W A U S A U',0,4.79,.24,10.81),
    label(b.group,'←  SCOTT ST     •     WASHINGTON ST  →',0,3.28,.24,10.81));
  return b.finish();
}

// A double-faced bracket clock reads from both directions on Third Street.
function streetClock(parent,light){
  const lot=blocks.find(p=>p.lot==='stories');
  const b=batch(parent,light,{x:lot.x+lot.w+1.56,z:lot.z-3.94},lot.y+5.46);
  b.box(-1.51,0,0,.32,2.68,.54,steel);
  for(const k of [-1,1]){
    b.beam([-1.51,k*1.13,0],[.12,k*1.13,0],.062,steel);
    b.beam([-1.45,k*.41,0],[-.64,k*1.13,0],.051,gold);
    b.round(0,k*1.15,0,.135,.153,.135,gold);
  }
  b.rod(0,0,0,1.09,.46,steel,PI/2);
  const hands=[];
  for(const side of [-1,1]){
    b.rod(0,0,.24*side,1.016,.044,gold,PI/2);
    b.rod(0,0,.27*side,.949,.039,0xffebbf,PI/2);
    for(let i=0;i<60;i++){
      const a=i*PI/30;
      b.box(.826*sin(a),.826*cos(a),.31*side,i%5?.018:.067,i%5?.065:.191,.025,steel,0,0,-a);
    }
    for(const hour of [false,true]){
      const len=hour?.54:.75;
      const hand=new T.Mesh(new T.BoxGeometry(hour?.091:.058,len+.12,.031).translate(0,len/2-.06,0),
        new T.MeshBasicMaterial({color:steel}));
      hand.position.z=(hour?.38:.336)*side;b.group.add(hand);
      hands.push({hand,side,period:hour?720:60});
    }
    b.round(0,0,.408*side,.102,.102,.071,gold);
  }
  b.finish();
  return minutes=>{
    for(const {hand,side,period} of hands)hand.rotation.z=-side*minutes*2*PI/period;
  };
}

export function downtownArt(parent,light,textures){
  const grand=theater(parent,light,textures),dudley=tower(parent,light,textures);
  const office=counseling(parent,light,textures);
  const stageRoof=bandshell(parent,light,textures),west=westBank(parent,light,textures);
  const streets=batch(parent,light,{x:0,z:0},0);
  const clock=streetClock(streets.group,light);
  trees(streets);
  for(const p of signs){
    const y=ground(p.x,p.z);
    streets.rod(p.x,y+1.58,p.z,.085,3.16,steel);
    streets.box(p.x,y+3,p.z,.16,.55,3.52,steel);
    for(const s of [-1,1]){
      textures.push(label(streets.group,s===1?p.text.replace('←','→'):p.text,p.x+s*.1,y+3,p.z,3.46));
      streets.group.children.at(-1).rotation.y=s*PI/2;
    }
  }
  // Vary cornice profiles on the narrow Third Street lots.
  for(const [i,p] of blocks.filter(b=>b.x+b.w===144&&b.lot).entries()){
    const y=p.y+p.h,z=p.z;
    const tint=[0x964127,0xe4bc74,0x356b64,0x861f18][i];
    for(const side of [-1,1]){
      streets.box(144.13,p.y+p.h/2,z+side*4.75,.52,p.h,.36,tint);
    }
    streets.box(144.15,y-.26,z,.58,.55,9.87,tint);
    streets.box(144.15,y+.073,z,.78,.19,9.94,snow);
    for(let k=-7;k<=7;k++)streets.box(144.36,y-.66,z+k*.6,.27,.33,.26,cream);
  }
  streets.finish();
  return s=>{
    office.visible=distance(s,clinic)<220;
    west.visible=distance(s,west.position)<117;
    grand.visible=distance(s,grand.position)<163;
    dudley.visible=distance(s,dudley.position)<520;
    stageRoof.visible=distance(s,city)<131;
    streets.group.visible=s.x> -153&&s.x<309&&s.z< -197&&s.z> -481;
    if(streets.group.visible)clock(s.minutes);
  };
}
