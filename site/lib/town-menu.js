import {countyMenu,countyPage,estates,calendar} from './county-menu.js';
import {games,gameGuide} from './games/catalog.js';
import {venues,venueAt,gameLock} from './games/venues.js';
import {westonArrival} from './weston.js';
import {junction} from './junction.js';
import {dartboard} from './dartboard.js';
import {dartShacks,dartBars,dartVenue} from './dart-venues.js';
import {fishingSpots,fishSpecies} from './ice-fishing.js';
import {stewart} from './downtown.js';
import {amanda,clinic} from './town-sites.js';
import {counterTalk} from './chatter.js';
import {distance,den} from './region.js';
import {stops,closed,trackCall,calling,completedCall,callHint,trade,provisions} from './district.js';
import {towns} from './lakeland.js';
import {deerCamp} from './roads.js';
import {campStories,currentScene} from './deer-camp.js';
import {directory,chooseRoad} from './highway.js';
import {materials,recover} from './outfit.js';
import {selectField,gear,upgrade,equipped} from './patrol.js';
import {canTravel} from './expeditions.js';
import {earned} from './journal.js';

export const fishingGuide={name:'Ice fishing'};
const dartsGuide={name:'Darts · 301'};
const amount=(n,i)=>n+' '+(i===1&&n===1?'Berry':materials[i]);

