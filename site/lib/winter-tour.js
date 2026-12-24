import {visits,stops,conoverStops,passport,outing,arrive,lightTrail,lanternRows,downhill,advanceWalk} from './winter-lights.js';
import {printView,fireCrew,blockStory,trailStory,postcard} from './winter-prints.js';
import {clamp} from './mechanics.js';
import {journeyTour} from './journey-tour.js';

const button=(action,text,primary=false)=>'<button data-light="'+action+'" class="'+(primary?'primary':'secondary')+'">'+text+'</button>';
const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>';
const art=label=>'<canvas width="1000" height="560" aria-label="'+label+'" role="img"></canvas>';
const stamp=id=>'<svg class="wl-stamp" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="40"/><circle stroke-dasharray="2 4" cx="44" cy="44" r="34"/>'+
  (id==='conover'?'<path d="M21 60h37q11 0 11-13M28 60V46m24 14V46M22 46h38M26 41h28M21 72q20-9 38-5M32 75q13-6 25-4M48 34V17m-6 6 6 5 6-5"/>':
  '<path d="M19 60V30h6v6h6v-6h5v15h16V30h5v6h6v-6h6v30H49v-6a5 5 0 0 0-10 0v6ZM27 44v6m34-6v6M44 18v18m-7-13 14 9m0-9-14 9"/>')+'</svg>';

