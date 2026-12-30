import {clubBays,homes,countyStops,fair,market,gathering,prizes} from './county-sites.js';
import {atHome,garageAt,buyHome,furniture,furnish,offers,availableOffer,tradeMarket,
  special,produce,deliveryIssue,deliver,inBay} from './property.js';
import {registerable,serviceVehicle,titlePrice} from './garage.js';
import {games} from './games/catalog.js';
import {venueAt,gameLock} from './games/venues.js';
import {distance} from './region.js';
import {selectField} from './patrol.js';
import {canTravel} from './expeditions.js';

export const estates={name:'Cabins & garages'},calendar={name:'Fairs & gatherings'};
export const countyPage=p=>p===estates||p===calendar||homes.includes(p)||countyStops.includes(p)||p?.property;

export function countyMenu(s,p,{card,back,page,play,refresh,visit,playGame,stream,garage},message){
  const balance='Cash $'+s.works.cash+' · ';
  function parent(target){
    back.textContent=target.name;back.onclick=()=>page(target);
  }
  function directions(site,here){
    if(here)return;
    const active=s.waypoint===site,locked=!!s.boss||!!s.room||s.stage===2||!!s.events.run;
    card('Travel here',locked?'Finish your activity first':s.sled?'Park and get out first':'Replaces your current route',
      ()=>visit(site),locked||!canTravel(s));
    card(active?'Clear pin':'Pin on map',Math.round(distance(s,site))+' m',()=>{
      selectField(s,null);s.waypoint=active?null:site;play();
    },locked,active);
  }
  if(p===estates){
    for(const site of homes){
      const home=s.properties[site.deed];
      card(site.name,home?'Owned · '+furniture.filter(([id])=>home[id]===2).length+' pieces placed':
        '$'+site.price+' · Includes garage',()=>page(site));
    }
    card('Earn cash at the fair','Four competitions and a produce market',()=>page(calendar));
    return balance+'Both cabins welcome visitors. Buy a deed to furnish your cabin and park a registered vehicle.';
  }
  if(homes.includes(p)){
    parent(estates);
    const home=s.properties[p.deed],here=atHome(s,p);
    if(!home){
      card('Buy '+p.name,'$'+p.price+' · Permanent deed and one garage bay',()=>{
        if(buyHome(s,p))refresh('Furniture','The keys are yours. Your garage is east of the cabin.');
      },s.works.cash<p.price);
    }else{
      for(const [name,tip] of [['Furniture','Buy, place or store pieces'],['Home garage','Deliver a registered vehicle']])
        card(name,tip,()=>page({property:p,name}));
    }
    directions(p,here);
    if(here)card(s.room?'Return to room':'Back outside',s.room?'Walk back to leave':
      garageAt(s)?'The cabin is west of the garage':'Enter with Interact',play);
    return balance+(message||(home?'Deed owned · The garage opens to the south.':'Earn cash from fair events, market sales or plowing.'));
  }
  if(p.property){
    const site=p.property,home=s.properties[site.deed];
    parent(site);
    if(p.name==='Furniture'){
      for(const [key,name,cost,tip] of furniture){
        const placed=home[key]===2;
        card(name,(placed?'Store':home[key]?'Place':'Buy $'+cost)+' · '+tip,()=>{
          if(furnish(s,site,key))refresh(name,name+(placed?' stored.':' placed.'));
        },!home[key]&&s.works.cash<cost,placed);
      }
      if(s.room?.door===site)card('View room','Close this menu',play);
      return balance+site.name+' · '+(message||'Purchases appear inside. Store and place them again for free.');
    }
    const cars=s.sleds.filter(v=>v.kit),parked=s.sleds.find(v=>inBay(site,v));
    const nearest=s.sleds.filter(registerable).sort((a,b)=>distance(s,a)-distance(s,b))[0];
    if(!cars.length&&nearest)card('Register '+nearest.name,'First registration is free',()=>{
      if(serviceVehicle(s,nearest,'title'))refresh(nearest.name,'Registered. Select the vehicle for delivery.');
    });
    for(const v of cars){
      const why=deliveryIssue(s,site,v);
      card(v.name,why||'Deliver to bay · Free',()=>{
        if(deliver(s,site,v,stream))refresh(v.name,'Parked in the garage. Drive out to free the bay.');
      },!!why);
    }
    if(!s.room)card('Fleet garage','Register, paint and upgrade · $'+titlePrice(s),garage);
    if(atHome(s,site))card('Close desk','Walk to the parked vehicle to drive it',play);
    return balance+(message||(parked?'In garage · '+parked.name:atHome(s,site)?'Bay available. Select a vehicle for delivery.':'Visit the cabin on foot for delivery.'));
  }
  if(p===calendar){
    card('County fair','Ring toss, demolition derby and tractor pull',()=>page(fair));
    card('Farmers market','Today’s special · '+produce[special(s)]+' $12',()=>page(market));
    card('Snowmobile gathering','Meet the club and race on Lake Wausau',()=>page(gathering));
    return balance+'Drop in anytime. Win cash and a ribbon for your cabin.';
  }
  parent(calendar);
  const here=venueAt(s)===p;
  directions(p,here);
  if(p===market){
    if(here)for(const [i,o] of offers(s).entries()){
      const selling=o.price>0;
      const tip=selling?'+$'+o.price+' · '+s.outfit.stock[i]+' in pack':'$'+(-o.price)+' · '+o.tip;
      card(o.name,tip,()=>{
        if(tradeMarket(s,i))refresh(o.name,selling?'Sold for $'+o.price+'.':'Purchased '+o.name.toLowerCase()+'.');
      },!availableOffer(s,o));
    }
    return balance+(message||(here?'':'Visit the green stall beside the fair to trade. ')+
      'Today we pay double for '+produce[special(s)].toLowerCase()+' · $12 each.');
  }
  for(const id of p.games){
    const stats=s.gameStats[id],why=gameLock(s,p);
    card(games[id].title,why||((here?'Play':'Travel & play')+' · Win $'+prizes[id]+(stats?' · Best '+stats.best:'')),
      ()=>playGame(p,id),!!why);
  }
  if(p===fair)card('Farmers market','Green awning east of the midway',()=>page(market));
  if(p===gathering&&here){
    for(const [home] of clubBays){
      const sled=s.sleds.find(v=>v.home===home);
      card('Find '+home.split(' · ')[1].toLowerCase()+' sled',Math.round(distance(s,sled))+' m · Free ride',()=>{
        selectField(s,null);s.waypoint=sled;play();
      });
    }
    card('Meet the riders','Ask for a racing tip',()=>page(p,'“'+
      (s.gameStats.rally?.wins?'You’ve earned that blue ribbon, Timber. Think you can beat your time?':
        'Keep it between the flags. Snowbanks will eat your lead faster than I eat cheese curds.')+'” — Jo'));
  }
  return balance+(message||(p===fair?'Free admission · Look for the striped tent by the Ferris wheel.':
    'Club sleds provided. Race two local riders through the gates.'));
}
