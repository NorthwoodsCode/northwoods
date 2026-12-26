import {aimPoint} from '../site/lib/darts.js';
import {dartBars} from '../site/lib/dart-venues.js';
import {city} from '../site/lib/region.js';
import {worksites} from '../site/lib/steam.js';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {junction,marker} from '../site/lib/roads.js';
import {street} from '../site/lib/district.js';
import {clinic} from '../site/lib/town-sites.js';
import {voices,comebacks} from '../site/lib/local-lines.js';
import {stories} from '../site/lib/local-stories.js';
import {campStories} from '../site/lib/deer-camp.js';
import {timberLines} from '../site/lib/timber-lines.js';
import {ghostLines} from '../site/lib/ghost-lines.js';
import {detourGoal,detourStep} from '../site/lib/detours.js';
import {startExplore,progress,advanceExplore,streamValley} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {sledTrails} from '../site/lib/sled-trails.js';
import {northwoodsServer} from '../server.js';

const services={},errors=[];
let browser,url,pagesURL;

async function visit(options={},path=url,staticOnly=false,context=null) {
  const page=context?await context.newPage():await browser.newPage(options);
  page.on('console',message=>{
    if(message.type()==='error'&&/THREE\.|WebGL: INVALID/.test(message.text()))errors.push(message.text());
  });
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url());});
  // Serve the site at the Pages project path with no live relay or root assets.
  if(staticOnly)await page.route('**/*',async route=>{
    const request=route.request().url();
    if(!request.startsWith(pagesURL)||request.startsWith(pagesURL+'pack/')){
      errors.push('Unexpected static request '+request);
      return route.fulfill({status:404});
    }
    const file=new URL(request).pathname.slice('/northwoods/'.length);
    if(!file||file==='index.html'){
      return route.fulfill({path:'site/index.html',contentType:'text/html'});
    }
    return route.continue({url:url+file});
  });
  await page.goto(path);await page.evaluate(()=>document.fonts.ready);
  return page;
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function at(page,name) {
  await page.waitForSelector('body[data-scene="'+name+'"] #' + name+':visible');
  await page.waitForFunction(()=>!document.querySelector('#curtain').classList.contains('closed'));
}
async function go(page,name) {
  await page.click('[data-go="'+name+'"]');await at(page,name);
}
async function inspect(page) {
  await at(page,'machine');
  const pins=page.locator('.pin');
  assert.equal(await pins.count(),7);
  for(let i=0;i<7;i++){
    await pins.nth(i).click({timeout:5000});
    await page.waitForSelector('dialog[open] .demo');
    await page.locator('#panel button').first().click();
    await page.keyboard.press('Escape');
  }
}
async function fit(page) {
  const clipped=await page.evaluate(()=>[...document.querySelectorAll('button,header a,h1,h2')].filter(el=>{
    const r=el.getBoundingClientRect();
    return r.width && (r.left<-.1 || r.right>innerWidth+.1 || r.top<-.1 || r.bottom>innerHeight+.1);
  }).map(el=>el.innerText));
  assert.deepEqual(clipped,[]);
}

async function controller(alt){
  await alt.evaluate(()=>{
    window.pad={mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.pad]});
  });
  const tapPad=async index=>alt.evaluate(async i=>{
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    window.pad.buttons[i].pressed=true;await frame();await frame();
    window.pad.buttons[i].pressed=false;await frame();await frame();
  },index);
  return tapPad;
}

async function townControls(page,key){
  const card=name=>page.locator('#district').getByRole('button',{name});
  const phones=async()=>{
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});
      await fit(page);
    }
  };
  await page.tap('#openMap');await page.tap('#townStops');
  await phones();
  assert.ok(await card(/Last Call/).isDisabled());
  await card(/Downtown tour/).tap();
  await page.waitForSelector('#roamGoal:has-text("Downtown · Stewart Avenue")');
  await page.tap('#openMap');await page.tap('#townStops');
  await card(/Stop downtown tour/).tap();
  await page.waitForSelector('#roamGoal:visible');
  await page.tap('#openMap');await page.tap('#townStops');
  await card(/Timberline Motors/).tap();
  await page.waitForSelector('#roamGoal:has-text("Visit Timberline Motors")');
  await page.tap('#roamPause');
  for(const {x,z,name,store} of street){
    // Start at each door with a restored generator and a stocked pack.
    const data=progress(startExplore());
    Object.assign(data,{x,z,stage:3,trail:[{x,z,lift:0}],companion:{x:x+1,z:z+1,heading:0}});
    data.targets[0]=data.targets[1]=data.relay.city=data.relay.unjammed=true;
    data.field.gears=2;data.outfit.stock=[2,2,0];
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[key,data]);
    await page.reload();await page.waitForSelector('#roamInteract:visible');
    await page.tap('#roamInteract');
    await page.waitForSelector('#district h3:visible');
    assert.equal(await page.textContent('#district h3'),name);
    await phones();
    if(store==='stories'){
      await card(/River lights/).tap();
      await page.waitForSelector('#roamGoal:has-text("Laser")');
    }else if(store==='motors'){
      await card(/Harness/).tap();
      assert.ok(await card(/Harness.*Installed/).isDisabled());
      await page.tap('#closeMap');
    }else if(store==='badger'){
      await card(/Pack a ration/).tap();
      assert.match(await page.textContent('#district p'),/Ration packed/);
      await card(/Pack den/).tap();
      await page.waitForSelector('#roamRegion:has-text("Pack den")');
    }else{
      await card(/2 Cedar → 1 Copper/).tap();
      assert.match(await page.textContent('#district p'),/Received 1 Copper/);
      await card(/Craft at the bench/).tap();
      await page.waitForSelector('#guide:has-text("Trail mix")');
      await page.tap('#closeMap');
    }
    await page.tap('#roamPause');
  }
  await page.tap('#roamResume');await page.tap('#openMap');await page.tap('#townStops');
  await card(/Last Call/).tap();
  await page.waitForSelector('#roamGoal:has-text("Visit the Rusty Musky")');
  await page.reload();await page.waitForSelector('#roamGoal:has-text("Visit the Rusty Musky")');
  await page.tap('#roamPause');
  const startAt=async({x,z})=>{
    const data=progress(startExplore());
    Object.assign(data,{x,z,stage:3,trail:[{x,z,lift:0}],companion:{x:x+2,z:z+1,heading:0}});
    data.journal.stamps=4;data.field.kit=1;
    delete data.highway;
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[key,data]);
    await page.reload();await page.waitForSelector('#roamInteract:visible');
  };
  await startAt(junction);
  await page.keyboard.press('e');await card(/West · Marathon/).waitFor();
  await phones();
  const tapPad=await controller(page);
  await tapPad(1);await page.waitForSelector('#roamHud:visible');
  await tapPad(1);await card(/West · Marathon/).waitFor();
  await tapPad(13);await tapPad(0);
  await page.waitForSelector('#roamGoal:has-text("East · Southbound turn")');
  await page.tap('#openMap');await page.tap('#townStops');
  await card(/WIS 29 routes/).tap();
  await card(/Stop · East/).tap();
  await page.keyboard.press('e');await card(/West · Marathon/).tap();
  await page.waitForSelector('#roamGoal:has-text("West · River bridge")');
  await page.tap('#roamPause');
  await startAt(marker);
  await page.tap('#roamInteract');await page.waitForSelector('#roamInteract:has-text("Fit medallion")');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Fit medallion")');
  await page.keyboard.press('e');await page.waitForSelector('#roamInteract:has-text("WIS 29 routes")');
  await page.tap('#roamInteract');
  assert.match(await page.textContent('#district p'),/medallion fitted/);
  await card(/Return to Wausau/).tap();
  await page.waitForSelector('#roamGoal:has-text("Return · Meridian Road")');
  await page.reload();await page.waitForSelector('#roamGoal:has-text("Return · Meridian Road")');
  await page.tap('#roamPause');
  await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamGoal:has-text("lost wolf")');
  await page.tap('#roamPause');await page.tap('#roamRestore');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamGoal:has-text("Return · Meridian Road")');
  await page.tap('#roamPause');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.deepEqual([saved.highway.medallion,saved.journal.stamps,saved.field.kit],[2,4,1]);
  await page.evaluate(k=>localStorage.removeItem(k),key);
  await page.reload();await page.waitForSelector('#roamHud:visible');
}

