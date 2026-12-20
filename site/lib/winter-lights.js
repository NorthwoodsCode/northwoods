// Short, self-contained walks. Coordinates are metres relative to each
// lookout. Nothing in this module loads or advances a campaign.
import {clamp} from './mechanics.js';
export const visits={
  'eagle-river':{
    town:'Eagle River',title:'Light the Castle',caption:'Greetings from Eagle River',
    question:'Where did this wall come from?',clue:'Follow the blue blocks to the arch.',
    hint:'Look for the blue ice by the lanterns on the right. Hold W, push the left stick or drag up to follow it.',
    place:'Downtown Eagle River',stamp:'Ice castle',
    fact:'Volunteer firefighters and neighbors cut lake ice, haul it downtown and stack it into a castle. The first builders used ice from Silver Lake and built on railroad property.',
    fiction:'Timber’s walk from the lake to the castle fits two places into one snowy scene.',
    source:'Eagle River Area Chamber of Commerce',url:'https://eagleriver.org/about/ice-castle/',
    link:'Check the castle status',season:'The castle depends on winter weather. Check the Chamber’s update before making plans.'
  },
  conover:{
    town:'Conover',title:'Meet Me at the Hill',caption:'Meet Me at the Hill',
    question:'What used to run along this trail?',
    place:'Conover Town Park',stamp:'Red sled',
    fact:'The Conover–Phelps Trail starts here at its western end. A stretch of the path follows the former railroad bed. Today walkers and cyclists travel where trains once ran.',
    fiction:'Timber’s lantern mission and the short walk from the fire hall to the hill are invented. The buildings are winter illustrations of real places.',
    department:'https://www.conover.org/directory-members/listing/conover-fire-rescue-department/',
    source:'Vilas County',url:'https://vilaswi.com/trail/rail-trail/',
    link:'Explore the rail trail',park:'https://www.conover.org/forests/parks/',
    season:'4697 Park Circle · Look for the sledding hill and skating rink in winter. Come back for a summer walk or bike ride toward Phelps. Check local conditions first.'
  }
};
// South to north on US 45, then east on County K. Width and height are
// framing dimensions for the models, not surveyed building dimensions.
export const conoverStops=[
  {id:'mart',title:'Energy Mart',road:'4127 U.S. 45',width:21,height:5.3,angle:.088,
    clue:'Look for the hanging sign and white canopy on the west side of U.S. 45. There’s a deli inside.',
    source:'https://www.conover.org/directory-members/listing/energy-mart/'},
  {id:'hardware',title:'Jensen-Akins',road:'156 U.S. 45',width:30,height:5.8,angle:-.112,
    clue:'Farther north, on the east side of U.S. 45, those metal frames are a clue. Jensen-Akins also sells docks and boat lifts.',
    source:'https://www.conover.org/directory-members/listing/jensen-akins-hardware-appliance/'},
  {id:'hall',title:'Conover Fire & Rescue',road:'4661 County Road K East',width:26,height:6.7,angle:.226,
    clue:'East of U.S. 45, five bays face the station apron. The department handles medical calls as well as fires.',
    source:visits.conover.department}
];
export const stops=['conover','eagle-river'];
export const slot='northwoods.winter-lights.v1';
export function readBook(data){
  const valid=list=>Array.isArray(list)?[...new Set(list.filter(id=>stops.includes(id)))]:[];
  const stamps=valid(data?.stamps);
  return {stamps,trip:valid(data?.trip).filter(id=>stamps.includes(id)),hillHelper:data?.hillHelper===true};
}
export function passport(){
  let data;
  try{data=JSON.parse(localStorage.getItem(slot));}catch{}
  const book=readBook(data);
  function update(change,id){
    if(!stops.includes(id))return;
    const {stamps,trip}=book;
    if(change==='help'&&id==='conover')book.hillHelper=true;
    if(change==='discover'&&!stamps.includes(id))stamps.push(id);
    if(change==='save'&&stamps.includes(id)&&!trip.includes(id))trip.push(id);
    if(change==='remove')book.trip=trip.filter(k=>k!==id);
    if(change==='first'&&trip.includes(id))book.trip=[id,...trip.filter(k=>k!==id)];
    try{localStorage.setItem(slot,JSON.stringify(book));return true;}catch{return false;}
  }
  return {book,update};
}
export const walkLength=24,runout=23;
export const lanternRows=7;
const smooth=t=>t*t*(3-2*t);
export function trailHeight(hill,z){
  if(!hill)return 0;
  return z>0?-2.7*smooth(clamp(z/walkLength,0,1)):-6.8*smooth(clamp(-z/runout,0,1));
}
export function outing(id){
  const hill=id==='conover';
  return {id,hill,x:0,z:walkLength,time:0,heading:0,phase:0,pace:0,turn:0,lift:0,
    light:0,lit:false,ride:0,riding:false,angle:0,friend:false,stage:'walk',
    rows:hill?0:lanternRows,helped:false,
    floor:(_x,z)=>trailHeight(hill,z)};
}
export function arrive(s){
  if(s.hill){
    s.helped=s.stage==='guide'||s.rows>0;
    s.rows=lanternRows;
    s.lit=true;
  }
  Object.assign(s,{x:0,z:0,heading:0,angle:0,pace:0,stage:'look'});
}
export function lightTrail(s,reduce){
  if(!s.hill||s.stage!=='walk')return;
  s.stage='guide';
  s.rows=Math.max(1,s.rows);
  if(reduce){arrive(s);s.light=1;}
}
export function downhill(s,skip=false){
  s.ride=skip?1:0;s.riding=!skip;s.z=skip?-runout:0;
  s.stage=skip?'view':'ride';
}
export function companion(s){
  // Run alongside the sled. The driver stays planted on the sled deck.
  const pace=s.riding?6*runout*s.ride*(1-s.ride)/4.5:s.pace;
  return {...s,x:s.x-1.28,z:s.z+.82,pace,phase:s.phase+Math.PI*.7-s.z*(s.riding?1.62:0)};
}
export function advanceWalk(s,dt,input,reduce){
  s.time+=dt;
  if(s.lit)s.light=reduce?1:Math.min(1,s.light+dt*.72);
  if(s.riding){
    s.ride=Math.min(1,s.ride+dt/4.5);
    s.z=-runout*smooth(s.ride);
    if(s.ride===1)downhill(s,true);
    return;
  }
  const guiding=s.stage==='guide';
  if(!guiding&&s.stage!=='walk')return;
  const {forward,right}=guiding?{forward:1,right:clamp(-s.x,-1,1)}:input;
  const step=dt*3.5/Math.max(1,Math.hypot(forward,right));
  const x=clamp(s.x+right*step,-1.65,1.65),z=clamp(s.z-forward*step,0,walkLength);
  const d=Math.hypot(x-s.x,z-s.z);
  if(d){
    const a=Math.atan2(x-s.x,s.z-z)-s.heading;
    s.heading+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*9);
  }
  s.phase+=d*2*Math.PI/2.32;s.pace+=(d/Math.max(.001,dt)-s.pace)*Math.min(1,dt*10);
  s.x=x;s.z=z;
  if(s.hill&&z<walkLength)s.rows=Math.max(s.rows,Math.ceil((1-z/walkLength)*lanternRows));
  if(s.z<.18)arrive(s);
}