// The directory pins a door. Interacting at a counter opens its services in
// the existing map dialog, with the same keyboard and controller navigation.
export function townMenu(s,root,shop,{save,close,visit,craft,map,darts,garage,playGame,stream}){
  function element(parent,tag,text){
    const el=document.createElement(tag);
    el.textContent=text;parent.append(el);return el;
  }
  function page(p,message='',focus=''){
    root.replaceChildren();
    const header=element(root,'div',''),list=element(root,'div','');
    header.className='counterHeader';
    const heading=element(header,'h3',p?.name??'');
    if(!p){
      element(heading,'span','The 400 Block & Lake ');heading.append('Wausau');
      const fishing=element(header,'button','Ice fishing');
      const boards=element(header,'button','Darts');
      const camp=element(header,'button','Deer camp');
      camp.id='townCamp';camp.setAttribute('aria-label',deerCamp.name);camp.onclick=()=>page(deerCamp);
      boards.id='townDarts';boards.onclick=()=>page(dartsGuide);
      fishing.id='townFishing';fishing.onclick=()=>page(fishingGuide);
    }
    const back=element(header,'button',p?'All stops':'Map');
    back.onclick=p?()=>page(null):map;
    function card(title,tip,click,disabled=false,active=false){
      const b=element(list,'button',title);
      element(b,'small',tip);
      b.disabled=disabled;b.onclick=click;
      if(active)b.setAttribute('aria-pressed','true');
      return b;
    }
    const status=element(root,'p','');
    status.setAttribute('role','status');
    function refresh(title,result){save();page(p,result,title);}
    function play(){save();close();}
    function lastCall(){
      const done=completedCall(s),active=calling(s),started=s.lastCall.step>0;
      const title=(done?'✓ ':active?'Pause ':started?'Resume ':'')+'Last Call at the Supper Club';
      card(title,s.stage!==3?'Reunite the pack first':started?callHint(s):'Follow the power line and guide two travelers home',
        ()=>{if(trackCall(s))play();},done||s.stage!==3||!!s.room||!!s.boss,active);
    }
    function localGames(v){
      if(!v)return;
      for(const id of v.games){
        const stats=s.gameStats[id],why=gameLock(s,v);
        card(games[id].title,why||(stats?'Wins '+stats.wins+' / '+stats.games+' · Best '+stats.best:'Play here'),
          ()=>playGame(v,id),!!why);
      }
    }
    function playBoard(){
      const venue=dartVenue(s);
      const button=card('Play darts',venue?'301 · Take on '+venue.rival:'Finish the escort to play',darts,venue?.stop!==p);
      const board=document.createElement('canvas');
      board.setAttribute('aria-hidden','true');board.className='dartPreview';
      board.width=board.height=120;board.getContext('2d').drawImage(dartboard(),0,0,120,120);
      button.prepend(board);
    }
    if(!p){
      card('Games','Pool, bowling, cards & more · G',()=>page(gameGuide)).id='townGames';
      card(estates.name,'Own and furnish a home',()=>page(estates)).id='townCabins';
      card(calendar.name,'Market, motorsports & sleds',()=>page(calendar)).id='townCounty';
      const touring=s.waypoint?.tour!=null;
      card(touring?'Stop downtown tour':'Downtown tour',touring?'End guidance here':'Travel to Stewart Avenue · Walk or drive to the Grand',()=>{
        if(touring){selectField(s,null);play();}
        else visit(stewart);
      },!touring&&(!canTravel(s)||!!s.boss),touring);
      for(const stop of stops){
        const active=stop===s.waypoint;
        card((active?'◆ ':'')+stop.name,Math.round(distance(s,stop))+' m · '+(closed(s,stop)||stop.tip),()=>{
          selectField(s,null);s.waypoint=active?null:stop;play();
        },!!s.room||!!s.boss,active);
      }
      card('Travel to Pine Junction','Main Street · Airfield · Rail yard',()=>visit(junction),!canTravel(s)||!!s.boss);
      card('WIS 29 routes',s.medallion===2?'✓ 45×90 Club':'Marathon City or Hatley',()=>page(directory));
      lastCall();
      message=s.relay.city?'The rink is open. Select a stop and use Vision to reach the door.':
        'Select a stop to pin it. The generator powers the rink and warming house.';
    }else if(countyPage(p)){
      message=countyMenu(s,p,{card,back,page,play,refresh,visit,playGame,stream,garage},message);
    }else if(p===gameGuide){
      for(const [id,game] of Object.entries(games)){
        const sites=venues.filter(v=>v.games.includes(id));
        const tip=id==='ski'||id==='stars'?'Arcade cabinets':sites[0].name;
        const b=card(game.title,tip,()=>page({name:game.title,sites,id}));
        b.dataset.game=id;
      }
      message=gameLock(s)||'Choose a game to see locations and records.';
    }else if(p.sites){
      back.textContent='All games';back.onclick=()=>page(gameGuide,'',p.name);
      const stats=s.gameStats[p.id];
      for(const v of p.sites){
        const why=gameLock(s,v),here=v===venueAt(s);
        card(v.name,why||(here?'Play here':'Travel & play'),()=>playGame(v,p.id),!!why);
      }
      message=stats?'Wins '+stats.wins+' / '+stats.games+' · Best '+stats.best:
        'Free to play. Win for 8 XP. Traveling replaces your current route.';
    }else if(p.store==='games'){
      localGames(p);
      card('All games','Find another venue',()=>page(gameGuide));
      message='Choose a game to play here.';
    }else if(p===deerCamp){
      const story=currentScene(s),active=s.waypoint===p;
      heading.textContent+=' · '+s.deerCamp.done.size+' / '+campStories.length;
      card('Travel to camp','WIS 29 · North of the Mountain-Bay Trail',()=>visit(p),!canTravel(s)||!!s.boss);
      card(active?'Unpin camp':'Pin camp',Math.round(distance(s,p))+' m · '+(story?.name??'Visit the hunters'),()=>{
        selectField(s,null);s.waypoint=active?null:p;play();
      },!!s.room||!!s.boss||s.stage===2,active);
      message=s.stage===2?'Bring the white wolf home first.':s.sled?'Park and get out to travel or talk.':
        story?'Follow the gold marker. Interact twice to finish a story.':'All ten stories complete. Drop by for more camp talk.';
      const log=element(root,'dl','');
      log.className='catchLog';
      for(const o of campStories){
        const entry=element(log,'div','');
        element(entry,'dt',o.name);
        element(entry,'dd',s.deerCamp.done.has(o.id)?'✓':o===story?'Next':'—');
      }
    }else if(p===dartsGuide){
      for(const venue of dartShacks){
        const locked=venue.town&&!s.trips.visited.includes(venue.town);
        card('Travel to '+venue.name,locked?'Discover Eagle River first':'Shack board · '+venue.rival,
          ()=>visit(venue),locked||!canTravel(s)||!!s.boss);
      }
      for(const {stop,name,rival} of dartBars){
        const active=s.waypoint===stop;
        card((active?'Unpin ':'Pin ')+name,closed(s,stop)||'Tavern board · '+rival,()=>{
          selectField(s,null);s.waypoint=active?null:stop;play();
        },!!s.room||!!s.boss||s.stage===2,active);
      }
      const {wins,games,best}=s.dartStats;
      message=s.stage===2?'Lead the wolf home first.':s.sled?'Hop off to play.':
        'Walk up to the board or enter the tavern and select Play darts.';
      if(games)message+='  Wins · '+wins+' / '+games+(best?' · Best finish in '+best+' darts':'');
    }else if(p===fishingGuide){
      for(const spot of fishingSpots){
        const locked=spot.town&&!s.trips.visited.includes(spot.town),active=s.waypoint===spot;
        card('Travel to '+spot.lake,locked?'Discover Eagle River first':'Select “Ice fish” at the red flag',
          ()=>visit(spot),locked||!canTravel(s)||!!s.boss);
        card((active?'Unpin ':'Pin ')+spot.lake,Math.round(distance(s,spot))+' m · Fishing hole',()=>{
          selectField(s,null);s.waypoint=active?null:spot;play();
        },!!s.boss||!!s.room||s.stage===2,active);
      }
      message=s.stage===2?'Bring the white wolf home first.':s.sled?'Park and hop off to fish.':
        'Catch log · '+Object.keys(s.catches).length+' / '+Object.keys(fishSpecies).length+' species';
      const log=element(root,'dl','');
      log.className='catchLog';
      for(const [id,fish] of Object.entries(fishSpecies)){
        const entry=s.catches[id],row=element(log,'div','');
        element(row,'dt',fish.name);
        element(row,'dd',entry?entry.count+' · Best '+entry.best+'″':'—');
      }
    }else if(p===directory){
      for(const [id,title,tip] of [
        ['west','West · Marathon City',s.medallion===2?'✓ 45×90 Club':'County roads to the 45×90 marker'],
        ['east','East · Weston & Hatley','Southeast of Wausau · Mountain-Bay Trail'],
        ['return','Return to Wausau','Follow WIS 29 to the US 51 sign']
      ]){
        const active=s.waypoint?.branch&&(s.waypoint.back?'return':s.waypoint.branch)===id;
        card((active?'Stop · ':'')+title,tip,()=>{
          if(active)selectField(s,null);
          else if(!chooseRoad(s,id))return;
          play();
        },!!s.room||!!s.boss||s.stage===2,!!active);
      }
      card('Travel to Weston','Schofield Ave → Von Kanel St → Annabelle Ct',()=>visit(westonArrival),!canTravel(s)||!!s.boss);
      message=s.stage===2?'Lead the white wolf home first.':s.medallion===2?'45×90 medallion fitted to Timber’s harness.':
        'Follow the compass through each turn. Use Vision to see the trail.';
    }else if(p===clinic){
      const profile=element(list,'div','');
      profile.className='counselor';
      const portrait=element(profile,'img','');
      portrait.src='assets/amanda.svg';portrait.alt='Amanda, with dark hair and a green coat';
      const intro=element(profile,'div','');
      element(intro,'strong',amanda.name+', LCSW');
      element(intro,'small','Mental health therapist · Owner and operator');
      intro.append(status);
      message=message||'“Welcome in, Timber. There’s a spot by the window if you want to watch the snow.”';
      card('Talk to Amanda','Stay for a chat',()=>{
        refresh('Talk to Amanda','“'+counterTalk(s,amanda)+'”');
      });
      card('Take a seat','Restore warmth and stamina',()=>{
        recover(s);
        refresh('Take a seat','You settle into the window seat. Warmth and stamina restored.');
      });
      card('Back outside','Scott Street',play);
    }else if(p.store==='motors'){
      for(const [i,[name,tip]] of gear.entries()){
        const installed=equipped(s,i);
        card(name,(installed?'Installed':'2 gears')+' · '+tip,()=>{
          if(upgrade(s,i))refresh(name,name+' installed.');
        },installed||s.pack.gears<2);
      }
      card('Vehicle garage','Paint, parts and cargo · $'+s.works.cash,garage);
      message=(message||'Earn gears on patrols.')+' '+s.pack.gears+(s.pack.gears===1?' gear':' gears')+' in your pack.';
    }else if(p.store==='trade'){
      const stock=s.outfit.stock;
      for(const i of materials.keys())for(const j of materials.keys())if(i!==j){
        const title=amount(2,i)+' → '+amount(1,j);
        card(title,'Trade resources',()=>{if(trade(s,i,j))refresh(title,'Received '+amount(1,j)+'.');},stock[i]<2||stock[j]>=30);
      }
      card('Craft at the bench','Build equipment or prepare supplies',craft);
      message=(message?message+'  ':'')+stock.map(amount).join(' · ');
    }else if(p.store==='badger'){
      card('Pack a ration','1 berry · '+s.pack.rations+' / 9 rations',()=>{
        if(provisions(s))refresh('Pack a ration','Ration packed.');
      },s.outfit.stock[1]<1||s.pack.rations>=9);
      for(const town of [...towns,den]){
        const known=town===den||s.trips.visited.includes(town.id);
        card(town.name,known?'Travel free':'Visit first',()=>visit(town),!known||!canTravel(s));
      }
      const berries=s.outfit.stock[1];
      message=(message||(s.stage===2?'Lead the wolf home to resume fast travel.':'Travel to the den or a town you’ve visited.'))+
        ' '+berries+(berries===1?' berry':' berries')+' in your pack.';
    }else if(p.store==='musky'){
      playBoard();
      localGames(venueAt(s));
      card('Back outside','Return to the lake',play);
      message='Warmth and stamina restored.';
    }else{
      playBoard();
      localGames(venueAt(s));
      // Wausau's local history is sourced in docs/wisconsin-plan.md.
      for(const [id,title,story] of [
        ['river','River lights','By 1840 a sawmill at Big Bull Falls was turning pine into lumber.'],
        ['north','US 51 north','Wausau welcomed the railroad in 1874. Today our trail follows the highway north.']
      ]){
        const done=earned(s,id);
        card((done?'✓ ':'')+title,story,()=>{selectField(s,id);play();},done);
      }
      lastCall();
      message='Play a round or pick a story to track its side trip.';
    }
    list.className=!p?'directory':countyPage(p)?'county':p===gameGuide?'gamesList':p.store==='stories'?'tales':p===fishingGuide||p===dartsGuide||p===deerCamp?'holes':'';
    status.textContent=message;
    const options=[...list.querySelectorAll('button:enabled')];
    (options.find(b=>b.textContent.startsWith(focus))??options[0]??back).focus({preventScroll:true});
  }
  page(shop);
}
