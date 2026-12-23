import {weapons} from './mechanics.js';

// A quick tap still cycles. Holding uses wall time so the slow-motion
// simulation and low frame rates do not change the gesture.
export function weaponWheel(button,overlay,equip){
  const ring=overlay.querySelector('.weapon-ring'),choices=[...ring.querySelectorAll('button:not(.wheel-center)')];
  const title=overlay.querySelector('strong'),detail=overlay.querySelector('small');
  const uses=['Precision beam','Rapid fire','Melts ice'];
  let timer,owner=null,index=0;
  function choose(i){
    const next=(i+choices.length)%choices.length;
    if(next===index&&!overlay.hidden)return;
    index=next;
    choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===index)));
    ring.style.setProperty('--arc',index*120+'deg');
    title.textContent=weapons[index].name;
    detail.textContent=uses[index];
  }
  function begin(source,selected){
    if(owner!==null)return;
    owner=source;index=selected;
    timer=setTimeout(()=>{
      choose(index);overlay.hidden=false;
      button.setAttribute('aria-expanded','true');
    },220);
  }
  function cancel(){
    clearTimeout(timer);owner=null;overlay.hidden=true;
    button.setAttribute('aria-expanded','false');
  }
  function confirm(){
    const next=overlay.hidden?(index+1)%choices.length:index;
    cancel();equip(next);
  }
  function release(source,cancelled=false){
    if(owner!==source)return;
    if(cancelled)return cancel();
    // Lift a thumb after a long press, then tap any sector.
    if(typeof source==='number'&&!overlay.hidden){owner='touch';return;}
    confirm();
  }
  function direction(x,y){
    if(Math.hypot(x,y)>.37)choose(Math.round(Math.atan2(x,-y)*choices.length/(2*Math.PI)));
  }
  function key(e){
    if(overlay.hidden)return false;
    if(e.code==='Escape'){cancel();return true;}
    if(e.code==='Enter'||e.code==='Space'){
      if(e.target.closest('.wheel-center'))cancel();
      else confirm();
      return true;
    }
    if(/^Digit[123]$/.test(e.code))choose(Number(e.code.at(-1))-1);
    else if(['ArrowLeft','ArrowUp'].includes(e.code))choose(index-1);
    else if(['ArrowRight','ArrowDown','Tab'].includes(e.code))choose(index+1);
    else return !['KeyP','KeyM','KeyF'].includes(e.code);
    return true;
  }
  choices.forEach((b,i)=>{
    b.onclick=()=>{choose(i);confirm();};
    b.onfocus=()=>choose(i);
  });
  function point(e){
    const r=ring.getBoundingClientRect();
    direction((e.clientX-r.left)*2/r.width-1,(e.clientY-r.top)*2/r.height-1);
  }
  overlay.onpointermove=point;
  overlay.onclick=e=>{
    if(e.target===overlay||e.target.closest('.wheel-center'))cancel();
    else if(e.target===ring){point(e);confirm();}
  };
  return {begin,release,cancel,direction,key,confirm,
    get open(){return !overlay.hidden;},
    get pad(){return owner==='pad';}
  };
}
