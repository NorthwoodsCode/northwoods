// Authored sites have room to walk around the landmark or park a vehicle.
// The same rectangles reserve the ground when baking the surrounding homes.
export const landmarks=[
  [2184,1322,7,6,5,'Y Junction','HATLEY  •  GENERAL STORE','S','store'],
  [2222,1363,6,9,6,'Pine Mart','FUEL   •   COFFEE','W','fuel'],
  [2404,426,9,6,6,'Birnamwood','VILLAGE MARKET','S','store'],
  [2418,-225,8,6,5,'Aniwa','NORTH COUNTRY CAFE','N','store'],
  [2495,365,9,6,5,'Northbound','FUEL   •   FOOD','W','fuel'],
  [2888,1506,5,7,5,'Genesee Mart','FUEL   •   SERVICE','W','fuel'],
  [2792,1558,6,5.8,6.6,'Mill Creek','SUPPER CLUB','S','store'],
  [2807,1558,6.2,5.8,7.9,'Grand Mercantile','GROCERIES   •   DRY GOODS','S','store'],
  [2829,1557,8,5,7,'Wittenberg','VILLAGE HALL','S','store'],
  [2840,1584,4.7,6.3,6.7,'The Frame Shop','ART   •   PRINTS','N','store'],
  [2851,1584,4.6,6.3,5.8,'Village Florist','PLANTS   •   GIFTS','N','store'],
  [2879,1536,9,4.6,6,'Grand Hardware','TOOLS   •   SUPPLIES','W','store'],
  [2880,1558,9,5,7,'Grand Avenue','COFFEE   •   BAKERY','S','store'],
  [2867,1654,4.1,4,5.6,'WOWSPACE','WALLS OF WITTENBERG','N','gallery'],
  [2830,1610,4.1,3.6,6.5,'Webb Street','STUDIO','W','studio'],
  [2930,1536,5,4,5,'Red Pine','BARBER SHOP','N','store'],
  [3197,-1026,5.5,7,7.5,'Langlade County Museum','ANTIGO  •  1905','E','library'],
  [3196,-1085,6.8,8.2,10,'Fifth Avenue','BOOKS   •   COFFEE','S','store'],
  [3196,-1055,6.6,7.7,8,'Depot Dry Goods','SUPERIOR STREET','E','store'],
  [3225,-1054,6.4,8.5,9.2,'Antigo','FIFTH AVENUE   •   MARKET','N','store'],
  [3225,-994,6.5,8.2,8,'The Palace','PICTURE HOUSE','W','theatre'],
  [3225,-1025,6.6,5.5,6.3,'Rail Side','DELI   •   DINER','W','store'],
  [3167,-1085,6,7,7,'Antigo Music','RECORDS','S','store'],
  [3167,-1056,7,6.5,7,'North Star','CAFE','N','store'],
  [3291,-1331,9,10,6,'Langlade','FUEL   •   MARKET','W','fuel'],
  [3223,-1460,18,11,9,'Neva Outfitters','HUNT   •   FISH   •   CAMP','E','store'],
  [3332,-1440,19,13,8,'Antigo Market','GROCERY   •   PHARMACY','W','store'],
  [3306,-1549,15,8,7,'Northside','FEED   •   FARM','S','store']
].map(([x,z,w,d,h,title,line,face,kind])=>({x,z,w,d,h,title,line,face,kind,metro:true,east:true}));

