import {seasons,seasonIndex} from './seasons.js';

export function seasonPicker(){
  const root=document.getElementById('seasonPicker'),auto=document.getElementById('seasonAuto');
  const hero=document.getElementById('hero'),portrait=hero.parentNode.querySelector('source');
  const buttons=Array.from(root.querySelectorAll('[data-season]'));
  const key='northwoods.season';
  let choice=null;
  try{
    const saved=localStorage.getItem(key);
    if(saved==='auto'||seasons.some(p=>p.id===saved))choice=saved;
  }catch{/* In private browsing the choice can stay in memory. */}
  function show(){
    const index=seasonIndex(choice),{id,name}=seasons[index];
    document.body.dataset.season=id;
    for(const [i,button] of buttons.entries())button.setAttribute('aria-pressed',i===index);
    auto.setAttribute('aria-pressed',choice==='auto');
    auto.title='Follow Wisconsin seasons · '+seasons[seasonIndex('auto')].name;
    root.querySelector('output').textContent=name+(choice==='auto'?' · Wisconsin calendar':'');
    const src='assets/timber-'+id+'.webp';
    if(hero.getAttribute('src')!==src){
      hero.src=src;
      portrait.srcset=index?src:'assets/timber-portrait.webp';
    }
    return index;
  }
  function select(id){
    choice=id;
    try{localStorage.setItem(key,id);}catch{/* Session only. */}
    show();
  }
  function step(delta){
    const button=buttons[(seasonIndex(choice)+delta+buttons.length)%buttons.length];
    button.focus({preventScroll:true});button.click();
  }
  for(const button of buttons)button.onclick=()=>select(button.dataset.season);
  auto.onclick=()=>select(choice==='auto'?seasons[seasonIndex(choice)].id:'auto');
  root.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1);
    }
  };
  show();
  return {step,show,preference:()=>choice===null?null:seasonIndex(choice)};
}
