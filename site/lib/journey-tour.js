import {towns,places,local,byId,first,seasons,times,journey,arriveAt,walkTo,gap,stepJourney,journal,
  destinationFor,tripEntries,tripText} from './journey.js';
import {clamp} from './mechanics.js';
import {roads,paths} from './conover-layout.js';
import {project} from './geography.js';
import {startRide,driveRide,parkRide,drawRide,loopLength,canBoost,boostDuration,rechargeDuration} from './snowmobile.js';

const button=(id,label,style='secondary')=>'<button class="'+style+'" data-j="'+id+'">'+label+'</button>';
const link=(href,text)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a>';
const picture=p=>new URL('../assets/journey-'+p.id+'.webp',import.meta.url).href;
const number=i=>String(i+1).padStart(2,'0');
const cues={
  mart:'Watch the northbound lane in front of the pumps.',
  hardware:'Look past the trailer for the silver frames.',
  grade:'Trace the old line through the trees.',
  pioneer:'Find the lost snowshoe near the wooden sign.',
  park:'Turn on the party lights under the roof.',
  hill:'Find seven stars above the rink.',
  center:'Look beside the brick entrance.',
  hall:'Watch the firefighter beside the engine.',
  'eagle-river':'Complete the arch between the two towers.',
  'land-o-lakes':'Look across the state line.',
  phelps:'Bring the loon into focus from the shore.',
  'three-lakes':'Finish the woodpile beside the cabin.',
  'st-germain':'Wave the two racing sleds on.',
  'boulder-junction':'Look for a flash of green above the water.',
  minocqua:'See what the old track might have looked like.',
  rhinelander:'Follow the footprints into the trees.'
};

function mapPanel(s,book){
  const saved=new Set(tripEntries(book).map(e=>e.town));
  const pins=towns.map(t=>project(t,{lat:45.9,lon:-89.4,x:270,z:185},560));
  const lines=[[2,0,1,4,8],[3,0],[1,5,7],[5,6,7],[7,8]];
  const map='<svg viewBox="0 0 560 370" class="journey-map" aria-label="Northwoods towns, north up. Dashed lines are game connections." role="img">'+
    '<defs><pattern id="pines" width="54" height="36" patternUnits="userSpaceOnUse"><path fill="#6c9b88" opacity=".24" d="M12 8l-6 13h12zM42 28l-4 8h8z"/></pattern></defs>'+
    '<rect width="560" height="370" fill="url(#pines)"/>'+
    lines.map(ids=>'<polyline points="'+ids.map(i=>pins[i].x+','+pins[i].z).join(' ')+'" fill="none" stroke="#cfb475" stroke-dasharray="5 4" stroke-width="2"/>').join('')+
    '<path d="M27 54l7-23 7 23-7-5z" fill="#ffe1ac"/><text x="28" y="24">N</text>'+
    towns.map((t,i)=>{
      const {x,z:y}=pins[i],found=places.some(p=>p.town===t&&book.finds.includes(p.id));
      const left=['conover','minocqua','st-germain'].includes(t.id);
      return '<g data-j="go-'+first(t).id+'"><circle cx="'+x+'" cy="'+y+'" r="17" fill="transparent"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="'+(s.place.town===t?10:6)+'" fill="'+(found?'#7ddfc6':'#ffc474')+'" stroke="#143347" stroke-width="3"/>'+
        '<text text-anchor="'+(left?'end':'start')+'" x="'+(x+(left?-13:13))+'" y="'+(y+(t.id==='st-germain'?-8:5))+'">'+t.name+'</text></g>';
    }).join('')+'</svg>';
  const pos=p=>[Math.round(55+2.32*p.x),Math.round(192+1.25*p.z)];
  const line=(points,style)=>'<polyline points="'+points.map(pos).join(' ')+'" '+style+' fill="none" stroke-linejoin="round"/>';
  const localMap='<svg class="journey-map j-local" viewBox="0 0 550 218" role="img" aria-label="Conover game trails. North on U.S. 45, east on County K, south to the hill.">'+
    Object.values(roads).map(points=>line(points,'stroke="#7eaaa0" stroke-width="6"')).join('')+
    paths.map(points=>line(points,'stroke="#ffc474" stroke-dasharray="5 4" stroke-width="2"')).join('')+
    '<text x="6" y="102">US 45</text><text x="6" y="159">K West</text><text x="350" y="18">County K East</text>'+
    local.map((p,i)=>{
      const [x,y]=pos(p);
      return '<g data-j="go-'+p.id+'"><circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(book.finds.includes(p.id)?'#8ce6e1':'#ffca7e')+
        '"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" style="stroke:none;fill:#112c35">'+(i+1)+'</text></g>';
    }).join('')+
    (s.place.town===towns[0]?'<circle cx="'+pos(s)[0]+'" cy="'+pos(s)[1]+'" r="18" stroke="#fff" stroke-width="2" fill="none"/>':'')+
    '<text x="315" y="123">Sledding hill</text><text x="100" y="197">Energy Mart</text>'+
    '<text x="100" y="156">Jensen-Akins</text><text x="110" y="98">Railroad</text><text x="445" y="79">Fire hall</text></svg>';
  return '<div class="journey-atlas">'+map+'<div class="journey-list">'+towns.map((t,i)=>
    button('go-'+first(t).id,number(i)+' &nbsp; '+t.name+(saved.has(t)?' &nbsp; ✓':''),'')).join('')+
    '</div></div><p>Select a town to travel. Pins use USGS town locations. Dashed lines show game connections.</p>'+
    '<h3>Walk through Conover</h3>'+localMap+'<div class="journey-grid">'+local.map((p,i)=>button('go-'+p.id,
      '<img src="'+picture(p)+'" alt=""><span>'+number(i)+' &nbsp; '+p.name+'</span>','')).join('')+'</div>';
}

