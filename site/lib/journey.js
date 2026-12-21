// Field notes and stops for the all-season trip. Town coordinates place pins
// on the regional map only. Local coordinates are compressed scene metres.
import {visits,conoverStops} from './winter-lights.js';
import {communities} from './geography.js';
import {sites,onPath,slope,directions} from './conover-layout.js';
export {onPath,slope};

export const seasons=['Winter','Spring','Summer','Autumn'];
export const times=['Morning','Sunset','Night'];
const park=visits.conover.park,plan='https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf';
export const towns=[
  ['conover',park],
  ['eagle-river',visits['eagle-river'].url],
  ['land-o-lakes','https://vilaswi.com/trail/wilderness-lakes-trail-system/'],
  ['phelps','https://ghtrails.org/trail-system/conover-phelps-trail/'],
  ['three-lakes','https://www.threelakesmuseum.org/visit.html'],
  ['st-germain','https://www.snowmobilehalloffame.com/museum/'],
  ['boulder-junction','https://boulderjct.org/boulder-junctions-most-instagrammable-spots/'],
  ['minocqua','https://minocqua.org/trails/bearskin-trail'],
  ['rhinelander','https://www.rhinelanderchamber.com/about-the-hodag/']
].map(([id,guide])=>({id,guide,...communities[id]}));
const [mart,store,hall]=conoverStops;
export const local=[
  ['mart','Energy Mart','Send the plow','Roadside','Find the pumps beneath the white canopy. The store also has a deli. In Timber’s winter, a plow keeps the route open.',mart.source],
  ['hardware','Jensen-Akins','Inspect the frames','Community','Those aluminum frames are for the water. Along with lumber and tools, Jensen-Akins sells docks and boat lifts.',store.source],
  ['grade','The old railroad','Reveal the rails','History','Railroad workers used to call this “Conover’s Place” after a frequent passenger, Seth H. Conover. A station and logging camps followed. The rails here are an imagined reconstruction.',plan+'#page=3'],
  ['pioneer','Pioneer Creek','Return the snowshoe','Nature','Look for the painted pines on the wooden sign. Both the Pioneer Creek recreation trail and the cross-country ski trail start in Town Park.',park],
  ['park','Conover Town Park','Light the pavilion','History',visits.conover.fact,visits.conover.url],
  ['hill','The sledding hill','Trace the stars','Community','In winter, the same park brings sledders, skaters and hockey players together. From this illustrated crest, follow the seven stars of the Big Dipper.',park],
  ['center','Conover Center','Raise the flag','History','Look for the brick entrance and its low roof. The town built a hall in 1935. The visitor view takes its cues from the town’s 2022 plan.',plan],
  ['hall','Fire & Rescue','Welcome the crew','Community','Count the five bays. The volunteers in Conover respond to medical calls as well as fires. Timber’s lantern run is a fictional thank-you.',hall.source]
].map(([id,name,action,kind,fact,source])=>({id,name,...sites[id],action,kind,fact,source,town:towns[0]}));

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

// A trip stores the scene that inspired each visit. Multiple scenes can
// point to one public destination. Never persist a URL supplied by a save.
const townPark={id:'town-park',name:'Conover Town Park',guide:park};
const localVisits={
  mart:{id:'energy-mart',name:'Energy Mart',guide:mart.source},
  hardware:{id:'jensen-akins',name:'Jensen-Akins',guide:store.source},
  grade:{id:'rail-trail',name:'Conover–Phelps Trail',guide:visits.conover.url},
  pioneer:townPark,park:townPark,hill:townPark,center:townPark,hall:townPark
};
export const destinationFor=p=>p.town===towns[0]?localVisits[p.id]:p.town;
export function tripEntries(book){
  const entries=[];
  for(const id of book.trip){
    const scene=places.find(p=>p.id===id);
    // The original town-only Conover entry has no known starting scene.
    const destination=scene?destinationFor(scene):id==='conover'?towns[0]:null;
    if(!destination||entries.some(e=>e.destination.id===destination.id))continue;
    entries.push({id,scene,destination,town:scene?.town??towns[0]});
  }
  return entries;
}
export function tripText(book,base){
  const lines=['Northwoods Journey','Virtual trip ideas · Check local conditions before visiting.'];
  for(const {scene,destination,town} of tripEntries(book)){
    lines.push('',destination===town?town.name:town.name+' — '+destination.name,destination.guide);
    if(scene)lines.push('Explore again · '+scene.name,base+'#winter-lights/journey/'+scene.id);
  }
  return lines.join('\n');
}
export function tripBook(data={}){
  const valid=(items,choices)=>Array.isArray(items)?[...new Set(items.filter(i=>choices.some(p=>p.id===i)))]:[];
  const trip=valid(data?.trip,[...places,towns[0]]);
  return {finds:valid(data?.finds,places),trip:tripEntries({trip}).map(e=>e.id)};
}
export function journal(guest=false){
  let data,temporary=guest;
  if(!guest)try{data=JSON.parse(localStorage.getItem(journeySlot));}catch{temporary=true;}
  const book=tripBook(data);
  return {book,get temporary(){return temporary;},guest,
    record(key,id){
      const list=book[key];
      if(key==='trip'){
        if(list.includes(id))list.splice(list.indexOf(id),1);
        else book.trip=tripEntries({trip:[...list,id]}).map(e=>e.id);
      }else if(!list.includes(id))list.push(id);
      if(!temporary)try{localStorage.setItem(journeySlot,JSON.stringify(book));}catch{temporary=true;}
    }};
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
  s.target=p;s.route=directions(s,p);s.close=false;s.effect=false;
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