async function rideControls(page){
  await page.waitForSelector('#roamInteract:has-text("Ride snowmobile")');
  await page.tap('#openMap');
  await page.tap('#findSled');
  await page.waitForSelector('#roamGoal:has-text("Find the parked snowmobile")');
  await page.tap('#roamInteract');
  await page.waitForSelector('#sledBoost:enabled');
  assert.equal(await page.isVisible('#roamFire'),false);
  const pad=await controller(page);
  await pad(3);
  await page.waitForSelector('#sledView:has-text("Third person")');
  await page.tap('#sledBoost');
  await page.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>45);
  await page.keyboard.press('c');
  await page.waitForSelector('#sledView:has-text("First person")');
  await page.tap('#sledBrake');
  await page.waitForFunction(()=>document.querySelector('#sledSpeed').textContent==='0');
  assert.match(await page.textContent('#sledCharge'),/Refill/);
  await page.tap('#sledRecover');
  await page.waitForSelector('#roamToast:has-text("recovered")');
  await pad(1);
  await page.waitForSelector('#roamInteract:has-text("Ride snowmobile")');
  assert.equal(await page.isVisible('#roamJump'),true);
  assert.ok(page.url().endsWith('#explore'));
  await page.reload();
  await page.waitForSelector('#roamInteract:has-text("Ride snowmobile")');
  await page.keyboard.press('e');
  await page.waitForSelector('#sledHud:visible');
  await page.tap('#roamInteract');
  await page.waitForSelector('#sledHud',{state:'hidden'});
  await page.tap('#roamPause');
  await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamHud:visible');
}
async function drivingControls(page){
  await controller(page);
  await page.keyboard.down('q');
  await page.waitForSelector('#weaponWheel:visible');
  await page.keyboard.press('1');await page.keyboard.up('q');
  await page.waitForSelector('#roamWeapon span:has-text("Laser")');
  await page.keyboard.down('q');await page.waitForSelector('#weaponWheel:visible');
  await page.keyboard.press('2');await page.keyboard.press('Escape');await page.keyboard.up('q');
  assert.equal(await page.innerText('#roamWeapon span'),'Laser');
  const r=await page.locator('#roamWeapon').boundingBox();
  await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
  await page.waitForSelector('#weaponWheel:visible');await page.mouse.up();
  await page.tap('#weaponWheel [aria-label="Tracers"]');
  await page.waitForSelector('#roamWeapon span:has-text("Tracers")');
  await page.evaluate(()=>{window.pad.buttons[5].pressed=true;});
  await page.waitForSelector('#weaponWheel:visible');
  await page.evaluate(()=>{window.pad.axes[2]=-1;window.pad.axes[3]=.6;});
  await page.waitForSelector('#weaponWheel [aria-label="Fireball"][aria-pressed=true]');
  await page.evaluate(()=>{window.pad.buttons[5].pressed=false;window.pad.axes.fill(0);});
  await page.waitForSelector('#roamWeapon span:has-text("Fireball")');
  await page.tap('#openMap');await page.tap('#atlas',{position:{x:36,y:65}});
  await page.waitForSelector('#roamGoal:has-text("GPS pin")');
  await page.reload();await page.waitForSelector('#roamGoal:has-text("GPS pin")');
  assert.match(await page.textContent('#roamBearing'),/\d+ m/);
  await page.tap('#openMap');await page.tap('#findAtv');
  await page.waitForSelector('#roamGoal:has-text("parked ATV")');
  await page.keyboard.down('c');await page.keyboard.down('d');
  await page.waitForSelector('#roamInteract:has-text("Ride ATV")');
  await page.keyboard.up('d');await page.keyboard.up('c');
  await page.tap('#roamInteract');await page.waitForSelector('#vehicleName:has-text("ATV")');
  await page.tap('#openMap');await page.tap('#findPickup');
  await page.waitForSelector('#roamGoal:has-text("parked pickup")');
  await page.tap('#sledSwap');await page.waitForSelector('#vehicleName:has-text("Pickup")');
  await page.waitForSelector('#sledBoost:enabled');
  await page.tap('#sledCinema');await page.waitForSelector('#sledCinema[aria-pressed=true]');
  await page.tap('#sledView');await page.waitForSelector('#sledCinema[aria-pressed=false]');
  await page.keyboard.down('r');await page.waitForSelector('#sledRear[aria-pressed=true]');
  await page.keyboard.up('r');await page.waitForSelector('#sledRear[aria-pressed=false]');
  await page.reload();await page.waitForSelector('#vehicleName:has-text("Pickup")');
  const pad=await controller(page);await pad(5);
  await page.waitForSelector('#vehicleName:has-text("ATV")');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>9);
  await page.keyboard.down('x');await page.waitForSelector('#sledDrift[aria-pressed=true]');
  await page.keyboard.up('x');await page.keyboard.up('w');
  await page.tap('#sledBrake');await page.tap('#roamInteract');
  await page.waitForSelector('#sledHud',{state:'hidden'});
  await page.tap('#roamPause');await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamHud:visible');
  console.log('Weapon wheel, GPS, pickup, ATV, rear view, drift and vehicle switching passed');
}
async function roadsideControls(page){
  const s=startExplore(),key='northwoods.valley.v1';
  advanceExplore(s,{},29);
  const c=s.calls.find(c=>c.active);
  assert.equal(c.issue,'stall');
  await page.tap('#roamPause');
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),
    [key,{...progress(s),x:c.x+2.8,z:c.z}]);
  await page.reload();
  await page.waitForSelector('#roamInteract:has-text("Jump-start")');
  await page.tap('#openMap');
  await page.tap('#destinations .roadside');
  await page.waitForSelector('#roamGoal:has-text("Jump-start")');
  await page.reload();
  await page.waitForSelector('#roamGoal:has-text("Jump-start")');
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("Engine restarted")');
  await page.tap('#openMap');
  assert.equal(await page.locator('#destinations .roadside').count(),0);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).outfit.xp,key),6);
  await page.tap('#closeMap');
  await page.tap('#roamPause');
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),
    [key,{...progress(startExplore()),x:-20.4,z:-78.4}]);
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Talk")');
  await page.tap('#roamInteract');await page.waitForSelector('#roamToast:has-text("rider")');
  await page.tap('#roamPause');
  const truck=startExplore().sleds.find(p=>p.type==='pickup');
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),
    [key,{...progress(startExplore()),x:truck.x,z:truck.z,sleds:[{...truck,riding:true}]}]);
  await page.reload();await page.waitForSelector('#vehicleName:has-text("Pickup")');
  await page.keyboard.down('w');
  await page.waitForSelector('#roamToast:has-text("Crate smashed")');
  await page.keyboard.up('w');await page.tap('#roamPause');
  assert.ok(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).roadside.broken.length>=2,key));
  await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamHud:visible');
  console.log('Roadside map, tracking, reload, touch interaction, XP, residents and ramming passed');
}
async function fleetControls(page){
  await page.tap('#openMap');await page.tap('#northToggle');
  await page.setViewportSize({width:320,height:568});
  await fit(page);
  await page.tap('#allVehicles');await fit(page);
  await page.setViewportSize({width:568,height:320});await fit(page);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('#fleetList button').count(),9);
  for(const name of ['SUV','Sedan','Semi-truck','Side-by-side','Airboat','Snowplow'])
    assert.equal(await page.isVisible('#fleetList b:has-text("'+name+'")'),true);
  await page.tap('#fleetBack');await page.waitForSelector('#northRoutes:visible');
  await page.tap('#allVehicles');await page.tap('#track-utv');
  await page.waitForSelector('#roamGoal:has-text("parked side-by-side")');
  await page.reload();await page.waitForSelector('#roamGoal:has-text("parked side-by-side")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledSwap:has-text("Side-by-side")');
  await page.tap('#sledSwap');await page.waitForSelector('#vehicleName:has-text("Side-by-side")');
  await page.tap('#openMap');await page.tap('#allVehicles');
  await page.waitForSelector('#track-utv:has-text("Conover trail")');
  await page.tap('#track-boat');await page.waitForSelector('#roamGoal:has-text("parked airboat")');
  await page.tap('#roamPause');
  const s=startExplore(),boat=s.sleds.find(p=>p.home==='Wisconsin River');
  Object.assign(s,{x:boat.x+1.9,z:boat.z,waypoint:boat});
  await page.evaluate(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),progress(s));
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Pilot airboat")');
  await page.tap('#roamInteract');await page.waitForSelector('#vehicleName:has-text("Airboat")');
  await page.waitForSelector('#sledGround:has-text("River water")');
  await page.tap('#sledView');await page.waitForSelector('#sledView:has-text("Third person")');
  await page.reload();await page.waitForSelector('#vehicleName:has-text("Airboat")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledHud',{state:'hidden'});
  await page.tap('#roamPause');
  const depot=startExplore(),truck=depot.sleds.find(p=>p.type==='plow');
  Object.assign(depot,{x:truck.x-1.9,z:truck.z});
  await page.evaluate(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),progress(depot));
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Drive snowplow")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetTown');
  await page.waitForSelector('#fleetDesk:has-text("Rose Novak")');
  const pad=await controller(page);
  await pad(15);
  assert.ok(await page.locator('#fleetDesk').evaluate(el=>el.scrollTop>0));
  await page.tap('#fleetJobs');await page.tap('#snow-job-0');
  await page.waitForSelector('#roamGoal:has-text("Pick up a snowplow")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledBlade:has-text("Lower blade")');
  await pad(0);
  await page.waitForSelector('#sledBlade:has-text("Raise blade")');
  await page.keyboard.press('x');await page.waitForSelector('#sledBlade:has-text("Lower blade")');
  await page.tap('#sledBlade');await page.keyboard.down('w');
  await page.waitForSelector('#roamToast:has-text("cleared")');
  await page.keyboard.up('w');await page.waitForSelector('#vehicleName:has-text("$35")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetJobs');
  assert.ok(await page.isDisabled('#snow-job-0'));
  await page.tap('#buy-mix');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  assert.equal(saved.works.cash,25);assert.equal(saved.outfit.mix,1);
  await page.tap('#closeMap');
  await page.tap('#roamPause');await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamHud:visible');
  console.log('Fleet pins, side-by-side, airboat, town board, plow controls, route pay and supplies passed');
}
async function mobilePage(webgl=false){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(webgl=>{
    if(webgl){localStorage.setItem('northwoods.quality','Low');return;}
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  },webgl);
  return page;
}
async function minimapChecks(page){
  const size=()=>page.locator('#minimap').evaluate(el=>el.clientWidth);
  const compact=await size();
  await page.tap('#miniExpand');
  assert.ok(await size()>compact*2);
  assert.ok(await page.isHidden('#regionMap'));
  await page.tap('#miniIn');
  const range=async()=>parseInt(await page.textContent('#miniAuto'),10);
  const zoomed=await range();
  await page.tap('#miniOut');
  assert.ok(await range()>zoomed);
  await page.tap('#miniOrient');
  assert.equal(await page.getAttribute('#miniOrient','aria-pressed'),'true');
  await page.keyboard.press('o');
  assert.equal(await page.getAttribute('#miniOrient','aria-pressed'),'false');
  await page.keyboard.press(']');
  assert.equal(await range(),zoomed);
  await page.tap('#miniAuto');
  assert.equal(await page.getAttribute('#miniAuto','aria-pressed'),'true');
  for(const [width,height] of [[320,568],[568,320],[844,390],[1100,690],[390,844]]){
    await page.setViewportSize({width,height});
    await fit(page);
    assert.ok(await page.evaluate(()=>{
      const map=document.querySelector('#miniDock').getBoundingClientRect();
      return [...document.querySelectorAll('.quest>div+div,#stick,.vitals,.roam-nav button,.roam-tools button')].every(el=>{
        const r=el.getBoundingClientRect();
        return !r.width||r.left>=map.right||r.right<=map.left||r.bottom<=map.top||r.top>=map.bottom;
      });
    }),'Expanded map covers controls at '+width+' × '+height);
  }
  await page.tap('#openMap');await page.waitForSelector('#regionMap:visible');
  await page.tap('#closeMap');
  await page.keyboard.press('z');
  assert.equal(await size(),compact);
  assert.ok(await page.isHidden('#miniTools'));
}
async function touchRecovery(webgl=false){
  const page=await mobilePage(webgl);
  if(webgl)page.setDefaultTimeout(90000);
  // Reproduce browsers losing the pointer release during a system gesture.
  await page.addInitScript(()=>{
    window.addEventListener('pointerdown',e=>{window.lastPointer=e.pointerId;},true);
    for(const type of ['pointerup','pointercancel','lostpointercapture','touchend','touchcancel']){
      window.addEventListener(type,e=>{
        if(window.dropReleases?.includes(type))e.stopImmediatePropagation();
      },true);
    }
  });
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  await minimapChecks(page);
  await page.tap('#openMap');await page.tap('#northToggle');
  await page.getByRole('button',{name:/Rhinelander/}).tap();
  await page.waitForSelector('#roamGoal:has-text("claw marks")');
  await page.tap('#openMap');await page.tap('#leaveTrip');
  await page.tap('#openMap');await page.tap('#closeMap');
  const session=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const point=async (selector,id)=>{
    const r=await page.locator(selector).boundingBox();
    return {x:r.x+r.width/2,y:r.y+r.height/2,id};
  };
  const center=await point('#stick',1),left={...center,x:center.x-40},right={...center,x:center.x+40};
  const fire=await point('#roamFire',2);
  const offset=()=>page.locator('#stick i').evaluate(el=>new DOMMatrix(el.style.transform).e);
  const drop=(...types)=>page.evaluate(types=>{window.dropReleases=types;},types);
  const cancel=id=>page.evaluate(id=>document.dispatchEvent(new PointerEvent('pointercancel',
    {pointerId:id,pointerType:'touch',bubbles:true})),id);

  // A release outside the control affects only that finger.
  await touch('touchStart',left);
  const first=await page.evaluate(()=>window.lastPointer);
  await touch('touchStart',left,fire);
  await cancel(first);
  assert.equal(await offset(),0);
  // A single fireball only raises the meter to 0.56.
  await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#roamHeat')).transform).a>.6);
  await touch('touchEnd');

  // The touch stream can outlive pointer capture. A final lift must still stop both controls.
  await drop('pointerup','lostpointercapture');
  await touch('touchStart',right,fire);
  assert.ok(await offset()>0);
  await touch('touchEnd');
  assert.equal(await offset(),0);
  await page.waitForFunction(()=>document.querySelector('#gait').textContent==='Idle'&&
    new DOMMatrix(getComputedStyle(document.querySelector('#roamHeat')).transform).a===0);

  // Lose every end event. Capture loss alone is enough to stop movement.
  await drop('pointerup','lostpointercapture','touchend');
  await touch('touchStart',left);
  assert.ok(await offset()<0);
  await touch('touchEnd');
  await page.waitForFunction(()=>!document.querySelector('#stick i').style.transform);

  // Without capture or end events, a new thumb can still reclaim the stick.
  await page.locator('#stick').evaluate(el=>{
    el.setPointerCapture=()=>{throw new DOMException('Pointer inactive','NotFoundError');};
  });
  await touch('touchStart',left);
  const stale=await page.evaluate(()=>window.lastPointer);
  await touch('touchEnd');
  await drop();
  assert.ok(await offset()<0);
  await page.locator('#stick').evaluate(el=>{delete el.setPointerCapture;});
  await touch('touchStart',right);
  await cancel(stale);
  assert.ok(await offset()>0);
  await touch('touchStart',right,{...left,id:3});
  assert.ok(await offset()<0);
  await touch('touchCancel');
  assert.equal(await offset(),0);

  // Releasing a held vehicle button must leave steering alone.
  await page.tap('#roamPause');await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamInteract:has-text("Ride snowmobile")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledRear:visible');
  const rear=await point('#sledRear',2);
  await touch('touchStart',left);
  await touch('touchStart',left,rear);
  await page.waitForSelector('#sledRear[aria-pressed=true]');
  await cancel(await page.evaluate(()=>window.lastPointer));
  await page.waitForSelector('#sledRear[aria-pressed=false]');
  assert.ok(await offset()<0);
  await touch('touchEnd');
  assert.equal(await offset(),0);
  await session.detach();
  await page.close();assert.deepEqual(errors,[]);
  console.log('Map, two thumbs and recovery from missing releases passed in '+(webgl?'WebGL':'Canvas'));
}
async function clinicControls(){
  const page=await mobilePage(),key='northwoods.valley.v1';
  const desk=page.locator('#district'),card=name=>desk.getByRole('button',{name});
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#townStops');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});await fit(page);
    if(process.argv.includes('--clinic'))await page.screenshot({path:'test-results/clinic/stops'+width+'.jpg',quality:93});
  }
  await card(/Grounding Stone Counseling/).tap();
  await page.waitForSelector('#roamGoal:has-text("Grounding Stone")');
  await page.tap('#roamPause');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(saved.waypoint,clinic.name);
  Object.assign(saved,{x:clinic.x,z:clinic.z,yaw:0,heading:0,minutes:720});
  await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,saved]);
  await page.reload();
  await page.waitForSelector('#roamInteract:has-text("Visit Grounding Stone")');
  await page.tap('#roamInteract');
  await desk.locator('.counselor img').evaluate(img=>img.decode());
  assert.match(await desk.textContent(),/Amanda, LCSW.*Mental health therapist.*Owner and operator/);
  await card(/Talk to Amanda/).tap();
  assert.ok((await desk.textContent()).includes(voices.Amanda[0]));
  for(const [width,height] of [[320,568],[568,320],[1024,768],[390,844]]){
    await page.setViewportSize({width,height});await fit(page);
    if(process.argv.includes('--clinic'))await page.screenshot({path:'test-results/clinic/clinic'+width+'.jpg',quality:93});
  }
  await card(/Take a seat/).tap();
  assert.match(await desk.textContent(),/Warmth and stamina restored/);
  await card(/Back outside/).tap();
  await page.waitForSelector('#roamHud:visible');
  await page.keyboard.press('e');
  await card(/Talk to Amanda/).tap();
  assert.ok((await desk.textContent()).includes(voices.Amanda[1]));
  await page.close();assert.deepEqual(errors,[]);
  console.log('Clinic pin, entrance, Amanda, phone layouts, rest and return visit passed');
}
async function driftControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore();
  if(webgl)page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  const p=s.sleds.find(v=>v.type==='pickup');
  Object.assign(p,{x:302,z:219,heading:Math.PI/2});
  mountSled(s,p);
  await page.addInitScript(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),progress(s));
  await page.goto(url+'#explore');
  await page.waitForSelector('#sledDrift:visible');
  const session=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const stick=await page.locator('#stick').boundingBox(),button=await page.locator('#sledDrift').boundingBox();
  const forward={x:stick.x+stick.width/2,y:stick.y+stick.height*.12,id:1};
  const diagonal={...forward,x:forward.x+stick.width*.32,y:forward.y+stick.height*.06};
  const drift={x:button.x+button.width/2,y:button.y+button.height/2,id:2};
  const upToSpeed=()=>page.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>=18);
  const sliding=()=>page.waitForFunction(()=>/° · [1-9]/.test(document.querySelector('#sledGround').textContent));
  await touch('touchStart',forward);await upToSpeed();
  await touch('touchStart',forward,drift);await touch('touchMove',diagonal,drift);
  await page.waitForFunction(()=>{
    const label=document.querySelector('#sledGround').textContent;
    return parseInt(label)>19&&parseInt(label.split(' · ')[1])>=5;
  });
  await page.evaluate(()=>{
    // A slow WebGL frame can span several round trips to the browser.
    const label=document.querySelector('#sledGround');
    window.slideLabels=[];
    new MutationObserver(()=>window.slideLabels.push(label.textContent)).observe(label,{childList:true});
    if(!document.querySelector('#sledDrift[aria-pressed=true]')||!document.querySelector('#sledBoost:disabled'))
      throw new Error('Expected the drift button to be held and boost to be disabled');
  });
  await fit(page);
  if(!webgl)await page.locator('#world canvas').evaluate(canvas=>{
    // A runway slab crossing the camera used to obscure the entire pickup.
    const {width:w,height:h}=canvas;
    const pixels=canvas.getContext('2d').getImageData(w*.2,h*.32,w*.6,h*.42).data;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>160&&pixels[i+1]<120&&pixels[i+2]<100)return;
    throw new Error('The red pickup disappeared during the turn');
  });
  if(process.env.NORTHWOODS_DRIFT_SHOTS)await page.screenshot({path:process.env.NORTHWOODS_DRIFT_SHOTS+'/'+(webgl?'webgl':'canvas')+'.jpg'});
  await touch('touchEnd');
  await page.waitForSelector('#sledDrift[aria-pressed=false]');
  assert.equal(await page.locator('#stick i').evaluate(el=>el.style.transform),'');
  await page.waitForFunction(()=>window.slideLabels.some(text=>/^Drift \d+ m$/.test(text))).catch(async e=>{
    console.error('Drift labels after slide',await page.evaluate(()=>window.slideLabels.slice(-20)));throw e;
  });
  await page.tap('#sledBrake');
  await page.waitForFunction(()=>document.querySelector('#sledSpeed').textContent==='0');
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  await session.detach();
  if(!webgl){
    for(const pad of [false,true]){
      await page.reload();await page.waitForSelector('#sledDrift:visible');
      if(pad){
        await controller(page);
        await page.evaluate(()=>{window.pad.buttons[7].pressed=true;});
      }else await page.keyboard.down('w');
      await upToSpeed();
      if(pad)await page.evaluate(()=>{window.pad.axes[0]=1;window.pad.buttons[0].pressed=true;});
      else{await page.keyboard.down('d');await page.keyboard.down('x');}
      await sliding();
      if(pad)await page.evaluate(()=>{window.pad.axes[0]=0;window.pad.buttons.forEach(b=>b.pressed=false);});
      else for(const k of ['x','d','w'])await page.keyboard.up(k);
      await page.waitForSelector('#sledDrift[aria-pressed=false]');
    }
  }
  await page.close();assert.deepEqual(errors,[]);
  console.log('Drift entry, slide readout and release passed',webgl?'WebGL touch':'Canvas touch, keyboard and gamepad');
}
async function junctionControls(webgl=false){
  const page=await mobilePage(webgl);
  const shot=async name=>{
    const folder=process.env.NORTHWOODS_JUNCTION_SHOTS;
    if(folder)await page.screenshot({path:folder+'/'+(webgl?'webgl-':'canvas-')+name+'.jpg',quality:92});
  };
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  const sizes=async()=>{
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
  };
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#townStops');
  await shot('menu');await sizes();
  await page.getByRole('button',{name:/Travel to Pine Junction/}).tap();
  await page.waitForSelector('#roamInteract:has-text("Enter No Vacancy")');
  await shot('street');
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamInteract:has-text("Go outside")');
  await shot('inside');
  await page.keyboard.down('w');
  await page.waitForSelector('#roamInteract:has-text("Sleep until dawn")');
  await page.keyboard.up('w');await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("6 AM")');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Sleep until dawn")');
  await page.keyboard.down('s');
  await page.waitForSelector('#roamInteract:has-text("Go outside")');
  await page.keyboard.up('s');await page.tap('#roamInteract');
  await page.tap('#openMap');await page.tap('#allVehicles');
  await page.tap('#fleetNext');await sizes();
  for(const [type,name] of [['viper','Dodge Viper'],['hummer','GMC Hummer EV']]){
    await page.tap('#track-'+type);
    await page.waitForSelector('#roamGoal:has-text("'+name+'")');
    await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetNext');
  }
  await page.waitForSelector('#track-cycle');await page.tap('#fleetNext');
  await shot('fleet');await sizes();
  await page.tap('#track-heli');await page.waitForSelector('#roamGoal:has-text("helicopter")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetTown');
  await page.tap('#rumor-saucer');await page.waitForSelector('#roamGoal:has-text("Cattle class")');
  await page.tap('#roamPause');
  const data=await saved();
  assert.equal(data.rumors.pin,'saucer');
  const move=async(x,z)=>{
    Object.assign(data,{x,z,yaw:0,heading:0});
    await page.evaluate(save=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(save)),data);
    await page.reload();await page.waitForSelector('#roamHud:visible');
  };
  await move(300,219);
  await shot('ufo');await page.tap('#roamInteract');
  await page.waitForSelector('#roamInteract:has-text("Howl for Bessie")');
  await page.waitForSelector('#roamToast:has-text("milking bell")',{state:'hidden'});
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("upholstery")');
  assert.equal((await saved()).works.cash,25);
  await page.tap('#roamPause');await move(199.9,218);
  await flyHelicopter(page,shot);
  await page.tap('#roamPause');await move(185,222);
  await page.tap('#openMap');await page.tap('#allVehicles');
  await page.tap('#fleetNext');await page.tap('#fleetNext');
  await page.tap('#track-ufo');await page.waitForSelector('#roamGoal:has-text("UFO")');
  await flyUfo(page,shot);
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Pine Junction, storefront, saved room, vehicle pages, sightings, helicopter and UFO flight passed',webgl?'WebGL':'Canvas');
}
async function flyUfo(page,shot){
  await page.waitForSelector('#roamInteract:has-text("Board UFO")');
  await shot('saucer');
  await page.tap('#roamInteract');await page.waitForSelector('#sledBoost:enabled');
  await shot('boarded');
  await page.tap('#sledBoost');await page.waitForSelector('#sledBoost:has-text("Land")');
  await page.tap('#shiftUp');await page.waitForSelector('#gearNumber:has-text("35 m")');
  await page.keyboard.press('Minus');await page.waitForSelector('#gearNumber:has-text("30 m")');
  await page.tap('#shiftDown');await page.waitForSelector('#gearNumber:has-text("25 m")');
  await page.waitForSelector('#sledGround:has-text("25 m up · Clear")');
  assert.ok(await page.isHidden('#roamInteract'));
  await shot('hover');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});await fit(page);
  }
  const tapPad=await controller(page);
  await tapPad(12);await page.waitForSelector('#gearNumber:has-text("30 m")');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>=5);
  await page.keyboard.up('w');await tapPad(6);
  await page.waitForSelector('#sledSpeed:text-is("0")');
  await tapPad(2);await page.waitForSelector('#sledBoost:has-text("Climb")');
  await tapPad(2);await page.waitForSelector('#sledBoost:has-text("Land")');
  await page.keyboard.press('Space');
  await page.waitForSelector('#sledBoost:has-text("Take off")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledHud',{state:'hidden'});
  await page.waitForSelector('#roamInteract:has-text("Board UFO")');
}
async function flightControls(){
  const page=await mobilePage(true);
  const data=Object.assign(progress(startExplore()),{x:199.9,z:218,yaw:0,heading:0});
  await page.addInitScript(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),data);
  await page.goto(url+'#explore');
  await flyHelicopter(page);
  assert.equal(await page.getAttribute('#world','data-renderer'),'webgl');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Mobile WebGL helicopter boarding, takeoff, landing and dismount passed');
}
async function flyHelicopter(page,shot=async()=>{}){
  await page.waitForSelector('#roamInteract:has-text("Pilot helicopter")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledBoost:enabled');await shot('chopper');
  await page.tap('#sledBoost');await page.waitForSelector('#sledBoost:has-text("Land")');
  await page.waitForFunction(()=>parseInt(document.querySelector('#sledGround').textContent)>=4);
  await shot('air');
  await page.tap('#sledBoost');await page.waitForSelector('#sledBoost:has-text("Take off")');
  await page.tap('#roamInteract');await page.waitForSelector('#sledHud',{state:'hidden'});
}
async function casinoControls(){
  const page=await mobilePage();
  const club=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')).club);
  const sizes=async()=>{
    for(const [width,height] of [[320,568],[568,320],[844,390],[1024,768],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
  };
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#northToggle');await sizes();
  await page.getByRole('button',{name:/Watersmeet.*Aurora Casino/}).tap();
  await page.waitForSelector('#roamGoal:has-text("Aurora Casino")');
  await page.tap('#openMap');await sizes();
  await page.getByRole('button',{name:'Travel to Watersmeet, MI'}).tap();
  await page.waitForSelector('#roamInteract:has-text("Enter casino")');
  await page.tap('#roamInteract');await page.waitForSelector('#casino:visible');
  assert.equal(await page.textContent('#clubQuote b'),'Megan B. · Green 0');
  const quote=await page.textContent('#clubQuote span');
  assert.match(quote,/bet green zero/i);
  await page.tap('#clubQuote');
  assert.notEqual(await page.textContent('#clubQuote span'),quote);
  await sizes();
  await page.tap('#clubStake');
  await page.tap('#clubBets [data-bet="Black"]');
  await page.tap('#clubPlay');
  await page.waitForSelector('#clubPlay:enabled');
  await page.waitForSelector('#clubQuote b:has-text("Megan B. · Green 0")');
  assert.match(await page.textContent('#clubCaption'),/green zero/i);
  const first=await club();
  assert.equal(first.rounds,1);assert.ok([80,120].includes(first.chips));
  await page.getByRole('button',{name:'Slots',exact:true}).tap();
  await page.tap('#clubPlay');await page.waitForSelector('#clubPlay:enabled');
  assert.equal((await club()).rounds,2);
  await page.getByRole('button',{name:'Blackjack',exact:true}).tap();
  await page.tap('#clubPlay');
  if((await club()).hand)await page.tap('#clubStand');
  const last=await club();assert.equal(last.rounds,3);
  const tapPad=await controller(page);
  await page.keyboard.press('p');await page.waitForSelector('#clubPause:visible');
  await tapPad(0);await page.waitForSelector('#clubPause',{state:'hidden'});
  await tapPad(1);await page.waitForSelector('#roamHud:visible');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Enter casino")');
  await page.keyboard.press('e');await page.waitForSelector('#casino:visible');
  assert.equal(await page.textContent('#clubBalance'),String(last.chips));
  const table=name=>page.getByRole('button',{name,exact:true}).tap();
  const play=async()=>{
    await page.tap('#clubPlay');
    await page.waitForSelector('#clubPlay:enabled');
  };
  const reloadHand=async()=>{
    const before=await club();
    await page.reload();await page.waitForSelector('#roamInteract:has-text("Enter casino")');
    await page.tap('#roamInteract');await page.waitForSelector('#casino:visible');
    assert.equal(await page.getAttribute('#casino','data-game'),before.hand.kind);
    assert.deepEqual(await club(),before);
  };
  const refill=async()=>{
    if((await club()).chips<2){await play();assert.equal((await club()).chips,100);}
  };
  const screenshot=async name=>{
    const folder=process.env.NORTHWOODS_CASINO_SHOTS;
    if(folder)await page.screenshot({path:folder+'/'+name+'.jpg',quality:93});
  };
  await table('Video Poker');await play();
  await page.tap('[data-move="Hold 2"]');await page.tap('[data-move="Hold 4"]');
  assert.equal((await club()).hand.held,10);
  await reloadHand();
  assert.equal(await page.locator('.videoCard[aria-pressed=true]').count(),2);
  await sizes();await screenshot('video-poker');
  const cards=(await club()).hand.cards;
  await play();
  assert.equal((await club()).rounds,4);
  for(const index of [1,3]){
    const face=await page.locator('.videoCard').nth(index).innerText();
    assert.ok(face.includes('A23456789TJQK'[cards[index]%13].replace('T','10')));
  }
  await refill();await table('Craps');await page.tap('[data-move="Any 7"]');
  await sizes();await screenshot('craps');
  await play();assert.equal((await club()).rounds,5);
  assert.equal(await page.locator('.cube').count(),2);
  await refill();await table('Wisconsin Pull-Tabs');await play();
  await page.tap('[data-move="Pull 2"]');await page.waitForSelector('#clubPlay:enabled');
  assert.equal((await club()).hand.opened,2);
  await reloadHand();await sizes();await screenshot('pull-tabs');
  assert.equal(await page.locator('.windows button').count(),2);
  const pad=await controller(page);
  await pad(14);assert.ok(await page.locator('#clubStand').evaluate(b=>b===document.activeElement));
  await pad(0);await page.waitForSelector('#clubPlay:enabled');
  assert.equal((await club()).rounds,6);
  await refill();await table('Texas Hold’em');await play();
  assert.equal(await page.locator('.hole .back').count(),4);
  await sizes();await screenshot('holdem');
  await page.keyboard.press('p');await page.waitForSelector('#clubTitle:has-text("Texas Hold’em")');
  await page.keyboard.press('Escape');
  await reloadHand();
  for(let i=0;i<8&&(await club()).hand;i++)await play();
  assert.equal((await club()).rounds,7);assert.equal((await club()).hand,null);
  assert.ok(await page.isEnabled('#clubGames button:first-child'));
  await page.keyboard.press('Escape');await page.waitForSelector('#roamHud:visible');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Watersmeet casino, all tables, Megan’s streak, controller, phone layouts and saved chips passed');
}
async function campControls(){
  const page=await mobilePage();
  const saveKey='northwoods.valley.v1',card=name=>page.locator('#district').getByRole('button',{name});
  const sizes=async()=>{
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
  };
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#townStops');await sizes();
  await card(/Hatley deer camp/).tap();await sizes();
  await card(/Travel to camp/).tap();
  await page.waitForSelector('#roamRegion:has-text("Hatley deer camp")');
  await page.tap('#roamPause');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
  assert.equal(saved.waypoint,'Hatley deer camp');
  const scene=campStories.find(p=>p.id==='sleep');
  saved.deerCamp.order.sort((a,b)=>Number(b===scene.id)-Number(a===scene.id));
  saved.x=scene.x;saved.z=scene.z;
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[saveKey,saved]);
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Check the snoring")');
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("Dale Kowalski")');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Wake Dale")');
  await page.keyboard.press('e');
  await page.waitForSelector('#roamToast.timber:has-text("underneath")');
  const back=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
  assert.deepEqual(back.deerCamp.done,['sleep']);
  await page.close();assert.deepEqual(errors,[]);
  console.log('Hatley camp travel, compact menus, resumed encounter, hunter and Timber captions passed');
}
async function timberControls(){
  const page=await mobilePage();
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#roamHowl');
  const caption=page.locator('#roamToast.timber');
  await caption.waitFor();
  assert.equal(await caption.locator('b').textContent(),'Timber');
  assert.ok((await caption.textContent()).includes(timberLines.howl[0]));
  const town=async()=>{
    await page.keyboard.press('m');await page.tap('#allVehicles');await page.tap('#fleetTown');
  };
  await town();
  assert.ok((await page.textContent('#fleetDesk')).includes(timberLines.howl[0]));
  await page.tap('#listen-timber');
  await page.tap('#closeMap');
  await caption.waitFor({state:'hidden'});
  await page.reload();await page.waitForSelector('#roamHud:visible');
  await town();
  assert.equal(await page.getAttribute('#listen-timber','aria-pressed'),'false');
  for(const key of ['ambient','scanner']){
    assert.equal(await page.getAttribute('#listen-'+key,'aria-pressed'),'true');
  }
  await page.close();assert.deepEqual(errors,[]);
  console.log('Timber captions, Overheard history and independent saved preferences passed');
}
async function storyControls(page){
  const s=startExplore(),scene=stories.find(o=>o.storyId==='blowers');
  Object.assign(s,{x:scene.x,z:scene.z+2.25});
  const key='northwoods.valley.v1';
  await page.tap('#roamPause');
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[key,progress(s)]);
  await page.reload();await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetTown');
  await page.tap('#listen-scanner');await page.tap('#listen-ambient');
  assert.equal(await page.getAttribute('#listen-scanner','aria-pressed'),'false');
  await page.tap('#story-blowers');
  await page.waitForSelector('#roamGoal:has-text("snowblower")');
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("driveway")');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Mark the boundary")');
  await page.tap('#roamInteract');
  await page.waitForSelector('#roamToast:has-text("county")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetTown');
  assert.equal(await page.getAttribute('#listen-ambient','aria-pressed'),'false');
  assert.equal(await page.locator('#story-blowers').count(),0);
  const data=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.deepEqual(data.stories.done,['blowers']);assert.equal(data.chatter.scanner,false);
  await page.tap('#next-board');await page.waitForSelector('#roamGoal:has-text("Read the sign")');
  await page.tap('#roamPause');await page.tap('#roamRestart');await page.tap('#replaceTrail');
  await page.waitForSelector('#roamHud:visible');
  console.log('Local story pins, choices, resumed scene, radio preferences and sign finder passed');
}
async function dartsControls(){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
  const page=await visit({},pagesURL+'#explore',true,context);
  const phase=step=>page.waitForSelector('#dartGame[data-side="0"][data-phase="'+step+'"]:visible',{timeout:14000});
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  const card=name=>page.locator('#district').getByRole('button',{name});
  async function sizes(){
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
      if(await page.isVisible('#dartTarget')){
        const b=await page.locator('#dartTarget').boundingBox();
        assert.ok(b.width>=230&&b.y>=0&&b.y+b.height<=height);
      }
    }
  }
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#openMap');await page.tap('#townStops');await sizes();
  await page.tap('#townDarts');await sizes();
  assert.ok(await card(/Travel to Eagle River/).isDisabled());
  await card(/Travel to Lake Wausau/).tap();
  await page.waitForSelector('#roamInteract:has-text("Play darts")');
  const before=await save();
  await page.tap('#roamInteract');await phase('aim');await sizes();
  await page.tap('#dartRules');await page.waitForSelector('#dartResume:visible');await sizes();
  await page.tap('#dartResume');
  const tap=await controller(page);
  const board=await page.locator('#dartTarget').boundingBox();
  await page.touchscreen.tap(board.x+board.width/2,board.y+board.height*(.5-103/452));
  await tap(3);assert.equal(await page.getAttribute('#dartSteady','aria-pressed'),'true');
  await tap(0);await page.waitForSelector('#dartYou:has-text("241")');
  await page.keyboard.press('Space');await page.waitForSelector('#dartYou:has-text("181")');
  await page.keyboard.press('Space');await phase('turn');
  await page.waitForSelector('#dartGame[data-side="1"]');
  await tap(9);await page.waitForSelector('#dartBreak:visible');
  await tap(9);await phase('aim');
  assert.equal(await page.textContent('#dartRound'),'Round 2');
  for(const [i,label] of ['T20','T17','D5'].entries()){
    const {x,y}=aimPoint(label),b=await page.locator('#dartTarget').boundingBox();
    const target=[b.x+b.width*(.5+x/452),b.y+b.height*(.5+y/452)];
    if(i===1)await page.mouse.click(...target);
    else{await page.touchscreen.tap(...target);await page.tap('#dartThrow');}
    await phase(i===2?'over':'aim');
  }
  assert.equal(await page.textContent('#dartStatus'),'You win!');
  assert.equal((await save()).outfit.xp,before.outfit.xp+8);
  await sizes();await page.tap('#dartThrow');await phase('aim');
  assert.equal(await page.textContent('#dartYou'),'301');
  await tap(1);await page.waitForSelector('#roamHud:visible');
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Play darts")');
  assert.deepEqual((await save()).dartStats,{games:1,wins:1,best:6});
  for(const {stop,name} of dartBars){
    const data=await save();data.x=stop.x;data.z=stop.z;
    await page.tap('#roamPause');
    await page.evaluate(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),data);
    await page.reload();await page.waitForSelector('#roamInteract:visible');await page.tap('#roamInteract');
    await card(/Play darts/).waitFor();await sizes();await card(/Play darts/).tap();
    await phase('aim');assert.equal(await page.textContent('#dartLocation'),name);
    await page.keyboard.press('Escape');await page.waitForSelector('#roamHud:visible');
  }
  await context.close();assert.deepEqual(errors,[]);
  console.log('Darts in Explore, six-dart finish, rematch, taverns, reload, gamepad and mobile layouts passed');
}
async function fishingControls(){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
  const page=await visit({},pagesURL+'#explore',true,context);
  const phase=name=>page.waitForSelector('#iceFishing[data-phase="'+name+'"]:visible',{timeout:12000});
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  const card=name=>page.locator('#district').getByRole('button',{name});
  async function sizes(){
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
  }
  async function guide(){
    await page.tap('#openMap');await page.tap('#townStops');await sizes();await card(/Ice fishing/).tap();
  }
  await page.waitForSelector('#roamHud:visible');
  await guide();await sizes();
  assert.ok(await card(/Travel to Eagle River/).isDisabled());
  await page.tap('#northToggle');await sizes();
  await page.tap('#northFishing');
  await card(/Travel to Lake Wausau/).tap();
  await page.waitForSelector('#roamInteract:has-text("Ice fish")');
  await page.tap('#roamInteract');await phase('ready');await sizes();
  const before=await save();
  await page.tap('#fishOption');
  assert.match(await page.textContent('#fishStatus'),/Deep water/);
  await page.tap('#fishPlay');await phase('wait');
  await page.tap('#fishPlay');
  await page.keyboard.press('p');await phase('paused');
  await page.tap('#fishPlay');await phase('wait');
  await phase('bite');
  await page.keyboard.down('Space');await phase('fight');
  // Play from the displayed meter. Hold to take up line, easing off at amber.
  let held=true;
  for(let i=0;i<50;i++){
    await page.waitForFunction(hold=>{
      const t=Number(document.getElementById('fishTension').getAttribute('aria-valuenow'));
      return document.getElementById('iceFishing').dataset.phase!=='fight'||(hold?t>=64:t<=34);
    },held);
    if(await page.getAttribute('#iceFishing','data-phase')!=='fight')break;
    if(held)await page.keyboard.up('Space');else await page.keyboard.down('Space');
    held=!held;
  }
  await page.keyboard.up('Space');
  await phase('landed');await sizes();
  const landed=await save();
  assert.equal(Object.values(landed.catches)[0].count,1);
  assert.ok(landed.outfit.xp>before.outfit.xp);
  await page.tap('#fishOption');await phase('ready');
  assert.equal((await save()).field.rations,before.field.rations+1);
  await page.tap('#fishExit');
  await page.waitForSelector('#roamInteract:visible');
  await page.reload();await page.waitForSelector('#roamInteract:visible');
  await guide();assert.match(await page.textContent('.catchLog'),/1 · Best/);
  await card(/Travel to Lake Wausau/).tap();
  await page.waitForSelector('#roamInteract:visible');
  const tap=await controller(page);
  await tap(1);await phase('ready');
  await tap(3);assert.match(await page.textContent('#fishStatus'),/Deep water/);
  await tap(0);await phase('wait');
  await tap(9);await phase('paused');
  await tap(1);await page.waitForSelector('#roamHud:visible');
  await context.close();assert.deepEqual(errors,[]);
  console.log('Ice fishing travel, catch, keep, reload, mobile layout and controller passed');
}
async function feedbackChecks(){
  const {preview}=await import('../feedback/local.js');
  const service=await preview(new URL(url).origin);
  services.feedbackURL=service.url+'/api/feedback';
  try{await feedbackFlow(service);}
  finally{
    delete services.feedbackURL;
    await service.close();
  }
}

