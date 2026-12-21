// Locations shared by the terrain, scene, field guide and collision pass.
export const mill={x:116,z:-435,name:'Merrill mill',w:6,d:5,h:8};
export const gristDoor={x:116,z:-428.5};
export const boathouse={x:36,z:-466,name:'Minocqua boathouse',w:4,d:3,h:5};
export const outpost={x:300,z:-925,name:'Border station',w:4,d:3,h:5};
export const yards=[mill,boathouse,outpost,
  {x:24,z:-473,w:3,d:3,h:4,name:'Pine cottage'},
  {x:34,z:-483,w:3,d:3,h:4,name:'Lake cottage'},
  {x:99,z:-457,w:4,d:3,h:4,name:'Timber camp'}];
export const freight={x:218,z:-827};
export const landing={x:91,z:-451};
export const wildIsle={x:66,z:-480};
export const sluice={x:90,z:-320};
export const lineStops=[
  [sluice,'Read the river gauge','Wausau’s river clock has stopped. Its maker left a brass key upriver.'],
  [gristDoor,'Search Merrill mill','Go past the flywheel and follow the tunnel to the governor.'],
  [landing,'Release the log boom','The governor points to a timber jam outside Tomahawk.'],
  [{x:65,z:-456},'Follow the log raft','Head out across the ice and check the last raft.'],
  [wildIsle,'Find the island ledger','The Minocqua island keeper recorded a shipment of green scales.'],
  ['hodag','Wake the Hodag','A brass guardian went missing from the Rhinelander works.'],
  ['iceRun','Trace its escape','Follow the lanterns across Eagle River to pick up the trail.'],
  ['tracker','Find the witness','The bear at Boulder Junction has a clue to the guardian’s route.'],
  ['rail','Restore the steam line','Free the Conover freight train to move the replacement drive.'],
  [freight,'Dispatch the timber train','Break the rail warden’s locks with tracers and a laser. Send the drive north.'],
  ['lights','Relight the headwaters','Bring both pumps online and start the Land O’ Lakes beacon.'],
  [{x:outpost.x,z:outpost.z+5},'Tune the border receiver','The receiver has picked up a distress signal from the foundry.'],
  [{x:179,z:-566},'Face the brass Hodag','Jump the advancing shock wave. Break three seals, then howl to calm it.']
];
export const finale=lineStops.length-1;
export const openSites=lineStops.flatMap(([p])=>typeof p==='string'?[]:[p]);
export const weir={x:48,z:-435,w:7,h:3.7,d:2.2};
export const sledTrail=[[212,-630],[249,-650],[287,-668],[301,-711],[284,-749],[256,-768],[219,-794],[206,-815]];

// The dock spans the ice. Its landing and the walking surface share a datum.
export const dockY=1.61;
export function dockDistance(x,z){
  if(x<34||x>71||z< -490||z> -460)return Infinity;
  const dx=x-41,dz=z+469,along=.932*dx-.363*dz;
  return Math.max(-along,along-25,Math.abs(.363*dx+.932*dz)-1.29);
}
export const timberStacks=[landing,freight].map(p=>({x:p.x+1,z:p.z-3,w:2.66,d:1.32,h:1.89}));
