// Bind pose in metres, +Z forward. The cross sections below describe the
// contours of a single skinned mesh, including the clothes and face.
import {sculptFace} from './portrait.js';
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
    winter&&!service&&(amanda?role==='neighbor':brandon||id%5!==2)?'knit':!long&&!warm&&id%3===0?'cap':'';
  const age=amanda||brandon||host?.19:name==='Dale Kowalski'?.91:((id>>>15)%94)*.01;
  const hair=host?0x58311d:amanda?0x2b191e:brandon?0x522e20:age>.76?0x92887e:cuts[(id>>>9)%cuts.length];
  const beard=brandon||(!long&&!service&&(duty==='hunter'||duty==='lumberjack'||duty==='angler'||id%5===0));
  const skin=host?0xe1a582:amanda?0xffdfce:brandon?0xfbd3bb:skinTones[(id>>>13)%skinTones.length];
  const cap=amanda?cream:brandon?0x19364c:duty==='fire'?gold:duty==='hunter'?0xff6714:work?0x325141:
    helmet?0x223049:service?0x243244:[coat,0x333641,0x53566a,0x29354a][(id>>>6)%4];
  const height=host?1:amanda?.961:brandon?1.043:name==='Big Ron'?1.08:.93+.014*((id>>>4)%10);
  const width=host?.88:amanda?.93:name==='Big Ron'?1.24:brandon?1.09:.92+.028*((id>>>18)%8);
  return {id,name,age,duty,coat,season,service,winter,warm,helmet,hat,cap,skin,hair,long,beard,width,height,
    trousers:host?0x9d1430:brandon?0x354e70:work?0x394435:service?0x28303b:pants[(id>>>16)%pants.length],
    plaid:brandon||duty==='lumberjack'||(!service&&!long&&id%6===0),
    scarf:amanda?cream:brandon?cap:[0xb23f32,0xcc8436,0x334653,cream][id%4]};
}