async function feedbackFlow(service){
  const context=await browser.newContext({viewport:{width:1160,height:720},hasTouch:true,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
    Object.defineProperty(navigator,'clipboard',{value:{
      async writeText(text){if(window.denyCopy)throw Error('No clipboard');window.copied=text;}
    }});
  });
  // A static checkout with no Worker configured can only copy.
  const staticPage=await visit({},pagesURL,true,context);
  await staticPage.click('#options');await staticPage.click('#rateSettings');
  assert.ok(await staticPage.isHidden('#submitFeedback'));
  await staticPage.click('[aria-label="1 star"]');await staticPage.click('#copyFeedback');
  assert.match(await staticPage.evaluate(()=>window.copied),/1\/5 stars/);
  await staticPage.close();
  const page=await visit({},url,false,context);
  const shot=async name=>{
    const dir=process.env.NORTHWOODS_FEEDBACK_SHOTS;
    if(dir)await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
  };
  await page.click('#options');await page.click('#rateSettings');
  const submit=page.locator('#submitFeedback');
  assert.ok(await submit.isDisabled());
  assert.equal(await page.locator('#feedback a,#feedback input[type=email]').count(),0);
  await page.getByRole('radio',{name:'Bug'}).check();
  await page.getByRole('radio',{name:'3 stars'}).check();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.rating-star.lit').count(),4);
  assert.ok(await submit.isDisabled());
  await page.fill('#comments','=1+1 <b>stuck</b> "quoted", 🐺');
  await submit.click();
  await page.waitForSelector('#feedbackStatus:has-text("Feedback received")');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog',{state:'hidden'});
  await page.click('#roamNow');await page.waitForSelector('#roamHud:visible');
  // Back up through the den. Let Explore autosave after the camera turns.
  await page.keyboard.down('s');
  await page.waitForFunction(()=>{
    const save=JSON.parse(localStorage.getItem('northwoods.valley.v1'));
    return save?.z>30&&Math.cos(save.yaw)<-.98;
  });
  await page.keyboard.up('s');
  await page.tap('#roamPause');
  await page.getByRole('button',{name:'Follow camera',pressed:true}).tap();
  await page.goto(url+'?camera#explore');
  await page.waitForSelector('#roamHud:visible');
  await page.tap('#roamPause');
  await page.waitForSelector('#roamFollow[aria-pressed=false]');
  const pad=await controller(page);
  await pad(12);await pad(0);
  assert.equal(await page.getAttribute('#roamFollow','aria-pressed'),'true');
  await pad(12);await pad(0);await page.waitForSelector('#feedback');
  await pad(15);await pad(15);
  assert.equal(await page.locator('.rating-star.lit').count(),2);
  await pad(13);await pad(0);
  await page.waitForSelector('#feedbackStatus:has-text("Feedback received")');
  await pad(1);await page.waitForSelector('dialog',{state:'hidden'});
  await page.waitForSelector('#roamMenu:visible');
  await page.tap('#rateExplore');
  await page.getByRole('radio',{name:'Suggestion'}).tap();
  await page.tap('[aria-label="4 stars"]');
  await page.fill('#comments','Love the armor. Could we get more ');
  await page.keyboard.type('quests for the pack?');
  await shot('desktop');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>{
      const el=document.querySelector('dialog');
      return el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight+1;
    }));
  }
  await shot('phone');
  await context.setOffline(true);
  await submit.tap();
  await page.waitForSelector('#feedbackStatus:has-text("Retry")');
  await context.setOffline(false);
  assert.match(await page.inputValue('#comments'),/quests for the pack/);
  await page.tap('#copyFeedback');
  const body=await page.evaluate(()=>window.copied);
  assert.match(body,/Suggestion · 4\/5 stars/);
  assert.match(body,/Explore · .+ · Build .+ · Canvas · Auto · Touch/);
  assert.ok(body.endsWith('quests for the pack?'));
  await page.evaluate(()=>window.denyCopy=true);
  await page.tap('#copyFeedback');await page.waitForSelector('#manualCopy:visible');
  assert.equal(await page.inputValue('#manualCopy'),body);
  await page.tap('#cancelFeedback');
  await page.tap('#rateExplore');
  assert.match(await page.inputValue('#comments'),/quests for the pack/);
  // Lose the acknowledgement after a real insert, then retry with the same ID.
  let sent;
  await page.route(services.feedbackURL,async route=>{
    sent=route.request().postDataJSON();
    const response=await route.fetch();
    assert.equal(response.status(),201);
    await route.abort();
  },{times:1});
  await submit.tap();
  await page.waitForFunction(()=>document.querySelector('#feedbackStatus:not([hidden])')?.textContent.includes('Retry'));
  assert.ok(sent.id);
  assert.equal((await service.db.prepare('SELECT count(*) AS total FROM reports').first()).total,3);
  await submit.tap();
  await page.waitForSelector('#feedbackStatus:has-text("Feedback received")');
  assert.equal((await service.db.prepare('SELECT count(*) AS total FROM reports').first()).total,3);
  await shot('receipt');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('Love the armor')));
  await page.tap('#cancelFeedback');
  await page.waitForSelector('#roamMenu:visible');
  await page.setViewportSize({width:568,height:320});await shot('pauseExplore');
  assert.ok(await page.locator('#roamMenu').evaluate(m=>m.scrollHeight<=m.clientHeight+1));
  await page.tap('#toCrossing');await page.tap('#race');await page.keyboard.press('p');
  await page.waitForSelector('#rateRun:visible');await shot('pauseRace');
  await page.setViewportSize({width:320,height:568});await shot('smallRace');
  await page.tap('#rateRun');await page.tap('[aria-label="1 star"]');
  assert.match(await page.textContent('#gameDetails'),/Arcade run · Black spruce/);
  await page.keyboard.press('Escape');await page.waitForSelector('#runTitle:has-text("Paused")');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>localStorage.removeItem('northwoods.ratingOffered.v1'));
  await page.goto(url+'?rating#winter-lights/conover');
  const complete=async()=>{
    await page.tap('[data-light=walk]');
    await page.waitForSelector('[data-light=ride]');
  };
  await complete();await shot('mission');
  await page.tap('.rating-invite button:first-child');
  await page.tap('[aria-label="5 stars"]');
  assert.match(await page.textContent('#gameDetails'),/Winter Lights · Conover/);
  await page.tap('#cancelFeedback');await page.waitForSelector('[data-light=ride]');
  await page.reload();await complete();
  assert.equal(await page.locator('.rating-invite').count(),0);
  await context.close();assert.deepEqual(errors,[]);
  const owner=await browser.newContext({viewport:{width:1280,height:960},
    httpCredentials:{username:'owner',password:service.password,origin:service.url}});
  const review=await owner.newPage();
  review.on('pageerror',error=>errors.push(error.message));
  await review.goto(service.url+'/admin/');
  const waitInbox=async n=>review.waitForFunction(n=>document.querySelectorAll('#reports button').length===n,n);
  await waitInbox(3);
  assert.match(await review.textContent('#comment'),/quests for the pack/);
  assert.match(await review.textContent('#stats'),/3\.3 ★/);
  assert.match(await review.textContent('#details'),/Touch/);
  const dir=process.env.NORTHWOODS_FEEDBACK_SHOTS;
  if(dir)await review.screenshot({path:dir+'/review.jpg',fullPage:true});
  await review.locator('#reports button').nth(1).click();
  assert.match(await review.textContent('#details'),/Controller/);
  await review.selectOption('#category','Bug');await waitInbox(1);
  assert.match(await review.textContent('#comment'),/<b>stuck<\/b>/);
  assert.equal(await review.locator('#comment b').count(),0);
  await review.selectOption('#status','Fixed');
  await review.fill('#issue','Thumbstick');
  await review.fill('#notes','Released pointer capture');
  await review.click('#edit button');await review.waitForSelector('#notice:has-text("Saved report")');
  await review.reload();await waitInbox(3);
  await review.fill('#search','pointer capture');await waitInbox(1);
  assert.equal(await review.inputValue('#status'),'Fixed');
  assert.equal(await review.inputValue('#issue'),'Thumbstick');
  const download=review.waitForEvent('download');
  await review.click('#export');
  const csv=readFileSync(await (await download).path(),'utf8');
  assert.ok(csv.includes('"\'=1+1 <b>stuck</b> ""quoted"", 🐺"'));
  assert.ok(csv.includes('Released pointer capture'));
  assert.ok(!csv.includes('armor'));
  await review.click('#reset');await waitInbox(3);
  await review.fill('#issue','Thumbstick');
  await review.click('#edit button');
  await review.waitForSelector('#recurring button:has-text("2 reports")');
  await review.click('#recurring button');await waitInbox(2);
  await review.setViewportSize({width:320,height:568});
  assert.ok(await review.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(dir)await review.screenshot({path:dir+'/review-phone.jpg',fullPage:true});
  await review.click('#reset');
  await review.selectOption('#state','Fixed');await waitInbox(1);
  await review.click('#reset');
  // Simulate a second build and verify its average and drill-down.
  await service.db.prepare("UPDATE reports SET build='ca12abc' WHERE category='General'").run();
  await review.click('#refresh');
  const build=review.locator('#versions button').filter({hasText:'ca12abc'});
  await build.waitFor();
  assert.match(await build.textContent(),/2\.0 ★/);
  await build.click();await waitInbox(1);
  assert.equal(await review.inputValue('#build'),'ca12abc');
  assert.match(await review.textContent('#details'),/Controller/);
  await owner.close();assert.deepEqual(errors,[]);
  console.log('Feedback, controller, offline retry, lost receipt, D1, private review and CSV passed');
}

