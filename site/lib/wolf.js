import * as T from '../vendor/three.module.min.js';

// The local x-axis points from tail to nose. A set of elliptical cross sections
// describes each forged shell. The legs are separate motor / knee / hock chains.
export function createWolf() {
  const root=new T.Group(), pins=[], limbs=[], tail=[], plates=[];
  const metal=(color,metalness=.53,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true});
  const steel=metal(0x587089),graphite=metal(0x243547),black=metal(0x101923,.25);
  const nickel=metal(0x9cb4c6,.6), copper=metal(0xba6739,.48),gold=new T.MeshBasicMaterial({color:0xffb245});
  function part(parent,node,x=0,y=0,z=0) {
    parent.add(node); node.position.set(x,y,z); return node;
  }
  const joint=(...args)=>part(args[0],new T.Group(),...args.slice(1));
  function hull(parent,material,sections,sides=10) {
    const vertices=[],indices=[];
    // Each ring is [x, center height, half-height, half-width, lateral offset].
    sections.forEach(([x,y,h,w,z=0],i)=>{
      for(let j=0;j<sides;j++){
        const angle=(j+.5)/sides*Math.PI*2;
        vertices.push(x,y+h*Math.cos(angle),z+w*Math.sin(angle));
        if(i){
          const a=i*sides+j,b=i*sides+(j+1)%sides;
          indices.push(a-sides,b-sides,a,b-sides,b,a);
        }
      }
    });
    const last=(sections.length-1)*sides;
    for(let j=1;j<sides-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return part(parent,new T.Mesh(geo,material));
  }
  const shapes=new Map();
  function simple(parent,key,make,mat,x,y,z) {
    if(!shapes.has(key))shapes.set(key,make());
    return part(parent,new T.Mesh(shapes.get(key),mat),x,y,z);
  }
  function bar(parent,mat,start,end,r1,r2=r1) {
    const a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a);
    const m=simple(parent,'rod'+r2/r1,()=>new T.CylinderGeometry(r2/r1,1,1,8),mat,...a.lerp(b,.5).toArray());
    m.scale.set(r1,v.length(),r1);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return m;
  }
  function hub(parent,r,z=0) {
    for(const [radius,depth,material] of [[1,1,graphite],[.81,1.12,nickel],[.74,1.16,black],[.59,1.2,copper],[.49,1.23,gold],[.38,1.3,black],[.2,1.38,gold]]) {
      const m=simple(parent,'motor',()=>new T.CylinderGeometry(1,1,1,16),material,0,0,z);
      m.rotation.x=Math.PI/2;m.scale.set(radius*r,r*depth,radius*r);
    }
  }
  const body=joint(root,0,1.42,0);
  hull(body,black,[[-1.17,.01,.21,.21],[-.85,.03,.44,.42],[-.27,.11,.35,.29],[.35,0,.54,.45],[.83,0,.56,.46],[1.09,.11,.33,.26]]);
  for(let i=0;i<7;i++) {
    const x=-1.02+i*.28,rad=.37+.1*Math.cos((x-.8)*3);
    const plate=joint(body,x,.18,0);plates.push(plate);
    hull(plate,i%2?steel:graphite,[[-.3,.2,.11,rad*.88],[-.08,.06,.33,rad*1.17],[.17,.05,.31,rad]]);
    bar(plate,gold,[-.17,.365,0],[.05,.389,0],.022);
    for(const side of [-1,1]){
      const z=side*rad;
      hull(plate,steel,[[-.26,-.27,.01,.01,z*.72],[-.11,-.11,.15,.07,z],[.13,.09,.15,.05,z]]);
    }
  }
  for(const s of [-1,1]){
    bar(body,copper,[-.88,.02,s*.35],[.7,.06,s*.48],.055);
    bar(body,gold,[-.92,.08,s*.38],[.72,.12,s*.46],.018);
  }
  hull(body,graphite,[[.36,.29,.24,.27],[.84,.33,.41,.44],[1.27,.67,.36,.34],[1.48,.76,.21,.23]]);
  for(const s of [-1,1]) for(let i=0;i<4;i++){
    const x=.78+i*.15,y=.19+i*.11;
    hull(body,i%2?nickel:steel,[[x-.51,y+.13,.015,.012,s*.47],[x,y,.28,.12,s*.36],[x+.18,y+.12,.22,.09,s*.27]]);
  }
  const head=joint(body,1.45,.79,0);
  hull(head,graphite,[[-.39,-.02,.18,.24],[-.17,.06,.36,.37],[.22,.04,.31,.33],[.41,-.025,.18,.21],[.78,-.09,.105,.132]]);
  hull(head,steel,[[.11,.06,.23,.31],[.38,.01,.18,.21],[.75,-.055,.075,.14]]);
  hull(head,black,[[.68,-.097,.1,.15],[.83,-.09,.093,.135]]);
  hull(head,steel,[[-.1,-.12,.16,.27],[.35,-.25,.07,.17],[.73,-.225,.033,.106]]);
  for(const s of [-1,1]){
    const ear=joint(head,-.17,.26,.226*s);
    bar(ear,steel,[0,-.035,0],[-.09,.45,s*.08],.176,.015);
    bar(ear,black,[.115,.04,0],[-.067,.395,s*.07],.096,.006);
    hull(head,gold,[[.095,.117,.013,.035,s*.325],[.25,.068,.043,.042,s*.298],[.35,.05,.016,.025,s*.247]],6);
    hull(head,steel,[[-.23,.22,.01,.02,.45*s],[.11,.208,.094,.09,.29*s],[.39,.082,.034,.055,.222*s]]);
    for (let i=0;i<3;i++) hull(head,i%2?graphite:nickel,[[-.5,-.17+i*.085,.006,.01,.43*s],[-.12,-.13+i*.074,.095,.064,.328*s],[.22,-.088+i*.05,.047,.032,.286*s]]);
  }
  const pivot=joint(body,-.92,.25,0);
  let chain=pivot;
  for(let i=0;i<6;i++) {
    const node=joint(chain,i?-.245:0,0,0);tail.push(node);chain=node;
    const r=[.132,.164,.196,.18,.136,.064][i];
    hull(node,i%2?graphite:steel,[[-.4,.06,r*.12,r*.16],[-.2,0,r,r*.88],[.04,0,r*.85,r*.8]]);
    bar(node,i===5?gold:copper,[-.28,r*.76,0],[0,r*.85,0],.015);
  }
  for(const front of [true,false])for(const s of [1,-1]){
    const upper=joint(body,front?.78:-.81,front?.01:.055,s*.387);
    const knee=joint(upper,0,-.64,0);
    const hock=joint(knee,0,-.56,0);
    const foot=joint(hock,0,-.335,0);
    hub(upper,front?.30:.274);
    bar(upper,steel,[0,-.09,0],[0,-.59,0],front?.168:.218,.096);
    bar(upper,nickel,[.097,-.11,s*.12],[.072,-.52,s*.071],.092,.05);
    bar(upper,gold,[-.09,-.1,s*.126],[-.06,-.57,s*.095],.015);
    hub(knee,.127);
    bar(knee,graphite,[0,0,0],[0,-.56,0],.101,.06);
    bar(knee,copper,[.074,-.06,s*.07],[.053,-.47,s*.04],.036);
    bar(knee,nickel,[-.05,-.07,s*.064],[-.036,-.49,s*.045],.048,.025);
    hub(hock,.085);
    bar(hock,steel,[0,-.01,0],[0,-.338,0],.064,.08);
    hull(foot,graphite,[[-.103,-.014,.07,.117],[.047,.014,.12,.134],[.235,-.026,.061,.137]]);
    for(let j=-1;j<=1;j++)bar(foot,nickel,[.16,-.028,j*.086],[.308,-.088,j*.096],.056,.009);
    limbs.push({upper,knee,hock,foot,front,s});
  }
  pins.push(joint(head,.29,.05,.35),joint(head,-.14,.44,.22),joint(body,.82,.01,.59),
    joint(body,-.2,.52,0),joint(body,-.92,.31,.33),joint(limbs[0].knee,0,0,.12),joint(limbs[2].knee,0,0,.12));

  function pose(t,speed=0,spread=0,jump=0,phase=0) {
    const a=t*10+phase;
    body.position.y=1.416+Math.sin(t*2)*.012 + (.046-.072*Math.cos(2*a))*speed + jump*.68;
    body.rotation.z=.115*Math.sin(a)*speed-.16*jump;
    head.rotation.z=-.17+.024*Math.sin(t*2.2)-.12*speed-.07*Math.sin(a)*speed;
    tail.forEach((p,i)=>{
      p.rotation.z=(i===0?.58-.36*speed-.44*jump:i===5?-.3:-.015)+.056*Math.sin(t*3-i*.7);
      p.rotation.y=.074*Math.sin(t*3-i*.6);
    });
    plates.forEach((p,i)=>{p.position.y=.18+spread*(.5+.16*Math.sin(i*.6));p.rotation.z=spread*.15;});
    for(const {upper,knee,hock,foot,front,s} of limbs){
      const sign=front?-1:1, swing=a+(s===1?0:.59)+(front?0:Math.PI);
      // Shoulder blades sweep back, stifles fold forward. The paw stays level on stance.
      const drive=Math.sin(swing)*speed;
      const tuck=Math.max(0,Math.cos(swing))*speed;
      const thigh=sign*(front?.415:.61)+drive*.83+sign*tuck*.27-sign*(front?1.44:1.57)*jump;
      const shin=-sign*(front?.315:.72)+drive*.9-sign*tuck*.65-sign*(front?.91:.78)*jump;
      const ankle=sign*(front?.3:.58)+drive*.7+sign*tuck*.32-sign*1.39*jump;
      upper.rotation.z=thigh;knee.rotation.z=shin-thigh;
      hock.rotation.z=ankle-shin;foot.rotation.z=-ankle-body.rotation.z-.52*tuck;
    }
  }
  pose(0);
  return {root,pose,pins};
}
