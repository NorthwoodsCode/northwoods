// The live map has its own camera. Manual zoom stays fixed at speed and
// transfers between the small and large displays without moving the pin.
export const minRange=18,maxRange=340;
export function autoRange(s,target,guide){
  const range=s.sled?Math.min(158,66+s.pace*2.8):76;
  if(guide){
    const turn=guide.turnDistance,stop=guide.remaining;
    // Keep enough ground in front of a fast vehicle to see the exit
    // through the junction. Only tighten at the destination on approach.
    const floor=s.sled?Math.min(65,24+s.pace*1.4):22;
    return Math.min(range,Math.max(floor,Math.min(turn*1.45+14,stop*1.35+8)));
  }
  if(!s.sleds.includes(target))return range;
  return Math.min(range,Math.max(22,Math.hypot(target.x-s.x,target.z-s.z)*1.25));
}
export function updateRange(s,target,guide,view){
  const auto=autoRange(s,target,guide);
  const elapsed=s.time-view.zoomTime;
  const blend=elapsed>=0&&elapsed<1?1-Math.exp(-elapsed*5):1;
  view.range=view.manual??(view.range+(auto-view.range)*blend||auto);
  view.zoomTime=s.time;
}
export function zoomRange(range,direction){
  return Math.min(maxRange,Math.max(minRange,Math.round(range*(direction>0?2/3:1.5))));
}

export function minimapControls(){
  const get=id=>document.getElementById(id);
  const dock=get('miniDock'),canvas=get('minimap'),expand=get('miniExpand');
  const controls=get('miniTools'),orient=get('miniOrient'),auto=get('miniAuto');
  const closer=get('miniIn'),farther=get('miniOut');
  const view={expanded:false,headingUp:false,manual:null,range:76};
  try{view.headingUp=localStorage.getItem('northwoods.mapHeading')==='true';}catch{}
  function display(){
    dock.classList.toggle('expanded',view.expanded);
    controls.hidden=!view.expanded;
    expand.setAttribute('aria-expanded',String(view.expanded));
    const title=(view.expanded?'Collapse':'Expand')+' minimap';
    expand.setAttribute('aria-label',title);expand.title=title+' (Z)';
    expand.querySelector('path').setAttribute('d',view.expanded?
      'M4 10h6V4M14 20v-6h6M4 4l6 6m4 4 6 6':'M4 10V4h6M14 20h6v-6M4 4l6 6m4 4 6 6');
    const size=view.expanded?640:220;
    if(canvas.width!==size)canvas.width=canvas.height=size;
    orient.setAttribute('aria-pressed',String(view.headingUp));
    orient.title=view.headingUp?'Use north up (O)':'Rotate with heading (O)';
    auto.setAttribute('aria-pressed',String(view.manual===null));
    auto.textContent=view.manual===null?'Auto':view.manual+' m';
    closer.disabled=view.manual===minRange;
    farther.disabled=view.manual===maxRange;
  }
  function zoom(direction){
    view.manual=zoomRange(view.manual??view.range,direction);display();
  }
  expand.onclick=()=>{view.expanded=!view.expanded;display();};
  closer.onclick=()=>zoom(1);farther.onclick=()=>zoom(-1);
  auto.onclick=()=>{view.manual=null;display();};
  orient.onclick=()=>{
    view.headingUp=!view.headingUp;
    try{localStorage.setItem('northwoods.mapHeading',String(view.headingUp));}catch{}
    display();
  };
  dock.addEventListener('wheel',e=>{
    if(!e.deltaY||e.ctrlKey)return;
    e.preventDefault();e.stopPropagation();zoom(-e.deltaY);
  },{passive:false});
  const keys={KeyZ:expand,BracketRight:closer,BracketLeft:farther,Digit0:auto,KeyO:orient};
  display();
  return {view,key(e){
    const button=keys[e.code];
    if(!button||e.ctrlKey||e.metaKey||e.altKey)return false;
    e.preventDefault();
    if(!e.repeat)button.click();
    return true;
  }};
}
