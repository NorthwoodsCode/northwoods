import {detourHint,detours} from './detours.js';
import {materials} from './outfit.js';
import {canService,loadSize,transferCargo,registerable,finishes,parts,fitsPart,serviceVehicle,titlePrice,paintCSS} from './garage.js';
import {standing,partsPrice} from './reputation.js';
import {vehicles} from './fleet.js';
import {leads,rumors,rumorPrompt} from './rumors.js';
import {shops} from './junction.js';
import {availableStories,boards,stories,storyPrompt} from './local-stories.js';
import {distance,regionAt} from './region.js';
import {cleared,buySupply,supplies} from './snow-jobs.js';
import {clockText} from './winter.js';

const $=id=>document.getElementById(id);
function element(root,tag,label,style){
  const node=document.createElement(tag);
  node.textContent=label;if(style)node.className=style;root.append(node);return node;
}
export function serviceDesk(s,pin,save){
  const desk=$('fleetDesk'),tabs=[$('fleetVehicles'),$('fleetJobs'),$('fleetTown'),$('fleetGarage')];
  function section(title,detail=''){
    const head=element(desk,'div','','desk-head');
    element(head,'b',title);element(head,'strong',detail);
  }
  function row(name,detail,value,click){
    const b=element(desk,click?'button':'div','','desk-row');
    element(b,'b',name);element(b,'small',detail);element(b,'strong',value);
    if(click)b.onclick=click;
    return b;
  }
  const rides=s.sleds.filter(registerable).sort((a,b)=>distance(s,a)-distance(s,b));
  let selected=registerable(s.sled)?s.sled:rides.find(v=>v.kit)??rides[0];
  function garage(message){
    const p=selected,kit=p.kit;
    const stopped=canService(p);
    section('Timberline Motors','$'+s.works.cash+' cash');
    const picker=element(desk,'div','','supply-bar garage-picker');
    function arrow(delta){
      const b=element(picker,'button',delta<0?'‹':'›');
      b.id=delta<0?'prevRide':'nextRide';
      b.setAttribute('aria-label',delta<0?'Previous vehicle':'Next vehicle');
      b.onclick=()=>{
        selected=rides[(rides.indexOf(p)+rides.length+delta)%rides.length];
        show(3);$(b.id).focus();
      };
    }
    arrow(-1);
    const plate=element(picker,'div','','garage-plate');
    plate.style.setProperty('--paint',paintCSS(p)||vehicles[p.type].color);
    element(plate,'b',vehicles[p.type].label+' · '+p.home);
    element(plate,'small',(kit?'Owned':'Available')+' · '+(s.sled===p?'Driving':Math.round(distance(s,p))+' m away'));
    arrow(1);
    function buy(id,note,value){
      const scroll=desk.scrollTop;
      if(!serviceVehicle(s,p,id,value))return;
      save();show(3,note);desk.scrollTop=scroll;
      const button=$('garage-'+id+(value??''));
      (button&&!button.disabled?button:$('nextRide')).focus({preventScroll:true});
    }
    if(!kit){
      const cost=titlePrice(s);
      const b=row('Register this vehicle','Keep its location, paint and parts in your garage',cost?'$'+cost:'Free',()=>buy('title','Registered · Choose your paint'));
      b.id='garage-title';b.disabled=!stopped||s.works.cash<cost;
    }
    const rate=100-partsPrice(s,100);
    element(desk,'p',!stopped?'Come to a stop and repair any wreck before servicing.':message||
      standing(s)+(rate?' · '+rate+'% off parts':' · Earn cash from snow jobs and roadside finds')).setAttribute('role','status');
    if(kit){
      const colors=element(desk,'div','','garage-colors');
      for(const [i,[name,hex]] of finishes.entries()){
        const b=element(colors,'button',name);
        b.style.setProperty('--paint',hex?'#'+hex.toString(16).padStart(6,'0'):vehicles[p.type].color);
        b.id='garage-finish'+i;b.disabled=!stopped;b.setAttribute('aria-pressed',String(kit.finish===i));
        b.onclick=()=>buy('finish',name+' finish applied',i);
      }
      const gear=row('Transmission','Shift with − / +, D-pad down / up or the speedometer',kit.manual?'Manual':'Auto',()=>buy('manual','Transmission changed'));
      gear.id='garage-manual';gear.disabled=!stopped;gear.setAttribute('aria-pressed',String(kit.manual));
      for(const [id,name,cost,hint] of parts){
        if(!fitsPart(p,id))continue;
        const price=partsPrice(s,cost);
        const b=row(name,hint,kit[id]?'Fitted':'$'+price,()=>buy(id,name+' fitted'));
        b.id='garage-'+id;b.disabled=!stopped||kit[id]||s.works.cash<price;
      }
    }
    if(kit?.rack){
      section('Cargo rack',loadSize(kit.cargo)+' / 12');
      if(s.room||distance(s,p)>6)element(desk,'p','Come within 6 m to load or unload.');
      else for(const [i,name] of materials.entries()){
        const bar=element(desk,'div','','supply-bar cargo-row');
        element(bar,'small',name+' · '+kit.cargo[i]+' here · '+s.outfit.stock[i]+' in pack');
        for(const load of [false,true]){
          const b=element(bar,'button',load?'Load':'Unload');
          b.id='cargo-'+i+'-'+load;
          b.disabled=!stopped||(load?!s.outfit.stock[i]||loadSize(kit.cargo)>=12:!kit.cargo[i]||s.outfit.stock[i]>=30);
          b.onclick=()=>{
            const scroll=desk.scrollTop;
            if(!transferCargo(s,p,i,load))return;
            save();show(3);desk.scrollTop=scroll;
            ($(b.id).disabled?$('cargo-'+i+'-'+!load):$(b.id)).focus({preventScroll:true});
          };
        }
      }
    }
    if(p!==s.sled)row('Locate vehicle',regionAt(p),s.waypoint===p?'Unpin':'Pin',()=>pin(s.waypoint===p?null:p)).id='garage-pin';
    const others=rides.filter(v=>v.kit&&v!==p);
    if(others.length){
      section('Also in your garage');
      for(const v of others)row(vehicles[v.type].label,v.home,'Select',()=>{selected=v;show(3);$('nextRide').focus();});
    }
    element(desk,'p','Browse permanent land vehicles, nearest first. The first registration is free. Borrowed vehicles stay with their owners.');
  }
  function jobs(message){
    section('Snow removal','$'+s.works.cash+' available');
    element(desk,'p','Pick a route, lower the blade and drive through the orange markers. Finished routes reopen at midnight.');
    for(const [i,j] of s.works.jobs.entries()){
      const tracked=s.waypoint===j;
      const detail=cleared(j)+' / '+j.sections.length+' cleared · '+Math.round(distance(s,j))+' m';
      const b=row(j.name,detail,j.done?'Paid':(tracked?'Unpin · ':'')+'$'+j.pay,()=>pin(tracked?null:j));
      b.id='snow-job-'+i;b.disabled=j.done;b.setAttribute('aria-pressed',String(tracked));
    }
    section('Supply counter','Field guide → Craft');
    const bar=element(desk,'div','','supply-bar');
    for(const [id,name,price] of supplies){
      const b=element(bar,'button',name+' · $'+price+' ('+s.outfit[id]+'/9)');
      b.id='buy-'+id;b.disabled=s.works.cash<price||s.outfit[id]>=9;
      b.onclick=()=>{
        if(!buySupply(s,id))return;
        save();show(1,name+' added to supplies');
        ($(b.id).disabled?tabs[1]:$(b.id)).focus();
      };
    }
    element(desk,'p',message||'Purchases go straight into your pack.').setAttribute('role','status');
  }
  function storiesAndRadio(){
    const c=s.chatter;
    section('Captions');
    const bar=element(desk,'div','','supply-bar broadcasts');
    for(const [key,title] of [['scanner','Radio'],['ambient','Neighbors'],['timber','Timber']]){
      const b=element(bar,'button','');
      b.id='listen-'+key;
      const refresh=()=>{
        b.setAttribute('aria-pressed',String(c[key]));
        b.textContent=title+' · '+(c[key]?'On':'Off');
      };
      b.onclick=()=>{
        c[key]=!c[key];
        if(key==='timber')c.aside=c.reply=null;
        if(c.caption?.channel===key)c.caption=null;
        c.lines=c.lines.filter(o=>o.channel!==key&&!(o.driverReply&&key!=='ambient'));
        if(key==='scanner')c.alert=null;
        if(c.incident?.channel===key)c.incident=null;
        refresh();save();
      };
      refresh();
    }
    section('Local stories',s.stories.done.size+' / '+stories.length);
    const route=(o,detail,id)=>{
      const tracked=s.waypoint===o;
      const b=row(o.name,detail,tracked?'Unpin':Math.round(distance(s,o))+' m',()=>pin(tracked?null:o));
      b.setAttribute('aria-pressed',String(tracked));b.id=id;
    };
    for(const o of availableStories(s)){
      route(o,regionAt(o)+' · '+storyPrompt(s,o),'story-'+o.storyId);
    }
    if(s.stories.done.size===stories.length)element(desk,'p','You’ve heard all ten stories. By now you’re in most of them.');
    const next=s.waypoint?.signId!=null?s.waypoint:boards.filter(o=>!s.stories.seen.has(o.signId))
      .sort((a,b)=>distance(s,a)-distance(s,b))[0];
    if(next)route(next,'Local signs · '+s.stories.seen.size+' / '+boards.length,'next-board');
    else element(desk,'p','All 20 local signs read. Nobody reads the small print quite like you.');
    if(c.history.length){
      section('Overheard','Latest first');
      for(const item of c.history)row(item.who,item.line,'');
    }
  }
  function town(){
    const {score,bond}=s.reputation;
    section(standing(s),'Trust '+score+' / 12');
    element(desk,'p','Rescues +2 · Snow jobs +1 · Help locals and drive carefully. At 4 trust, save 10% on parts. At 8, save 20% and find private supply caches.');
    const friends=Object.keys(bond).filter(name=>bond[name].visits===3);
    element(desk,'p',friends.length?'Friends · '+friends.join(', '):'Talk on three different valley days to make a friend.');
    const a=s.detours.active;
    section('Chance encounters',Object.values(s.detours.done).reduce((n,v)=>n+v,0)+' completed');
    if(a&&!a.complete)row(detours[a.id].name,detours[a.id].hint,detourHint(s));
    else element(desk,'p','Look for a gold ! while exploring. Help is optional and your GPS stays put.');
    section('Dispatch',clockText(s.minutes));
    let active=0;
    for(const u of s.life.units){
      if(!u.call.active&&u.phase==='ready')continue;
      active++;
      const {service,call,crew}=u;
      row(service.name+' · '+call.name,crew.map(p=>p.name).join(' & '),
        s.waypoint===call?'Unpin':u.vehicle.borrowed?'With Timber':u.phase==='on scene'?'On scene':u.phase,call.active?()=>pin(s.waypoint===call?null:call):null);
    }
    if(!active)element(desk,'p','No active calls. EMS, fire and sheriff crews are on standby.');
    storiesAndRadio();
    section('Strange sightings',s.rumors.done.size+' / '+rumors.length);
    for(const o of leads(s)){
      const b=row(o.name,rumorPrompt(s,o),s.waypoint===o?'Unpin':Math.round(distance(s,o))+' m',()=>pin(s.waypoint===o?null:o));
      b.id='rumor-'+o.rumor;
    }
    section('Pine Junction',s.junction.outage?'Power out · '+Math.ceil(s.junction.outage)+'s':'$'+s.works.cash+' cash');
    element(desk,'p','Map → Town stops for fast travel. Find the airstrip across from the shops and the rail line beyond it.');
    for(const o of shops)row(o.name,o.kind+' · '+o.service,s.waypoint===o?'Unpin':Math.round(distance(s,o))+' m',()=>pin(s.waypoint===o?null:o));
    section('Local journeys',s.life.workers.length+' drivers');
    for(const {driver,vehicle,places,phase,stop} of s.life.workers){
      row(driver.name+' · '+driver.job,places.join(' → '),vehicle.borrowed?'With Timber':phase==='inside'||phase==='visiting'?places[stop]:phase);
    }
    const people=s.residents.slice().sort((a,b)=>Number(a.hidden)-Number(b.hidden)||distance(s,a)-distance(s,b));
    section('Residents',people.filter(p=>!p.hidden).length+' outside');
    for(const p of people)row(p.name+' · '+p.job+(bond[p.name]?' · '+(bond[p.name].visits===3?'Friend':bond[p.name].visits+'/3'):''),(p.area||regionAt(p))+' · '+clockText(p.open*60)+'–'+clockText(p.close*60),
      p.hidden?'Inside':Math.round(distance(s,p))+' m');
    section('On the road',s.traffic.length+' drivers');
    for(const p of s.traffic)row(p.name+' · '+p.job,regionAt(p),p.borrowed?'With Timber':p.call?.active?'Stopped':Math.round(distance(s,p))+' m');
  }
  function show(index,message){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    $('fleetList').hidden=index!==0;desk.hidden=index===0;
    desk.replaceChildren();desk.classList.toggle('garage',index===3);
    if(index===1)jobs(message);
    if(index===2)town();
    if(index===3)garage(message);
    desk.scrollTop=0;
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>show(i));
  show(0);
}
