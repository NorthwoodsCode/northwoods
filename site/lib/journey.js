// Field notes and stops for the all-season trip. Town coordinates place pins
// on the regional sketch only. Local coordinates are compressed scene metres.
import {visits,conoverStops} from './winter-lights.js';
import {clamp} from './mechanics.js';

export const seasons=['Winter','Spring','Summer','Autumn'];
export const times=['Morning','Sunset','Night'];
const park=visits.conover.park,plan='https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf';
export const towns=[
  ['conover','Conover',-89.26,46.05,park],
  ['eagle-river','Eagle River',-89.24,45.92,visits['eagle-river'].url],
  ['land-o-lakes','Land O’ Lakes',-89.22,46.16,'https://vilaswi.com/trail/wilderness-lakes-trail-system/'],
  ['phelps','Phelps',-89.09,46.06,'https://ghtrails.org/trail-system/conover-phelps-trail/'],
  ['three-lakes','Three Lakes',-89.16,45.8,'https://www.threelakesmuseum.org/visit.html'],
  ['st-germain','St. Germain',-89.48,45.91,'https://www.snowmobilehalloffame.com/museum/'],
  ['boulder-junction','Boulder Junction',-89.64,46.11,'https://boulderjct.org/boulder-junctions-most-instagrammable-spots/'],
  ['minocqua','Minocqua',-89.71,45.87,'https://minocqua.org/trails/bearskin-trail'],
  ['rhinelander','Rhinelander',-89.41,45.64,'https://www.rhinelanderchamber.com/about-the-hodag/']
].map(([id,name,lon,lat,guide])=>({id,name,lon,lat,guide}));
const [mart,store,hall]=conoverStops;
const west=-Math.PI/2,east=-west,south=Math.PI;
export const local=[
  ['mart','Energy Mart',7,0,west,'Send the plow','Roadside','Find the pumps beneath the white canopy. The store also has a deli. In Timber’s winter, a plow keeps the route open.',mart.source],
  ['hardware','Jensen-Akins',6.6,-33,east,'Inspect the frames','Community','Those aluminum frames are for the water. Along with lumber and tools, Jensen-Akins sells docks and boat lifts.',store.source],
  ['grade','The old railroad',7,-73,east,'Reveal the rails','History','Railroad workers used to call this “Conover’s Place” after a frequent passenger, Seth H. Conover. A station and logging camps followed. The rails here are an imagined reconstruction.',plan+'#page=3'],
  ['pioneer','Pioneer Creek',48,-97,south,'Return the snowshoe','Nature','Look for the painted pines on the wooden sign. Both the Pioneer Creek recreation trail and the cross-country ski trail start in Town Park.',park],
  ['park','Conover Town Park',78,-97,south,'Light the pavilion','History',visits.conover.fact,visits.conover.url],
  ['hill','The sledding hill',83,-55,west,'Trace the stars','Community','In winter, the same park brings sledders, skaters and hockey players together. From our imagined crest, follow the seven stars of the Big Dipper.',park],
  ['center','Conover Center',118,-97,south,'Raise the flag','History','Look for the brick entrance and its low roof. The town built a hall in 1935. The visitor view takes its cues from the town’s 2022 plan.',plan],
  ['hall','Fire & Rescue',154,-97,south,'Welcome the crew','Community','Count the five bays. The volunteers in Conover respond to medical calls as well as fires. Timber’s lantern run is a fictional thank-you.',hall.source]
].map(([id,name,x,z,yaw,action,kind,fact,source])=>({id,name,x,z,yaw,action,kind,fact,source,town:towns[0]}));

