// All seven tales are original game fiction. Coordinates use existing
// habitats so neither the mystery journal nor the river needs a new world.
export const tales=[
  ['buck','White Buck',-280,177,'West birches','Study the split hoof','Follow east slowly · Stop when he turns','Enter the sanctuary',
    'His antlers have seven tines. One is made of brass.','The gap stays open. Someone left a salt lick stamped “For employee use only.”'],
  ['hide','Hidebehind',327,114,'East plantation','Check the reflection','Face the pine to the east · Use Vision','Trace the prints',
    'One more shadow than there are trees. Turn toward the dark trunk.','The tracks circle yours. On the last lap it wore your boots.'],
  ['train','Phantom Locomotive',15,-544,'Old river trestle','Unfold the timetable','Watch the headlamp cross · Then follow east','Match the rail map',
    'The last train ran in 1893. The timetable says it’s six minutes late.','The only passenger on the manifest is a crate of brass scales. It signed for itself.'],
  ['light','Ghost Light',288,-90,'East hardwoods','Wind the stopped clock','Follow the midnight glow east','Lift the locket',
    'Both hands hit twelve. A lantern flickers between the trunks.','A photo of two wolves. On the back, in Megan’s handwriting, “Tomorrow.”'],
  ['iron','Iron Sturgeon',25,-420,'Wisconsin River','Touch the ice','Follow the wake east with Vision','Sketch the gears',
    'Something under the ice just shifted into second.','Megan counts the teeth. “Transmission’s fine. It needs a new lake.”'],
  ['giant','Lumberjack’s Giant',-205,70,'Tamarack marsh','Compare paw prints','Follow the giant tracks east to the stumps','Read the axe handle',
    'Both wolves fit in one boot print. The left boot is still coming down.','A twelve-foot axe. Burned into the handle, “My First Hatchet. Ages 3 and up.”'],
  ['jack','Jackalope',275,-645,'Eagle River','Check the hare tracks','Wait still by the eastern snowbank','Sketch the antlers',
    'Tiny hoof prints. Tiny paw prints. One very confused predator.','Timber sketches the antlers. The rabbit adds two inches and initials the change.']
].map(([id,name,x,z,habitat,ask,hint,act,lead,end])=>({id,name,x,z,habitat,ask,hint,act,lead,end}));
export const hideaway={x:160,z:-580,name:'Hodag Hideaway',outing:'board'};
export const fishRoute=[
  [-17,-78,'South hut','Ask at Bait & Tackle'],[-26,-94,'West hut','Inspect the gear'],
  [-9,-94,'Missing angler','Help the angler'],[-14,-109,'North hut','Light the shelter']
].map(([x,z,name,act])=>({x,z,name,act,outing:'fish'}));
export const river=[
  {x:63,z:-432,outing:'eagle',name:'Bald eagle'},
  {x:65,z:-437,outing:'beaver',name:'Beaver'}
];
export const taleEnd=p=>({x:p.x+16,z:p.z});
export const outingClearings=[...tales.map(p=>({x:p.x+8,z:p.z,w:12,d:3.7})),
  {...hideaway,w:5,d:5}];

export const pool={x:64,z:-446};
export function backwater(s,x,z){
  if(!s?.outings||Math.abs(x-pool.x)>5||Math.abs(z-pool.z)>5)return false;
  return ((x-pool.x)/4.8)**2+((z-pool.z)/(1.5+s.outings.logs*.85))**2<1;
}
