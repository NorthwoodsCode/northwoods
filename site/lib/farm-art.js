import {fields} from './east-land.js';
import {siding,shingles,brick,loam,leaves,stalks} from './street-detail.js';

const roof=0x485669,red=0xae3627,white=0xf3ddba,copper=0x90704a;
const sides=[-1,1],pi=Math.PI;
export function farmScene({s,near,box,orb,snow},simple){
  for(const {x,z,w,d,side,crop} of fields){
    if(Math.abs(s.x-x)>w+126||Math.abs(s.z-z)>d+126)continue;
    const season=s.season,winter=!season,fall=season===3;
    // Keep the planted strip clear of the farmhouse and barn.
    const rows=Math.ceil((2*w-42)/4.1);
    const corn=crop==='corn',tint=fall?0xd4a74f:corn?0x9abc45:0x84a648;
    const dirt=season===1?0x6d4e36:crop==='hay'?0xb7a051:0x856345;
    box(x-side*18,-.026,z,2*w-39,.14,2*d-3,winter?0xd5e0e9:dirt,loam);
    for(let i=0;i<rows;i++){
      const a=x-side*(w-4-4.1*i);
      if(Math.abs(s.x-a)>132)continue;
      const height=winter?.081:season===1?.15:.123;
      const tone=winter?i%2?snow:0xdce7ee:season===1?0x8f6945:fall?0x876135:0x46542c;
      if(crop!=='hay'||winter){
        box(a,height/2,z,1.79,height,d*2-7,tone,loam);
        if(season>=2){
          // Taper the last visible plants into the darker soil beyond.
          // Canvas uses small groups of stalks within walking distance.
          const n=Math.ceil((d*2-7)/(simple?2.18:8)),depth=(d*2-7)/n;
          for(let j=0;j<n;j++){
            const v=z-d+3.5+(j+.5)*depth,range=Math.hypot(s.x-a,s.z-v);
            if(range>(simple?23:81))continue;
            const wave=Math.sin(i*13.7+j*19.6);
            const h=(corn?1.68:.49)*(1+wave*.122);
            if(simple){
              for(const k of sides)box(a+.45*k,h*.5+.07,v+.38*k,1.34,h,1.26,tint,corn?stalks:leaves);
            }else{
              const size=h*Math.min(1,(82-range)/22);
              box(a,size*.5+.07,v,2.16,size,depth,tint,corn?stalks:leaves,false,wave>0?pi:0);
            }
          }
        }
      }
      if(crop==='hay'&&i%4===0)for(const k of sides){
        const v=z+k*(.28+.28*Math.sin(i*9))*d+k*18;
        orb(a,.88,v,2.82,1.96,1.98,0xb58743);
        box(a,1.12,v,.16,1.54,1.48,copper);
        if(winter)orb(a,1.62,v,2.48,.59,1.62,snow);
      }
    }
    for(const k of sides){
      const v=z+k*(d-2);
      if(Math.abs(s.z-v)>60)continue;
      for(let a=x-w+2;a<x+w-7;a+=6){
        if(!near(a,v,61))continue;
        box(a,.61,v,.16,1.34,.16,0x795339);
        for(const h of [.48,1])box(a+3,h,v,6.1,.12,.11,copper);
      }
    }
    const u=x+side*(w-17),v=z-10;
    if(!near(u,v,206))continue;
    // Gambrel barn, sliding doors, loft, cupola and an adjoining silo.
    const cover=winter?snow:roof;
    box(u,2.23,v,16,5.39,10.8,red,siding);
    box(u,5.81,v,11.93,2.16,10.72,red,siding);
    box(u,7.16,v,7.44,.99,10.71,red,siding);
    for(const k of sides){
      box(u+k*7.11,5.77,v,3.19,.27,11.59,cover,shingles,false,0,-k*.89);
      box(u+k*3.04,7.68,v,6.93,.29,11.58,cover,shingles,false,0,-k*.248);
      box(u,.41,v+k*5.41,16.34,.83,.26,0x948d81,brick);
      box(u,2.07,v+k*5.57,5.62,4.14,.21,white);
      for(const j of sides){
        box(u+j*1.3,1.98,v+k*5.69,2.48,3.97,.17,0x902927);
        for(const a of sides)box(u+j*1.31,2,v+k*5.84,.14,4.53,.1,white,0,false,0,a*.54);
        box(u+7.89*j,2.46,v+k*5.37,.33,4.98,.34,white);
      }
      box(u,5.79,v+k*5.41,1.95,2.06,.12,white);
      box(u,5.81,v+k*5.51,1.62,1.72,.12,roof);
    }
    box(u,8.74,v,1.81,1.29,1.81,red);
    box(u,9.48,v,2.09,.32,2.09,cover);
    const silo=x+side*(w-30),b=z-12;
    for(let j=0;j<12;j++){
      const yaw=j*pi/6,a=silo+2.21*Math.sin(yaw),c=b+2.21*Math.cos(yaw);
      box(a,5.06,c,1.26,10.87,.22,j%2?0x969ca0:0xa8a8a2,0,false,yaw);
      if(near(silo,b,60))for(const h of [2,5,8,10.42])box(a,h,c,1.32,.1,.31,roof,0,false,yaw);
    }
    orb(silo,10.5,b,4.83,3.72,4.83,cover);
  }
}
