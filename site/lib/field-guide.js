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
export function fieldGuide(s,root,save,close,tab='Trails'){
  const b=s.pack;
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
  function refresh(next=tab,focus){
    save();
    fieldGuide(s,root,save,close,next);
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
  for(const name of ['Trails','Pack','Supplies'])button(nav,name,()=>refresh(name),name===tab);
  nav.append(el('span',b.gears+' gears'));
  if(tab==='Works'){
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
      s.stage===2?'Patrols resume when the pack is home.':s.mission?'Follow the compass or use Vision. Leaving the area ends the patrol.':
      'Search nearby for lost cargo, wildlife or a rogue machine. Earn gears for equipment.');
    if(s.mission)button(side,'Abandon patrol',()=>{dismiss(s);refresh();},false,!!s.room);
    if(done)button(content,'Replay freight run',()=>{
      b.chapter=9;b.warden=false;selectField(s,'line');play();
    },false,!!s.room);
    button(side,s.mission?'Track patrol':'Start patrol',()=>{
      if(s.mission)selectField(s,'patrol');
      else if(!startPatrol(s)){side.querySelector('p:last-of-type').textContent='Move into a clearing and try again.';return;}
      play();
    },onDuty(s),!!s.room||s.stage===2||!!s.boss);
  }else if(tab==='Pack'){
    head(content,'White wolf',s.stage===3?b.command:'Rescue the lost wolf',s.stage===3?
      help[commands.indexOf(b.command)]+' The generator takes priority when you stand on its plate.':
      'Bring the white wolf home to unlock pack commands.');
    for(const name of commands)button(side,name,()=>{command(s,name);refresh(tab,name);},b.command===name,s.stage!==3);
  }else{
    head(content,'Survival',b.survival?'Food '+Math.round(100*b.food)+'% · Warmth '+Math.round(100*b.warmth)+'%':'Off',
      b.survival?'Stalk hares at a walk. Warm up at the den, in cabins or beside a lit fire. Low reserves prevent sprinting.':
      'Optional hunger and cold affect sprinting. Toggle anytime without losing progress.');
    button(content,b.survival?'Disable':'Enable survival',()=>{
      b.survival=!b.survival;
      if(!b.survival&&hunting(s))dismiss(s);
      refresh();
    },b.survival);
    if(b.survival){
      button(content,'Eat · '+b.rations,()=>{eat(s);refresh();},false,!b.rations||b.food>=1);
      button(content,'Hunt',()=>{if(startPatrol(s,'hunt'))play();},false,!!s.mission||!!s.boss||s.stage===2||!!s.room);
    }
    const title=el('p','Workshop · 2 gears each');title.className='overline';side.append(title);
    for(const [i,[name,benefit]] of gear.entries()){
      const owned=equipped(s,i);
      button(side,(owned?'✓ ':'')+name,()=>{upgrade(s,i);refresh();},owned,owned||b.gears<2,benefit);
    }
  }
}
