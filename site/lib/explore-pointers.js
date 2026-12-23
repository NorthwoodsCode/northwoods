// Each held control belongs to one pointer. Listen above the HUD so an
// interrupted capture or a disappearing button can't swallow its release.
export function explorePointers(){
  const held=new Map();
  function finish(id,up=false){
    const contact=held.get(id);
    if(!contact)return;
    held.delete(id);
    contact.end(up);
  }
  window.addEventListener('pointerdown',e=>{
    // IDs can be reused. A new primary touch also starts a fresh gesture.
    finish(e.pointerId);
    if(e.pointerType==='touch'&&e.isPrimary){
      for(const [id,p] of held)if(p.touch)finish(id);
    }
  },true);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    window.addEventListener(type,e=>finish(e.pointerId,type==='pointerup'),true);
  }
  window.addEventListener('pointermove',e=>{
    const p=held.get(e.pointerId);
    if(!p)return;
    if(!p.touch&&!e.buttons)finish(e.pointerId);
    else p.move?.(e);
  },true);
  // Touch identifiers and pointer IDs aren't interchangeable. If the OS
  // drops pointerup, check which controls still have fingers on them.
  function reconcile(e){
    if(!held.size)return;
    const touches=Array.from(e.touches);
    for(const [id,p] of held){
      if(p.touch&&!touches.some(t=>p.target.contains(t.target)))finish(id);
    }
  }
  for(const type of ['touchend','touchcancel']){
    window.addEventListener(type,reconcile,{capture:true,passive:true});
  }
  function hold(e,end,move,multi=false){
    const target=e.currentTarget;
    // A second press on the same control can always reclaim it.
    if(!multi)for(const [id,p] of held)if(p.target===target)finish(id);
    const p={target,touch:e.pointerType==='touch',end,move,captured:false};
    held.set(e.pointerId,p);
    try{
      target.setPointerCapture(e.pointerId);
      p.captured=target.hasPointerCapture(e.pointerId);
    }
    catch{/* Window listeners still handle motion and release. */}
  }
  // Even if no end events arrive, the browser may have released capture.
  // A stationary thumb can legitimately hold a control indefinitely.
  function checkCapture(){
    for(const [id,p] of held)if(p.captured&&!p.target.hasPointerCapture(id))finish(id);
  }
  function clear(){
    for(const id of held.keys())finish(id);
  }
  return {hold,clear,checkCapture};
}
