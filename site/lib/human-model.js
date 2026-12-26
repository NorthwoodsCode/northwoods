// Bind pose in metres, +Z forward. The cross sections below describe the
// contours of a single skinned mesh, including the clothes and face.
import * as T from '../vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const sides=[-1,1],ink=0x20212a,leather=0x362923,cream=0xf3e5cc,gold=0xffba40;
const skinTones=[0xd49570,0xf0b890,0x985b40,0xb87a56,0xe9aa85,0x804a35,0xc18260];
const cuts=[0x39251e,0x292021,0x72442c,0x291c17,0x9e7953,0x4b3025,0xada59b];
const pants=[0x374756,0x344964,0x31353e,0x52483d,0x354342];

export function appearance(key,coat,season=0,role=''){
  const name=typeof key==='string'?key:key?.name??key?.id??key?.job??('guest'+coat);
  let id=2166136261;
  for(const c of String(name))id=Math.imul(id^c.charCodeAt(0),16777619)>>>0;
  const amanda=name==='Amanda',brandon=name==='Brandon';
  const job=key?.job;
  const duty=role||({Paramedic:'medic',Firefighter:'fire',Deputy:'police',Ranger:'warden','Trail warden':'warden'}[job])||
    (key?.fire===undefined?'':key.fire?'fire':'medic');
  const service=['medic','fire','police','warden'].includes(duty);
  const host=duty==='host';
  const long=host||amanda||name==='Barb Jensen'||(!brandon&&!service&&duty!=='hunter'&&id%4===1);
  const winter=!season,helmet=duty==='rider'||duty==='skier';
  const warm=season===2&&!service&&!helmet&&duty!=='hunter';
  const work=duty==='hunter'||duty==='warden';
  const hat=helmet?'helmet':duty==='fire'?'fire':work||duty==='police'||duty==='usher'||duty==='keeper'?'cap':
    winter&&!service&&(amanda?role==='neighbor':true)?'knit':!long&&!warm&&id%3===0?'cap':'';
  const hair=host?0x58311d:amanda?0x2b191e:brandon?0x522e20:name==='Dale Kowalski'?0xb4a18d:cuts[(id>>>9)%cuts.length];
  const beard=brandon||(!long&&!service&&(duty==='hunter'||duty==='lumberjack'||duty==='angler'||id%5===0));
  const skin=host?0xe1a582:amanda?0xffdfce:brandon?0xfbd3bb:skinTones[(id>>>13)%skinTones.length];
  const cap=amanda?cream:brandon?0x19364c:duty==='fire'?gold:duty==='hunter'?0xff6714:work?0x325141:
    helmet?0x223049:service?0x243244:[coat,0x333641,0x53566a,0x29354a][(id>>>6)%4];
  const height=host?1:amanda?.961:brandon?1.043:name==='Big Ron'?1.08:.93+.014*((id>>>4)%10);
  const width=host?.88:amanda?.93:name==='Big Ron'?1.24:brandon?1.09:.92+.028*((id>>>18)%8);
  return {id,name,duty,coat,season,service,winter,warm,helmet,hat,cap,skin,hair,long,beard,width,height,
    trousers:host?0x9d1430:brandon?0x354e70:work?0x394435:service?0x28303b:pants[(id>>>16)%pants.length],
    plaid:brandon||duty==='lumberjack'||(!service&&!long&&id%6===0),
    scarf:amanda?cream:brandon?cap:[0xb23f32,0xcc8436,0x334653,cream][id%4]};
}

