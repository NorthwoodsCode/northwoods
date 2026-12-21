import {towns,places,local,byId,first,seasons,times,journey,arriveAt,walkTo,gap,stepJourney,journal} from './journey.js';
import {clamp} from './mechanics.js';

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
  const pins=towns.map(t=>({x:Math.round(65+(t.lon+89.71)*680),y:Math.round(45+(46.16-t.lat)*535)}));
  const lines=[[2,0,1,4,8],[3,0],[1,5,7],[5,6,7],[7,8]];
  const map='<svg viewBox="0 0 560 370" class="journey-map" aria-label="Northwoods illustrated travel map" role="img">'+
    '<defs><pattern id="pines" width="54" height="36" patternUnits="userSpaceOnUse"><path fill="#6c9b88" opacity=".24" d="M12 8l-6 13h12zM42 28l-4 8h8z"/></pattern></defs>'+
    '<rect width="560" height="370" fill="url(#pines)"/>'+
    '<path d="M-5 260Q63 212 35 173T-9 126M253 85q60-36 27 3t16 16q-34 40-43-19M506 217q-67-48-55 10t36 8t19-18M134 291q24-34 5 5t-51 3t46-8" fill="#326b81"/>'+
    lines.map(ids=>'<polyline points="'+ids.map(i=>pins[i].x+','+pins[i].y).join(' ')+'" fill="none" stroke="#cfb475" stroke-dasharray="5 4" stroke-width="2"/>').join('')+
    '<path d="M27 54l7-23 7 23-7-5z" fill="#ffe1ac"/><text x="28" y="24">N</text>'+
    towns.map((t,i)=>{
      const {x,y}=pins[i],found=places.some(p=>p.town===t&&book.finds.includes(p.id));
      return '<g data-j="go-'+first(t).id+'"><circle cx="'+x+'" cy="'+y+'" r="17" fill="transparent"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="'+(s.place.town===t?10:6)+'" fill="'+(found?'#7ddfc6':'#ffc474')+'" stroke="#143347" stroke-width="3"/>'+
        '<text x="'+(x+13)+'" y="'+(y+5)+'">'+t.name+'</text></g>';
    }).join('')+'</svg>';
  const localMap='<svg class="journey-map j-local" viewBox="0 0 550 218" role="img" aria-label="Conover game map. Follow U.S. 45 north and County K east, with a branch to the hill.">'+
    '<path stroke="#7eaaa0" stroke-width="5" d="M71 0V218M0 112H71M71 40H550"/>'+
    '<path stroke="#ffc474" stroke-dasharray="5 4" stroke-width="2" d="M89 187V50H472M286 50V112"/>'+
    '<text x="9" y="84">US 45</text><text x="10" y="132">K West</text><text x="348" y="28">County K East</text>'+
    local.map((p,i)=>{
      const x=71+2.6*p.x,y=186+1.4*p.z;
      return '<g data-j="go-'+p.id+'"><circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(book.finds.includes(p.id)?'#8ce6e1':'#ffca7e')+
        '"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" style="stroke:none;fill:#112c35">'+(i+1)+'</text></g>';
    }).join('')+
    (s.place.town===towns[0]?'<circle cx="'+(71+s.x*2.6)+'" cy="'+(186+s.z*1.4)+'" r="18" stroke="#fff" stroke-width="2" fill="none"/>':'')+
    '<text x="316" y="115">Sledding hill</text><text x="119" y="190">Energy Mart</text>'+
    '<text x="119" y="146">Jensen-Akins</text><text x="119" y="89">Railroad</text><text x="456" y="88">Fire hall</text></svg>';
  return '<div class="journey-atlas">'+map+'<div class="journey-list">'+towns.map((t,i)=>
    button('go-'+first(t).id,number(i)+' &nbsp; '+t.name+(book.trip.includes(t.id)?' &nbsp; ✓':''),'')).join('')+
    '</div></div><p>Sketch map · Select a town to travel. Distances and connections are simplified for the game.</p>'+
    '<h3>Walk through Conover</h3>'+localMap+'<div class="journey-grid">'+local.map((p,i)=>button('go-'+p.id,
      '<img src="'+picture(p)+'" alt=""><span>'+number(i)+' &nbsp; '+p.name+'</span>','')).join('')+'</div>';
}

