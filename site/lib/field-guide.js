import {materials,closest,rank,ranks,thresholds,blueprints,canMake,make,costText,consume,pitch} from './outfit.js';
import {events,beginEvent,liveEvent,tracking,eventClock,eventHint,conditionsEvent,limitFor,abandon,followEvent} from './events.js';
import {worksites,powered} from './steam.js';
import {canTravel} from './expeditions.js';
import {travelToTown} from './roam.js';
import {commands,command,gear,equipped,upgrade,eat,activeLine,onDuty,selectField,
  patrolHint,startPatrol,dismiss,lineHint,hunting} from './patrol.js';
import {lineStops,finale} from './frontier.js';

const el=(tag,text)=>{
  const o=document.createElement(tag);o.textContent=text;return o;
};
const help=['Walk at Timber’s side.','Hold this position until recalled.','Lead toward the current waypoint.',
  'Pick up the nearest herd or active patrol trail.','Attack a nearby threat every few seconds.'];
export function fieldGuide(s,root,save,close,tab='Trails',message=''){
  const b=s.pack,busy=!!s.room||!!s.boss||s.stage===2;
  root.replaceChildren();
  const nav=el('nav',''),content=el('div',''),side=el('div','');
  root.append(nav,content,side);
  function button(parent,title,action,selected=false,disabled=false,tip=''){
    const btn=el('button',title);
    if(tip)btn.append(el('small',tip));
    btn.disabled=disabled;
    btn.setAttribute('aria-pressed',String(selected));
    btn.onclick=action;
    parent.append(btn);
    return btn;
  }
  function refresh(next=tab,focus,note=''){
    save();
    fieldGuide(s,root,save,close,next,note);
    const options=root.querySelectorAll('button:enabled');
    ([...options].find(o=>o.textContent.startsWith(focus??next))??options[0]).focus({preventScroll:true});
  }
  function play(){save();close();}
  function head(parent,kicker,title,copy){
    const h=el('p',kicker);h.className='overline';
    parent.append(h,el('h3',title),el('p',copy));
  }
  if(tab==='Complete'){
    root.replaceChildren(content);
    content.className='guardian';
    head(content,'Guardian badge · '+b.chapter+' / '+lineStops.length,'The North Line restored',
      'The Hodag settles beside the foundry. From Wausau to Land O’ Lakes, the signal lamps glow again.');
    content.append(el('p',b.gears+' gears in your pack · '+b.runs+(b.runs===1?' patrol':' patrols')+' complete'));
    button(content,'Continue exploring',play);
    button(content,'View replays',()=>refresh('Trails'));
    return;
  }
  for(const name of ['Trails','Pack','Supplies','Craft','Events'])button(nav,name,()=>refresh(name),name===tab);
  nav.append(el('span',b.gears+' gears'));
  if(tab==='Craft'){
    const o=s.outfit,level=rank(s),cap=thresholds[level+1];
    content.className='rucksack';side.className='blueprints';
    const title=el('h3',ranks[level]),xp=el('span',o.xp+(cap?' / '+cap:'')+' XP');
    title.append(xp);
    const progress=el('progress','');
    progress.max=(cap??o.xp+1)-thresholds[level];
    progress.value=cap?o.xp-thresholds[level]:progress.max;
    progress.setAttribute('aria-label','Rank progress');
    const status=el('p',message||'Choose a material to track the nearest supply.');
    status.setAttribute('role','status');
    const inventory=el('div',''),tools=el('div','');
    content.append(title,progress,status,inventory,tools);
    for(const [i,name] of materials.entries()){
      const p=closest(s,i),track=!!p&&s.waypoint===p;
      const item=button(inventory,name,()=>{
        selectField(s,null);
        if(!track)s.waypoint=p;
        play();
      },track,!p||busy, o.stock[i]+' / 30');
      item.className='material '+name.toLowerCase();
    }
    button(tools,'Eat mix',()=>{consume(s,'mix');refresh(tab,'Eat mix','Stamina restored');},
      false,!o.mix||s.stamina>=1&&(!b.survival||b.food>=1),'× '+o.mix);
    button(tools,'Warm up',()=>{consume(s,'heat');refresh(tab,'Warm up','Heat pack active · 90 s');},
      false,!o.heat||o.heatLeft>0,o.heatLeft?Math.ceil(o.heatLeft)+' s':'× '+o.heat);
    button(tools,o.camp?'Move camp':'Pitch tent',()=>{
      if(pitch(s))play();
      else status.textContent='Move to a fresh clearing away from ice and the den.';
    },false,!o.tent||busy,o.tent?'Lean-to':'Locked');
    if(o.camp)button(content,'Track camp',()=>{selectField(s,null);s.waypoint=o.camp;play();},s.waypoint===o.camp,busy);
    for(const r of blueprints){
      const done=!r.stack&&o[r.id],locked=level<r.unlock;
      const btn=button(side,(done?'✓ ':'')+r.name,()=>{
        const result=make(s,r);refresh(tab,r.name,result);
      },!!done,!canMake(s,r),done?'Equipped':locked?'Requires '+ranks[r.unlock]:costText(r));
      btn.append(el('small',r.tip));
    }
  }else if(tab==='Events'){
    const m=s.events,live=liveEvent(s),offer=m.signal?events.find(e=>e.id===m.signal.id):conditionsEvent(s);
    content.className='eventBrief';side.className='dispatches';
    const job=live||offer;
    content.dataset.kind=job.id;
    head(content,live?(tracking(s)?'In progress':'Paused')+' · '+eventClock(s):m.signal?'Flare nearby':'Local forecast · '+s.sky.label,job.name,
      live?eventHint(s)+' · '+job.copy:job.copy);
    const status=el('p',s.mission?'Finish or abandon the current patrol first.':
      busy?'Return to free exploration to start.':live?'Follow the gold trail. Switching routes pauses the clock.':
      'Each run follows a new route. Choose an event to start.');
    status.setAttribute('role','status');content.append(status);
    if(live){
      button(side,tracking(s)?'Continue event':'Resume event',()=>{if(followEvent(s))play();},false,busy);
      button(side,'Abandon event',()=>{abandon(s);refresh(tab);});
      head(side,'Record',m.wins[live.id]+' wins',live.id==='trial'&&m.best?'Best time · '+m.best.toFixed(1)+' s':'Win to earn gears and experience.');
    }else{
      for(const [i,e] of events.entries()){
        const locked=e.id==='trial'&&!b.guardian;
        const reward=['3 copper','2 rations','Northern lights','5 gears'][i];
        const tip=locked?'Finish the North Line':limitFor(s,e)+' s · '+reward+' · '+(i===3&&m.best?'Best '+m.best.toFixed(1)+' s':m.wins[e.id]+' wins');
        button(side,e.name,()=>{
          if(beginEvent(s,e))play();
          else status.textContent='No clear route here. Try an open clearing.';
        },false,locked||!!s.mission||busy,tip);
      }
    }
  }else if(tab==='Works'){
    for(const [i,p] of worksites.entries()){
      const online=powered(s,p),col=i<4?content:side;
      col.className='workList';
      button(col,(online?'Travel · ':'')+p.town,()=>{
        if(online){if(!travelToTown(s,p))return;}
        else{selectField(s,null);s.waypoint=p;}
        play();
      },s.waypoint===p,!!s.room||s.stage===2||online&&!canTravel(s),p.name);
    }
  }else if(tab==='Trails'){
    const i=b.chapter,live=activeLine(s),done=i>finale;
    head(content,done?'Guardian badge':'North Line · '+(i+1)+' / '+lineStops.length,
      lineHint(s),s.stage===2?'Lead the white wolf to the den first. Your trail will resume there.':
      lineStops[i]?.[2]??'The guardian is free. Replay the showdown at the foundry.');
    button(content,done?'Replay showdown':live?'Leave campaign':'Track campaign',()=>{
      if(done)b.chapter=finale;
      selectField(s,live?null:'line');play();
    },live,!!s.room);
    button(content,'Town works · '+worksites.filter(p=>powered(s,p)).length+' / '+worksites.length,()=>refresh('Works'),false,!!s.room||s.stage===2||!!s.boss);
    head(side,'Patrols · '+b.runs+' complete',patrolHint(s)||'Winter patrol',
      s.events.run?'Finish or abandon your run in Events first.':s.stage===2?'Patrols resume when the pack is home.':s.mission?'Follow the compass or use Vision. Leaving the area ends the patrol.':
      'Search nearby for lost cargo, wildlife or a rogue machine. Earn gears for equipment.');
    if(s.mission)button(side,'Abandon patrol',()=>{dismiss(s);refresh();},false,!!s.room);
    if(done)button(content,'Replay freight run',()=>{
      b.chapter=9;b.warden=false;selectField(s,'line');play();
    },false,!!s.room);
    button(side,s.mission?'Track patrol':'Start patrol',()=>{
      if(s.mission)selectField(s,'patrol');
      else if(!startPatrol(s)){side.querySelector('p:last-of-type').textContent='Move into a clearing and try again.';return;}
      play();
    },onDuty(s),busy||!!s.events.run);
  }else if(tab==='Pack'){
    head(content,'White wolf',s.stage===3?b.command:'Rescue the lost wolf',s.stage===3?
      help[commands.indexOf(b.command)]+' The generator takes priority when you stand on its plate.':
      'Bring the white wolf home to unlock pack commands.');
    for(const name of commands)button(side,name,()=>{command(s,name);refresh(tab,name);},b.command===name,s.stage!==3);
  }else{
    head(content,'Survival',b.survival?'Food '+Math.round(100*b.food)+'% · Warmth '+Math.round(100*b.warmth)+'%':'Off',
      b.survival?s.outfit.bruise?'Bruised · Rest or use a heat pack to recover.':'Walk to hunt. Rest at camp or use heat packs. Low reserves prevent sprinting.':
      'Optional hunger and cold affect sprinting. Toggle anytime without losing progress.');
    button(content,b.survival?'Disable':'Enable survival',()=>{
      b.survival=!b.survival;
      if(!b.survival){s.outfit.bruise=0;if(hunting(s))dismiss(s);}
      refresh();
    },b.survival);
    if(b.survival){
      button(content,'Eat · '+b.rations,()=>{eat(s);refresh();},false,!b.rations||b.food>=1);
      button(content,'Hunt',()=>{if(startPatrol(s,'hunt'))play();},false,!!s.mission||busy||!!s.events.run);
    }
    const title=el('p',b.gears+' gears · 2 per upgrade');title.className='overline';side.append(title);
    for(const [i,[name,benefit]] of gear.entries()){
      const owned=equipped(s,i);
      button(side,(owned?'✓ ':'')+name,()=>{upgrade(s,i);refresh();},owned,owned||b.gears<2,benefit);
    }
  }
}
