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
  const desk=$('fleetDesk'),tabs=[$('fleetVehicles'),$('fleetJobs'),$('fleetTown')];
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
        if(key==='timber')c.aside=null;
        if(c.caption?.channel===key)c.caption=null;
        c.lines=c.lines.filter(o=>o.channel!==key);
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
    for(const p of people)row(p.name+' · '+p.job,(p.area||regionAt(p))+' · '+clockText(p.open*60)+'–'+clockText(p.close*60),
      p.hidden?'Inside':Math.round(distance(s,p))+' m');
    section('On the road',s.traffic.length+' drivers');
    for(const p of s.traffic)row(p.name+' · '+p.job,regionAt(p),p.borrowed?'With Timber':p.call?.active?'Stopped':Math.round(distance(s,p))+' m');
  }
  function show(index,message){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    $('fleetList').hidden=index!==0;desk.hidden=index===0;
    desk.replaceChildren();
    if(index===1)jobs(message);
    if(index===2)town();
    desk.scrollTop=0;
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>show(i));
  show(0);
}