export function journeyTour({root,content,show,loadWorld,leave,reduce}){
  let s,log,mode,waiting,still=false,drag,previous,sceneKey,photo,held=new Set();
  const base=location.pathname+location.search;
  function reset(){drag=null;held.clear();}
  window.addEventListener('blur',reset);
  window.addEventListener('keyup',e=>held.delete(e.code));
  const current=()=>s.place;
  const saved=t=>log.book.trip.includes(t.id);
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
  function field(){
    previous=null;sceneKey='';
    display('field','<div class="j-scenery">'+(still?'<img class="j-still" alt="">':'')+
      '<div class="j-title"><p class="overline"></p><h2></h2></div>'+
      '<div class="j-tools">'+(still?'<small>Illustrated route</small>':button('season',seasons[s.season])+button('time',times[s.light])+button('zoom',s.close?'Wide view':'Look closer'))+'</div>'+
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
    const p=current(),t=p.town;
    panel('note',p.name,'<img class="j-postcard" src="'+(photo||picture(p))+'" alt="'+p.name+'"><h3>'+p.kind+' · '+t.name+'</h3><p>'+p.fact+'</p>'+
      '<small>'+link(p.source,'Source')+' · Reviewed Dec 2026 · Original illustration</small>'+
      '<h3>Visit in real life</h3><p>'+link(t.guide,t.name+' visitor information')+' · Check seasonal conditions and hours with the host. The game uses fictional paths and activities.</p>'+
      '<div class="wl-row">'+button('save',saved(t)?'Remove from trip':'Save '+t.name)+button('photo',photo?'Download photo':'Download illustration')+
      (!log.guest&&(t===towns[0]||t===towns[1])?button('winter','Play '+(t===towns[0]?'Light the Way':'Light the Castle')):'')+'</div>');
  }
  function passport(){
    panel('book','Field passport','<p>'+log.book.finds.length+' of '+places.length+' virtual discoveries. Choose a stop to revisit it.</p><div class="journey-grid">'+places.map(p=>
      button('go-'+p.id,'<img class="'+(seen(p)?'':'unseen')+'" alt="" src="'+picture(p)+'"><span>'+(seen(p)?'✓ ':'')+p.name+'</span>','')).join('')+'</div>');
  }
  function plan(){
    const chosen=towns.filter(saved);
    panel('plan','My Northwoods trip','<p>Choose towns for your visit. Use local guides for directions, seasonal openings and access. No affiliation or endorsement is implied.</p>'+
      '<div class="wl-row">'+button('save',saved(current().town)?'Remove '+current().town.name:'Save '+current().town.name)+button('map','Browse towns')+
      (chosen.length?button('export','Download trip'):'')+'</div>'+
      chosen.map(t=>'<div class="wl-stop"><h3>'+t.name+'</h3><p>'+first(t).name+' · '+link(t.guide,'Local guide')+'</p><div class="wl-row">'+button('go-'+first(t).id,'Explore')+button('remove-'+t.id,'Remove')+'</div></div>').join(''));
  }
  function visitor(){
    panel('visitor','Visitor center','<p>Start a clean tour for a guest. Finds and trip choices stay in memory until the tour ends. Your personal passport and campaign remain on this device.</p>'+
      '<p>A self-guided demo · Send the plow, then walk on to the hardware store. Open Map to visit the hill. Trace the stars or change the season. Open a field note to find the local visitor guide.</p>'+
      '<div class="wl-row">'+button('guest',log.guest?'Reset for next guest':'Start guest tour','primary')+(log.guest?button('personal','End guest tour'):'')+'</div>');
  }
  function move(p,instant=false){
    if(p.town!==s.place.town){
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
      if(['mart','hill','eagle-river','st-germain'].includes(p.id))s.season=0;
      if(p.id==='hill')s.light=2;
      if(['phelps','boulder-junction'].includes(p.id))s.season=2;
      s.close=['phelps','hardware','boulder-junction','hall'].includes(p.id);
    }
    log.record('finds',p.id);sync();
  }
  function act(id){
    if(!s)return;
    if(id.startsWith('go-'))return move(byId(id.slice(3)),true);
    if(id.startsWith('remove-')){log.record('trip',id.slice(7));return plan();}
    switch(id){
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
      case 'personal':case 'guest':enter('mart',id==='guest');break;
      case 'save':log.record('trip',current().town.id);mode==='plan'?plan():note();break;
      case 'export':{
        const lines=['Northwoods Journey','Virtual trip ideas · Check local conditions before visiting.'];
        for(const t of towns.filter(saved))lines.push('',t.name+' — '+first(t).name,t.guide,location.origin+base+'#winter-lights/journey/'+first(t).id);
        download('data:text/plain;charset=utf-8,'+encodeURIComponent(lines.join('\n')),'Northwoods-trip.txt');break;
      }
      case 'photo':download(photo||picture(current()),'Northwoods-'+current().id+(photo?'.jpg':'.webp'));break;
      case 'field':field();break;
      case 'season':s.season=(s.season+1)%4;s.effect=false;s.close=false;sync();break;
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
    if(e.code==='Escape'){e.preventDefault();act(mode==='field'?'leave':'field');return;}
    if(e.code==='KeyM'){e.preventDefault();act(mode==='map'?'field':'map');return;}
    if(mode!=='field')return;
    if(e.code==='KeyE'&&!e.repeat)content.querySelector('.j-actions .primary')?.click();
    if(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();held.add(e.code);
    }
  }
  content.addEventListener('click',e=>{
    const b=e.target.closest('[data-j]');if(s&&b)act(b.dataset.j);
  });
  content.addEventListener('pointerdown',e=>{
    if(mode!=='field'||still||e.target.closest('button,a,.j-caption'))return;
    content.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:s.yaw,drive:0};
  });
  content.addEventListener('pointermove',e=>{
    if(!drag)return;
    s.target=null;s.route=[];
    s.yaw=drag.yaw+(e.clientX-drag.x)*.009;
    drag.drive=clamp((drag.y-e.clientY)/68,-1,1);
  });
  for(const event of ['lostpointercapture','pointerup','pointercancel'])content.addEventListener(event,()=>{drag=null;});
  function enter(id,guest=false){
    photo=null;log=journal(guest);s=journey(id);const origin=s;
    if(['phelps','boulder-junction'].includes(current().id))s.season=2;
    reset();waiting=true;still=false;mode='loading';
    root.classList.remove('j-active');
    show('loading','<div class="wl-wait"><h2>Northwoods Journey</h2><p>Preparing the trail…</p></div>');
    loadWorld().then(()=>{if(origin===s){waiting=false;field();}});
  }
  function exit(){
    root.classList.remove('j-active');delete content.dataset.journey;
    s=mode=log=photo=renderer=null;reset();
  }
  let renderer;
  function frame(dt,world){
    if(!s||mode!=='field'||still)return;
    renderer=world;
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const turn=axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft');
    const drive=axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown')+(drag?.drive||0);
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