async function takeoverControls(webgl=false){
  const s=startExplore(),v=s.traffic.find(p=>p.id==='county');
  const data={...progress(s),x:v.x+4,z:v.z,yaw:-Math.PI/2,heading:-Math.PI/2};
  const page=await browser.newPage({viewport:webgl?{width:768,height:480}:{width:390,height:844},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({data,webgl})=>{
    localStorage.setItem('northwoods.quality','Low');
    if(!localStorage.getItem('northwoods.valley.v1'))localStorage.setItem('northwoods.valley.v1',JSON.stringify(data));
    if(webgl)return;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  },{data,webgl});
  page.setDefaultTimeout(90000);
  const shot=async name=>{
    const dir=process.env.NORTHWOODS_TAKEOVER_SHOTS;
    if(dir)await page.screenshot({path:dir+'/'+(webgl?'webgl':'canvas')+name+'.jpg',quality:90});
  };
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamInteract:has-text("Take wheel")');
  await shot('approach');
  if(webgl)await page.keyboard.press('e');
  else await page.tap('#roamInteract');
  await page.waitForSelector('#vehicleName:has-text("Snowplow")');
  await shot('truck');
  await page.tap('#sledBlade');
  await page.waitForSelector('#sledBlade:has-text("Raise blade")');
  await page.reload();
  await page.waitForSelector('#sledBlade:has-text("Raise blade")');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>5);
  await page.keyboard.up('w');await page.keyboard.press('Shift');
  await page.tap('#roamInteract');await page.waitForSelector('#sledHud',{state:'hidden'});
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  assert.equal(save.sleds.filter(o=>o.home===v.name&&!o.riding).length,1);
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  if(!webgl){
    await page.tap('#roamPause');
    await page.evaluate(save=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(save)),data);
    await page.reload();await page.waitForSelector('#roamInteract:has-text("Take wheel")');
    const pad=await controller(page);await pad(1);
    await page.waitForSelector('#vehicleName:has-text("Snowplow")');
    // Another interaction keeps its button when a driver is also in reach.
    await page.tap('#roamPause');
    await page.evaluate(save=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(save)),{...progress(s),x:177,z:-378});
    await page.reload();
    await page.waitForSelector('#roamInteract:has-text("Read sign")');
    await page.waitForSelector('#roamTake:has-text("SUV")');
    await shot('alternate');await page.tap('#roamTake');
    await page.waitForSelector('#vehicleName:has-text("SUV")');
  }
  await page.close();assert.deepEqual(errors,[]);
  console.log('Traffic takeover, blade, reload, drive and park passed in '+(webgl?'WebGL':'Canvas'));
}
async function stuntControls(webgl=false){
  const s=startExplore(),vehicle=s.sleds.find(p=>p.type==='pickup');
  const start={x:42,z:-99,heading:0};
  const data={...progress(s),...start,sleds:[{...start,home:vehicle.home,riding:true}]};
  const page=await browser.newPage({viewport:webgl?{width:768,height:480}:{width:390,height:844},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({data,webgl})=>{
    localStorage.setItem('northwoods.valley.v1',JSON.stringify(data));
    localStorage.setItem('northwoods.quality','Low');
    if(webgl)return;
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:context.call(this,type,...args);
    };
  },{data,webgl});
  page.setDefaultTimeout(90000);
  await page.goto(url+'#explore');
  await page.waitForSelector('#vehicleName:has-text("Pickup")');
  const shot=async id=>{
    if(process.env.NORTHWOODS_STUNT_SHOTS)await page.screenshot({path:process.env.NORTHWOODS_STUNT_SHOTS+'/'+(webgl?'webgl':'canvas')+id+'.jpg',quality:90});
  };
  await shot('start');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.querySelector('#sledGround').textContent==='In air');
  if(webgl)await page.keyboard.press('Shift');
  else await page.tap('#sledBrake');
  await shot('flip');
  await page.waitForFunction(()=>document.querySelector('#sledGround').textContent!=='In air');
  await shot('land');
  assert.match(await page.textContent('#roamToast'),/Backflip/);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  assert.deepEqual(saved.stunts.cleared,['lake']);
  await page.keyboard.press('j');
  await page.waitForSelector('#badges:has-text("Hold My Brandy")');
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Stunt jump, backflip, save and journal passed in '+(webgl?'WebGL':'Canvas'));
}
async function fieldControls(){
  const alt=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  alt.on('pageerror',err=>errors.push(err.message));
  await alt.addInitScript(()=>{
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:context.call(this,type,...args);
    };
  });
  await alt.goto(url+'#explore');
  await alt.waitForSelector('#roamHud:visible');
  await rideControls(alt);
  await drivingControls(alt);
  await roadsideControls(alt);
  await fleetControls(alt);
  await storyControls(alt);
  await alt.tap('#openMap');
  for(const toggle of ['#townView','#trailView','#northToggle','#townView','#trailView']){
    await alt.tap(toggle);
    assert.equal(await alt.getAttribute(toggle,'aria-pressed'),'true');
    assert.equal(await alt.isVisible('#atlas'),true);
  }
  await alt.tap('#closeMap');
  const saveKey='northwoods.valley.v1';
  await alt.keyboard.press('j');
  await alt.tap('#wildlifeToggle');
  await alt.getByRole('button',{name:/Paper birch grove/}).tap();
  await alt.tap('#roamPause');
  await alt.evaluate(key=>{
    const data=JSON.parse(localStorage.getItem(key));
    if(data.waypoint!=='Paper birch grove')throw new Error('Missing wildlife pin');
    data.x=99;data.z=63;
    localStorage.setItem(key,JSON.stringify(data));
  },saveKey);
  await alt.reload();
  await alt.waitForSelector('#roamGoal:has-text("Paper birch grove")');
  await alt.tap('#roamPhoto');
  await alt.tap('#photoView');
  await alt.waitForSelector('#photoSubject:has-text("Pileated woodpecker")');
  const download=alt.waitForEvent('download');
  await alt.tap('#roamSave');
  assert.match((await download).suggestedFilename(),/\.png$/);
  await alt.waitForSelector('#photoSubject:has-text("Bonus 1 / 8")');
  await alt.reload();
  await alt.waitForSelector('#roamHud:visible');
  await alt.keyboard.press('j');
  await alt.tap('#wildlifeToggle');
  assert.match(await alt.textContent('#jobs'),/✓ Pileated woodpecker/);
  await alt.evaluate(key=>localStorage.removeItem(key),saveKey);
  await alt.reload();
  await alt.waitForSelector('#roamHud:visible');
  await townControls(alt,saveKey);
  await alt.tap('#openMap');
  await alt.tap('#fieldToggle');
  await alt.waitForSelector('#guide:visible');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await alt.setViewportSize({width,height});
    for(const name of ['Pack','Supplies','Craft','Events','Trails']){
      await alt.locator('#guide nav').getByRole('button',{name,exact:true}).tap();
      await fit(alt);
    }
  }
  const guideTab=name=>alt.locator('#guide nav').getByRole('button',{name,exact:true}).tap();
  const openGuide=async name=>{
    await alt.tap('#openMap');await alt.tap('#fieldToggle');await guideTab(name);
  };
  await guideTab('Craft');
  await alt.getByRole('button',{name:/Berries/}).tap();
  await alt.waitForSelector('#roamGoal:has-text("Gather berries")');
  await alt.tap('#roamPause');
  await alt.evaluate(key=>{
    const data=JSON.parse(localStorage.getItem(key));
    if(data.outfit.pin!==1)throw new Error('Unexpected berry patch '+data.outfit.pin);
    data.x=-10;data.z=30.5;localStorage.setItem(key,JSON.stringify(data));
  },saveKey);
  await alt.reload();await alt.waitForSelector('#roamGoal:has-text("Gather berries")');
  await alt.tap('#roamInteract');await openGuide('Craft');
  await alt.getByRole('button',{name:/Trail mix/}).tap();
  await alt.waitForSelector('#guide [role=status]:has-text("Trail mix crafted")');
  await guideTab('Events');
  assert.ok(await alt.getByRole('button',{name:/Guardian circuit/}).isDisabled());
  await alt.getByRole('button',{name:/Steam surge/}).tap();
  await alt.waitForSelector('#roamGoal:has-text("repair case")');
  await alt.reload();await alt.waitForSelector('#roamGoal:has-text("repair case")');
  await openGuide('Events');await fit(alt);
  await alt.getByRole('button',{name:'Abandon event'}).tap();
  const saved=await alt.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
  assert.equal(saved.outfit.mix,1);assert.equal(saved.outfit.xp,7);assert.equal(saved.events.run,null);
  await guideTab('Trails');
  await alt.getByRole('button',{name:/Town works/}).tap();
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await alt.setViewportSize({width,height});await fit(alt);
  }
  await alt.getByRole('button',{name:/Clock house/}).tap();
  await alt.waitForSelector('#roamGoal:has-text("Clock house")');
  await alt.tap('#roamPause');await alt.tap('#roamRestart');
  await alt.waitForSelector('#trailConfirm:visible');
  // Storage failures must not discard the active campaign.
  await alt.evaluate(()=>{
    window.storeItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k.endsWith('.previous'))throw new Error('No space');
      window.storeItem.call(this,k,v);
    };
  });
  await alt.tap('#replaceTrail');await alt.waitForSelector('#confirmDetail:has-text("still open")');
  await alt.evaluate(()=>{Storage.prototype.setItem=window.storeItem;delete window.storeItem;});
  await alt.tap('#keepTrail');await alt.tap('#roamResume');
  await alt.waitForSelector('#roamGoal:has-text("Clock house")');
  await alt.tap('#roamPause');await alt.tap('#roamRestart');await alt.tap('#replaceTrail');
  await alt.waitForSelector('#roamGoal:has-text("lost wolf")');
  await alt.tap('#roamPause');await alt.tap('#roamRestore');await alt.tap('#replaceTrail');
  await alt.waitForSelector('#roamGoal:has-text("Clock house")');
  await alt.tap('#roamPause');
  await alt.evaluate(({x,z})=>{
    const key='northwoods.valley.v1',data=JSON.parse(localStorage.getItem(key));
    data.x=x;data.z=z;localStorage.setItem(key,JSON.stringify(data));
  },worksites[0]);
  await alt.reload();await alt.tap('#roamInteract');
  await alt.waitForSelector('#roamGoal:has-text("Pressure")');
  await alt.keyboard.down('w');
  await alt.waitForSelector('#roamInteract:has-text("Turn middle valve")');
  await alt.keyboard.up('w');await alt.tap('#roamInteract');
  await alt.waitForSelector('#roamGoal:has-text("0 1 0")');
  await alt.reload();await alt.waitForSelector('#roamGoal:has-text("0 1 0")');
  await alt.keyboard.down('s');
  await alt.waitForSelector('#roamInteract:has-text("Go outside")');
  await alt.keyboard.up('s');await alt.tap('#roamInteract');
  await alt.waitForSelector('#roamFire:visible');
  // Standard gamepad edge handling, including opening the field guide
  // and saving a choice from the D-pad without keyboard or mouse input.
  const tapPad=await controller(alt);
  await tapPad(15);
  await alt.waitForSelector('#guide:visible');
  await tapPad(13);await tapPad(13);await tapPad(0);
  await alt.waitForSelector('#guide nav button[aria-pressed=true]:has-text("Supplies")');
  await tapPad(13);await tapPad(13);await tapPad(13);await tapPad(0);
  await alt.waitForSelector('#guide button:has-text("Disable")');
  await tapPad(1);
  await alt.waitForFunction(()=>document.getElementById('roamWeather').textContent.includes('Warmth'));
  await alt.evaluate(()=>{delete navigator.getGamepads;delete window.pad;});
  await alt.keyboard.press('b');
  await alt.getByRole('button',{name:'Supplies'}).click();
  await alt.getByRole('button',{name:'Disable',exact:true}).click();
  await alt.getByRole('button',{name:'Trails'}).click();
  await alt.getByRole('button',{name:'Track campaign'}).click();
  await alt.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('river gauge'));
  console.log('Field guide, gamepad navigation, optional survival and campaign passed');
  await alt.keyboard.press('b');
  await alt.getByRole('button',{name:'Start patrol'}).tap();
  await alt.waitForSelector('#roamHud:visible');
  await alt.keyboard.press('p');
  const data=await alt.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')));
  assert.equal(data.field.track,'patrol');
  assert.ok(data.field.mission);
  await alt.evaluate(()=>{
    const key='northwoods.valley.v1',save=JSON.parse(localStorage.getItem(key));
    Object.assign(save,{x:116,z:-428.5});
    Object.assign(save.field,{chapter:1,track:'line',mission:null});
    localStorage.setItem(key,JSON.stringify(save));
  });
  await alt.reload();await alt.waitForSelector('#roamInteract:visible');
  await alt.tap('#roamInteract');
  await alt.waitForFunction(()=>document.getElementById('roamRegion').textContent==='Merrill mill');
  assert.ok(await alt.locator('#roamFire').isHidden());
  await alt.keyboard.down('w');
  await alt.waitForSelector('#gait:has-text("Walk")');
  await alt.waitForFunction(()=>document.getElementById('roamInteract').textContent.includes('Start governor'));
  await alt.keyboard.up('w');await alt.tap('#roamInteract');
  await alt.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('Return'));
  await alt.keyboard.press('p');
  await alt.evaluate(()=>{
    const key='northwoods.valley.v1',save=JSON.parse(localStorage.getItem(key));
    Object.assign(save,{x:179,z:-556,yaw:0,weapon:2});
    Object.assign(save.field,{chapter:12,warden:true});
    localStorage.setItem(key,JSON.stringify(save));
  });
  await alt.reload();
  await alt.waitForSelector('#roamGoal:has-text("Fireball")');
  await alt.waitForSelector('#roamDodge:visible');
  for(const next of ['Tracers','Laser','Howl']){
    const fire=await alt.locator('#roamFire').boundingBox();
    await alt.mouse.move(fire.x+fire.width/2,fire.y+fire.height/2);
    await alt.mouse.down();
    await alt.waitForSelector('#roamGoal:has-text("'+next+'")');
    await alt.mouse.up();
    if(next!=='Howl'){
      await alt.tap('#roamWeapon');await alt.tap('#roamWeapon');
    }
  }
  await alt.tap('#roamHowl');
  const resume=alt.getByRole('button',{name:'Continue exploring'});
  await resume.waitFor();
  assert.ok(await resume.evaluate(el=>el===document.activeElement),'Continue exploring should be focused');
  const win=await alt.evaluate(()=>JSON.parse(localStorage.getItem('northwoods.valley.v1')).field);
  assert.ok(win.guardian);assert.equal(win.chapter,13);
  await alt.tap('#guide [aria-label="Dismiss rating invitation"]');
  assert.equal(await alt.locator('#guide .rating-invite').count(),0);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await alt.setViewportSize({width,height});
    await fit(alt);
  }
  await resume.tap();
  await alt.waitForSelector('#roamHud:visible');
  await alt.reload();await alt.waitForSelector('#roamHud:visible');
  await alt.keyboard.press('b');
  await alt.getByRole('button',{name:'Replay showdown'}).tap();
  await alt.waitForSelector('#roamGoal:has-text("Fireball")');
  await alt.tap('#roamDodge');
  await alt.waitForSelector('#roamDodge:disabled');
  await alt.close();
  assert.deepEqual(errors,[]);
  console.log('Touch layouts, patrols, mill, guardian victory, save and replay passed');
}

