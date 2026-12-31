// Arrival points are on the public side of the counter or cabin door.
import {cabins} from './waystations.js';

export const homes=cabins.map((p,i)=>({
  x:p.x,z:p.z+5,name:p.name,store:'property',deed:i?'west':'spruce',price:i?150:90,
  bay:{x:p.x+10.8,z:p.z+1}
}));
export const fair={x:-251,z:-464,name:'Marathon County Fair',store:'fair',games:['rings','derby','pull'],yaw:0};
export const market={x:-240,z:-464,name:'Farmers market',store:'market',games:[],yaw:0};
export const gathering={x:48,z:-131,name:'Lake Wausau Snowmobile Club',store:'gathering',games:['rally'],yaw:0};
export const clubBays=[-1,1].map(k=>['Lake Wausau club · '+(k<0?'West':'East'),
  gathering.x+4.8*k,gathering.z-.3,Math.PI-k*.22]);
export const countyStops=[fair,market,gathering];
export const prizes={rings:20,derby:50,pull:35,rally:40};
// A short two-jump line beside the den pickup. The solid tops double as
// the construction dimensions for the tabletop and the woodshed roof.
export const picnic={x:15.4,z:19.6,w:1.53,d:.63,h:.92,table:true};
export const woodshed={x:15.4,z:15.5,w:1.83,d:1.42,h:2.94,shed:true};
export const countyFixtures=[
  picnic,woodshed,
  ...homes.flatMap(({bay:{x,z}})=>[
    {x,z:z-4,w:3.05,d:.12,h:4.2},
    ...[-1,1].map(k=>({x:x+k*3,z,w:.12,d:4,h:4.2}))
  ]),
  ...countyStops.map(({x,z})=>({x,z:z-3.55,w:2.5,d:1.36,h:3.25})),
  {x:fair.x-3,z:fair.z-7,w:4.4,d:1,h:10.8}
].map(p=>({...p,county:true}));