export function winterTour({loadWorld,home,reduce,inviteFeedback,preference}){
  const root=document.getElementById('lights'),content=document.getElementById('lightContent');
  const {book,update}=passport(),held=new Set();
  const path=location.pathname+location.search;
  let s,page,ready=false,failed=false,session=false,friend=false,walking=false,hint=false;
  let padState=[],drag,picture=null,capture=false,step=0,split=50,selected,drawn=false,slide=0;
  let street;
  const journey=journeyTour({root,content,show,loadWorld,reduce,preference,leave:id=>{
    if(id)begin(id);
    else if(s&&failed){url(s.id);note(s.id);}
    else if(s)comeBack();
    else chooser();
  }});
  const v=()=>visits[s.id];
  function write(action,id){session=!update(action,id);}
  function reset(){
    held.clear();walking=false;drag=null;
    const walk=content.querySelector('[data-light=walk]');
    if(walk&&!s?.hill)walk.textContent='Walk with Timber';
  }
  window.addEventListener('blur',reset);
  document.addEventListener('keyup',e=>held.delete(e.code));
  function url(id){history.replaceState(null,'',path+'#winter-lights'+(id?'/'+id:''));}
  function show(name,html){
    clearTimeout(slide);capture=false;
    page=name;reset();content.dataset.page=name;content.innerHTML=html;content.scrollTop=0;
    root.classList.toggle('outdoors',name==='walk'||name==='town');
    for(const b of root.querySelectorAll('.wl-bar button'))b.setAttribute('aria-pressed',String(name===b.dataset.light));
    const title=content.querySelector('h2');
    if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  }
  function panel(name,tag,title,html,back=true){
    show(name,'<div class="wl-sheet"><p class="overline">'+tag+'</p><h2>'+title+'</h2>'+html+
      (back?'<div class="wl-row">'+(s?button('return','Back to '+v().town):button('choose','Choose a town'))+'</div>':'')+'</div>');
  }
  function chooser(){
    url();
    show('choose','<div class="wl-intro"><p class="overline">Northern Wisconsin</p><h2>Winter Lights</h2>'+
      '<p>Start in Conover and help the fire crew light the sledding hill.</p>'+
      '<button class="j-launch" data-light="journey"><strong>Northwoods Journey</strong><span>Walk Conover · 9 towns · 4 seasons →</span></button>'+
      '<div class="wl-cards">'+stops.map(id=>{
        const town=visits[id];
        const first=id==='conover';
        return '<button data-light="'+id+'">'+art(town.title)+'<span><small>'+(first?'Mission 1 · ':'')+town.town+'</small><strong>'+(first?'Help Fire & Rescue':town.title)+'</strong></span>'+
          (book.stamps.includes(id)?stamp(id):'<b>↗</b>')+'</button>';
      }).join('')+'</div><div class="wl-row">'+button('friend',friend?'✓ White wolf joining':'Bring the white wolf')+
      (s?button('return','Resume '+v().town):'')+'<span>5–10 min · Your campaign stays saved</span></div></div>');
    content.querySelectorAll('canvas').forEach((c,i)=>{
      const ctx=c.getContext('2d'),hill=stops[i]==='conover';
      printView(ctx,hill);
      if(hill)fireCrew(ctx,65,427,.76);
      // Keep the illustration if a preview is blocked or still loading.
      const preview=new Image();
      preview.onload=()=>ctx.drawImage(preview,0,0,c.width,c.height);
      preview.src=new URL('../assets/winter-'+stops[i]+'.webp',import.meta.url);
    });
  }
  function begin(id){
    s=outing(id);s.friend=friend;url(id);picture=null;capture=false;hint=false;
    selected=id;step=0;split=50;ready=failed=drawn=false;
    const current=s;
    show('loading','<div class="wl-wait"><h2>'+v().town+'</h2><p role="status">Preparing the trail…</p>'+button('choose','Choose a town')+'</div>');
    loadWorld().then(()=>{if(current===s)ready=true;});
  }
  function recovery(){
    failed=true;
    panel('failed','Winter Lights','Trail unavailable','<p>We couldn’t draw the scene. Reload to try again or explore the illustrated Field Note.</p><div class="wl-row">'+
      button('retry','Reload',true)+button('illustrated','See illustrations')+'</div>',false);
  }
  function progress(){
    return s.stage==='guide'?s.rows+' / '+lanternRows:Math.ceil(s.z)+' m';
  }
  function comeBack(){
    if(!s)return chooser();
    url(s.id);
    if(failed)return recovery();
    if(!drawn){begin(s.id);return;}
    const {stage,hill}=s,town=v();
    let controls='',text='',title=town.title,tag=town.town+' · Wisconsin';
    if(stage==='walk'){
      if(hill){
        tag='Mission 1 · Conover Fire & Rescue';title='Light the Way';
        controls=button('walk','Light the trail',true)+button('skip','Skip to the hill');
        text='Help families find the hill. Tap once and Timber lights the path.';
      }else{
        controls=button('walk',walking?'Stop walking':'Walk with Timber',true)+button('hint',hint?'Hide hint':'Hint')+button('skip','Skip to the view');
        text=hint?town.hint:town.clue;
      }
    }else if(stage==='guide'){
      tag='Mission 1 · Conover Fire & Rescue';title='Light the Way';
      controls=button('skip','Finish now',true);
      text='Lighting the path to the hill';
    }else if(stage==='look'){
      if(hill){
        if(s.helped){
          if(!book.hillHelper)write('help',s.id);
          tag='Mission 1 complete · Hill Helper';title='Thanks, Timber!';
        }
        controls=button('ride','Ride down',true)+button('stay','Stay for the view');
        text=s.helped?'You helped Conover Fire & Rescue light the way for families.':'A red sled waits above the rink.';
      }else{
        controls=button('cut','Follow the ice',true)+button('watch','Watch the builders');
        text=town.question;
      }
    }else if(stage==='ride'){
      controls=button('land','Skip ride');text='Down to the rink';
    }else if(stage==='camera'){
      controls=button('snap','Take postcard photo',true)+button('cancel','Cancel');
      text='Drag or use ← → to frame Timber.';
    }else{
      controls=(hill?button('rails','Compare the rail trail',true):button('note','Read Field Note',true))+
        (hill?button('note','Field Note'):button('cut','See how it was built'))+button('camera','Photo')+button('restart','Walk again');
      text=town.stamp+' stamp · Virtual discovery';
    }
    if(hill&&['look','view'].includes(stage))controls+=button('continue-hill','Continue at the hill');
    if(hill&&['walk','view'].includes(stage))controls+=button('town','Explore Conover');
    show('walk','<div class="wl-place"><p class="overline">'+tag+'</p><h2>'+title+'</h2></div>'+
      '<div class="wl-hud"><div class="wl-caption" role="status">'+(stage==='walk'||stage==='guide'?'<output>'+progress()+'</output>':'')+text+'</div>'+
      '<div class="wl-row">'+controls+'</div></div>');
    if(stage==='look'&&hill&&s.helped)inviteFeedback(content.querySelector('.wl-row'),'lights');
  }
  // Pause the mission in place. The three views are independent of walk
  // position, journal stamps and light switches.
  function town(index){
    const stop=conoverStops[index];
    street={stop,index,angle:stop.angle,zoom:1};
    show('town','<div class="wl-place"><p class="overline">Conover · '+(index+1)+' / '+conoverStops.length+
      '</p><h2>'+stop.title+'</h2><p class="wl-address">'+stop.road+'</p></div>'+
      '<button class="j-shortcut secondary" data-light="journey">Walk through town →</button>'+
      '<div class="wl-hud"><div class="wl-caption" role="status">'+stop.clue+' '+
      link(stop.source,'Chamber listing')+'</div><div class="wl-row">'+
      button('town-back','Back to trail')+button('near','Zoom in')+
      button('town-prev','Previous')+button('town-next','Next stop',true)+
      '</div><small class="wl-pan">Drag or use ← → to look around · Illustrated views</small></div>');
  }
  function viewStreet(world,dx){
    if(street.still)return;
    street.angle=clamp(street.angle+dx,-.49,.49);
    const key=[street.angle,street.zoom,innerWidth,innerHeight].join('/');
    if(key===street.last)return;
    street.last=key;
    try{
      if(world?.draw(null,false,0,false,true,null,{landmark:street}))return;
    }catch(error){console.warn('Using the town illustration.',error);}
    street.still=true;
    const img=new Image();
    img.className='wl-town-still';img.alt=street.stop.title+' · Northwoods illustration';
    img.src=new URL('../assets/winter-'+street.stop.id+'.webp',import.meta.url);
    root.classList.remove('outdoors');
    content.prepend(img);
    content.querySelector('[data-light=near]').hidden=true;
    content.querySelector('.wl-pan').textContent='Northwoods illustration';
  }
  function discover(){
    s.lit=true;s.stage='view';write('discover',s.id);comeBack();
  }
  function ice(n,watch=false){
    step=n;
    const titles=['Cut at Silver Lake','A ride downtown','One block to go'];
    const desc=['Look for a cloudy white seam in the block the volunteers have just cut.',
      'Find the same seam on the truck. The ice travels from the lake to downtown Eagle River.',
      'Can you see the streak above the arch? Set the last block in place and turn on the lights.'];
    panel('ice','Eagle River &nbsp; / &nbsp; 0'+(n+1)+' of 03',titles[n],art(titles[n])+'<p>'+desc[n]+'</p><div class="wl-row">'+
      (n<2?button('next',n?'Find it in the arch':'Load the truck',true):button('finish','Fit the block & light the castle',true))+
      (n?button('previous','Previous'):'')+button('finish','Let volunteers finish')+'</div>');
    blockStory(content.querySelector('canvas').getContext('2d'),n);
    if(watch&&!reduce)slide=setTimeout(()=>{if(n<2)ice(n+1,true);else discover();},3300);
  }
  function rails(){
    panel('rails','Conover &nbsp; / &nbsp; Then &amp; now',v().question,art('A railroad grade becomes a summer biking trail')+
      '<div class="wl-slider">'+button('summer','Trail')+'<input type="range" min="0" max="100" value="'+split+'" aria-label="Reveal the summer trail">'+button('track','Rails')+
      '</div><p>Slide across the paired tracks. Where the ties disappear, follow the same line through the trees toward Phelps.</p>'+
      '<div class="wl-row">'+button('note','Read Field Note',true)+'</div>');
    const slider=content.querySelector('input');
    slider.oninput=()=>{split=Number(slider.value);trailStory(content.querySelector('canvas').getContext('2d'),split);};
    slider.oninput();
  }
  function sources(town){
    return '<div class="wl-links">'+link(town.url,town.link)+(town.park?link(town.park,'Park information'):'')+'</div>';
  }
  function note(id){
    selected=id;
    const town=visits[id],hill=id==='conover',saved=book.trip.includes(id);
    const memory=hill?'<p>On December 30, 2024, the town invited families to the park for '+link('https://www.conover.org/events/list/?eventDisplay=past&posts_per_page=19&tribe-bar-date=2025-05-30','sledding and skating under the lights')+'.</p>':'';
    panel('note',town.town+' &nbsp; / &nbsp; History',town.title,
      '<div class="wl-note">'+art(town.title)+'<div><p>'+town.fact+'</p>'+
      '<p><b>Timber’s story</b> · '+town.fiction+'</p></div></div>'+
      (hill?crewNote():'')+memory+'<small>Source · '+link(town.url,town.source)+' · Reviewed Dec 2026 · Northwoods illustration</small>'+
      '<h3>Visit in Real Life</h3><p><b>'+town.place+'</b> · '+town.season+'</p>'+sources(town)+
      (session?'<p role="status">Storage unavailable. Your selections last for this session.</p>':'')+
      '<div class="wl-row">'+button(saved?'trip':'save',saved?'Saved · View my trip':'Save to My Wisconsin Trip',true)+button('post','Make a postcard')+
      (hill&&failed?button('continue-hill','Continue at the hill'):'')+
      button(hill?'eagle-river':'conover','Visit '+(hill?'Eagle River':'Conover'))+button('exit','Finish')+'</div>');
    const c=content.querySelector('canvas').getContext('2d');
    if(hill)trailStory(c,50);else printView(c,false);
  }
  function crewNote(){
    return '<div class="wl-crew"><b>'+(book.hillHelper?'✓ Hill Helper · ':'')+'Conover Fire & Rescue</b>'+
      '<p>In Conover, '+link(visits.conover.department,'the department')+' helps prevent fires and responds to medical emergencies. The lantern walk is part of Timber’s story.</p></div>';
  }
  function journal(){
    panel('journal','Wisconsin passport · '+book.stamps.length+' / 2','Field journal',
      (book.hillHelper?crewNote():'')+'<p>Virtual discoveries · Choose a stamp to read its Field Note.</p><div class="wl-stamps">'+stops.map(id=>{
        const unlocked=book.stamps.includes(id);
        return '<button data-light="'+(unlocked?'note-':'')+id+'" class="'+(unlocked?'earned':'empty')+'">'+stamp(id)+
          '<strong>'+visits[id].town+'</strong><small>'+(unlocked?visits[id].stamp:'Take the walk')+'</small></button>';
      }).join('')+'</div>'+(session?'<p>Discoveries are saved for this session only.</p>':''));
  }
  function trip(){
    panel('trip',session?'Vilas County · This session':'Vilas County · Saved locally','My Wisconsin Trip',(!book.trip.length?
      '<p>Your trip is empty. Save a place from its Field Note.</p><div class="wl-row">'+button('journal','Open journal',true)+'</div>':
      book.trip.map((id,i)=>{
        const town=visits[id];
        return '<div class="wl-stop"><h3>0'+(i+1)+' &nbsp; '+town.place+'</h3><p>'+town.season+'</p>'+sources(town)+
          '<div class="wl-row">'+button('note-'+id,'Field Note')+(i?button('first-'+id,'Move up'):'')+button('remove-'+id,'Remove')+'</div></div>';
      }).join(''))+(session?'<p>Storage unavailable. Trip changes last for this session.</p>':''));
  }
  function post(usePhoto=false){
    panel('post','Wisconsin postcard',visits[selected].caption,art('Postcard preview')+
      '<div class="wl-row">'+button('download','Download PNG',true)+button('share','Share')+
      (picture&&selected===s?.id?button(usePhoto?'post':'mine',usePhoto?'Use illustration':'Use my photo'):'')+
      button('note-'+selected,'Field Note')+'</div><p role="status"></p>');
    postcard(content.querySelector('canvas'),selected,usePhoto?picture:null);
  }
  async function send(share){
    const id=selected,canvas=content.querySelector('canvas'),status=content.querySelector('[role=status]');
    const url=location.origin+path+'#winter-lights/'+id;
    const blob=await new Promise(resolve=>canvas.toBlob(resolve));
    if(!blob){status.textContent='Photo unavailable. Try the illustration.';return;}
    const file=new File([blob],'Northwoods-'+id+'.png',{type:'image/png'});
    if(share){
      try{
        if(navigator.canShare?.({files:[file]})){
          await navigator.share({title:visits[id].caption,files:[file],text:url});return;
        }
        await navigator.clipboard.writeText(url);
        status.textContent='Town link copied. Download the postcard to attach it.';return;
      }catch(error){if(error.name!=='AbortError')status.textContent='Share this link · '+url;return;}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function act(action){
    if(stops.includes(action))return begin(action);
    for(const id of stops){
      if(action==='note-'+id)return note(id);
      if(action==='remove-'+id||action==='first-'+id){write(action.split('-')[0],id);return trip();}
    }
    switch(action){
      case 'exit':home();break;
      case 'choose':chooser();break;
      case 'friend':friend=!friend;if(s)s.friend=friend;chooser();break;
      case 'trip':trip();break;
      case 'journal':journal();break;
      case 'retry':location.reload();break;
      case 'illustrated':write('discover',s.id);note(s.id);break;
      case 'return':comeBack();break;
      case 'restart':begin(s.id);break;
      case 'town':town(0);break;
      case 'continue-hill':journey.enter('hill',false,failed);break;
      case 'journey':journey.enter(page==='town'?street.stop.id:'mart');break;
      case 'town-back':comeBack();break;
      case 'town-next':town((street.index+1)%conoverStops.length);break;
      case 'town-prev':town((street.index+conoverStops.length-1)%conoverStops.length);break;
      case 'near':
        street.zoom=street.zoom===1?1.55:1;
        content.querySelector('[data-light=near]').textContent=street.zoom===1?'Zoom in':'Zoom out';
        break;
      case 'walk':
        if(s.hill){lightTrail(s,reduce);comeBack();break;}
        walking=!walking;content.querySelector('[data-light=walk]').textContent=walking?'Stop walking':'Walk with Timber';break;
      case 'hint':hint=!hint;comeBack();break;
      case 'skip':arrive(s);comeBack();break;
      case 'cut':ice(0);break;
      case 'next':ice(step+1);break;
      case 'previous':ice(step-1);break;
      case 'watch':ice(0,true);break;
      case 'finish':case 'stay':discover();break;
      case 'ride':case 'land':
        downhill(s,reduce||action==='land');if(s.riding)comeBack();else discover();break;
      case 'rails':rails();break;
      case 'summer':case 'track':{
        const slider=content.querySelector('input');slider.value=action==='summer'?100:0;slider.oninput();break;
      }
      case 'note':note(s.id);break;
      case 'save':write('save',selected);note(selected);break;
      case 'post':case 'mine':post(action==='mine');break;
      case 'download':case 'share':send(action==='share');break;
      case 'camera':s.stage='camera';comeBack();break;
      case 'cancel':s.angle=0;s.stage='view';comeBack();break;
      case 'snap':capture=true;break;
    }
  }
  root.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.light;
    if(action)act(action);
  });
  function back(){
    if(page==='choose')home();
    else if(page==='walk'&&s.stage==='camera')act('cancel');
    else if(page==='walk'||page==='loading'||failed)chooser();
    else comeBack();
  }
  function key(e){
    if(journey.active())return journey.key(e);
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return;}
    if(page!=='walk'&&page!=='town')return;
    if(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();held.add(e.code);
      if(walking)act('walk');
    }
    if(e.repeat)return;
    if(e.code==='KeyJ')journal();
    if(e.code==='KeyE'||e.code==='Enter'&&!e.target.closest('button,a')){
      e.preventDefault();content.querySelector('.primary')?.click();
    }
    if(page==='walk'&&e.code==='KeyF'&&s.stage==='view')act('camera');
  }
  content.onpointerdown=e=>{
    if(!['walk','town'].includes(page)||e.target.closest('button,a'))return;
    content.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,right:0,forward:0,angle:page==='town'?street.angle:s.angle};
  };
  content.onpointermove=e=>{
    if(!drag)return;
    drag.forward=clamp((drag.y-e.clientY)/42,-1,1);drag.right=clamp((e.clientX-drag.x)/42,-1,1);
    if(page==='town')street.angle=clamp(drag.angle+(e.clientX-drag.x)*.003,-.49,.49);
    else if(s.stage==='camera')s.angle=clamp(drag.angle+(e.clientX-drag.x)*.003,-.5,.5);
  };
  content.onlostpointercapture=content.onpointerup=content.onpointercancel=()=>{drag=null;};
  function controller(){
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard');
    if(!pad){padState=[];return [0,0];}
    const down=pad.buttons.map(b=>b.pressed),tap=i=>down[i]&&!padState[i];
    if(!padState){padState=down;return [0,0];}
    const exploring=journey.active();
    const buttons=[...(exploring?content:root).querySelectorAll('button:not([hidden]),a')];
    const first=content.querySelector('.j-actions .primary')??content.querySelector('button');
    const index=buttons.indexOf(document.activeElement);
    if(tap(0))(buttons[index]??first)?.click();
    else if(tap(1)){
      if(exploring)journey.key({code:'Escape',preventDefault(){}});
      else back();
    }else if(exploring&&tap(2)){
      content.querySelector('[data-j=boost]')?.click();
    }else if(exploring&&tap(3)){
      content.querySelector('[data-j=ride-view]')?.click();
    }else if(tap(9)){
      if(exploring)content.querySelector('[data-j=book]')?.click();
      else journal();
    }
    else if(tap(12)||tap(13)||tap(14)||tap(15)){
      const next=(index+buttons.length+(tap(12)||tap(14)?-1:1))%buttons.length;
      (index<0?first:buttons[next])?.focus();
    }
    padState=down;
    return pad.axes.slice(0,2).map(a=>Math.abs(a)>.18?a:0);
  }
  function frame(dt,world){
    const [px,py]=controller();
    if(journey.active())return journey.frame(dt,world,px,py);
    if(!s||!ready||failed||!['walk','loading','town'].includes(page))return;
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const right=axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')+px;
    if(page==='town')return viewStreet(world,right*dt*.72);
    if(!world){recovery();return;}
    const was=s.stage;
    if(s.stage==='camera')s.angle=clamp(s.angle+right*dt,-.5,.5);
    advanceWalk(s,dt,{right:right+(drag?.right||0),
      forward:walking?1:axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown')-py+(drag?.forward||0)},reduce);
    if(was==='ride'&&!s.riding)discover();
    else if(s.stage!==was)comeBack();
    try{world.draw(null,false,s.time,false,reduce,null,{tour:s});}
    catch(error){console.error(error);recovery();return;}
    if(!drawn){drawn=true;comeBack();}
    const dist=content.querySelector('output');
    if(dist){
      const value=progress();
      if(dist.textContent!==value)dist.textContent=value;
    }
    if(capture){
      capture=false;
      const canvas=document.querySelector('#world canvas');
      picture=document.createElement('canvas');picture.width=canvas.width;picture.height=canvas.height;
      picture.getContext('2d').drawImage(canvas,0,0);
      selected=s.id;s.stage='view';s.angle=0;post(true);
    }
  }
  return {frame,key,active:()=>page==='walk'||content.dataset.journey==='field',
    locationName:()=>content.dataset.journey?'Northwoods Journey':s?v().town:'Town selection',
    enter(id,stop,guest){
      padState=null;
      if(id==='journey')journey.enter(stop,guest);
      else if(stops.includes(id))begin(id);else chooser();
    },
    exit(){journey.exit();clearTimeout(slide);reset();s=picture=null;capture=false;content.replaceChildren();root.classList.remove('outdoors');}
  };
}