async function loadingRecovery(){
  const page=await browser.newPage({viewport:{width:801,height:517}});
  page.on('pageerror',err=>errors.push(err.message));
  // A missing module cannot install its own retry handler.
  await page.route('**/lib/events.js',route=>route.abort());
  await page.goto(url+'#explore');
  await page.waitForSelector('#loadRetry:visible');
  await page.unroute('**/lib/events.js');
  // Hold a tree image indefinitely, and fail the optional imported rig.
  await page.route('**/assets/fir.webp',()=>{});
  await page.route('**/assets/*.glb.gz',route=>route.abort());
  await page.click('#loadRetry button',{noWaitAfter:true});
  await page.waitForSelector('#roamGoal:has-text("lost wolf")',{timeout:60000});
  assert.equal(await page.getAttribute('#world','data-model'),'procedural');
  assert.equal(await page.isVisible('#loadRetry'),false);
  assert.ok(await page.evaluate(()=>{
    const ctx=document.querySelector('#world canvas').getContext('webgl2');
    const [, ,w,h]=ctx.getParameter(ctx.VIEWPORT);
    return ctx.drawingBufferWidth===w&&ctx.drawingBufferHeight===h;
  }));
  await page.keyboard.press('m');await page.waitForSelector('#regionMap:visible');
  await page.close();

  // Simulate a WebGL driver rejecting a program on first use.
  const shader=await browser.newPage();
  shader.on('pageerror',err=>errors.push(err.message));
  await shader.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,query=proto.getProgramParameter;
    proto.getProgramParameter=function(program,key){
      return key===this.LINK_STATUS?false:query.call(this,program,key);
    };
  });
  await shader.goto(url+'#explore');
  await shader.waitForSelector('#world[data-renderer=software]');
  await shader.waitForSelector('#roamGoal:has-text("lost wolf")');
  await shader.keyboard.press('p');await shader.waitForSelector('#roamMenu:visible');
  await shader.close();
  assert.deepEqual(errors,[]);
  console.log('Module retry, stalled texture, missing model and shader fallback passed');
}