const outings=[
  ['Silver Lake','Raise the ice arch','History',visits['eagle-river'].fact],
  ['Wilderness Lakes','Find the border','Outdoors','The Wilderness Lakes system loops around the Sylvania Wilderness area in Wisconsin and Michigan. It mixes paved paths, gravel and road segments.'],
  ['Lakefront Pines','Photograph the loon','Nature','The trail from Conover reaches Lakefront Pines Park at North Twin Lake. Look for the loon’s pale markings in this summer scene.'],
  ['Logging camp','Stack the logs','History','The Three Lakes Historical Museum tells local stories across seven exhibit buildings. This imaginary logging camp recalls an industry that helped shape the town.'],
  ['Racing sleds','Start the race','History','The Snowmobile Hall of Fame preserves machines from several kinds of racing, including oval tracks and hill climbs. Look for the skis under the nose.'],
  ['Musky country','Spot the musky','Community','Boulder Junction celebrates its fishing heritage with an 18-foot musky statue. Timber’s fish is a little more inclined to swim.'],
  ['Bearskin trestle','Reveal the ties','History','The Bearskin State Trail heads south from downtown Minocqua. Its series of trestle bridges carries the trail across water.'],
  ['Hodag country','Follow the tracks','Folklore','A spiny green creature with a fearsome grin is Rhinelander’s legendary mascot. Look for a larger-than-life version outside the Chamber. The creature on this trail belongs to folklore.']
].map(([name,action,kind,fact],i)=>{
  const town=towns[i+1];
  return {id:town.id,town,name,action,kind,fact,source:town.guide,x:0,z:13,yaw:0};
});
export const places=[...local,...outings];
export const byId=id=>places.find(p=>p.id===id)??local[0];
export const first=town=>places.find(p=>p.town===town);
export const journeySlot='northwoods.journey.v1';
export function tripBook(data={}){
  const valid=(items,choices)=>Array.isArray(items)?[...new Set(items.filter(i=>choices.some(p=>p.id===i)))]:[];
  return {finds:valid(data?.finds,places),trip:valid(data?.trip,towns)};
}
export function journal(guest=false){
  let data,temporary=guest;
  if(!guest)try{data=JSON.parse(localStorage.getItem(journeySlot));}catch{temporary=true;}
  const book=tripBook(data);
  return {book,get temporary(){return temporary;},guest,
    record(key,id){
      const list=book[key];
      if(key==='trip'&&list.includes(id))list.splice(list.indexOf(id),1);
      else if(!list.includes(id))list.push(id);
      if(!temporary)try{localStorage.setItem(journeySlot,JSON.stringify(book));}catch{temporary=true;}
    }};
}
// Keep Timber off traffic lanes and out of the shops. The broad verges
// connect to a path into the park. Auto-walk uses the same ground as WASD.
export function onPath(x,z){
  return x>=5&&x<=11&&z>=-99&&z<=13 ||
    z>=-99&&z<=-93&&x>=5&&x<=169 ||
    x>=78&&x<=88&&z>=-97&&z<=-51;
}
export function slope(x,z){
  const a=clamp((x-67)/16,0,1),b=clamp((z+76)/21,0,1);
  return a*a*(3-2*a)*b*b*(3-2*b)*3.4;
}
export function arriveAt(s,p){
  Object.assign(s,{place:p,x:p.x,z:p.z,yaw:p.yaw,heading:p.yaw,pace:0,target:null,route:[],
    effect:false,age:0,close:false,floor:p.town===towns[0]?slope:()=>0});
}
export function journey(id){
  const s={season:0,light:0,turn:0,lift:0,phase:0,time:0};
  arriveAt(s,byId(id));return s;
}
export function walkTo(s,p,instant=false){
  if(instant||s.place.town!==p.town||p.town!==towns[0])return arriveAt(s,p);
  const route=[];
  if(s.z>-93)route.push([s.x<40?7:83,-97]);
  if(p.z>-93)route.push([p.x<40?7:83,-97]);
  if(s.z>-93&&p.z>-93&&(s.x<40)===(p.x<40))route.length=0;
  s.target=p;s.route=[...route,[p.x,p.z]];s.close=false;s.effect=false;
}
export const gap=(s,p)=>Math.hypot(p.x-s.x,p.z-s.z);
export function closest(s){
  if(s.place.town!==towns[0])return s.place;
  return local.reduce((a,b)=>gap(s,a)<gap(s,b)?a:b);
}
export function stepJourney(s,dt,drive,turn,still){
  if(!still){s.time+=dt;s.age+=dt;}
  if(drive||turn){s.target=null;s.route=[];s.close=false;}
  const turnTo=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(dt*5.5,1);
  let x=s.x,z=s.z;
  if(s.target){
    const [tx,tz]=s.route[0],dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
    const step=Math.min(d,dt*8);
    if(d>.001){
      s.heading=Math.atan2(dx,-dz);x+=dx*step/d;z+=dz*step/d;
      s.yaw=turnTo(s.yaw,s.route.length===1&&d<9?s.target.yaw:s.heading);
    }
    if(d<=step+.001)s.route.shift();
    if(!s.route.length){arriveAt(s,s.target);return;}
  }else{
    s.yaw+=turn*dt*2.15;
    s.heading=turnTo(s.heading,s.yaw+(drive<0?Math.PI:0));
    const open=s.place.town===towns[0]?onPath:(u,v)=>Math.abs(u)<8&&v>=6&&v<=18;
    const nx=x+Math.sin(s.yaw)*drive*dt*5.4,nz=z-Math.cos(s.yaw)*drive*dt*5.4;
    if(open(nx,z))x=nx;
    if(open(x,nz))z=nz;
  }
  const move=Math.hypot(x-s.x,z-s.z);
  s.pace=move/Math.max(dt,.001);s.phase+=move*2*Math.PI/(s.pace>6?4:2.32);
  s.x=x;s.z=z;
  const p=closest(s);
  if(s.place!==p){s.effect=false;s.place=p;s.close=false;}
}