export function humanModel(a,detail=true,ghost=false,explore=false){
  const {coat,skin,hair,duty,cap,hat,service,winter,warm,trousers}=a;
  const host=duty==='host';
  const fine=explore&&detail&&!ghost;
  const trim=cap===cream?0xad3031:cream;
  const pos=[],rgb=[],indices=[],bones=[],weights=[],joints=[],bind=[],weave=[];
  const color=new T.Color();
  function joint(parent,x,y,z=0){
    const b=new T.Bone(),i=joints.length;
    b.position.set(x,y,z);
    if(parent!=null){b.position.sub(bind[parent]);joints[parent].add(b);}
    joints.push(b);bind.push(new T.Vector3(x,y,z));return i;
  }
  const hip=joint(null,0,.92),chest=joint(hip,0,.99),head=joint(chest,0,1.51),
    eyes=joint(head,0,1.657,.093),jaw=joint(head,0,1.601,0);
  const limb=[];
  const count=detail?16:7;
  // Each ring is [height, half width, half depth, forward offset, lateral
  // offset, blend to second joint, shade]. Vertices are shared around seams.
  function loft(b,paint,rows,n=count,b2=b,cloth=0,sculpt){
    const start=pos.length/3;
    color.setHex(paint);
    for(let j=0;j<rows.length;j++){
      const [y,w,d,z=0,x=0,blend=0,tone=1]=rows[j];
      for(let i=0;i<n;i++){
        const t=2*PI*i/n,u=sin(t),v=cos(t);
        const p=[x+w*u,y,z+d*v,tone];
        if(sculpt)sculpt(p,u,v,j);
        const r=start+j*n+i,s=start+j*n+(i+1)%n;
        if(j)indices.push(r-n,s-n,r,r,s-n,s);
        if(i>0&&i<n-1){
          if(!j)indices.push(start,r+1,r);
          if(j===rows.length-1)indices.push(r-i,r,r+1);
        }
        pos.push(p[0],p[1],p[2]);
        rgb.push(color.r*p[3],color.g*p[3],color.b*p[3]);
        bones.push(b,b2,0,0);weights.push(1-blend,blend,0,0);weave.push(cloth);
      }
    }
  }
  function oval(b,c,x,y,z,rx,ry,rz,slant=0){
    const rows=[];
    for(let j=0,m=detail?6:3;j<=m;j++){
      const t=(j/m-.5)*3.07;
      rows.push([y+ry*sin(t),rx*cos(t),rz*cos(t),z,x]);
    }
    loft(b,c,rows,detail?10:6,b,0,slant?(p,u)=>{p[1]+=slant*u;}:null);
  }
  const build=warm?.92:winter?1.055:1;
  const cloth=a.plaid?2:fine&&winter&&!service?4:1;
  const jacket=duty==='hunter'?0xf16a1c:coat;
  // A dropped hem over the pelvis, pulled waist, rib cage, shoulder seam
  // and collar. Blend the lower half into the hips as the spine twists.
  const body=detail?[
    [.907,.187,.146,-.01,0,.06,.63],[.919,.194,.148,-.009,0,.09,.95],
    [.938,.19,.143,-.004,0,.13],[.948,.186,.13,0,0,.21,.82],
    [.96,.194,.134,.002,0,.27],[1.005,.181,.128,.004,0,.36,.75],
    [1.055,.175,.123,.008,0,.55],[1.145,.166,.126,.008,0,.76],
    [1.221,.185,.139,.009,0,.92],[1.303,.205,.142,.007,0,1],
    [1.371,.212,.129,-.002,0,1],[1.422,.214,.116,-.006,0,1],
    [1.463,.159,.103,-.009,0,1],[1.5,.105,.085,-.014,0,1,.77]
  ]:[[.913,.197,.137,0,0,0,.75],[1.1,.166,.135,.005,0,.6],[1.41,.227,.13,0,0,1],[1.498,.1,.09,0,0,1]];
  for(const row of body){row[1]*=build;row[2]*=build;}
  loft(hip,jacket,body,count,chest,cloth);
  if(detail){
    const zipper=body.map(([y,,d,z,,w])=>[y,.007,.005,z+d,0,w]);
    loft(hip,ink,zipper,6,chest);
    if(fine&&!warm){
      loft(hip,0xbaa67f,body.map(([y,,d,z,,w])=>[y,.002,.003,z+d+.004,0,w]),6,chest);
      oval(chest,gold,0,1.372,.142,.009,.021,.007);
    }
    for(const k of sides){
      const pocket=body.slice(8,11).map(([y,w,d,z,,b])=>[y,.057,.019,z+.83*d,k*.098,b]);
      if(!warm)loft(hip,jacket,pocket,10,chest,cloth);
      if(!warm)oval(chest,service?gold:coat,k*.1,1.36,.129*build,.048,.012,.007);
      if(!warm)oval(chest,cream,k*.1,1.34,.129*build,.005,.005,.005);
    }
    if(host||duty==='clerk'||duty==='tavern'||duty==='lab'){
      const trim=host?gold:cream;
      for(const k of sides){
        loft(chest,trim,[[1.285,.007,.006,.144,k*.009],[1.415,.018,.01,.106,k*.067],
          [1.489,.021,.016,.042,k*.097]],8);
        if(host)oval(head,gold,.095*k,1.597,.018,.009,.023,.009);
      }
      oval(chest,trim,0,1.32,.141,.012,.016,.006);
      if(!host)oval(chest,cream,.092,1.294,.12,.044,.017,.009);
      loft(hip,ink,[[.93,.184,.146],[.976,.183,.146]]);
      oval(hip,gold,0,.952,.143,.035,.02,.008);
    }
    if(service||duty==='hunter'){
      loft(hip,ink,[[.92,.206,.153],[.976,.205,.153]]);
      oval(hip,gold,0,.949,.15,.039,.023,.009);
      oval(hip,ink,.188,.918,.075,.039,.082,.046);
      if(duty==='police'||duty==='warden')oval(chest,gold,.095,1.309,.146,.024,.032,.009);
      if(duty==='medic'){
        oval(chest,cream,.103,1.304,.145,.043,.043,.008);
        oval(chest,0xc82131,.103,1.304,.154,.026,.008,.004);
        oval(chest,0xc82131,.103,1.304,.154,.008,.026,.004);
      }
    }
  }
  if(['fire','medic'].includes(duty)){
    for(const y of [1.055,1.397]){
      const w=y>1.3?.23:.192;
      loft(chest,0xc9e83a,[[y,w,.151],[y+.049,w,.151]]);
      if(detail)loft(chest,cream,[[y+.016,w+.001,.152],[y+.034,w+.001,.152]]);
    }
  }
  loft(chest,skin,[[1.443,.078,.07,-.015],[1.511,.06,.061,-.012,0,.2,.56],[1.61,.065,.06,-.016,0,1,.62]],count,head);
  if(!warm){
    const scarf=winter&&!service&&!a.helmet;
    loft(chest,scarf?a.scarf:coat,[[1.422,.114,.113,0,0,0,.53],[1.462,.129,.124],
      [1.484,.108,.113,0,0,0,.69],[1.523,.113,.112],[1.539,.091,.091]],count,chest,1,
      (p,u,v)=>{p[1]+=.014*u-.025*Math.max(0,v);});
    if(scarf&&detail&&a.long)loft(chest,a.scarf,[[1.12,.039,.019,.138,.061],[1.23,.04,.018,.15,.067],[1.416,.046,.018,.12,.043],[1.47,.04,.018,.08,.052]]);
    if(scarf&&fine){
      const accent=a.scarf===cream?coat:cream;
      loft(chest,accent,[[1.453,.13,.125],[1.463,.13,.125]],count,chest,5,
        (p,u,v)=>{p[1]+=.014*u-.025*Math.max(0,v);});
      if(a.long){
        for(const y of [1.146,1.169])loft(chest,accent,[[y,.041,.021,.142,.063],[y+.011,.041,.021,.144,.064]],12);
        for(let j=-3;j<=3;j++){
          const x=.061+j*.011;
          loft(chest,a.scarf,[[1.086+.007*(j%2),.004,.005,.145,x],[1.13,.006,.008,.15,x]],6);
        }
      }
    }
  }else loft(chest,coat,[[1.47,.097,.087,-.009,0,0,.57],[1.503,.084,.075,-.011],[1.511,.073,.067,-.013]]);
  // From chin to crown. Recess the eye sockets, raise the bridge of the
  // nose and cheekbones, darken the temples and the underside of the jaw.
  const faceWidth=.95+(a.id%7)*.017;
  const skull=detail?[
    [1.533,.028,.031,.052,0,.8,.63],[1.545,.049,.063,.024,0,.59,.87],
    [1.565,.067,.079,.009,0,.24],[1.589,.076,.088,.004],
    [1.617,.082,.092,0],[1.637,.088,.095,-.002],[1.657,.088,.095,-.004],
    [1.676,.088,.1,-.004],[1.705,.089,.099,-.006],[1.737,.081,.091,-.007],
    [1.764,.064,.074,-.008],[1.783,.036,.042,-.009],[1.788,.008,.011,-.009]
  ]:[[1.536,.041,.049,.029],[1.612,.085,.096],[1.716,.091,.099,-.005],[1.78,.042,.055,-.005]];
  loft(head,skin,skull,detail?32:8,jaw,fine?6:0,(p,u,v,j)=>{
    if(v>.2){
      const side=Math.abs(u);
      if(detail&&j===6){const socket=Math.exp(-((side-.39)**2)*26);p[2]-=.006*socket;p[3]-=.34*socket;}
      if(detail&&j===5)p[2]+=.004*(1-side);
      if(detail&&j===7)p[2]+=.004;
      if(fine&&j===5)p[2]+=.004*Math.exp(-((side-.58)**2)*24);
    }
    if(p[1]>1.701){p[0]*=.88;p[2]*=.9;}
    p[0]*=faceWidth;
  });
  if(detail){
    for(const k of sides){
      oval(head,skin,.086*k,1.629,-.002,.016,.031,.017);
      oval(head,0x9a5441,.096*k,1.63,.009,.006,.016,.008);
      const x=.034*k;
      oval(eyes,0x583326,x,1.658,.083,.018,.008,.005,k*.001);
      oval(eyes,0xffead9,x,1.656,.084,.016,.0059,.005,k*.001);
      if(fine){
        const iris=[0x386269,0x825132,0x526540,0x43648c][a.id%4];
        oval(eyes,iris,x,1.656,.089,.0061,.0063,.003);
        oval(eyes,0x100e18,x,1.656,.0914,.0039,.0042,.0014);
        oval(eyes,0xfffef4,x-.0023,1.658,.0928,.0017,.0017,.001);
        oval(head,0x894e3a,.009*k,1.615,.112,.004,.002,.003);
      }else{
        oval(eyes,ink,x,1.656,.089,.0056,.0059,.0027);
        oval(eyes,0xffffff,x-.0017,1.658,.0916,.0015,.0015,.001);
      }
      oval(head,hair,x,1.675,.092,.022,.0035,.0037,-k*.0017);
      if(a.name==='Uncle Gary'||a.name==='Chad from Illinois')oval(head,ink,x,1.656,.101,.032,.019,.006);
    }
    loft(head,skin,[[1.61,.01,.009,.096,0,0,.6],[1.616,.017,.014,.101],[1.624,.012,.016,.103],[1.657,.008,.01,.094],[1.676,.01,.006,.093]],10);
    if(a.beard){
      loft(head,hair,[[1.522,.034,.045,.048],[1.538,.06,.069,.024],[1.57,.073,.088,.008],
        [1.607,.081,.092,.002],[1.65,.084,.062,-.005]],20,jaw,3,(p,u,v,j)=>{
        if(j>=3)p[1]-=Math.max(0,v)*(j===3?.044:.086);
      });
      for(const k of sides)oval(head,hair,.015*k,1.601,.097,.018,.006,.006,-k*.004);
    }
    const smile=host||duty==='neighbor';
    oval(head,a.long?0x993f42:0x7b4138,0,1.588,.096,.027,.004,.004);
    oval(jaw,0x522c2b,0,1.585,.096,.025,.0045,.0045);
    oval(jaw,a.long?0xc76b64:0xad5f52,0,1.58,.095,.021,.0037,.004);
    if(smile){
      oval(head,cream,0,1.585,.101,.021,.0026,.001);
      for(const k of sides)oval(head,0x713432,k*.023,1.59,.096,.008,.002,.003,k*.003);
    }
  }
  // A swept hairline, sideburns and layered locks rather than a solid cap.
  loft(head,hair,[[1.566,.087,.08,-.024],[1.645,.096,.105,-.008],[1.724,.102,.112,-.009],
    [1.77,.077,.088,-.011],[1.793,.041,.057,-.012],[1.798,.009,.01,-.01]],detail?24:8,head,3,(p,u,v,j)=>{
    const rise=Math.max(0,Math.min(1,(v+.45)*.93));
    if(j<2)p[1]+=rise*(j?.076:.137)+u*.009;
    if(!hat&&j>=2){
      const sweep=a.long?-1:1;
      p[0]-=.003*(j-1)*sweep;p[1]+=.011-.009*u*sweep;p[2]+=.005*v;
    }
    p[3]*=.84+.16*cos(u*31);
  });
  if(a.long){
    loft(head,hair,[[1.315,.125,.042,-.124],[1.454,.144,.068,-.093],[1.68,.095,.084,-.048]],count,head,3);
    for(const k of sides)for(let i=0;i<(detail?4:1);i++){
      const x=k*(.084+.008*i),z=.036-i*.023;
      loft(head,hair,[[1.349+.047*sin(i*8+k),.008,.009,.078,x*1.25],[1.466,.026,.032,.064,x*1.24],
        [1.582,.023,.033,z,x],[1.695,.019,.03,z,x*.9],[1.733,.009,.023,z,x*.72]],7,head,3);
    }
  }
  if(hat){
    const hard=hat==='fire'||hat==='helmet',r=hard?.136:.108;
    loft(head,cap,[[1.693,r,.125,0,0,0,.71],[1.724,r+.003,.126],[1.787,r*.89,.106],
      [1.826,r*.61,.075],[1.84,r*.27,.036]],count,head,hard?0:1);
    if(hat==='cap')oval(head,cap,0,1.711,.106,.11,.011,.087);
    if(hat==='fire'){
      oval(head,cap,0,1.703,-.025,.171,.014,.194);
      oval(head,ink,0,1.77,.116,.041,.052,.01);
      oval(head,gold,0,1.775,.125,.02,.026,.006);
    }
    if(hat==='helmet'){
      oval(head,cap,0,1.649,-.022,.132,.157,.135);
      oval(head,0x1b3446,0,1.656,.059,.131,.072,.092);
      oval(head,0x69b2c9,0,1.678,.074,.123,.034,.078);
    }
    if(hat==='knit'){
      loft(head,cap,[[1.688,.112,.128,0,0,0,.7],[1.695,.117,.131],[1.734,.114,.128],[1.739,.107,.118]],count,head,1);
      if(fine){
        for(const y of [1.702,1.72])loft(head,trim,[[y,.118,.132],[y+.008,.118,.132]],count,head,5);
        oval(head,leather,.047,1.715,.121,.026,.019,.008);
        oval(head,gold,.047,1.715,.129,.013,.008,.003);
      }
      if(a.name==='Amanda')oval(head,0xaf3028,0,1.851,0,.042,.043,.042);
    }
  }
  loft(hip,trousers,[[.764,.126,.09,-.028],[.802,.184,.122,-.013],[.873,.191,.128,-.006],[.931,.174,.112]]);
  for(const k of sides){
    const x=k*.096,arm=k*.194;
    const thigh=joint(hip,x,.917),shin=joint(thigh,x,.509,.018),foot=joint(shin,x,.101);
    const shoulder=joint(chest,arm,1.404),elbow=joint(shoulder,arm,1.097),hand=joint(elbow,arm,.834);
    limb.push({k,thigh,shin,foot,shoulder,elbow,hand});
    const leg=detail?[
      [.122,.078,.077],[.185,.083,.08],[.196,.076,.079,0,.97,.75],
      [.226,.082,.078,0,.94],[.306,.076,.082,-.011,.9],[.418,.067,.067,0,.8],
      [.468,.068,.077,.01,.68],[.493,.078,.085,.017,.54,.79],[.528,.081,.087,.018,.38],
      [.568,.076,.088,.005,.18,.77],[.672,.093,.105,0,.06],[.784,.102,.12,-.011,0],[.847,.089,.092,0,0],[.898,.051,.064,0,0]
    ]:[[.116,.077,.077],[.49,.075,.085,.01,.59],[.62,.087,.09,0,0],[.883,.078,.088,0,0]];
    loft(thigh,trousers,leg.map(([y,w,d,z=0,b=1,c=1])=>[y,w,d,z,x,b,c]),detail?12:6,shin,1);
    const shoe=host?ink:a.warm?0xede4d4:service||a.helmet?ink:leather;
    loft(foot,ink,[[.009,.082,.149,.053,x],[.037,.084,.154,.056,x]],detail?14:7);
    loft(foot,shoe,[[.032,.083,.149,.052,x],[.068,.084,.148,.051,x],[.102,.078,.106,.019,x],[.148,.069,.068,0,x],[.168,.063,.065,0,x]],detail?14:7);
    if(detail){
      for(let j=0;j<3;j++)oval(foot,0xb7a990,x,.094+.014*j,.117-.013*j,.048,.005,.009);
      if(duty==='fire')loft(shin,0xd9ed4b,[[.235,.089,.089,0,x],[.287,.089,.089,0,x]]);
    }
    const sleeve=detail?[
      [.828,.054,.057,1,.65],[.88,.058,.058,1],[.895,.067,.071,1,.77],
      [.957,.073,.075,1],[1.033,.077,.077,.97],[1.077,.072,.077,.74,.65],
      [1.11,.079,.084,.38],[1.139,.071,.074,.12,.73],[1.177,.078,.076,0],
      [1.241,.081,.081,0],[1.337,.086,.092,0],[1.403,.076,.084,0],[1.436,.062,.067,0],[1.456,.035,.04,0],[1.463,.016,.019,0]
    ]:[[.83,.057,.055,1],[1.107,.077,.077,.5],[1.38,.085,.091,0],[1.462,.044,.052,0]];
    if(detail)oval(elbow,warm?skin:coat,arm,1.097,0,warm?.046:.071,warm?.047:.073,warm?.049:.072);
    if(warm){
      loft(shoulder,skin,[[.812,.034,.035,0,arm,1],[.997,.05,.053,0,arm,1],[1.097,.044,.047,0,arm,.5],[1.29,.06,.062,0,arm]],detail?10:6,elbow);
    }
    loft(shoulder,coat,sleeve.filter(r=>!warm||r[0]>1.15).map(([y,w,d,b,c])=>[y,w*build,d*build,0,arm,b,c]),detail?12:6,elbow,cloth);
    if(fine&&winter&&!service){
      loft(elbow,a.scarf,[[.822,.058,.059,0,arm],[.837,.066,.065,0,arm],[.887,.066,.066,0,arm]],12,elbow,5);
      loft(elbow,coat,[[.849,.067,.067,0,arm],[.862,.067,.067,0,arm]],12,elbow,5);
    }
    if(host)loft(elbow,gold,[[.84,.044,.045,0,arm],[.867,.044,.045,0,arm]]);
    if(service)loft(elbow,0xe2ea80,[[.917,.08,.08,0,arm],[.952,.081,.084,0,arm]]);
    const glove=winter||duty==='fire'||duty==='hunter'||a.helmet;
    const palm=glove?ink:skin;
    loft(hand,palm,[[detail?.744:.669,.036,.021,0,arm],[.786,.047,.026,0,arm],[.846,.036,.029,0,arm]],detail?10:6);
    if(detail){
      for(let i=0;i<4;i++){
        const dx=(i-1.5)*.021*k,y=.746-[.059,.073,.078,.069][i],r=glove?.012:.01;
        loft(hand,palm,[[y,r*.58,.007,.012,arm+dx*1.25],[y+.01,r,.011,.011,arm+dx*1.22],
          [.731,r,.012,.002,arm+dx*1.1],[.764,r,.013,0,arm+dx]],6);
      }
      loft(hand,palm,[[.738,.01,.01,.026,arm+.065*k],[.769,.015,.014,.021,arm+.053*k],[.804,.019,.016,0,arm+.03*k]],7);
    }
    if(duty==='skater'){
      loft(foot,0x9eaebe,[[-.036,.009,.164,.033,x],[.018,.009,.153,.037,x]],8);
    }
    if(duty==='skier')oval(foot,0x3e88bf,x,0,.11,.056,.032,.86);
  }
  const geometry=new T.BufferGeometry();
  for(const [key,array,size] of [['position',pos,3],['color',rgb,3],['skinWeight',weights,4],['fabric',weave,1]])
    geometry.setAttribute(key,new T.Float32BufferAttribute(array,size));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const material=ghost?new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}):
    new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
  if(ghost){
    const attr=geometry.attributes.color;
    for(let i=0;i<attr.count;i++){
      const l=.12+.88*(attr.getX(i)*.4+attr.getY(i)*.5+attr.getZ(i)*.1);
      attr.setXYZ(i,.39*l,.98*l,1.45*l);
    }
  }else if(detail){
    // Anchor fabric grain, plaid and hair highlights to the bind pose so
    // patterns follow bending elbows without requiring any texture fetches.
    material.onBeforeCompile=shader=>{
      const vars='attribute float fabric; varying vec4 textile;\n';
      shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n textile=vec4(position,fabric);');
      shader.fragmentShader='varying vec4 textile;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(textile.w>.5){
          vec2 uv=vec2(textile.x+textile.z*.59,textile.y);
          float weave=sin(uv.x*915.)*sin(uv.y*910.);
          float fade=1.-smoothstep(.001,.007,length(fwidth(uv)));
          if(textile.w<5.5)diffuseColor.rgb*=1.+.14*weave*fade;
          if(textile.w>1.5&&textile.w<2.5){
            vec2 cell=abs(fract(uv*8.)-.5);
            vec2 line=smoothstep(vec2(.26),vec2(.28),cell);
            float stripe=1.-.37*(line.x+line.y);
            diffuseColor.rgb*=mix(1.,stripe,1.-smoothstep(.012,.052,length(fwidth(uv))));
          }
          if(textile.w>2.5&&textile.w<3.5)diffuseColor.rgb*=1.+.24*fade*sin(uv.x*940.+uv.y*22.);
          if(textile.w>3.5&&textile.w<4.5){
            float panel=fract(uv.y*11.+.12*sin(23.*uv.x));
            float seam=1.-smoothstep(.02,.078,abs(panel-.5));
            diffuseColor.rgb*=1.-.32*seam+.09*sin(6.283*panel);
          }
          if(textile.w>4.5&&textile.w<5.5)diffuseColor.rgb*=.94+.16*fade*cos(uv.x*856.);
          if(textile.w>5.5){
            vec2 cheek=(vec2(abs(textile.x),textile.y)-vec2(.051,1.629))*vec2(32.,52.);
            float flush=exp(-dot(cheek,cheek))*smoothstep(.018,.067,textile.z);
            diffuseColor.rgb*=vec3(1.+.035*flush,1.-.095*flush,1.-.063*flush);
          }
        }`);
    };
  }
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.name=a.name;mesh.add(joints[hip]);mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(joints));
  // Include extended arms and seated legs without skinning every vertex on
  // the CPU each frame to decide whether this actor is in the camera view.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.38);
  return {mesh,a,detail,limb,hip:joints[hip],chest:joints[chest],head:joints[head],eyes:joints[eyes],jaw:joints[jaw],
    dispose(){mesh.removeFromParent();mesh.skeleton.dispose();geometry.dispose();material.dispose();}};
}