export function journeyTour({root,content,show,loadWorld,leave,reduce,preference}){
  let s,log,personal,mode,waiting,still=false,drag,previous,sceneKey,photo,held=new Set();
  const base=location.pathname+location.search;
  let onFoot,boostPressed=false;
  const presses=new Map();
  function reset(){
    drag=null;held.clear();presses.clear();boostPressed=false;
    if(s?.ride)parkRide(s);
  }
  const canRide=()=>!s.ride&&!s.target&&s.season===0&&['conover','st-germain'].includes(s.place.town.id);
  function dismount(){
    s=onFoot;onFoot=null;field();
  }
  window.addEventListener('blur',reset);
  window.addEventListener('keyup',e=>held.delete(e.code));
  const current=()=>s.place;
  function saveButton(){
    const p=current(),destination=destinationFor(p);
    const saved=tripEntries(log.book).find(e=>e.destination===destination);
    if(saved&&saved.id!==p.id)return '<span>✓ '+destination.name+' saved from '+saved.scene.name+'</span>';
    return button('save',(saved?'Remove ':'Save ')+destination.name,saved?'secondary':'primary');
  }
  const seen=p=>log.book.finds.includes(p.id);
  const guestText=()=>log.guest?'Guest tour · Nothing saved':log.temporary?'Storage unavailable · This session only':'Saved on this device';
  function top(){
    return '<div class="journey-top"><button data-j="leave" class="j-back" aria-label="Leave the journey">‹ <span>Winter Lights</span></button>'+
      button('map','Map','')+button('book','Passport '+log.book.finds.length+'/'+places.length,'')+
      button('plan','My trip','')+button('visitor',log.guest?'Reset guest':'Visitor mode','')+'</div>';
  }
  function display(name,html){
    mode=name;reset();show('journey',top()+html);
    root.classList.add('j-active');root.classList.toggle('outdoors',name==='field'&&!still);
    content.dataset.journey=name;
    content.querySelector('.journey-top [data-j="'+name+'"]')?.setAttribute('aria-current','page');
  }
  function panel(name,title,body){
    display(name,'<div class="journey-scroll"><div class="wl-sheet"><p class="overline">Northwoods Journey &nbsp; / &nbsp; '+guestText()+'</p><h2>'+title+'</h2>'+body+
      '<div class="wl-row">'+button('field','Back to '+current().town.name,'primary')+'</div></div></div>');
  }
  function next(delta){
    const index=places.indexOf(current());
    return places[(index+delta+places.length)%places.length];
  }
  function rideView(firstPerson){
    s.firstPerson=firstPerson;
    const view=content.querySelector('[data-j=ride-view]');
    view.textContent=firstPerson?(still?'Overhead':'Third person'):'First person';
    view.title='Switch to '+view.textContent.toLowerCase()+' (C)';
    view.setAttribute('aria-keyshortcuts','C');
    content.querySelector('.j-ride').classList.toggle('j-first-person',firstPerson);
    if(still)content.querySelector('canvas').setAttribute('aria-label',firstPerson?
      'Forest loop from Timber’s snowmobile':'Timber riding the forest loop from above');
  }
  function field(){
    previous=null;sceneKey='';
    if(s.ride){
      display('field','<div class="j-scenery j-ride">'+(still?'<canvas width="720" height="520"></canvas>':'')+
        '<div class="j-title"><p class="overline">Snowmobile · Scenic loop</p><h2><span id="rideSpeed">0</span> mph</h2>'+
        '<div class="j-nos"><b>NOS</b><span></span><progress aria-label="Boost charge" value="1" max="1"></progress></div></div>'+
        '<div class="j-tools">'+button('ride-view','First person')+button('off','Hop off')+'</div>'+
        '<div class="j-bottom"><div class="j-caption">Follow the orange markers · Fictional trail</div>'+
        '<div class="j-actions">'+button('left','←')+button('cruise','Cruise','primary')+button('boost','Boost')+button('brake','Brake')+button('right','→')+'</div>'+
        '<small class="j-help">W / S drive · A / D steer · Space boost · Shift brake · C switch view · R hop off</small></div></div>');
      rideView(s.firstPerson);
      content.querySelector('[data-j=boost]').setAttribute('aria-keyshortcuts','Space');
      content.querySelector('[data-j=brake]').setAttribute('aria-keyshortcuts','Shift');
      content.querySelector('[data-j=left]').setAttribute('aria-label','Steer left');
      content.querySelector('[data-j=right]').setAttribute('aria-label','Steer right');
      return;
    }
    display('field','<div class="j-scenery">'+(still?'<img class="j-still" alt="">':'')+
      '<div class="j-title"><p class="overline"></p><h2></h2></div>'+
      '<div class="j-tools">'+(still?'<small>Illustrated route</small>':button('season',seasons[s.season])+button('time',times[s.light])+button('zoom',s.close?'Wide view':'Look closer'))+
      button('ride','Ride snowmobile')+'</div>'+
      '<div class="j-bottom"><div class="j-caption" role="status"></div><div class="j-actions"></div>'+
      '<small class="j-help">'+(still?'Choose a stop to view its field illustration.':'W / S to walk · A / D or drag to turn · M for map')+'</small></div></div>');
    sync();
  }
  function sync(){
    const p=current(),index=places.indexOf(p),near=still||gap(s,p)<5;
    const key=[p.id,s.target?.id,s.effect,near,s.close,s.season,s.light].join('/');
    if(previous===key)return;
    previous=key;
    const find=q=>content.querySelector(q);
    find('[data-j=ride]').hidden=!canRide();
    const here=p.town===towns[0];
    if(still){find('.j-still').src=picture(p);find('.j-still').alt=p.name+' · Northwoods illustration';}
    else{
      find('[data-j=zoom]').textContent=s.close?'Wide view':'Look closer';
      find('[data-j=season]').textContent=seasons[s.season];
      find('[data-j=time]').textContent=times[s.light];
    }
    find('.j-title p').textContent=here?'Conover  /  '+number(index)+' of 08':p.town.name+'  /  '+p.kind;
    find('.j-title h2').textContent=p.name;
    find('.j-caption').textContent=s.target?'Walking to '+s.target.name+'…':!near?'Follow Timber to '+p.name+'.':
      s.effect?'✓ '+p.kind+'  ·  '+p.fact:still?p.fact:cues[p.id];
    const actions=s.target?button('stop','Stop walking')+button('jump','Arrive now','primary'):
      button('prev','‹ Previous')+(!near?button('approach','Walk closer','primary'):
        (s.effect?(still?'':button('undo','Before'))+button('note','Field note','primary'):
        button('find',(seen(p)?'✓ ':'')+(still?'Collect note':p.action),'primary')+button('note','Field note')))+
        button('next',(here&&index<local.length-1?(still?'Next stop':'Walk on'):'Next town')+' ›');
    const row=find('.j-actions');
    if(row.innerHTML!==actions)row.innerHTML=actions;
    find('[data-j=book]').textContent='Passport '+log.book.finds.length+'/'+places.length;
    history.replaceState(null,'',base+'#winter-lights/journey/'+(log.guest?'guest/':'')+p.id);
  }
  function note(){
    const p=current(),t=p.town,destination=destinationFor(p);
    panel('note',p.name,'<img class="j-postcard" src="'+(photo||picture(p))+'" alt="'+p.name+'"><h3>'+p.kind+' · '+t.name+'</h3><p>'+p.fact+'</p>'+
      '<small>'+link(p.source,'Source')+' · Reviewed Dec 2026 · Original illustration</small>'+
      '<h3>Visit in real life</h3><p>'+link(destination.guide,destination.name+' visitor information')+
      (p.id==='hall'?' · The lantern walk is fictional. Visit the public park and keep the station apron clear.':' · Check seasonal conditions and hours with the host.')+'</p>'+
      '<div class="wl-row">'+saveButton()+button('photo',photo?'Download photo':'Download illustration')+
      (!log.guest&&(t===towns[0]||t===towns[1])?button('winter','Play '+(t===towns[0]?'Light the Way':'Light the Castle')):'')+'</div>');
  }
  function passport(){
    panel('book','Field passport','<p>'+log.book.finds.length+' of '+places.length+' virtual discoveries. Choose a stop to revisit it.</p><div class="journey-grid">'+places.map(p=>
      button('go-'+p.id,'<img class="'+(seen(p)?'':'unseen')+'" alt="" src="'+picture(p)+'"><span>'+(seen(p)?'✓ ':'')+p.name+'</span>','')).join('')+'</div>');
  }
  function plan(){
    const chosen=tripEntries(log.book);
    panel('plan','My Northwoods trip','<p>Save a place, then use its visitor guide for directions, seasonal openings and access. Game paths are fictional.</p>'+
      '<div class="wl-row">'+saveButton()+button('map','Browse towns')+
      (chosen.length?button('export','Download trip'):'')+'</div>'+
      chosen.map(({id,scene,destination})=>'<div class="wl-stop"><h3>'+destination.name+'</h3><p>'+
        (scene?scene.name:'Saved town')+' · '+link(destination.guide,'Visitor guide')+'</p><div class="wl-row">'+
        (scene?button('go-'+scene.id,'Explore again'):button('map','Choose a stop'))+button('remove-'+id,'Remove')+'</div></div>').join(''));
  }
  function visitor(){
    panel('visitor','Visitor center','<p>Start a clean tour for a guest. Finds and trip choices stay in memory until the tour ends. Your personal passport and campaign remain on this device.</p>'+
      '<p>A self-guided demo · Send the plow, then walk on to the hardware store. Open Map to visit the hill. Trace the stars or change the season. Open a field note to find the local visitor guide.</p>'+
      '<div class="wl-row">'+button('guest',log.guest?'Reset for next guest':'Start guest tour','primary')+(log.guest?button('personal','End guest tour'):'')+'</div>');
  }
  function move(p,instant=false){
    if(!s.chosenSeason&&p.town!==s.place.town){
      if(['phelps','boulder-junction'].includes(p.id)&&s.season===0)s.season=2;
      if(['st-germain','eagle-river'].includes(p.id))s.season=0;
    }
    walkTo(s,p,instant||reduce||still);field();
  }
  function download(href,name){
    const a=document.createElement('a');a.href=href;a.download=name;a.click();
  }
  function discover(){
    const p=current();
    if(!still&&gap(s,p)>=5)return;
    arriveAt(s,p);s.effect=true;
    if(!still){
      if(!s.chosenSeason&&['mart','hill','eagle-river','st-germain'].includes(p.id))s.season=0;
      if(p.id==='hill')s.light=2;
      if(!s.chosenSeason&&['phelps','boulder-junction'].includes(p.id))s.season=2;
      s.close=['phelps','hardware','boulder-junction','hall'].includes(p.id);
    }
    log.record('finds',p.id);sync();
  }
  function act(id){
    if(!s)return;
    if(s.ride){
      if(id==='ride-view'){if(!s.leaving)rideView(!s.firstPerson);return;}
      if(id==='off'){parkRide(s);rideView(false);s.leaving=true;return;}
      if(id==='cruise'){s.cruise=!s.cruise;return;}
      if(id==='boost'){boostPressed=canBoost(s);return;}
      if(id==='brake'){boostPressed=false;parkRide(s);return;}
      if(id==='left'||id==='right'){s.nudge=id==='left'?-1:1;s.nudgeTime=.22;return;}
      dismount();
    }
    if(id.startsWith('go-'))return move(byId(id.slice(3)),true);
    if(id.startsWith('remove-')){log.record('trip',id.slice(7));return plan();}
    switch(id){
      case 'ride':
        if(canRide()){onFoot=s;s=startRide(s,reduce);field();}
        break;
      case 'leave':case 'winter':{
        const town=id==='winter'?current().town.id:null;exit();leave(town);break;
      }
      case 'map':panel('map','Nine towns',mapPanel(s,log.book));break;
      case 'book':passport();break;
      case 'plan':plan();break;
      case 'note':{
        photo=null;
        if(!still){
          // Capture in the same frame as the render. WebGL can clear its
          // buffer before an asynchronous download request.
          try{
            if(renderer?.draw(null,false,s.time,false,reduce,null,{journey:s}))
              photo=document.querySelector('#world canvas').toDataURL('image/jpeg',.91);
          }catch{photo=null;}
        }
        note();break;
      }
      case 'visitor':visitor();break;
      case 'personal':case 'guest':enter('mart',id==='guest',still);break;
      case 'save':log.record('trip',current().id);mode==='plan'?plan():note();break;
      case 'export':{
        download('data:text/plain;charset=utf-8,'+encodeURIComponent(tripText(log.book,location.origin+base)),'Northwoods-trip.txt');break;
      }
      case 'photo':download(photo||picture(current()),'Northwoods-'+current().id+(photo?'.jpg':'.webp'));break;
      case 'field':field();break;
      case 'season':s.season=(s.season+1)%4;s.chosenSeason=true;s.effect=false;s.close=false;sync();break;
      case 'time':s.light=(s.light+1)%3;sync();break;
      case 'zoom':s.close=!s.close;sync();break;
      case 'find':discover();break;
      case 'undo':s.effect=false;s.close=false;sync();break;
      case 'approach':move(current());break;
      case 'next':case 'prev':move(next(id==='next'?1:-1));break;
      case 'stop':s.target=null;s.route=[];sync();break;
      case 'jump':if(s.target)move(s.target,true);break;
    }
  }
  function key(e){
    if(!s||waiting)return;
    if(mode==='field'&&(e.code==='KeyR'||(s.ride&&e.code==='Escape'))){
      e.preventDefault();if(!e.repeat)act(s.ride?'off':'ride');return;
    }
    if(e.code==='Escape'){e.preventDefault();act(mode==='field'?'leave':'field');return;}
    if(e.code==='KeyM'){e.preventDefault();act(mode==='map'?'field':'map');return;}
    if(mode!=='field')return;
    if(s.ride&&e.code==='KeyC'){e.preventDefault();if(!e.repeat)act('ride-view');return;}
    if(s.ride&&e.code==='Space'){e.preventDefault();if(!e.repeat)act('boost');return;}
    if(s.ride&&(e.code==='ShiftLeft'||e.code==='ShiftRight')){
      e.preventDefault();held.add(e.code);if(!e.repeat)act('brake');return;
    }
    if(e.code==='KeyE'&&!e.repeat)content.querySelector('.j-actions .primary')?.click();
    if(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();held.add(e.code);
    }
  }
  content.addEventListener('click',e=>{
    const b=e.target.closest('[data-j]');if(s&&b)act(b.dataset.j);
  });
  content.addEventListener('pointerdown',e=>{
    const action=e.target.closest('[data-j]')?.dataset.j;
    if(s?.ride&&['left','right','brake'].includes(action)){
      presses.set(e.pointerId,action);e.target.setPointerCapture(e.pointerId);return;
    }
    if(mode!=='field'||(still&&!s.ride)||e.target.closest('button,a,.j-caption'))return;
    content.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:s.yaw,drive:0,steer:0};
  });
  content.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(s.ride)drag.steer=clamp((e.clientX-drag.x)/68,-1,1);
    else{s.target=null;s.route=[];s.yaw=drag.yaw+(e.clientX-drag.x)*.009;}
    drag.drive=clamp((drag.y-e.clientY)/68,-1,1);
  });
  for(const event of ['lostpointercapture','pointerup','pointercancel'])content.addEventListener(event,e=>{
    presses.delete(e.pointerId);
    if(drag?.id===e.pointerId)drag=null;
  });
  function enter(id,guest=false,illustrated=false){
    // Keep session-only choices when returning through Winter Lights. Every
    // guest starts fresh and never replaces the personal journal.
    if(!guest&&!personal?.temporary)personal=journal();
    log=guest?journal(true):personal;
    onFoot=photo=null;s=journey(id);const origin=s;
    const selected=guest?null:preference?.();
    if(selected!=null){s.season=selected;s.chosenSeason=true;}
    else if(['phelps','boulder-junction'].includes(current().id))s.season=2;
    reset();waiting=!illustrated;still=illustrated;
    if(still)return field();
    mode='loading';
    root.classList.remove('j-active');
    show('loading','<div class="wl-wait"><h2>Northwoods Journey</h2><p>Preparing the trail…</p></div>');
    loadWorld().then(()=>{if(origin===s){waiting=false;field();}});
  }
  function exit(){
    root.classList.remove('j-active');delete content.dataset.journey;
    s=onFoot=mode=log=photo=renderer=null;reset();
  }
  let renderer;
  function frame(dt,world,px=0,py=0){
    if(!s||mode!=='field'||(still&&!s.ride))return;
    renderer=world;
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const turn=axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft');
    const drive=axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown')+(drag?.drive||0);
    if(s.ride){
      const down=action=>[...presses.values()].includes(action);
      const touch=Number(down('right'))-Number(down('left'));
      const nudge=s.nudgeTime>0?s.nudge:0;
      if(nudge)s.nudgeTime-=dt;
      const braking=held.has('ShiftLeft')||held.has('ShiftRight')||down('brake');
      driveRide(s,dt,clamp(drive-py,-1,1),clamp(turn+px+(drag?.steer||0)+(touch||nudge),-1,1),
        braking,reduce,boostPressed);
      boostPressed=false;
      if(s.leaving&&!s.mount)return dismount();
      const label=(selector,value)=>{
        const el=content.querySelector(selector);if(el.textContent!==value)el.textContent=value;
      };
      label('#rideSpeed',(s.speed<0?'R ':'')+Math.round(s.pace*2.23694));
      const ready=canBoost(s)&&!braking;
      const boost=content.querySelector('[data-j=boost]');
      if(boost.getAttribute('aria-disabled')!==String(!ready))boost.setAttribute('aria-disabled',String(!ready));
      content.querySelector('.j-ride').classList.toggle('j-boosting',!!s.boost);
      const meter=content.querySelector('.j-nos progress');
      const charge=s.boost?s.boost/boostDuration:1-s.recharge/rechargeDuration;
      if(meter.value!==charge)meter.value=charge;
      label('.j-nos span',s.boost?'Boost '+s.boost.toFixed(1)+'s':s.recharge?'Refill '+Math.ceil(s.recharge)+'s':ready?'Ready':'Standby');
      label('[data-j=cruise]',s.cruise?'Coast':'Cruise');
      label('.j-caption',s.leaving?'Hopping off…':s.mount<1?'Hopping on…':
        s.pace<.05&&!s.cruise?'Tap Cruise or hold W to drive · Fictional trail':
        'Loop '+(1+Math.max(0,Math.floor(s.distance/loopLength)))+' · '+Math.max(0,Math.round(s.distance))+' m · Steer with ← →');
      if(still)return drawRide(content.querySelector('canvas'),s);
      try{if(world?.draw(null,false,s.time,false,reduce,null,{journey:s}))return;}
      catch(error){console.warn('Using the overhead ride.',error);}
      still=true;return field();
    }
    stepJourney(s,dt,clamp(drive,-1,1),clamp(turn,-1,1),reduce);
    sync();
    const key=[s.x,s.z,s.yaw,s.light,s.season,s.effect,s.close,s.place.id,innerWidth,innerHeight].join('/');
    if(reduce&&key===sceneKey)return;
    sceneKey=key;
    try{if(world?.draw(null,false,s.time,false,reduce,null,{journey:s}))return;}
    catch(error){console.warn('Using the illustrated journey.',error);}
    still=true;arriveAt(s,s.place);field();
  }
  return {frame,key,enter,exit,active:()=>!!s};
}
