// Metre-scale equipment shared by the WebGL and Canvas trucks.
import {services} from './town-life.js';
const white=0xeaf4f9,steel=0x899da9,iron=0x182938,red=0xde3026,amber=0xffb923;
export function rescueBody(role,box){
  const service=services[role];
  box(0,2.09,.22,1.58,.115,.34,iron);
  for(const i of [-1,1]){
    box(i*.48,2.2,.22,.62,.152,.29,i===1?service.light:0xff332c,true);
    box(i*.989,1.129,.43,.052,.42,1.45,role==='police'?white:service.paint);
    box(i*1.024,1.118,.37,.033,.125,1.73,role==='medic'?0x00959b:amber);
  }
  if(role==='police'){
    box(0,1.245,-1.44,1.89,.16,1.82,iron);
    box(0,.96,2.47,1.28,.14,.093,iron);
    for(const i of [-1,1]){
      box(i*.56,.91,2.53,.109,.52,.086,iron);
      box(i*1.039,1.123,.44,.034,.33,.29,amber);
    }
    return;
  }
  const medic=role==='medic',roof=medic?2.77:2.29;
  box(0,(roof+.9)/2,-1.48,2.03,roof-.9,1.92,service.paint);
  box(0,roof,-1.48,2.08,.09,1.95,white);
  for(const i of [-1,1]){
    box(i*.43,(roof+1.09)/2,-2.453,.815,roof-1.1,.066,white);
    box(i*.43,roof-.42,-2.51,.57,.42,.048,0x26485e);
    box(i*.87,roof-.145,-2.47,.203,.16,.09,red,true);
    box(i*1.023,1.19,-1.47,.043,.185,1.89,medic?0x00959b:amber);
    if(medic){
      for(let a=0;a<3;a++){
        const angle=a*Math.PI/3;
        for(let j=-2;j<=2;j++)box(i*1.041,1.99+.168*j*Math.cos(angle),-1.42+.168*j*Math.sin(angle),.049,.19,.19,0x2263ac);
      }
    }else{
      box(i*1.035,1.73,-1.42,.044,.69,1.43,steel);
      for(let j=0;j<5;j++)box(i*1.068,1.48+j*.13,-1.42,.04,.032,1.395,iron);
      box(i*.39,roof+.146,-.63,.091,.14,3.61,steel);
    }
  }
  if(!medic)for(let i=0;i<9;i++)box(0,roof+.138,-2.27+i*.408,.77,.066,.082,white);
}
