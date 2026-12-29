// Adult MakeHuman sculpts in a common eye-centred coordinate system. Each
// neighborhood resident gets one continuous mix, independent of detail level.
import {portrait,street} from './resident-heads.js';

function unpack(encoded,signed){
  const source=atob(encoded),words=new (signed?Int16Array:Uint16Array)(source.length/2);
  for(let i=0;i<words.length;i++)words[i]=source.charCodeAt(i*2)|(source.charCodeAt(i*2+1)<<8);
  return words;
}
const bell=x=>Math.exp(-x*x);
const unit=n=>Math.max(0,Math.min(1,n));
export function sculptFace(a,detail,positions,rgb,weave,indices,bones,weights,head,jaw,color){
  const data=detail?portrait:street;
  data.points??=unpack(data.coords,true);
  data.triangles??=unpack(data.index,false);
  const {points,count}=data,stride=count*3;
  const start=positions.length/3;
  const first=a.name==='Brandon'||a.name==='Amanda'?0:(a.id>>>5)%3;
  const second=(first+1+(a.id&1))%3;
  const blend=.08+((a.id>>>12)%39)*.01;
  const softer=a.long?.85:!a.beard&&(a.id&4)?.62:.07;
  const mix=(group,i)=>{
    const offset=4*group*stride+i;
    const at=j=>points[offset+j*stride];
    return ((1-softer)*(at(0)*(1-a.age)+at(1)*a.age)+softer*(at(2)*(1-a.age)+at(3)*a.age));
  };
  const coord=i=>(mix(first,i)*(1-blend)+mix(second,i)*blend)*.00025;
  const brow=color.setHex(a.hair).clone().multiplyScalar(.52);
  const skin=color.setHex(a.skin).clone();
  const width=.96+(a.id%8)*.011;
  for(let i=0;i<stride;i+=3){
    const x=coord(i),y=coord(i+1),z=coord(i+2),side=Math.abs(x);
    const front=unit((z-.004)*66),lipLine=-.074+.003*bell((side-.027)/.009);
    const smile=bell((y+.074)/.023)*(1-bell(side/.026))*bell(side/.054)*front;
    positions.push(x*width,1.657+y+smile*(a.duty==='neighbor'?.014:.004),.076+z);
    const lower=unit((lipLine-y+.002)*152)*front;
    bones.push(head,jaw,0,0);weights.push(1-lower,lower,0,0);weave.push(6);
    const socket=bell((side-.033)/.021)*bell((y-.001)/.015);
    const cheek=bell((side-.047)/.025)*bell((y+.03)/.026);
    const lip=bell((y-lipLine)/.008)*unit((.029-side)/.009);
    const beard=a.beard?unit((-.052-y+side*.33)*88)*unit((z+.058)*25)*(1-lip):0;
    const moustache=a.beard?bell((y+.063)/.005)*bell((side-.014)/.019)*front:0;
    const browLine=.02+.003*bell((side-.044)/.018);
    const arch=bell((y-browLine)/.0055)*unit((side-.009)*140)*unit((.062-side)*90)*front;
    const shade=1-.18*unit((-y-.085)*27)-socket*.32*front-.12*unit((-z-.02)*22);
    color.copy(skin).multiplyScalar(shade);
    color.r*=1+.043*cheek;
    color.g*=1-.074*cheek-.33*lip*front;
    color.b*=1-.043*cheek-.28*lip*front;
    color.lerp(brow,Math.max(.83*arch,beard*(.82+.11*Math.sin(x*1200+y*716)),moustache));
    rgb.push(color.r,color.g,color.b);
  }
  for(const index of data.triangles)indices.push(start+index);
}