export const fields=[
  // [centre x, centre z, half-width, half-depth, crop, farm side]
  [1975,1390,86,48,'corn',-1],[2460,1568,92,53,'hay',1],
  [2540,1139,104,69,'hay',1],[2585,674,84,110,'corn',-1],
  [2328,194,91,110,'hay',1],[2598,-65,92,80,'potato',1],
  [2615,-382,94,75,'potato',-1],[2885,-584,109,68,'potato',-1],
  [3110,-665,102,66,'potato',1],[3300,-794,66,63,'potato',-1],
  [2817,-1060,72,113,'potato',1],[2770,-1456,104,79,'potato',-1],
  [2104,-779,79,82,'corn',-1],[1592,-333,114,80,'hay',1],
  [1113,-488,91,78,'corn',-1],[813,-690,124,88,'hay',1]
].map(([x,z,w,d,crop,side])=>({x,z,w,d,crop,side}));
export const farms=fields.flatMap(({x,z,w,side})=>[
  {x:x+side*(w-17),z:z-10,w:8,d:5.4,h:8.5,kind:'barn'},
  {x:x+side*(w-30),z:z-12,w:2.4,d:2.4,h:12,kind:'silo'},
  {x:x+side*(w-15),z:z+8,w:5,d:4,h:5.2,kind:'house'}
].map(p=>({...p,metro:true,east:true})));

export const forecourts=[
  [2938,1150,72,54], // casino, hotel and parking
  [3196,-1026,11,12],[2842,1667,13,10],[3373,-1162,15,6],
  [2215,1363,10,16],[2480,365,13,15],[3278,-1331,11,15],[2875,1506,10,12],
  [3252,-1460,10,24],[3301,-1440,13,25],
].map(([x,z,w,d])=>({x,z,w,d}));

// Antigo Lake and Spring Brook. Joined and simplified county water
// polygons, with room to walk between the mill ponds and Fourth Avenue.
export const springBanks=[
  [3249,-1102,3254,-1111,3266,-1112,3291,-1098,3291,-1094,3304,-1094,3304,-1103,3308,-1104,3346,-1101,3349,-1098,3361,-1100,3361,-1112,3380,-1121,3396,-1148,3404,-1148,3408,-1176,3405,-1182,3399,-1187,3370,-1189,3368,-1193,3374,-1196,3374,-1205,3366,-1217,3340,-1221,3334,-1234,3334,-1248,3336,-1251,3355,-1254,3392,-1248,3445,-1261,3451,-1256,3393,-1241,3364,-1247,3341,-1246,3338,-1240,3342,-1226,3367,-1221,3379,-1209,3386,-1193,3396,-1196,3402,-1194,3417,-1183,3421,-1173,3428,-1173,3429,-1167,3425,-1158,3410,-1155,3399,-1116,3370,-1095,3361,-1094,3349,-1094,3347,-1092,3304,-1084,3304,-1089,3291,-1089,3286,-1081,3249,-1090]
];
export const boardwalk=[[3386,-1153],[3386,-1173],[3380,-1180],[3380,-1210],[3360,-1230],[3352,-1230]];
// The walking surface stays flat where the trail spans the marsh. The
// underlying river is still drawn on the atlas.
export function plankGap(x,z){
  if(x<3342||x>3398||z< -1241||z> -1142)return Infinity;
  let d=Infinity;
  for(let i=1;i<boardwalk.length;i++){
    const [a,b]=boardwalk[i-1],u=boardwalk[i][0]-a,v=boardwalk[i][1]-b;
    const k=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    d=Math.min(d,Math.hypot(x-a-k*u,z-b-k*v));
  }
  return d;
}

export function farmAt(x,z,r=0){
  if(x<650)return;
  return fields.find(p=>Math.abs(x-p.x)<p.w+r&&Math.abs(z-p.z)<p.d+r);
}
export function eastPad(x,z){
  return x>2150&&forecourts.some(p=>Math.abs(x-p.x)<p.w+2&&Math.abs(z-p.z)<p.d+2);
}
export function eastDistrict(x,z){
  if(x>=2670&&x<=3100&&z>1384&&z<1820)return 'Wittenberg';
  if(x>2864&&x<3012&&Math.abs(z-1150)<56)return 'Ho-Chunk Gaming · Wittenberg';
  if(x>2910&&x<3550&&z< -842)return 'Antigo';
  if(x>2320&&x<2580&&z>=320&&z<=555)return 'Birnamwood';
  if(x>2320&&x<2540&&z> -330&&z< -212)return 'Aniwa';
  if(x>2070&&x<2330&&z>1300&&z<1442)return 'Hatley';
}
