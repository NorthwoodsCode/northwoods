// Metres in the vehicle frame, with positive offsets toward the nose.
// The same wheel and cab positions drive both renderers and the camera.
// Chassis data shared by collision probes, cameras, both renderers and GPS.
function chassis(label,action,paint,radius,tail,height,turn,track,wheel,base,eye,options={}){
  const n=Math.ceil((tail-radius)/.72),offsets=Array.from({length:n*2+1},(_,i)=>(i-n)*(tail-radius)/n);
  return {label,action,paint,color:'#'+paint.toString(16).padStart(6,'0'),radius,tail,height,turn,track,wheel,base,eye,
    axles:wheel?[base,-base]:[],offsets,cab:true,...options};
}
export const vehicles={
  sled:{label:'Snowmobile',action:'Ride snowmobile',color:'#76eafa',radius:.73,offsets:[-1,-.2,.6,1.4],turn:2.28,
    height:1.05,track:.67,base:1.5,tail:1.7,eye:[0,2,-.37],seat:.926},
  pickup:{label:'Pickup',action:'Drive pickup',color:'#ff8b70',radius:1.08,offsets:[-1.55,-.78,0,.78,1.55],turn:1.44,
    height:2.04,track:.91,base:1.5,tail:2.53,eye:[.39,1.685,.012],cab:true,ramSpeed:5},
  atv:{label:'ATV',action:'Ride ATV',color:'#b6f36a',radius:.77,offsets:[-.56,0,.56],turn:2.85,
    height:1.05,track:.58,base:.73,tail:1.19,eye:[0,1.947,-.31],seat:1.01},
  suv:{label:'SUV',action:'Drive SUV',color:'#68c3ff',paint:0x2363aa,radius:1.08,offsets:[-1.45,-.72,0,.72,1.45],turn:1.65,
    height:2.18,track:.89,base:1.44,tail:2.5,eye:[.41,1.65,.08],cab:true,wheel:.43,axles:[1.44,-1.44],ramSpeed:5},
  sedan:{label:'Sedan',action:'Drive sedan',color:'#e5aaff',paint:0x963b81,radius:.98,offsets:[-1.33,-.67,0,.67,1.33],turn:1.83,
    height:1.48,track:.8,base:1.37,tail:2.31,eye:[.39,1.23,.04],cab:true,wheel:.34,axles:[1.37,-1.37]},
  semi:{label:'Semi-truck',action:'Drive semi',color:'#ffd066',paint:0xe6a22b,radius:1.23,offsets:[-2.16,-1.44,-.72,0,.72,1.44,2.16],turn:1.02,
    height:3.44,track:1,base:2.26,tail:3.35,eye:[.53,2.44,1.11],cab:true,wheel:.55,axles:[2.26,-1.15,-2.48],ramSpeed:3.5},
  utv:{label:'Side-by-side',action:'Drive side-by-side',color:'#ffad6b',paint:0xf26c26,radius:.9,offsets:[-.84,0,.84],turn:2.42,
    height:1.93,track:.72,base:1.04,tail:1.7,eye:[.32,1.55,-.15],cab:true,wheel:.4,axles:[1.04,-1.04]},
  boat:{label:'Airboat',action:'Pilot airboat',color:'#4ef2bf',paint:0x128d82,radius:1.05,offsets:[-1.44,-.72,0,.72,1.44],turn:1.64,
    height:2.57,track:.85,base:1.5,tail:2.41,eye:[0,1.93,-.05],seat:.86},
  plow:{label:'Snowplow',action:'Drive snowplow',color:'#ffbf43',radius:1.18,offsets:[-1.55,-.78,0,.78,1.55,2.12],turn:1.27,
    height:2.26,track:.91,base:1.5,tail:2.53,eye:[.39,1.72,.012],cab:true,ramSpeed:4},
  viper:chassis('Dodge Viper','Drive Dodge Viper',0xe31724,1,2.24,1.26,2.08,.783,.344,1.26,[.35,1.063,-.47],
    {speed:1.93,mass:1.54,color:'#ff6965',tailLight:.689}),
  hummer:chassis('GMC Hummer EV','Drive GMC Hummer EV',0xffcf13,1.18,2.76,2.08,1.46,.944,.476,1.72,[.44,1.745,.29],
    {speed:1.33,mass:4.1,ramSpeed:3.5,tailLight:1.102}),
  cruiser:chassis('Police cruiser','Drive cruiser',0x617db0,.98,2.31,1.68,1.94,.8,.34,1.37,[.39,1.23,.04],{speed:1.64,mass:1.6}),
  tow:chassis('Tow truck','Drive tow truck',0xf68e26,1.09,2.96,2.52,1.23,.91,.48,1.81,[.4,1.82,.53],{speed:1.03,mass:3.2,ramSpeed:4.5}),
  cycle:chassis('Bicycle','Pedal bicycle',0xfbd338,.49,1.03,1.19,3.4,0,.345,.683,[0,1.86,-.15],{speed:.53,mass:.16,cab:false,seat:.96}),
  motorbike:chassis('Motorcycle','Ride motorcycle',0xf44836,.57,1.25,1.21,2.7,0,.36,.831,[0,1.81,-.14],{speed:1.69,mass:.39,cab:false,seat:.9}),
  cart:chassis('Golf cart','Drive golf cart',0x4ec997,.78,1.48,1.95,2.85,.625,.264,.87,[.3,1.47,-.12],{speed:.74,mass:.65}),
  tractor:chassis('Tractor','Drive tractor',0x79b632,1.09,2.19,2.68,1.44,.88,.59,1.29,[0,2.17,-.43],{speed:.68,mass:3.6,ramSpeed:3}),
  monster:chassis('Monster truck','Drive monster truck',0xb659e9,1.24,2.54,2.7,1.67,1.04,.756,1.64,[.36,2.19,.22],{speed:1.31,mass:4.6,ramSpeed:3}),
  dozer:chassis('Bulldozer','Drive bulldozer',0xffba2f,1.21,2.43,2.57,1.24,.86,.49,1.21,[0,2.07,-.39],{speed:.62,mass:6.3,ramSpeed:2}),
  heli:chassis('Helicopter','Pilot helicopter',0x3dadde,1.07,3.14,2.69,1.12,.8,0,1.5,[.36,1.47,.68],{air:true,speed:.5,mass:1.7}),
  plane:chassis('Bush plane','Pilot plane',0xf4512d,1,3.13,2.48,1.06,.75,.295,1.16,[.32,1.65,.46],{air:true,speed:1.38,mass:1.45}),
  ufo:{label:'UFO',action:'Board UFO',color:'#70ffec',radius:3.18,tail:3.18,offsets:[0],height:2.8,hull:1.23,
    air:true,cab:true,speed:1.5,mass:3,turn:2.15,eye:[0,2.05,.3],wheel:0,axles:[],track:0,base:0},
  train:chassis('Freight train','Drive locomotive',0xe99542,1.24,4.02,3.54,0,.74,.438,2.78,[.48,2.71,1.85],{speed:1.44,mass:18,ramSpeed:2,axles:[2.78,1.75,-1.75,-2.78]}),
  jetski:chassis('Jet ski','Ride jet ski',0x46e2e5,.72,1.53,1.08,2.43,.48,0,.96,[0,1.78,-.21],{water:true,speed:1.4,mass:.52,cab:false,seat:.81})
};
export const floats=p=>p?.type==='boat'||p?.type==='jetski';
export function vehicleName(p){
  const name=vehicles[p.type].label;
  return p.type==='viper'||p.type==='hummer'||name==='ATV'||name==='SUV'||name==='UFO'?name:name.toLowerCase();
}
