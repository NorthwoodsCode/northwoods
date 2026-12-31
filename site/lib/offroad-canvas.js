import {accessories,paintCSS} from './garage.js';
import {services} from './town-life.js';
import {rescueBody} from './service-art.js';
import {vehicles} from './fleet.js';
import {paintChassis} from './fleet-raster.js';
import {fleetShapes} from './fleet-shapes.js';
import {paintDial} from './snowmobile.js';

// Draw projected faces back to front. Heading, wheelbase and dimensions
// follow the same vehicles used by the WebGL renderer.
export function drawOffroad(c,p,local,yaw,unit,passengers,axle){
  const plow=p.role==='plow'||p.type==='plow',truck=p.type==='pickup'||plow;
  const service=services[p.role],ink=color=>'#'+color.toString(16).padStart(6,'0');
  const custom=paintCSS(p);
  const paint=custom||(service?ink(service.paint):plow?'#ec7a24':p.role==='logs'?'#267657':p.role==='local'?'#2575a4':truck?'#db492d':'#98c636');
  const steel='#93a8b7',dark='#162332',glass='#254558',rubber='#0a1522';
  const spec=vehicles[p.type],detailed=p.type==='viper'||p.type==='hummer';
  // Match the handedness of the 3D chassis, including tailgate lettering.
  const cos=Math.cos(p.heading-yaw),sin=Math.sin(yaw-p.heading)*(detailed?-1:1),faces=[];
  if(detailed){
    const project=local;
    local=(x,y,z,depth)=>project(-x,y,z,depth);
  }
  function face(color,...points){
    const depth=detailed?0:points.reduce((sum,[x,y,z])=>sum+x*sin+z*cos,0)/points.length;
    faces.push({color,depth,points});
  }
  function block(x,y,z,w,h,d,front,top=front,side=front){
    const a=x-w,b=x+w,l=y-h,t=y+h,u=z-d,v=z+d;
    const k=cos>0?u:v,m=sin>0?a:b;
    face(front,[a,l,k],[b,l,k],[b,t,k],[a,t,k]);
    face(side,[m,l,u],[m,l,v],[m,t,v],[m,t,u]);
    face(top,[a,t,u],[b,t,u],[b,t,v],[a,t,v]);
  }
  if(spec.paint){
    for(const shape of fleetShapes(p.type)){
      const o=shape.layer==='rotor'?{...shape,roll:p.type==='plane'?p.rotor||0:0}:shape;
      if(o.layer==='wheel'){
        const {x,z,w}=o,r=o.y*(p.damage>=2&&z>0&&x>=0?.63:1);
        const hub=r+axle(detailed?-x:x,z);
        if(detailed){
          const edge=(side,i)=>[x+side*w/2,hub+Math.sin(i*Math.PI/7)*r,z+Math.cos(i*Math.PI/7)*r];
          for(let i=0;i<14;i++)face(rubber,edge(-1,i),edge(1,i),edge(1,i+1),edge(-1,i+1));
        }else block(x,hub,z,w/2,r*.86,r*.85,rubber,dark);
        if(!x||x*sin<0)for(const [size,color] of [[1,rubber],[.61,steel],[.51,dark],[.24,steel]]){
          face(color,...Array.from({length:14},(_,i)=>{
            const a=i*Math.PI/7+p.travel/r;
            return [x+(Math.sign(x)||-Math.sign(sin))*(w*.5+.026-size*.023),hub+Math.sin(a)*r*size,z+Math.cos(a)*r*size];
          }));
        }
        if(detailed&&x*sin<0){
          const edge=x+Math.sign(x)*(w*.5+.024),count=p.type==='viper'?5:7;
          for(let j=0;j<count;j++){
            const a=p.travel/r+j*2*Math.PI/count;
            const spoke=(u,v)=>[edge,hub+r*Math.sin(a+v)*u,z+r*Math.cos(a+v)*u];
            face(steel,spoke(.19,-.21),spoke(.57,-.08),spoke(.57,.08),spoke(.19,.21));
          }
        }
        continue;
      }
      const paint=custom&&o.color===spec.paint?custom:'#'+o.color.toString(16).padStart(6,'0');
      if(o.points){
        face(paint,...o.points);
        continue;
      }
      const {x,y,z,w,h,d,tilt,roll}=o;
      const ca=Math.cos(tilt),sa=Math.sin(tilt),cb=Math.cos(roll),sb=Math.sin(roll);
      const corner=(a,b,k)=>{
        const u=(a*w*cb-b*h*sb)/2,v=(a*w*sb+b*h*cb)/2,t=k*d/2;
        if(o.layer==='rotor'&&p.type==='heli'){
          const a=p.rotor||0;
          return [x+u*Math.cos(a)+t*Math.sin(a),y+v,z+t*Math.cos(a)-u*Math.sin(a)];
        }
        return [x+u,y+v*ca-t*sa,z+v*sa+t*ca];
      };
      const m=sin>0?-1:1,k=cos>0?-1:1;
      face(paint,corner(-1,-1,k),corner(1,-1,k),corner(1,1,k),corner(-1,1,k));
      face(paint,corner(m,-1,-1),corner(m,-1,1),corner(m,1,1),corner(m,1,-1));
      face(paint,corner(-1,1,-1),corner(1,1,-1),corner(1,1,1),corner(-1,1,1));
    }
    if(p.role==='logs'){
      for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)
        block((j-1.5+i*.5)*.41,1.6+i*.36,-1.96,.188,.18,1.07,'#e6af6f','#854529','#67371b');
      for(const z of [-2.68,-1.22])block(0,2.5,z,.46,.05,.06,'#ff9523');
    }
    if(p.type==='boat'){
      for(let i=0;i<3;i++){
        const a=p.travel*1.8+i*Math.PI/3,u=.87*Math.sin(a),v=.87*Math.cos(a);
        face(dark,[u-.05,1.55+v,-1.8],[u+.05,1.55+v,-1.8],[-u+.05,1.55-v,-1.8],[-u-.05,1.55-v,-1.8]);
      }
    }
  }else{
    for(const i of [-1,1]){
      for(const j of [-1,1]){
        const x=i*(truck?.91:.58),z=j*(truck?1.49:.73),r=truck?.46:.354;
        const hub=r+axle(x,z);
        block(x,hub,z,.18,r*.85,r*.84,rubber,dark);
        if(i*sin<0)for(const [factor,color] of [[1,rubber],[.58,steel],[.43,dark],[.19,steel]]){
          face(color,...Array.from({length:12},(_,k)=>{
            const a=k*Math.PI/6+p.travel/r;
            return [x+i*(.21-.01*factor),hub+Math.sin(a)*r*factor,z+Math.cos(a)*r*factor];
          }));
        }
      }
      if(truck){
        block(i*.941,1.08,-1.42,.072,.23,.93,paint,dark);
        block(i*1.07,1.45,.864,.144,.077,.088,dark);
        block(i*.804,1.08,2.38,.15,.108,.043,'#fff4c9');
      }else{
        block(i*.49,.82,0,.276,.072,1.109,paint);
        block(i*.42,.76,1.14,.165,.068,.019,'#fff4c9');
      }
      block(i*(truck?.86:.42),truck?1.06:.754,truck?-2.43:-1.155,.099,truck?.165:.059,.04,p.braking?'#ff6536':'#a82921');
    }
    if(truck){
      if(service){
        rescueBody(p.role,(x,y,z,w,h,d,color,lit)=>block(x,y,z,w/2,h/2,d/2,lit&&x*p.flash>0?'#fff9ed':ink(color)));
      }else if(plow){
        const lift=p.type==='plow'&&!p.blade?.54:0;
        block(0,.54+lift,2.97,1.26,.52,.11,paint,'#ffa344');
        block(0,.12+lift,3.09,1.27,.08,.06,dark);
        for(const i of [-1,1])block(1.17*i,1.24+lift,2.89,.04,.31,.04,'#ffa344');
        block(0,2.16,.17,.71,.1,.15,'#ffbd4d');
      }else if(p.role==='logs'){
        for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)
          block((j-1.5+i*.5)*.41,1.28+i*.36,-1.49,.188,.18,.82,'#e6af6f','#854529','#67371b');
        for(const z of [-2,-1])block(0,2.18,z,.46,.05,.06,'#ff9523');
      }
      block(0,.708,0,.93,.252,2.31,dark);
      block(0,1.077,.84,.968,.215,1.503,paint,custom||p.role||plow?paint:'#ee6243',custom||p.role||plow?paint:'#bc3727');
      block(0,1.61,.242,.9,.312,.821,glass);
      block(0,1.954,.205,.983,.077,.854,'#dcc9a9','#fff2d1');
      block(0,1.051,-2.345,.945,.258,.056,paint,dark);
      block(0,1.159,-2.424,.22,.043,.03,dark);
      block(0,.666,-2.429,1.018,.103,.087,steel);
      block(0,.669,-2.52,.204,.065,.016,'#fff2d1');
    }else{
      block(0,.59,0,.474,.276,1.041,paint);
      block(0,.924,-.189,.287,.096,.596,dark);
      block(0,1.103,.44,.055,.228,.052,steel);
      block(0,1.33,.44,.62,.045,.05,dark);
      for(const i of [-1,1])block(0,.926,i*.828,.575,.038,.187,dark);
    }
  }
  if(p.kit)accessories(p,(_,x,y,z,w,h,d,color)=>block(x,y,z,w/2,h/2,d/2,ink(color)));
  c.beginPath();
  for(const side of [-1,1])for(const end of [side,-side]){
    c.lineTo(...local(side*(spec.track+.18),.03,end*(spec.tail-.14)));
  }
  c.closePath();c.fillStyle='#05172c62';if(!p.flight)c.fill();
  c.strokeStyle='#06121f66';c.lineWidth=Math.max(.5,.013*unit);
  if(detailed){
    paintChassis(c,faces,local);
    if(!passengers)return;
  }
  const panes=passengers?[]:null;
  for(const {color,points} of faces.sort((a,b)=>b.depth-a.depth)){
    if(!detailed){
      c.fillStyle=color;c.beginPath();
      for(const corner of points)c.lineTo(...local(...corner));
      c.closePath();c.fill();c.stroke();
    }
    if(panes&&(color===glass||color==='#20445d'))panes.push(points);
  }
  if(panes?.length){
    c.save();c.beginPath();
    for(const points of panes){
      c.moveTo(...local(...points[0]));
      for(const corner of points.slice(1))c.lineTo(...local(...corner));
      c.closePath();
    }
    c.clip();passengers();c.restore();
  }
}
export function offroadCockpit(c,p,w,h){
  const truck=vehicles[p.type].cab,scale=Math.min(w/520,h/600);
  c.translate(w/2,h*.72);c.scale(scale,scale);
  if(truck){
    const spec=vehicles[p.type];
    c.fillStyle=paintCSS(p)||(p.type==='viper'?'#'+spec.paint.toString(16):spec.color);
    c.fillRect(-340,-38,850,109);
    if(p.type==='viper'){
      c.fillStyle='#fff';
      for(const side of [-1,1])c.fillRect(90+side*62,-38,89,55);
    }
    c.fillStyle='#233343';c.fillRect(-w/scale,17,2*w/scale,h/scale);
  }else{
    c.fillStyle=vehicles[p.type].color;c.beginPath();c.roundRect(-203,0,406,280,28);c.fill();
  }
  c.fillStyle='#142331';c.beginPath();c.roundRect(-101,-61,202,96,13);c.fill();
  c.save();c.translate(-92,-53);c.scale(.48,.48);
  paintDial(c,Math.round(p.speed*2.23694),p.boost);c.restore();
  c.translate(0,truck?98:68);c.rotate(p.turn*(truck?1.74:.14));
  c.strokeStyle='#0a1521';c.lineWidth=18;c.fillStyle='#798996';
  if(truck){
    c.beginPath();c.arc(0,0,140,0,Math.PI*2);c.stroke();
    c.fillRect(-138,-10,276,20);c.fillRect(-11,0,22,140);
    c.fillStyle='#192734';c.fillRect(-53,-33,106,66);
  }else{
    c.fillRect(-235,-7,470,14);
    c.fillStyle='#162533';
    for(const side of [-1,1])c.fillRect(side*197-46,-18,92,36);
  }
}