async function allScenes(){
  const page=await visit({viewport:{width:1160,height:720}});
  await fit(page);
  assert.match(await page.locator('#hero').evaluate(e=>e.currentSrc),/timber-winter\.webp$/);
  await page.click('#options');
  assert.equal(await page.inputValue('#speed'),'1.5');
  await page.selectOption('#speed','2');
  await page.reload();
  await page.click('#options');
  assert.equal(await page.inputValue('#speed'),'2');
  await page.selectOption('#speed','1.5');
  await page.click('#close');
  await page.click('#audio');
  assert.equal(await page.getAttribute('#audio','aria-pressed'),'true');
  await page.locator('#ignite').hover();
  await page.mouse.down();
  await at(page,'run');
  await page.waitForSelector('body.opening');
  await page.keyboard.press('p');
  await page.mouse.up();
  await page.waitForSelector('#world[data-renderer]');
  assert.equal(await page.getAttribute('#world','data-renderer'),'webgl');
  assert.ok(['full','lite'].includes(await page.getAttribute('#world','data-model')));
  const loaded=await page.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name.split('/').pop()));
  for(const texture of ['fir','mask','alloy','horizon','lake','inclusions','machining','granite','graniteNormal','bark'])assert.ok(loaded.includes(texture+'.webp'));
  if(await page.getAttribute('#world','data-model')==='lite'){
    assert.ok(!loaded.includes('needles.webp')&&!loaded.includes('needleMask.webp'));
  }
  console.log('WebGL and local landscape and armor maps loaded');
  await page.waitForSelector('body.opening');
  await page.waitForSelector('#filmPause[aria-label="Resume awakening"]');
  const progress=await page.getAttribute('#filmProgress','style');
  await sleep(180);
  assert.equal(await page.getAttribute('#filmProgress','style'),progress);
  await page.click('#filmPause');
  await page.waitForSelector('#runCard:visible',{timeout:60000});
  await page.click('#filmReplay');
  await page.waitForSelector('body.opening');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#runCard:visible');
  assert.match(await page.textContent('#race'),/1\.5×/);
  console.log('Speed preference, awakening, pause, finish, replay and skip passed');
  await page.click('#race');
  await page.keyboard.press('Space');
  await page.waitForSelector('#bonus:visible',{timeout:5000});
  assert.equal(await page.textContent('#bonus'),'+100');
  assert.equal(await page.textContent('#weaponName'),'Laser');
  assert.ok(await page.isDisabled('#weapon'));
  assert.ok(await page.isHidden('#runCard'));
  await page.keyboard.press('ArrowUp');
  await page.waitForSelector('#jump:disabled');
  await page.keyboard.press('ArrowLeft');
  await page.waitForSelector('[data-lane="-1"].active');
  await page.keyboard.down('Space');
  await page.waitForSelector('#fire.active');
  await page.keyboard.press('p');await page.waitForSelector('#runCard:visible');
  await page.keyboard.up('Space');
  await page.click('#race');
  assert.equal(await page.locator('#fire.active').count(),0);
  console.log('Laser hit, bonus score and held fire cancellation passed');
  await page.keyboard.press('v');
  await page.waitForSelector('#visor:visible');
  await page.keyboard.press('f');
  await page.waitForSelector('#cameraTools:visible');
  await page.click('#near');
  const download=page.waitForEvent('download');
  await page.click('#save');
  const pic=await download;
  assert.match(pic.suggestedFilename(),/\.png$/);
  assert.equal(await pic.failure(),null);
  await page.click('#return');
  await page.keyboard.press('v');
  await page.waitForSelector('#transmission:visible',{timeout:45000});
  assert.ok((await page.textContent('#highlight')).length>5);
  await page.click('#pause');
  await page.click('#pauseLog');
  assert.match(await page.textContent('dialog article:first-of-type'),/Milwaukee Tool/);
  assert.match(await page.getAttribute('dialog article:first-of-type a','href'),/#case-secure-provisioning$/);
  await page.click('#close');
  await page.click('#race');
  // A whole obstacle window can last two frames on software WebGL.
  // Hit-test and activate in the same frame, then verify the timed input.
  await page.waitForFunction(()=>{
    const button=document.getElementById('stunt');
    const r=button.getBoundingClientRect();
    if(!r.width||button.disabled||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==button)return false;
    button.click();
    return button.disabled&&button.textContent.includes('✓');
  },null,{timeout:45000});
  console.log('Wolf vision, photo mode and obstacle input passed');
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('#weapon:enabled',{timeout:240000});
  await page.keyboard.press('q');
  assert.equal(await page.textContent('#weaponName'),'Tracers');
  await page.keyboard.press('Space');
  await page.waitForSelector('#machine:visible',{timeout:250000});
  assert.match(await page.textContent('#result'),/signals collected/);
  assert.match(await page.textContent('#result'),/ice bonus/);
  await page.click('#finishLog');
  assert.ok(await page.locator('dialog article').count()>=4);
  await page.click('#close');
  await page.waitForSelector('body.model');
  await page.locator('.pin').first().click();
  await page.click('#faultAction');
  await page.waitForSelector('.pin.broken');
  await page.click('#faultAction');
  assert.equal(await page.locator('.pin.broken').count(),0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('x');
  assert.equal(await page.textContent('#toggleArmor'),'Lift armor');
  await page.click('#orbit');
  await inspect(page);
  console.log('Wake, steering, pause, finish, seven demos, orbit and armor passed');
  await page.click('#orbit');
  await page.click('#toPack');await at(page,'pack');
  await page.keyboard.down('Space');await sleep(127);await page.keyboard.up('Space');
  await sleep(154);await page.click('#howl');
  await page.waitForFunction(()=>document.querySelector('#bytes').textContent.includes('2 pulses'));
  await page.waitForFunction(()=>document.querySelector('#packStatus').textContent==='Signal received');
  await page.click('#packet');
  const captured=JSON.parse(await page.textContent('#panel pre'));assert.equal(captured.length,2);
  assert.ok(captured[1][0]>0);
  await page.click('#close');
  await page.click('#link');
  const invite=await page.inputValue('#invite');
  assert.match(invite,/#pack\/[a-f0-9]{32}$/);
  await page.click('#close');
  const visitor=await visit({reducedMotion:'reduce'},invite);
  await at(visitor,'pack');
  await page.waitForFunction(()=>document.querySelector('#link').textContent.includes('2 online'));
  await page.click('#howl');
  await visitor.waitForFunction(()=>document.querySelector('#bytes').textContent.startsWith('1 pulse'));
  await visitor.close();await page.close();
  console.log('Rhythm capture, packet inspection and two-browser relay passed');
  const mobile=await visit({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  for(const [width,height] of [[390,844],[320,568],[844,390],[768,1024]]){
    await mobile.setViewportSize({width,height});
    for(const name of ['wake','machine','pack']){await go(mobile,name);await sleep(160);await fit(mobile);}
  }
  await mobile.setViewportSize({width:390,height:844});
  await go(mobile,'wake');
  assert.match(await mobile.locator('#hero').evaluate(e=>e.currentSrc),/timber-portrait\.webp$/);
  await mobile.tap('#ignite');await inspect(mobile);
  await go(mobile,'run');
  await mobile.waitForSelector('#race:enabled',{timeout:60000});
  await mobile.tap('#race');
  await mobile.waitForSelector('#runTools:visible');
  // A slow touch device may pass the first crystal before the tap. Read
  // the heat meter at release, before another frame can cool it down.
  await mobile.evaluate(()=>{
    window.touchShot=new Promise(resolve=>document.getElementById('fire').addEventListener('pointerup',()=>{
      const meter=document.getElementById('heat');
      resolve(new DOMMatrix(getComputedStyle(meter).transform).a);
    },{once:true}));
  });
  await mobile.tap('#fire');
  assert.ok(await mobile.evaluate(()=>window.touchShot)>0);
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[768,1024]]){
    await mobile.setViewportSize({width,height});
    const fits=await mobile.evaluate(()=>{
      const [a,b]=['runTools','steer'].map(id=>document.getElementById(id).getBoundingClientRect());
      return [a,b].every(r=>r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight)&&
        (a.right<=b.left||b.bottom<=a.top);
    });
    assert.ok(fits,'Fire and steering controls overlap or clip at '+width+' × '+height);
  }
  await mobile.tap('#pause');
  await go(mobile,'run');
  await mobile.tap('#roamStart');
  await mobile.waitForSelector('#roamHud:visible');
  for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024],[390,844]]){
    await mobile.setViewportSize({width,height});
    await fit(mobile);
    const touchLayout=await mobile.evaluate(()=>{
      const controls=document.querySelectorAll('#stick,.roam-tools button,.roam-nav button');
      const targets=[...controls].map(button=>button.getBoundingClientRect());
      return targets.every((a,i)=>a.width>=44&&a.height>=44&&targets.slice(i+1).every(b=>
        a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left));
    });
    assert.ok(touchLayout,'Explore touch targets overlap or shrink at '+width+' × '+height);
  }
  await mobile.waitForSelector('#roamBearing:not(:empty)');
  await mobile.tap('#openMap');
  await mobile.waitForSelector('#regionMap:visible');
  await fit(mobile);
  await mobile.tap('#northToggle');
  assert.equal(await mobile.locator('#towns>div').count(),6);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await mobile.setViewportSize({width,height});
    await fit(mobile);
  }
  await mobile.getByRole('button',{name:/Rhinelander/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('claw marks'));
  await mobile.tap('#openMap');await mobile.tap('#leaveTrip');
  await mobile.tap('#openMap');
  await mobile.tap('#forecastToggle');
  await mobile.waitForSelector('#watch:visible');
  const frozenTime=await mobile.textContent('#localTime');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await mobile.setViewportSize({width,height});
    await fit(mobile);
  }
  assert.equal(await mobile.textContent('#localTime'),frozenTime);
  await mobile.tap('#journalToggle');
  await mobile.waitForSelector('#journal:visible');
  assert.equal(await mobile.locator('#jobs button').count(),6);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await mobile.setViewportSize({width,height});
    await fit(mobile);
  }
  await mobile.tap('#wildlifeToggle');
  assert.equal(await mobile.locator('#jobs button').count(),8);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await mobile.setViewportSize({width,height});
    await fit(mobile);
  }
  await mobile.getByRole('button',{name:/Paper birch grove/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('Paper birch grove'));
  await mobile.tap('#openMap');
  await mobile.tap('#forecastToggle');
  await mobile.getByRole('button',{name:/Snow front/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamWeather').textContent.includes('09:3'));
  await mobile.tap('#openMap');
  await mobile.tap('#forecastToggle');
  await mobile.getByRole('button',{name:/Noon/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamWeather').textContent.includes('12:0'));
  await mobile.tap('#openMap');
  await mobile.tap('#journalToggle');
  await mobile.getByRole('button',{name:/US 51 north/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('WIS 29'));
  await mobile.tap('#openMap');
  await mobile.tap('#survey');
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('deer'));
  await mobile.tap('#openMap');
  await mobile.getByRole('button',{name:/Rib Mountain/}).tap();
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent==='Explore Rib Mountain');
  await mobile.tap('#openMap');await mobile.tap('#clearPin');
  await mobile.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('lost wolf'));
  await mobile.tap('#roamHowl');
  await mobile.waitForSelector('#roamToast:not(:empty)');
  await mobile.tap('#roamVision');
  await mobile.waitForSelector('#roamVision[aria-pressed="true"]');
  await mobile.tap('#roamVision');
  await mobile.tap('#roamAim');
  await mobile.waitForSelector('#roamAim[aria-pressed="true"]');
  assert.equal(await mobile.locator('#roamHeat').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a),0);
  await mobile.tap('#roamSprint');
  await mobile.waitForSelector('#roamSprint[aria-pressed="true"]');
  await mobile.waitForSelector('#roamAim[aria-pressed="false"]');

  // Playwright's tap uses one finger. Send both contacts to Chromium to
  // exercise independent pointer capture and cancellation in the game.
  const session=await mobile.context().newCDPSession(mobile);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const stick=await mobile.locator('#stick').boundingBox();
  const fire=await mobile.locator('#roamFire').boundingBox();
  const left={x:stick.x+stick.width/2,y:stick.y+7,id:1};
  const right={x:fire.x+fire.width/2,y:fire.y+fire.height/2,id:2};
  await touch('touchStart',left);
  await touch('touchStart',left,right);
  await mobile.waitForFunction(()=>document.getElementById('gait').textContent==='Sprint'&&
    new DOMMatrix(getComputedStyle(document.getElementById('roamHeat')).transform).a>0);
  await touch('touchMove',left,{...right,x:right.x-152});
  await mobile.waitForFunction(()=>document.getElementById('roamBearing').textContent.startsWith('↗'));
  await touch('touchCancel');
  await mobile.waitForFunction(()=>document.getElementById('gait').textContent==='Idle'&&
    new DOMMatrix(getComputedStyle(document.getElementById('roamHeat')).transform).a===0);
  await session.detach();
  await mobile.tap('#roamPause');
  await mobile.waitForSelector('#roamMenu:visible');
  await mobile.waitForFunction(()=>document.getElementById('roamAuto').textContent.startsWith('Auto · '));
  await mobile.selectOption('#roamGraphics','Low');
  await mobile.waitForSelector('#roamGraphics:enabled',{timeout:60000});
  assert.equal(await mobile.evaluate(()=>localStorage.getItem('northwoods.quality')),'Low');
  assert.ok(await mobile.isVisible('#roamMenu'));
  await mobile.tap('#roamResume');
  await mobile.tap('#roamWeapon');
  await mobile.waitForFunction(()=>document.querySelector('#roamWeapon span').textContent==='Laser');
  await mobile.tap('#roamPhoto');
  await mobile.waitForSelector('#roamCamera:visible');
  await mobile.tap('#roamBack');
  await mobile.tap('#roamPause');
  await mobile.tap('#toCrossing');
  await mobile.waitForSelector('#race:visible');
  console.log('Two-thumb steering, aim, fire, release, vision, weapons, photo mode and pause passed');
  await mobile.close();
  const alt=await browser.newPage({reducedMotion:'reduce'});
  alt.on('pageerror',e=>errors.push(e.message));
  await alt.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};
  });
  await alt.goto(url);
  await alt.click('#options');
  await alt.uncheck('#reduce');
  await alt.click('#close');
  await alt.click('#ignite');
  await alt.waitForSelector('body.opening');
  await alt.click('#filmSkip');
  await alt.waitForSelector('#world[data-renderer=software]');
  await alt.click('#roamStart');await alt.waitForSelector('#roamHud:visible');
  await alt.keyboard.press('n');
  await alt.getByRole('button',{name:/Land O/}).click();
  await alt.waitForFunction(()=>document.getElementById('roamGoal').textContent.includes('West pump'));
  await alt.keyboard.press('n');
  await alt.click('#leaveTrip');
  await alt.keyboard.press('j');
  await alt.getByRole('button',{name:/Wild portraits/}).click();
  await alt.keyboard.press('f');
  await alt.waitForSelector('#photoView[aria-pressed=true]');
  await alt.click('#photoView');
  await alt.waitForFunction(()=>document.getElementById('photoSubject').textContent.includes('Deer'));
  const [photoFile]=await Promise.all([alt.waitForEvent('download'),alt.click('#roamSave')]);
  assert.match(photoFile.suggestedFilename(),/\.png$/);
  await alt.click('#roamBack');
  await alt.keyboard.press('j');
  assert.match(await alt.textContent('#portraits'),/✓ Deer/);
  await alt.keyboard.press('j');
  await alt.keyboard.press('m');
  await alt.getByRole('button',{name:/Downtown Wausau/}).click();
  await alt.waitForFunction(()=>document.getElementById('roamGoal').textContent==='Explore Downtown Wausau');
  await alt.keyboard.press('m');await alt.click('#forecastToggle');
  await alt.getByRole('button',{name:/Night/}).click();
  await alt.waitForFunction(()=>document.getElementById('roamWeather').textContent.includes('Aurora'));
  assert.equal(await alt.textContent('#roamGoal'),'Explore Downtown Wausau');
  await alt.keyboard.press('m');await alt.click('#clearPin');
  await alt.keyboard.down('w');
  await alt.waitForFunction(()=>document.getElementById('roamRegion').textContent==='Lake Wausau');
  await alt.keyboard.up('w');
  await alt.keyboard.press('p');
  await alt.reload();
  await alt.click('#roamNow');
  await alt.waitForFunction(()=>document.getElementById('roamRegion').textContent==='Lake Wausau');
  // Resume a recovered core and an unjammed generator. The companion
  // still has to walk onto its pressure plate before interaction works.
  await alt.keyboard.press('p');
  await alt.evaluate(({x,z})=>{
    const key='northwoods.valley.v1',save=JSON.parse(localStorage.getItem(key));
    Object.assign(save,{stage:3,x,z,companion:{x,z:z+2,heading:0},
      trail:[{x,z,lift:0}],relay:{thawed:true,lake:true,unjammed:true}});
    save.targets[0]=save.targets[1]=true;
    localStorage.setItem(key,JSON.stringify(save));
  },city);
  await alt.reload();await alt.click('#roamNow');
  await alt.waitForFunction(()=>document.getElementById('roamInteract').textContent.includes('Start generator'));
  await alt.keyboard.press('e');
  await alt.waitForFunction(()=>document.getElementById('roamGoal').textContent==='Climb Rib Mountain');
  await alt.keyboard.press('m');
  assert.match(await alt.textContent('#mapProgress'),/3 \/ 4/);
  await alt.click('#closeMap');
  await alt.keyboard.press('p');await alt.click('#toCrossing');
  await alt.click('#race');await alt.keyboard.press('Space');
  await alt.waitForSelector('#bonus:visible',{timeout:5000});
  await sleep(420);await alt.click('#pause');
  await alt.close();
  console.log('Mobile controls, reduced motion, exploration save and resume, software 3D passed');

  // The scene menu must stay usable when the final texture is late, and
  // resolving that request should still start the requested awakening.
  const slow=await browser.newPage();
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  await slow.route('**/assets/lake.webp',async route=>{await delayed;await route.continue();});
  await slow.goto(url+'#awakening',{waitUntil:'domcontentloaded'});
  await at(slow,'run');
  assert.equal(await slow.textContent('#race'),'Loading…');
  assert.equal(await slow.isVisible('#sleep img'),true);
  assert.equal(await slow.isEnabled('#skipRun'),true);
  release();
  await slow.waitForSelector('body.opening');
  await slow.close();
  console.log('Awakening starts after a delayed texture arrives');
  const study=await visit({viewport:{width:390,height:844},isMobile:true,hasTouch:true},url+'#leap');
  await study.waitForSelector('body.model');
  await fit(study);
  await study.tap('#options');
  await study.check('#fpsChoice');
  await study.selectOption('#graphics','Medium');
  await study.waitForSelector('#world[data-model=full]',{timeout:60000});
  await study.waitForFunction(()=>!document.getElementById('graphics').disabled,null,{timeout:60000});
  await study.click('#close');
  await study.waitForFunction(()=>document.getElementById('fps').textContent.startsWith('Medium'));
  const highMaps=await study.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name.split('/').pop()));
  assert.ok(highMaps.includes('needles.webp')&&highMaps.includes('needleMask.webp'));
  await study.tap('#orbit');
  await study.close();
  console.log('Flight shortcut, mobile inspection and changing graphics level passed');
  const context=await browser.newContext({reducedMotion:'reduce'});
  const staticPage=await visit({},pagesURL,true,context);
  await go(staticPage,'run');
  await staticPage.waitForSelector('#race:visible');
  await staticPage.waitForSelector('#world[data-renderer]');
  await go(staticPage,'machine');await go(staticPage,'pack');
  await staticPage.waitForFunction(()=>['hero','lake','cutaway'].every(id=>document.getElementById(id).naturalWidth>0));
  await staticPage.click('#howl');
  await staticPage.waitForFunction(()=>document.querySelector('#packStatus').textContent==='Signal received');
  await staticPage.click('#link');
  const shareURL=await staticPage.inputValue('#shareUrl');
  assert.equal(shareURL.split('#')[0],pagesURL);
  assert.match(shareURL,/#howl\/00[0-9a-f]{2}$/);
  const recipient=await visit({reducedMotion:'reduce'},shareURL,true);
  await at(recipient,'pack');
  assert.equal(await recipient.textContent('#packStatus'),'A howl for you');
  await recipient.click('#replay');
  await recipient.waitForFunction(()=>document.querySelector('#packStatus').textContent==='Signal received');
  await recipient.click('#howl');
  assert.equal(recipient.url(),pagesURL);
  await recipient.close();
  console.log('GitHub Pages paths, replay and reply passed');
  await staticPage.click('#localTabs');
  await staticPage.waitForFunction(()=>document.querySelector('#link').textContent==='Local pack');
  const second=await visit({},await staticPage.inputValue('#invite'),true,context);
  await at(second,'pack');await staticPage.click('#close');
  await staticPage.click('#howl');await sleep(1050);await second.bringToFront();
  await second.waitForFunction(()=>document.querySelector('#bytes').textContent.startsWith('1 pulse'));
  await context.close();
  assert.deepEqual(errors,[]);
  console.log('Static hosting fallback passed. No page or HTTP errors.');
}
async function winterLights(){
  const key='northwoods.valley.v1',tour='northwoods.winter-lights.v1';
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const campaign=progress(startExplore());
  campaign.field.track='line';campaign.field.chapter=9;
  const original=[JSON.stringify(campaign),JSON.stringify({x:0,z:22,stage:0})];
  await context.addInitScript(({key,original})=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,original[0]);localStorage.setItem(key+'.previous',original[1]);
    }
  },{key,original});
  const page=await visit({},pagesURL+'#winter-lights/conover',true,context);
  const action=id=>page.locator('[data-light="'+id+'"]').first();
  const tap=id=>action(id).tap();
  const stored=k=>page.evaluate(k=>localStorage.getItem(k),k);
  await page.waitForSelector('[data-page=walk]');
  assert.equal(await page.getAttribute('#world','data-renderer'),'software');
  await tap('town');
  for(const name of ['Energy Mart','Jensen-Akins','Conover Fire & Rescue']){
    await page.waitForFunction(name=>{
      const pic=document.querySelector('.wl-town-still');
      return pic?.alt.startsWith(name)&&pic.naturalWidth>0;
    },name);
    assert.equal(await action('near').isVisible(),false);
    await tap('town-next');
  }
  await tap('town-back');
  assert.equal(await stored(tour),null);
  await page.keyboard.down('w');
  await page.waitForFunction(()=>parseInt(document.querySelector('#lightContent output')?.textContent)<24);
  await page.keyboard.up('w');
  await tap('walk');
  assert.match(await page.textContent('#lightContent'),/Thanks, Timber/);
  assert.equal(JSON.parse(await stored(tour)).hillHelper,true);
  const explore=id=>page.locator('button[data-j="'+id+'"]').first().tap();
  await tap('continue-hill');await page.waitForSelector('.j-still');
  assert.match(page.url(),/journey\/hill$/);
  const journeyPad=await controller(page);
  await journeyPad(9);await page.waitForSelector('[data-journey=book]');
  await journeyPad(1);await page.waitForSelector('.j-still');
  await explore('ride');await page.waitForSelector('.j-ride canvas');
  const view=page.locator('[data-j=ride-view]');
  assert.equal(await view.textContent(),'First person');
  await journeyPad(3);
  await page.waitForSelector('.j-first-person canvas');
  assert.equal(await view.textContent(),'Overhead');
  await explore('cruise');
  await page.waitForFunction(()=>Number(document.querySelector('#rideSpeed').textContent)>5);
  await explore('ride-view');
  assert.equal(await view.textContent(),'First person');
  assert.equal(await page.innerText('[data-j=cruise]'),'Coast');
  await page.keyboard.press('c');
  assert.equal(await view.textContent(),'Overhead');
  await journeyPad(2);
  await page.waitForFunction(()=>document.querySelector('#rideSpeed').textContent==='60');
  assert.equal(await page.innerText('[data-j=cruise]'),'Coast');
  await explore('right');await explore('brake');
  await page.waitForFunction(()=>document.querySelector('#rideSpeed').textContent==='0');
  assert.match(await page.textContent('.j-nos span'),/Refill/);
  // Tap during cooldown without Playwright waiting for the button to re-enable.
  await page.locator('[data-j=boost]').tap({force:true});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
  assert.equal(await page.getAttribute('[data-j=boost]','aria-disabled'),'true');
  assert.equal(await page.textContent('#rideSpeed'),'0');
  await page.keyboard.down('s');
  await page.waitForFunction(()=>document.querySelector('#rideSpeed').textContent.startsWith('R'));
  await page.keyboard.up('s');
  await explore('off');await page.waitForSelector('.j-still');
  assert.match(page.url(),/journey\/hill$/);
  assert.equal(await stored('northwoods.journey.v1'),null);
  await explore('note');
  assert.equal(await page.innerText('[data-j=save]'),'Save Conover Town Park');
  await explore('save');await explore('leave');
  assert.match(await page.textContent('#lightContent'),/Hill Helper/);
  await tap('ride');await tap('continue-hill');await page.waitForSelector('.j-still');
  await explore('plan');
  const [file]=await Promise.all([page.waitForEvent('download'),explore('export')]);
  const trip=readFileSync(await file.path(),'utf8');
  assert.ok(trip.includes('https://www.conover.org/forests/parks/'));
  assert.ok(trip.includes(pagesURL+'#winter-lights/journey/hill'));
  await explore('leave');await tap('rails');
  await tap('summer');assert.equal(await page.inputValue('.wl-slider input'),'100');
  await tap('track');assert.equal(await page.inputValue('.wl-slider input'),'0');
  await tap('note');await tap('save');await tap('post');
  const [download]=await Promise.all([page.waitForEvent('download'),tap('download')]);
  assert.equal(download.suggestedFilename(),'Northwoods-conover.png');
  await tap('choose');
  assert.equal(await page.locator('.wl-cards button').first().getAttribute('data-light'),'conover');
  await tap('friend');await tap('eagle-river');
  await tap('hint');await tap('skip');await tap('cut');await tap('next');await tap('previous');
  await tap('next');await tap('next');await tap('finish');await tap('camera');await tap('snap');
  await tap('post');await tap('note-eagle-river');await tap('save');await tap('trip');
  await tap('first-eagle-river');
  assert.deepEqual(JSON.parse(await stored(tour)).trip,['eagle-river','conover']);
  await page.reload();await page.waitForSelector('[data-page=walk]');
  await tap('skip');await tap('cut');await tap('finish');await tap('restart');
  await page.waitForSelector('[data-page=walk]');
  assert.equal(await page.innerText('#lightContent output'),'24 m');
  const pad=await controller(page);await pad(9);
  assert.equal(await page.locator('.wl-stamps .earned').count(),2);
  assert.match(await page.textContent('.wl-crew'),/Hill Helper/);
  await tap('trip');await tap('remove-conover');
  await tap('exit');await at(page,'wake');
  assert.deepEqual(JSON.parse(await stored(tour)),{stamps:['conover','eagle-river'],trip:['eagle-river'],hillHelper:true});
  assert.deepEqual([await stored(key),await stored(key+'.previous')],original);
  // Leave before the renderer resolves. A late first frame must not take
  // over the home screen, write the campaign or close a subsequent outing.
  let resume;
  const stalled=new Promise(resolve=>{resume=resolve;});
  await page.route('**/lib/world.js',async route=>{await stalled;await route.fallback();},{times:1});
  await page.reload();await page.tap('#startLights');
  const pending=page.waitForRequest('**/lib/world.js');
  await tap('eagle-river');await pending;
  await page.waitForSelector('[data-page=loading]');
  await tap('exit');await at(page,'wake');
  resume();await page.waitForSelector('#world[data-renderer=software]',{state:'attached'});
  await at(page,'wake');
  assert.deepEqual([await stored(key),await stored(key+'.previous')],original);
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage');}}));
  await page.reload();
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});
    await fit(page);
    assert.ok(await page.evaluate(()=>{
      const r=document.querySelector('#firstMission').getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.top>=document.querySelector('header').getBoundingClientRect().bottom;
    }));
  }
  await page.tap('#firstMission');
  await tap('skip');await tap('continue-hill');await page.waitForSelector('.j-still');
  await explore('note');await explore('save');await explore('leave');
  assert.doesNotMatch(await page.textContent('#lightContent'),/Hill Helper/);
  await tap('continue-hill');await page.waitForSelector('.j-still');await explore('plan');
  assert.equal(await page.textContent('.wl-stop h3'),'Conover Town Park');
  await explore('leave');await tap('stay');await tap('note');await tap('save');
  assert.match(await page.innerText('#lightContent'),/Storage unavailable/);
  await tap('trip');assert.match(await page.textContent('#lightContent'),/Conover Town Park/);
  await context.close();assert.deepEqual(errors,[]);
  console.log('Winter Lights, postcards, trip order, storage fallback and campaign isolation passed');
}
async function winterLoadingRecovery(){
  for(const persistent of [false,true]){
    const page=await browser.newPage({viewport:{width:390,height:844}});
    let requests=0;
    await page.route('**/lib/forest.js',route=>{
      if(++requests===1||persistent)return route.fulfill({contentType:'text/html',body:'Unavailable'});
      return route.continue();
    });
    await page.goto(url+'#winter-lights/conover');
    if(persistent){
      await page.waitForSelector('[data-light=illustrated]');
      assert.equal(await page.isVisible('#loadRetry'),false);
      await page.click('[data-light=illustrated]');
      await page.waitForSelector('[data-page=note]');
      await page.click('[data-light=continue-hill]');
      await page.waitForSelector('.j-still');
      await page.click('button[data-j=note]');await page.click('button[data-j=save]');
      await page.click('button[data-j=leave]');
      await page.waitForSelector('[data-page=note]');
    }else{
      await page.waitForSelector('[data-light=walk]',{timeout:60000});
      assert.equal(await page.getAttribute('#world','data-renderer'),'webgl');
    }
    assert.equal(requests,2);
    assert.ok(page.url().endsWith('#winter-lights/conover'));
    await page.close();
  }
  console.log('Winter Lights retries a failed module once and keeps the illustrated route accessible');
}
async function conoverReview(){
  const page=await browser.newPage({viewport:{width:360,height:690}});
  await page.goto(new URL('../docs/tourism/conover-views/index.html',import.meta.url).href);
  const images=new Set();
  for(let i=1;i<=3;i++){
    assert.equal(await page.isVisible('#answer'),false);
    await page.fill('#notes','View '+i);
    for(const season of ['winter','summer']){
      await page.click('#'+season);
      for(let frame=0;frame<2;frame++){
        const src=await page.locator('#view').evaluate(async img=>{await img.decode();return img.currentSrc;});
        images.add(src);
        await page.click('#compare');
      }
    }
    await page.click('#reveal');assert.ok(await page.isVisible('#answer'));
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await page.click('#next');
  }
  assert.equal(images.size,12);
  assert.equal(await page.inputValue('#notes'),'View 1');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
  assert.match(readFileSync(await download.path(),'utf8'),/View 1.*View 2.*View 3/s);
  await page.close();
  console.log('Conover review, 12 seasonal views and offline notes passed');
}
async function journeyChecks(){
  const key='northwoods.journey.v1';
  const context=await browser.newContext({hasTouch:true,viewport:{width:390,height:844}});
  await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
  const page=await visit({},pagesURL+'#winter-lights',true,context);
  const tap=id=>page.locator('button[data-j="'+id+'"]').first().tap();
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await page.tap('[data-light=journey]');
  await page.waitForSelector('.j-still');
  for(let i=0;i<16;i++){
    await page.waitForFunction(()=>document.querySelector('.j-still')?.naturalWidth>0);
    await tap('find');await tap('next');
  }
  assert.equal((await read()).finds.length,16);
  await tap('map');
  assert.ok(await page.locator('.journey-map').first().evaluate(el=>el.clientHeight>155));
  const pins=await page.locator('.journey-map').first().locator('g').evaluateAll(groups=>Object.fromEntries(groups.map(g=>{
    const dot=g.querySelector('circle');
    return [g.querySelector('text').textContent,{x:+dot.getAttribute('cx'),y:+dot.getAttribute('cy')}];
  })));
  assert.ok(pins.Conover.y<pins['Eagle River'].y&&pins.Conover.x<pins['Eagle River'].x);
  assert.ok(pins.Phelps.x>pins.Conover.x&&pins.Phelps.y<pins.Conover.y);
  assert.ok(pins['Boulder Junction'].y<pins.Conover.y&&pins['Boulder Junction'].x<pins.Conover.x);
  await tap('go-phelps');await tap('note');await tap('save');
  assert.deepEqual((await read()).trip,['phelps']);
  await tap('plan');
  const [dl]=await Promise.all([page.waitForEvent('download'),tap('export')]);
  assert.equal(dl.suggestedFilename(),'Northwoods-trip.txt');
  const before=await read();
  await tap('visitor');await tap('guest');
  await page.waitForSelector('.j-still');await tap('find');await tap('plan');await tap('save');
  assert.match(page.url(),/journey\/guest\/mart$/);
  await page.reload();await page.waitForSelector('.j-still');
  assert.equal(await page.textContent('[data-j=book]'),'Passport 0/16');
  await tap('visitor');await tap('personal');await page.waitForSelector('.j-still');
  assert.deepEqual(await read(),before);
  await tap('map');await tap('go-hill');await tap('note');await tap('save');
  await page.reload();await page.waitForSelector('.j-still');
  await tap('map');await tap('go-park');await tap('plan');
  assert.deepEqual((await read()).trip,['phelps','hill']);
  const park=page.locator('.wl-stop').filter({hasText:'Conover Town Park'});
  assert.equal(await park.count(),1);
  assert.equal(await park.locator('a').getAttribute('href'),'https://www.conover.org/forests/parks/');
  assert.equal(await page.locator('[data-j=save]').count(),0);
  await tap('go-hill');assert.match(page.url(),/journey\/hill$/);
  await tap('visitor');await tap('guest');await page.waitForSelector('.j-still');
  await tap('map');await tap('go-park');await tap('note');await tap('save');
  await tap('map');await tap('go-hill');await tap('plan');
  assert.equal(await park.count(),1);
  await tap('go-park');assert.match(page.url(),/journey\/guest\/park$/);
  await tap('visitor');await tap('guest');await page.waitForSelector('.j-still');await tap('plan');
  assert.equal(await park.count(),0);
  assert.deepEqual((await read()).trip,['phelps','hill']);
  assert.equal(await page.evaluate(()=>localStorage.getItem('northwoods.valley.v1')),null);
  await context.close();assert.deepEqual(errors,[]);
  console.log('Journey guide, trip export, illustrations and guest isolation passed');
}
async function winterLightsGraphics(){
  const page=await visit({viewport:{width:820,height:560}},pagesURL+'#winter-lights/eagle-river',true);
  const click=action=>page.locator('[data-light="'+action+'"]').first().click();
  await page.waitForSelector('[data-page=walk]');
  assert.equal(await page.getAttribute('#world','data-renderer'),'webgl');
  await click('choose');await click('friend');await click('return');
  await click('skip');await click('cut');await click('finish');
  await click('camera');await click('snap');
  await page.waitForSelector('[data-page=post]');
  await click('choose');await click('conover');await click('town');
  for(const name of ['Energy Mart','Jensen-Akins','Conover Fire & Rescue']){
    assert.equal(await page.innerText('#lightContent h2').then(t=>t.toLowerCase()),name.toLowerCase());
    await click('near');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('.wl-town-still').count(),0);
    await click('town-next');
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.innerText('#lightContent output'),'24 m');
  await click('town');await click('journey');
  const act=id=>page.locator('button[data-j="'+id+'"]').first().click();
  await act('find');await act('next');
  await page.waitForFunction(()=>location.hash.endsWith('/hardware')&&document.querySelector('[data-j=find]'),null,{timeout:60000});
  await act('season');await act('map');await act('go-hill');await act('find');
  await act('note');
  const [photo]=await Promise.all([page.waitForEvent('download'),act('photo')]);
  assert.equal(photo.suggestedFilename(),'Northwoods-hill.jpg');
  await act('map');await act('go-phelps');await act('find');await act('leave');
  assert.equal(await page.innerText('#lightContent output'),'24 m');
  await click('walk');
  await page.waitForSelector('[data-light=ride]',{timeout:90000});
  assert.match(await page.textContent('#lightContent'),/Hill Helper/);
  await click('continue-hill');await page.waitForSelector('button[data-j=find]');
  assert.match(page.url(),/journey\/hill$/);
  await act('ride');await act('cruise');
  await page.waitForFunction(()=>Number(document.querySelector('#rideSpeed').textContent)>8);
  await act('ride-view');
  await page.waitForSelector('.j-first-person');
  assert.equal(await page.textContent('[data-j=ride-view]'),'Third person');
  await page.waitForFunction(()=>document.querySelector('#rideSpeed')?.textContent==='20');
  await page.keyboard.press('c');
  assert.equal(await page.textContent('[data-j=ride-view]'),'First person');
  assert.equal(await page.textContent('#rideSpeed'),'20');
  await act('ride-view');
  assert.equal(await page.locator('.j-ride canvas').count(),0);
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.querySelector('#rideSpeed')?.textContent==='60');
  assert.equal(await page.textContent('[data-j=ride-view]'),'Third person');
  await page.keyboard.press('Shift');
  await page.waitForFunction(()=>document.querySelector('#rideSpeed')?.textContent==='0');
  assert.equal(await page.getAttribute('[data-j=boost]','aria-disabled'),'true');
  await page.keyboard.press('r');
  await page.waitForSelector('button[data-j=find]');
  assert.match(page.url(),/journey\/hill$/);
  await act('leave');await page.waitForSelector('[data-light=ride]');
  await click('ride');
  await page.waitForSelector('[data-light=rails]',{timeout:60000});
  await click('rails');await click('note');await click('exit');await at(page,'wake');
  assert.equal(await page.evaluate(()=>localStorage.getItem('northwoods.valley.v1')),null);
  assert.equal(await page.getAttribute('#world','data-renderer'),'webgl');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Winter Lights WebGL, companion, photo and full sled ride passed');
}
async function outingControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore(),key='northwoods.valley.v1';
  if(webgl)page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  Object.assign(s,{x:-17,z:-76,stage:3,minutes:720,trail:[{x:-17,z:-76,lift:0}]});
  s.targets[1].broken=true;
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data));
  },[key,progress(s)]);
  const hud=()=>page.waitForSelector('#roamHud:visible');
  const card=re=>page.locator('#jobs').getByRole('button',{name:re});
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.jpg',quality:90});
  };
  const sizes=async()=>{
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
  };
  await page.goto(url+'#explore');await hud();await shot('hut');
  await page.keyboard.press('j');if(!webgl)await sizes();
  if(!webgl){await page.tap('#wildlifeToggle');await sizes();}
  await page.tap('#outingsToggle');if(!webgl)await sizes();await shot('outings');
  await card(/Folklore/).tap();if(!webgl)await sizes();await shot('folklore');
  await card(/White Buck/).tap();await hud();
  assert.match(await page.textContent('#roamGoal'),/White Buck/);
  await page.tap('#openMap');await page.tap('#journalToggle');await page.tap('#outingsToggle');
  await card(/Fish On/).tap();await hud();await page.tap('#roamInteract');
  await page.waitForSelector('#roamGoal:has-text("ripples")');
  await page.tap('#roamPause');await page.reload();await hud();
  assert.match(await page.textContent('#roamGoal'),/ripples/);
  await page.keyboard.press('j');await page.tap('#outingsToggle');
  await card(/Travel to Weston/).tap();await hud();
  await page.waitForSelector('#roamGoal:has-text("Schofield")');
  await page.setViewportSize({width:844,height:390});await shot('weston');
  if(webgl){
    await page.close();assert.deepEqual(errors,[]);
    console.log('WebGL journal, rescue reload and Weston arrival passed');return;
  }
  await page.tap('#openMap');await page.tap('#townStops');
  const district=page.locator('#district');
  await district.getByRole('button',{name:/WIS 29 routes/}).tap();
  await sizes();
  await district.getByRole('button',{name:/Travel to Weston/}).tap();await hud();
  await page.tap('#roamPause');
  const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(data.outings.fish,1);assert.equal(data.outings.pin,'weston');
  const scene=async(x,z,yaw,name,pin)=>{
    if(await page.isVisible('#roamHud'))await page.tap('#roamPause');
    Object.assign(data,{x,z,yaw,heading:yaw,minutes:720});
    Object.assign(data.outings,{pin,turn:3});
    await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,data]);
    await page.reload();await hud();
    await page.waitForFunction(()=>document.getElementById('roamGoal').textContent.length>0);
    await shot(name);
  };
  await page.setViewportSize({width:844,height:390});
  await scene(1460,1445,Math.PI,'court-sign','weston');
  await scene(1466,1452,Math.PI/2,'court','weston');
  assert.match(await page.textContent('#roamRegion'),/Annabelle Court/);
  await scene(65,-437,0,'river','beaver');
  await page.tap('#roamPhoto');await page.waitForSelector('#roamCamera:visible');
  assert.equal(await page.getAttribute('#photoView','aria-pressed'),'true');
  await page.waitForSelector('#photoSubject:has-text("Beaver")');
  await shot('wildlife');
  await page.tap('#roamBack');await page.tap('#roamPause');
  for(const id of Object.keys(data.outings.pages))data.outings.pages[id]=2;
  await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,data]);
  await page.reload();await hud();await page.keyboard.press('j');
  await page.tap('#outingsToggle');await card(/Folklore/).tap();await sizes();
  assert.equal(await page.locator('#jobs canvas.sketch').count(),7);
  await card(/Jackalope/).tap();
  assert.match(await page.textContent('#portraits'),/rabbit/);
  await shot('sketches');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Journal, rescue reload, Weston streets and river lens passed in '+(webgl?'WebGL':'Canvas'));
}
async function gpsControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore();
  if(webgl)page.setDefaultTimeout(90000);
  mountSled(s,Object.assign(s.sleds.find(p=>p.type==='pickup'),{x:1428,z:1185,heading:Math.PI/2}));
  s.waypoint={x:1500,z:1452,pin:true,name:'GPS pin'};
  await page.addInitScript(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),progress(s));
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamTurn:has-text("Von Kanel")');
  await page.waitForFunction(()=>!document.querySelector('#curtain').classList.contains('closed'));
  assert.match(await page.textContent('#roamTurn'),/Turn right/);
  assert.match(await page.textContent('#roamBearing'),/≈ 33\d m/);
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.png'});
  };
  await shot('gps-phone');
  await page.tap('#miniExpand');
  await page.tap('#miniOrient');
  await shot('gps-tall');
  await page.tap('#miniIn');
  const manual=await page.textContent('#miniAuto');
  await page.setViewportSize({width:844,height:390});
  await shot('gps-wide');
  await page.setViewportSize({width:1260,height:720});
  await shot('gps-expanded');
  await page.tap('#miniExpand');
  await page.tap('#miniExpand');
  assert.equal(await page.textContent('#miniAuto'),manual);
  await page.tap('#miniAuto');
  assert.equal(await page.getAttribute('#miniAuto','aria-pressed'),'true');
  await page.tap('#miniExpand');
  await page.tap('#openMap');
  await page.tap('#roadView');
  await page.waitForSelector('#roadList:visible');
  assert.equal(await page.locator('#roadList button').count(),13);
  await page.tap('#metroSwitch');
  await page.waitForSelector('#mapTitle:has-text("Greater Wausau")');
  await shot('metro-map');
  await page.locator('#roadList button').filter({hasText:'Annabelle Court'}).tap();
  await page.waitForSelector('#roamGoal:has-text("Route to Annabelle Court")');
  await page.tap('#openMap');
  await page.waitForSelector('#roadList [aria-pressed=true]:has-text("Annabelle Court")');
  await page.tap('#metroSwitch');
  await shot('town-routes');
  await page.locator('#roadList button').filter({hasText:'Land O’ Lakes'}).tap();
  await page.waitForSelector('#roamGoal:has-text("Route to Land O’ Lakes")');
  await page.waitForSelector('#roamTurn:visible');
  await page.tap('#openMap');
  await page.waitForSelector('#roadList:visible');
  await page.setViewportSize({width:568,height:320});
  await shot('town-routes-small');
  const clear=page.locator('#roadList [aria-pressed=true]');
  assert.match(await clear.textContent(),/Clear · Land O’ Lakes/);
  await clear.tap();
  await page.waitForSelector('#roamGoal:has-text("Free ride")');
  await page.close();
  console.log('Saved GPS pin, road distance, turn cue and minimap controls passed in '+(webgl?'WebGL':'Canvas'));
}
async function sledTrailControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore(),key='northwoods.valley.v1';
  if(webgl)page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.jpg',quality:92});
  };
  const route=sledTrails.find(p=>p.name==='East Ridge'),{x,z}=route.points[9],next=route.points[11];
  const heading=Math.atan2(next.x-x,z-next.z);
  mountSled(s,Object.assign(s.sleds[0],{x,z,heading}));
  s.book.photos.push('Pileated woodpecker');
  s.events.ufoWait=1.5;
  await page.addInitScript(([k,data])=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(data));
  },[key,progress(s)]);
  await page.emulateMedia({reducedMotion:webgl?'no-preference':'reduce'});
  await page.setViewportSize({width:844,height:390});
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamGoal:has-text("East Ridge")');
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  assert.equal(await page.textContent('#sledGround'),'Packed trail');
  await shot('forest');
  await page.waitForSelector('#roamToast:has-text("UFO")');
  await page.waitForSelector('#sledSwap:has-text("Hijack UFO")');
  await shot('saucer');
  await page.tap('#roamPhoto');
  await page.waitForSelector('#photoSubject:has-text("UFO")');
  await shot('close-encounter');
  await Promise.all([page.waitForEvent('download'),page.tap('#roamSave')]);
  await page.waitForSelector('#photoSubject:has-text("Close encounter")');
  await page.tap('#roamBack');
  await page.tap('#sledSwap');
  await page.waitForSelector('#sledBoost:has-text("Land")');
  assert.equal(await page.textContent('#vehicleName'),'UFO');
  assert.ok(await page.isHidden('#sledSwap'));
  await page.tap('#shiftUp');
  await page.waitForSelector('#gearNumber:has-text("35 m")');
  await shot('hijacked');
  await page.tap('#sledRecover');
  await page.waitForSelector('#vehicleName:has-text("Snowmobile")');
  await page.tap('#openMap');await shot('sled-map');
  await page.tap('#northToggle');await shot('north-sled-map');
  await page.reload();await page.waitForSelector('#sledHud:visible');
  await page.keyboard.press('j');await page.waitForSelector('#badges:has-text("Close encounter")');
  await page.close();assert.deepEqual(errors,[]);
  const walker=await mobilePage(webgl),den=startExplore();
  if(webgl)walker.setDefaultTimeout(90000);
  den.events.ufoWait=.3;
  await walker.addInitScript(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,progress(den)]);
  await walker.goto(url+'#explore');
  await walker.waitForSelector('#roamTake:has-text("Hijack UFO")');
  assert.match(await walker.textContent('#roamInteract'),/Ride snowmobile/);
  if(process.env.NORTHWOODS_PREVIEW)await walker.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/hijack-foot'+(webgl?'-gl':'')+'.png'});
  await walker.keyboard.press('t');
  await walker.waitForSelector('#sledBoost:has-text("Land")');
  await walker.keyboard.down('w');
  await walker.waitForFunction(()=>Number(document.querySelector('#sledSpeed').textContent)>5);
  await walker.keyboard.up('w');
  await walker.close();assert.deepEqual(errors,[]);
  console.log('Sled trail, UFO photo, hijacking and journal reload passed in '+(webgl?'WebGL':'Canvas'));
}
async function garageControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore(),key='northwoods.valley.v1';
  if(webgl)page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.jpg',quality:92});
  };
  const route=sledTrails.find(p=>p.name==='East Ridge'),{x,z}=route.points[9],next=route.points[11];
  mountSled(s,Object.assign(s.sleds[0],{x,z,heading:Math.atan2(next.x-x,z-next.z)}));
  s.outfit.stock[0]=2;s.works.cash=100;s.reputation.score=4;s.events.ufoWait=180;s.detours.wait=0;
  streamValley(s);detourStep(s,1,false,()=>0);
  assert.equal(s.detours.active.id,'belt');
  await page.addInitScript(([k,data])=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(data));
  },[key,progress(s)]);
  await page.setViewportSize({width:844,height:390});
  await page.goto(url+'#explore');await page.waitForSelector('#sledHud:visible');
  await page.waitForSelector('#roamBearing:has-text("Stranded rider")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetGarage');
  await page.tap('#garage-title');await page.tap('#garage-finish2');await page.tap('#garage-manual');
  await page.tap('#garage-tune');
  assert.ok(await page.isDisabled('#garage-tune'));
  assert.match(await page.textContent('#fleetDesk'),/\$55 cash/);
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    const bounds=await page.locator('#fleet').boundingBox();
    assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,JSON.stringify(bounds));
    assert.ok(await page.locator('#fleetDesk').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    if(width===390){
      await page.locator('#fleetDesk').evaluate(el=>{el.scrollTop=0;});
      await shot('garage');
    }
  }
  await page.tap('#garage-rack');
  await page.tap('#cargo-0-true');
  await page.tap('#garage-lights');
  await page.tap('#closeMap');await page.waitForSelector('#shiftUp:visible');
  await page.tap('#shiftUp');await page.waitForSelector('#gearNumber:has-text("M2")');
  await page.keyboard.press('Minus');await page.waitForSelector('#gearNumber:has-text("M1")');
  await page.reload();await page.waitForSelector('#shiftUp:visible');
  if(!webgl)for(const [width,height] of [[320,568],[568,320],[844,390]]){
    await page.setViewportSize({width,height});await page.waitForSelector('#shiftUp:visible');
    await shot('manual-'+width);
    const b=await page.locator('#shiftUp').boundingBox();
    assert.ok(b.x>=0&&b.x+b.width<=width&&b.y>0&&b.y+b.height<=height);
  }
  await shot('custom-ride');
  const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.deepEqual(state.garage,[{home:'Pack den',finish:2,manual:true,tune:true,rack:true,lights:true,cargo:[1,0,0]}]);
  const a=s.detours.active;
  await page.tap('#roamPause');
  await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,
    {...progress(startExplore()),...detourGoal(a),detours:state.detours}]);
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Take spare belt")');
  await page.waitForSelector('#roamDetour:has-text("Stranded rider")');
  assert.match(await page.textContent('#roamBearing'),/Howl to track/);
  await page.tap('#roamInteract');await page.waitForSelector('#roamToast:has-text("Take it to the rider")');
  await shot('breakdown');
  await page.tap('#roamPause');
  await page.evaluate(([k,x,z])=>{
    const data=JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k,JSON.stringify({...data,x,z}));
  },[key,a.x,a.z+2]);
  await page.reload();await page.waitForSelector('#roamInteract:has-text("Fit drive belt")');
  await page.tap('#roamInteract');await page.waitForSelector('#roamToast:has-text("+$35")');
  await page.tap('#openMap');await page.tap('#allVehicles');await page.tap('#fleetTown');
  assert.match(await page.textContent('#fleetDesk'),/Trust 2/);
  assert.match(await page.textContent('#fleetDesk'),/1 completed/);
  if(!webgl){
    const town=startExplore(),p=town.people.find(o=>o.name==='Phil Berg');
    Object.assign(town,{minutes:760,x:p.x,z:p.z+1.55});
    await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,progress(town)]);
    await page.reload();await page.waitForSelector('#roamInteract:has-text("Talk")');
    await page.tap('#roamInteract');await page.waitForSelector('#roamToast:has-text("Shop-Vac")');
    await shot('barber');
    await page.waitForSelector('#roamToast.timber');
    assert.ok((await page.textContent('#roamToast')).includes(comebacks[p.name]));
    await shot('sweater');
    const motors=street.find(p=>p.store==='motors');
    const data=progress(startExplore()),{x,z}=motors;
    Object.assign(data,{x,z,stage:3,trail:[{x,z,lift:0}],companion:{x:x+1,z:z+1,heading:0}});
    data.targets[0]=data.targets[1]=data.relay.city=data.relay.unjammed=true;
    await page.tap('#roamPause');
    await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,data]);
    await page.reload();await page.waitForSelector('#roamInteract:has-text("Visit Timberline Motors")');
    await page.tap('#roamInteract');
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});await fit(page);
    }
    await page.getByRole('button',{name:/Vehicle garage/}).tap();
    await page.waitForSelector('#garage-title');
  }
  await page.close();assert.deepEqual(errors,[]);
  console.log('Mobile garage, shifting, stranded rider, trust and reload passed in '+(webgl?'WebGL':'Canvas'));
}
async function journeySeasonControls(){
  const page=await mobilePage(true);
  page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  await page.goto(url);
  await page.tap('#seasonPicker [data-season=summer]');
  await page.tap('#startLights');await page.tap('[data-light=journey]');
  await page.waitForSelector('button[data-j=season]:has-text("Summer")');
  await page.tap('button[data-j=map]');await page.tap('button[data-j=go-st-germain]');
  await page.waitForSelector('button[data-j=season]:has-text("Summer")');
  assert.ok(await page.isHidden('button[data-j=ride]'));
  await page.tap('button[data-j=season]');
  await page.waitForSelector('button[data-j=season]:has-text("Autumn")');
  assert.equal(await page.evaluate(()=>localStorage.getItem('northwoods.season')),'summer');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Journey honors the home season across towns and keeps tour adjustments local');
}
async function seasonControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore(),key='northwoods.valley.v1';
  if(webgl)page.setDefaultTimeout(120000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  const path=sledTrails[0].points,a=path[24],b=path[26],yaw=Math.atan2(b.x-a.x,a.z-b.z);
  Object.assign(s,{x:a.x,z:a.z,yaw,heading:yaw,minutes:720});
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data));
  },[key,progress(s)]);
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.png'});
  };
  const pick=id=>page.tap('#seasonPicker [data-season="'+id+'"]');
  const selected=id=>page.waitForSelector('#seasonPicker [data-season="'+id+'"][aria-pressed="true"]');
  await page.goto(url);
  await selected('winter');
  await pick('summer');
  await page.reload();await selected('summer');
  if(!webgl){
    for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[1280,720]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>document.fonts.ready);
      await shot('home-'+width);
      for(const el of await page.locator('#seasonPicker button,#roamNow,#firstMission,#startLights').all()){
        assert.ok(await el.evaluate(e=>{
          const r=e.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),width+' / '+await el.textContent());
      }
    }
    await page.tap('#seasonAuto');assert.equal(await page.getAttribute('#seasonAuto','aria-pressed'),'true');
    const press=await controller(page);
    await press(3);
    assert.equal(await page.getAttribute('#seasonAuto','aria-pressed'),'false');
    await pick('winter');await press(15);await selected('spring');
    await page.keyboard.press('ArrowRight');await selected('summer');
  }
  await page.setViewportSize({width:1080,height:680});
  for(const [id,dawn] of [['fall','06:45'],['spring','06:00'],['summer','05:15'],['winter','07:30']]){
    await pick(id);await selected(id);
    await page.waitForFunction(id=>{
      const hero=document.querySelector('#hero');
      return hero.complete&&hero.naturalWidth>0&&hero.currentSrc.endsWith('timber-'+id+'.webp');
    },id);
    await shot('title-'+id);
    await page.tap('#roamNow');await page.waitForSelector('#roamHud:visible');
    await page.waitForFunction(()=>!document.querySelector('#curtain').classList.contains('closed'));
    assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
    assert.deepEqual(errors,[]);
    await shot('forest-'+id);
    await page.tap('#openMap');await page.tap('#forecastToggle');
    assert.ok((await page.textContent('#later')).includes(dawn),id);
    if(!webgl&&id==='summer'){
      await page.tap('#later button:has-text("Thunderstorm")');
      await page.waitForSelector('#roamWeather:has-text("Thunderstorm"),#roamWeather:has-text("Sheltered")');
      await shot('summer-rain');
    }else await page.keyboard.press('m');
    await page.waitForSelector('#regionMap',{state:'hidden'});
    await page.tap('#roamPause');await page.tap('#roamExit');await selected(id);
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).x,key),a.x);
  }
  await page.close();
  if(!webgl){
    const guest=await mobilePage();
    await guest.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage');}}));
    await guest.goto(url);await guest.tap('#seasonPicker [data-season=spring]');
    const press=await controller(guest);
    await press(2);await guest.waitForSelector('#roamHud:visible');
    await guest.tap('#openMap');await guest.tap('#forecastToggle');
    assert.match(await guest.textContent('#wind'),/Spring/);
    await guest.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Four home selections, retained trail and seasonal forecasts passed in '+(webgl?'WebGL':'Canvas'));
}
async function ghostControls(webgl=false){
  async function arrive({x,z},yaw){
    const page=await mobilePage(webgl),s=startExplore();
    if(webgl)page.setDefaultTimeout(180000);
    page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
    Object.assign(s,{x,z,yaw,heading:yaw,minutes:1440});
    s.events.ufoWait=210;
    await page.addInitScript(data=>localStorage.setItem('northwoods.valley.v1',JSON.stringify(data)),progress(s));
    await page.setViewportSize({width:1120,height:720});
    await page.goto(url+'#explore');
    return page;
  }
  const shot=async (page,name)=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.png'});
  };
  const page=await arrive({x:196,z:-336},Math.PI/2);
  await page.waitForSelector('#roamToast.lowCaption:has-text("ticket")');
  assert.equal(await page.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  await shot(page,'usher');
  await page.tap('#roamVision');
  await page.waitForSelector('#roamVision[aria-pressed="true"]');
  await shot(page,'vision');
  await page.close();

  const trail=sledTrails[0].points,a=trail[24],b=trail[26];
  const woods=await arrive(a,Math.atan2(b.x-a.x,a.z-b.z));
  const reactions=['lumberjack','hiker','watcher','apparition','wolf'].flatMap(id=>ghostLines['ghost_'+id]);
  await woods.waitForFunction(lines=>lines.some(line=>document.querySelector('#roamToast').textContent.includes(line)),reactions);
  assert.equal(await woods.getAttribute('#world','data-renderer'),webgl?'webgl':'software');
  const caption=await woods.locator('#roamToast').boundingBox();
  assert.ok(caption.y>woods.viewportSize().height/2);
  await shot(woods,'woods');
  await woods.close();assert.deepEqual(errors,[]);
  console.log('Midnight theater and woodland sightings and Vision passed in '+(webgl?'WebGL':'Canvas'));
}
async function annabelleControls(webgl=false){
  const page=await mobilePage(webgl),s=startExplore(),key='northwoods.valley.v1';
  if(webgl)page.setDefaultTimeout(90000);
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.|WebGL: INVALID/.test(m.text()))errors.push(m.text());});
  const shot=async name=>{
    if(process.env.NORTHWOODS_PREVIEW)await page.screenshot({path:process.env.NORTHWOODS_PREVIEW+'/'+name+(webgl?'-gl':'')+'.png'});
  };
  Object.assign(s,{x:1493.67,z:1452,yaw:0,heading:0,minutes:750});
  await page.addInitScript(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,progress(s)]);
  await page.setViewportSize({width:1280,height:720});
  await page.goto(url+'#explore');
  await page.waitForSelector('#roamInteract:has-text("Say hi")');
  await page.waitForFunction(()=>!document.querySelector('#curtain').classList.contains('closed'));
  await shot('court');
  await page.setViewportSize({width:390,height:844});
  await page.waitForSelector('#roamInteract:visible');
  await shot('porch');
  await page.setViewportSize({width:844,height:390});
  await page.tap('#roamInteract');
  for(const who of ['Brandon','Amanda','Maple','Xena']){
    await page.waitForSelector('#roamToast b:has-text("'+who+'")');
    assert.match(await page.textContent('#roamToast'),/Hi/);
    if(who==='Maple')await shot('maple');
    if(who==='Xena')await shot('xena');
  }
  await page.tap('#roamPhoto');
  await page.waitForSelector('#roamCamera:visible');
  await shot('photo');
  await page.close();assert.deepEqual(errors,[]);
  console.log('Annabelle Court greetings and photo mode passed in '+(webgl?'WebGL':'Canvas'));
}
// Keep the local full run and the three CI jobs on the same list. Each
// group starts its own server and browser when run in a separate process.
export function selectChecks(args){
  const activities=[dartsControls,fishingControls,takeoverControls,stuntControls];
  const tours=[conoverReview,journeyChecks,winterLights];
  const groups={
    gameplay:[driftControls,junctionControls,touchRecovery,clinicControls,casinoControls,
      campControls,timberControls,...activities,feedbackChecks,winterLoadingRecovery,loadingRecovery,...tours],
    explore:[winterLightsGraphics,fieldControls],
    scenes:[allScenes]
  };
  if(!args.length)return Object.values(groups).flat();
  if(args[0]==='--group'){
    if(args.length!==2||!Object.hasOwn(groups,args[1]))throw new Error('Expected --group gameplay, explore or scenes');
    return groups[args[1]];
  }
  const webgl=check=>check.bind(null,true);
  const both=check=>[check,webgl(check)];
  const targeted={
    '--gps':[gpsControls],'--gps-webgl':[webgl(gpsControls)],
    '--seasons':[seasonControls],'--seasons-webgl':[webgl(seasonControls)],
    '--season-journey':[journeySeasonControls],
    '--ghosts':[ghostControls],'--ghosts-webgl':[webgl(ghostControls)],
    '--annabelle':[annabelleControls],'--annabelle-webgl':[webgl(annabelleControls)],
    '--garage':[garageControls],'--garage-webgl':[webgl(garageControls)],
    '--trails':[sledTrailControls],'--trails-webgl':[webgl(sledTrailControls)],
    '--outings':[outingControls],'--outings-webgl':[webgl(outingControls)],
    '--drift':[driftControls],'--drift-webgl':[webgl(driftControls)],
    '--junction':[junctionControls],'--junction-webgl':[webgl(junctionControls)],
    '--flight':[flightControls],'--touch':both(touchRecovery),'--clinic':[clinicControls],
    '--casino':[casinoControls],'--camp':[campControls],'--timber':[timberControls],
    '--darts':[dartsControls],'--fishing':[fishingControls],'--controls':[touchRecovery,fieldControls],
    '--scenes':groups.scenes,'--takeover':both(takeoverControls),'--stunts':both(stuntControls),
    '--loading':[winterLoadingRecovery,loadingRecovery],'--feedback':[feedbackChecks],
    '--lights':[feedbackChecks,winterLoadingRecovery,...tours,winterLightsGraphics],
    '--field':[...activities,feedbackChecks,...tours,fieldControls]
  };
  if(args.length!==1||!Object.hasOwn(targeted,args[0]))throw new Error('Unknown browser selection '+args.join(' '));
  return targeted[args[0]];
}

async function run(args){
  const checks=selectChecks(args.filter(arg=>arg!=='--list'));
  if(args.includes('--list')){
    for(const check of checks)console.log(check.name.replace(/^bound /,'WebGL '));
    return;
  }
  const {chromium}=await import('playwright');
  const server=northwoodsServer(services);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  server.unref();
  url='http://127.0.0.1:'+server.address().port+'/';
  pagesURL=url+'northwoods/';
  const executablePath=process.env.CHROME_PATH||(existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
  try{
    browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
    for(const check of checks)await check();
    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();
    await new Promise(done=>{server.close(done);server.closeAllConnections();});
    console.log('Closed browser and test server');
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run(process.argv.slice(2));