export function humanModel(a,detail=true,ghost=false,explore=false,routine=null){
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
  const count=detail?16:explore?10:6;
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
        // Folds bunch on the inside of an elbow, knee and coat hem.
        if(cloth&&cloth!==3&&y<1.5){
          const fold=sin(83*y+3*u+v*2+sin(t*3+a.id)+x*14);
          const pinch=Math.max(0,1-Math.abs(y-(y<.77?.48:1.074))*6);
          const grain=fold*(.012+pinch*.043);
          p[0]+=w*u*grain;p[2]+=d*v*grain;p[1]+=.003*sin(t*2+y*31);
          p[3]*=.96+grain*2.1;
        }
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
    loft(b,c,rows,detail?10:explore?8:5,b,0,slant?(p,u)=>{p[1]+=slant*u;}:null);
  }
  const build=(warm?.89:winter?1.005:.96)*(a.long?.93:1);
  const hem=winter&&!service?(a.long?.153:.096):.045;
  const cloth=a.plaid?2:winter&&!service&&a.id%3?4:1;
  const jacket=duty==='hunter'?0xf16a1c:coat;
  // A dropped hem over the pelvis, pulled waist, rib cage, shoulder seam
  // and collar. Blend the lower half into the hips as the spine twists.
  const body=detail||explore?[
    [.907,.187,.146,-.01,0,.06,.63],[.919,.194,.148,-.009,0,.09,.95],
    [.938,.19,.143,-.004,0,.13],[.948,.186,.13,0,0,.21,.82],
    [.96,.194,.134,.002,0,.27],[1.005,.181,.128,.004,0,.36,.75],
    [1.055,.175,.123,.008,0,.55],[1.145,.166,.126,.008,0,.76],
    [1.221,.185,.139,.009,0,.92],[1.303,.205,.142,.007,0,1],
    [1.371,.212,.129,-.002,0,1],[1.422,.214,.116,-.006,0,1],
    [1.463,.159,.103,-.009,0,1],[1.5,.105,.085,-.014,0,1,.77]
  ]:[[.913,.197,.137,0,0,0,.75],[1.1,.166,.135,.005,0,.6],[1.41,.227,.13,0,0,1],[1.498,.1,.09,0,0,1]];
  for(const row of body){
    const tail=Math.max(0,Math.min(1,(1.14-row[0])*5));
    row[1]*=build*(1+tail*(a.long?.27:.13));
    row[2]*=build*(1+tail*.14);
    row[0]-=hem*tail;
  }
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
        for(const y of [1.146,1.169]){
          const z=.138+(y-1.12)*.109,x=.061+(y-1.12)*.055;
          loft(chest,accent,[[y,.042,.022,z,x],[y+.011,.042,.022,z+.0012,x+.0006]],count);
        }
        for(let j=-3;j<=3;j++){
          const x=.061+j*.011;
          loft(chest,a.scarf,[[1.086+.007*(j%2),.004,.005,.145,x],[1.13,.006,.008,.15,x]],6);
        }
      }
    }
  }else loft(chest,coat,[[1.47,.097,.087,-.009,0,0,.57],[1.503,.084,.075,-.011],[1.511,.073,.067,-.013]]);
  sculptFace(a,detail,pos,rgb,weave,indices,bones,weights,head,jaw,color);
  const iris=[0x365759,0x58301c,0x415742,0x425572][a.id%4];
  for(const k of sides){
    const x=.032*k*(.96+(a.id%8)*.011);
    if(detail){
      oval(eyes,0xc4aaa0,x,1.657,.077,.0165,.014,.0178);
      oval(eyes,iris,x+k*.001,1.657,.094,.0059,.006,.0018);
      oval(eyes,0x120f0f,x+k*.001,1.657,.0953,.0032,.0036,.0011);
      if(fine)oval(eyes,cream,x+k*.001-.0018,1.659,.0964,.0011,.0011,.0005);
      if(a.name==='Uncle Gary'||a.name==='Chad from Illinois')oval(head,ink,x,1.656,.103,.032,.019,.006);
      if(a.beard){
        const beard=a.age>.64?0x615851:hair;
        loft(head,beard,[[1.528,.016,.021,.069,k*.012,.95],[1.542,.026,.026,.063,k*.022,.93],
          [1.56,.024,.032,.054,k*.039,.81],[1.58,.018,.037,.046,k*.053,.46],
          [1.61,.012,.029,.028,k*.064],[1.645,.009,.019,.014,k*.071]],10,jaw,3);
      }
    }else{
      // Preserve eye contrast even in a face only a few pixels high.
      loft(eyes,iris,[[1.651,.002,.001,.094,x],[1.657,.011,.005,.094,x],[1.663,.003,.001,.094,x]],5);
    }
  }
  // Vary the parting, stray ends and crown above the temples.
  loft(head,hair,[[1.566,.087,.08,-.024],[1.645,.096,.105,-.008],[1.724,.102,.112,-.009],
    [1.77,.077,.088,-.011],[1.793,.041,.057,-.012],[1.798,.009,.01,-.01]],detail?24:8,head,3,(p,u,v,j)=>{
    const rise=Math.max(0,Math.min(1,(v+.45)*.93));
    if(j<2)p[1]+=rise*(j?.076:.137)+u*.009+.006*sin(u*13+a.id);
    if(!j&&!a.long)p[1]+=.034*(1-rise);
    if(!hat&&j>=2){
      const sweep=a.long?-1:1;
      p[0]-=.003*(j-1)*sweep;p[1]+=.011-.009*u*sweep;p[2]+=.005*v;
    }
    p[3]*=.84+.16*cos(u*31);
  });
  if(fine&&!hat){
    const part=a.long?-1:1;
    for(let i=0;i<9;i++){
      const u=(i-4)*.25,edge=u*u;
      const x=part*(u*.074-.003),z=.092-.047*edge;
      const y=1.708-.028*edge+.007*sin(i*2.03+a.id);
      loft(head,hair,[[y,.003,.004,z,x],[y+.027,.018,.012,z+.005,x-.008*part],
        [1.756,.023,.021,z-.007,x*.78],[1.79,.018,.027,.046,x*.62-.019*part],
        [1.802,.004,.011,.003,x*.59-.017*part]],7,head,3);
    }
  }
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
      if((fine||explore)&&(a.name==='Amanda'||a.id%3===1)){
        for(const y of [1.702,1.72])loft(head,trim,[[y,.118,.132],[y+.008,.118,.132]],count,head,5);
        oval(head,leather,.047,1.715,.121,.026,.019,.008);
        oval(head,gold,.047,1.715,.129,.013,.008,.003);
      }
      if(a.name==='Amanda'&&(explore||detail))oval(head,0xaf3028,0,1.851,0,.042,.043,.042);
    }
  }
  if(detail||explore||!winter)loft(hip,trousers,[[.764,.12,.086,-.028],[.802,.17,.114,-.013],[.873,.18,.128,-.006],[.931,.174,.112]]);
  for(const k of sides){
    const x=k*.087,arm=k*(a.long?.176:.19);
    const thigh=joint(hip,x,.917),shin=joint(thigh,x,.509,.018),foot=joint(shin,x,.101);
    const shoulder=joint(chest,arm,1.404),elbow=joint(shoulder,arm,1.097),hand=joint(elbow,arm,.834);
    limb.push({k,thigh,shin,foot,shoulder,elbow,hand});
    // Let the low edge of a parka move with the leading thigh.
    for(let j=0;j<body.length&&body[j][0]<.94;j++)for(let i=0;i<count;i++){
      const v=j*count+i;
      if(pos[3*v]*k<=0)continue;
      const hemWeight=Math.max(0,.94-pos[3*v+1])*3.8;
      bones[4*v+1]=thigh;weights[4*v+1]=hemWeight;weights[4*v]=1-hemWeight;
    }
    const leg=detail||explore?[
      [.122,.078,.077],[.185,.083,.08],[.196,.076,.079,0,.97,.75],
      [.226,.082,.078,0,.94],[.306,.076,.082,-.011,.9],[.418,.067,.067,0,.8],
      [.468,.068,.077,.01,.68],[.493,.078,.085,.017,.54,.79],[.528,.081,.087,.018,.38],
      [.568,.076,.088,.005,.18,.77],[.672,.093,.105,0,.06],[.784,.102,.12,-.011,0],[.847,.089,.092,0,0],[.898,.051,.064,0,0]
    ]:[[.116,.066,.065],[.29,.078,.078,-.013],[.46,.063,.077,.01,.68],[.525,.071,.073,.01,.42],[.74,.093,.105,-.008,0],[.88,.081,.098,0,0]];
    loft(thigh,trousers,leg.map(([y,w,d,z=0,b=1,c=1])=>[y,w*.935,d,z,x+k*.009*sin(6*y),b,c]),detail?12:explore?9:5,shin,1);
    const shoe=host?ink:a.warm?0xede4d4:service||a.helmet?ink:leather;
    loft(foot,ink,[[.007,.068,.135,.05,x],[.015,.073,.141,.05,x],[.035,.074,.142,.05,x]],detail?14:explore?9:5);
    loft(foot,shoe,[[.032,.072,.141,.05,x],[.059,.071,.139,.049,x],[.078,.07,.128,.039,x],[.102,.066,.099,.022,x],[.141,.063,.067,0,x],[.176,.064,.066,0,x]],detail?14:explore?9:5);
    if(detail){
      for(let j=0;j<3;j++)oval(foot,0xb7a990,x,.094+.014*j,.117-.013*j,.048,.005,.009);
      if(duty==='fire')loft(shin,0xd9ed4b,[[.235,.089,.089,0,x],[.287,.089,.089,0,x]]);
    }
    const sleeve=detail||explore?[
      [.828,.054,.057,1,.65],[.88,.058,.058,1],[.895,.067,.071,1,.77],
      [.957,.073,.075,1],[1.033,.077,.077,.97],[1.077,.072,.077,.74,.65],
      [1.11,.079,.084,.38],[1.139,.071,.074,.12,.73],[1.177,.078,.076,0],
      [1.241,.081,.081,0],[1.337,.086,.092,0],[1.391,.073,.085,0],[1.412,.067,.072,0],[1.438,.049,.053,0],[1.45,.026,.024,0]
    ]:[[.83,.045,.045,1],[1.02,.063,.065,1],[1.107,.06,.061,.5],[1.32,.076,.084,0],[1.4,.069,.07,0],[1.456,.026,.041,0]];
    if(detail&&warm)oval(elbow,skin,arm,1.097,0,.046,.047,.049);
    if(warm){
      loft(shoulder,skin,[[.812,.034,.035,0,arm,1],[.997,.05,.053,0,arm,1],[1.097,.044,.047,0,arm,.5],[1.29,.06,.062,0,arm]],detail?10:explore?8:5,elbow);
    }
    loft(shoulder,coat,sleeve.filter(r=>!warm||r[0]>1.15).map(([y,w,d,b,c])=>[y,w*build*.917,d*build*.95,-.011*sin(8*(y-.83)),arm+k*.009*sin(6*(y-.8)),b,c]),detail?12:explore?9:5,elbow,cloth);
    if(fine&&winter&&!service){
      loft(elbow,a.scarf,[[.822,.058,.059,0,arm],[.837,.066,.065,0,arm],[.887,.066,.066,0,arm]],12,elbow,5);
      loft(elbow,coat,[[.849,.067,.067,0,arm],[.862,.067,.067,0,arm]],12,elbow,5);
    }
    if(host)loft(elbow,gold,[[.84,.044,.045,0,arm],[.867,.044,.045,0,arm]]);
    if(service)loft(elbow,0xe2ea80,[[.917,.08,.08,0,arm],[.952,.081,.084,0,arm]]);
    const glove=winter||duty==='fire'||duty==='hunter'||a.helmet;
    const palm=glove?ink:skin;
    loft(hand,palm,[...(detail?[]:[[.679,.022,.014,.026,arm],[.708,.038,.02,.015,arm]]),[.744,.038,.022,0,arm],[.786,.043,.026,0,arm],[.846,.034,.029,0,arm]],detail?10:explore?8:5);
    if(!detail)loft(hand,palm,[[.733,.01,.011,.024,arm+k*.056],[.791,.019,.02,0,arm+k*.032]],5);
    if(detail){
      for(let i=0;i<4;i++){
        const dx=(i-1.5)*.021*k,y=.746-[.059,.073,.078,.069][i],r=glove?.012:.01;
        loft(hand,palm,[[y,r*.67,.008,.04-i*.003,arm+dx*.83],[y+.01,r,.011,.033-i*.003,arm+dx*.9],
          [.727,r,.012,.009,arm+dx],[.764,r,.013,0,arm+dx]],6);
      }
      loft(hand,palm,[[.738,.01,.01,.026,arm+.065*k],[.769,.015,.014,.021,arm+.053*k],[.804,.019,.016,0,arm+.03*k]],7);
    }
    if(duty==='skater'){
      loft(foot,0x9eaebe,[[-.036,.009,.164,.033,x],[.018,.009,.153,.037,x]],8);
    }
    if(duty==='skier')oval(foot,0x3e88bf,x,0,.11,.056,.032,.86);
  }
  // Props share the same skin, depth buffer and draw call as the person.
  // A separate joint lets the handle track a wrist while the bag hangs plumb.
  const equipped=['bag','coffee','phone','shovel'].includes(routine);
  const tool=equipped?joint(null,0,0):null;
  if(routine==='coffee'){
    loft(tool,cream,[[-.068,.031,.031],[.064,.044,.044]],12);
    loft(tool,0x814f31,[[-.033,.036,.036],[.032,.042,.042]],12);
    loft(tool,ink,[[.062,.047,.047],[.071,.047,.047],[.079,.043,.043]],12);
  }else if(routine==='phone'){
    loft(tool,ink,[[-.061,.051,.011],[.1,.051,.011]],8);
    loft(tool,0x78c3e9,[[-.05,.041,.007,-.009],[.09,.041,.007,-.009]],8);
  }else if(routine==='shovel'){
    loft(tool,0xa17147,[[-.85,.016,.016],[.27,.016,.016]],8);
    oval(tool,ink,0,.28,0,.077,.026,.022);
    loft(tool,0xaa311c,[[-1,.258,.046],[-.956,.251,.036,-.02],[-.8,.215,.035,-.041]],8);
    loft(tool,0x626a73,[[-1,.26,.051],[-.98,.256,.046]],8);
  }else if(routine==='bag'){
    for(const k of sides)loft(tool,leather,[[-.212,.012,.012,k*.072],[0,.014,.014,0]],6);
    loft(tool,0xbf8f52,[[-.48,.107,.146],[-.428,.126,.154],[-.166,.112,.168]],8,tool,1);
    loft(tool,0x36594a,[[-.429,.127,.156],[-.387,.126,.159]],8);
    oval(tool,0xdeac62,.03,-.147,.066,.053,.158,.056,.034);
    for(const k of sides)oval(tool,k<0?0x557838:0x779747,.028*k,-.134,-.056,.045,.092,.033,k*.032);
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
  }else{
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
          if(textile.w>2.5&&textile.w<3.5){
            float strand=uv.x+.017*sin(uv.y*11.+uv.x*12.);
            diffuseColor.rgb*=1.+fade*(.32*sin(strand*940.)+.19*sin(strand*473.));
          }
          if(textile.w>3.5&&textile.w<4.5){
            float panel=fract(uv.y*11.+.12*sin(23.*uv.x));
            float seam=1.-smoothstep(.02,.078,abs(panel-.5));
            diffuseColor.rgb*=1.-.32*seam+.09*sin(6.283*panel);
          }
          if(textile.w>4.5&&textile.w<5.5)diffuseColor.rgb*=.94+.16*fade*cos(uv.x*856.);
          if(textile.w>5.5){
            vec2 cheek=(vec2(abs(textile.x),textile.y)-vec2(.051,1.629))*vec2(32.,52.);
            float flush=exp(-dot(cheek,cheek))*smoothstep(.018,.067,textile.z);
            diffuseColor.rgb*=vec3(1.+.012*flush,1.-.026*flush,1.-.014*flush);
            vec2 brow=vec2((abs(textile.x)-.034)*39.,(textile.y-1.68)*217.);
            brow.y+=1.62*brow.x*brow.x+.16*brow.x;
            float arch=1.-smoothstep(.39,1.14,dot(brow,brow));
            diffuseColor.rgb*=1.-.46*arch*smoothstep(.055,.08,textile.z);
          }
        }`);
    };
  }
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.name=a.name;mesh.add(joints[hip]);if(equipped)mesh.add(joints[tool]);mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(joints));
  // Include extended arms and seated legs without skinning every vertex on
  // the CPU each frame to decide whether this actor is in the camera view.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.38);
  return {mesh,a,detail,limb,tool:joints[tool],hip:joints[hip],chest:joints[chest],head:joints[head],eyes:joints[eyes],jaw:joints[jaw],
    dispose(){mesh.removeFromParent();mesh.skeleton.dispose();geometry.dispose();material.dispose();}};
}
