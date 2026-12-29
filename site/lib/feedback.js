import {modes,categories,commentLimit,validReport} from './feedback-data.js';

const invitationKey='northwoods.ratingOffered.v1';
function reportId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}
const buttons=()=>Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')?.buttons.map(b=>b.pressed)??[];

const star=n=>`<label class="rating-star">
  <input type="radio" name="rating" value="${n}" aria-label="${n} star${n===1?'':'s'}">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 8.38 22 9.4 16.94 14.4 18.2 21.46 12 18.04 5.8 21.46 2 9.4 9 8.38Z"/></svg>
</label>`;

// Consume the opening press and close on release so B cannot also resume play.
function controlRating(form,dialog){
  let last=buttons(),closing;
  function poll(){
    if(!dialog.open||!form.isConnected)return;
    const down=buttons(),tap=i=>down[i]&&!last[i];
    const current=document.activeElement;
    if(closing!=null){
      if(!down[closing]){dialog.close();return;}
    }else if(tap(1))closing=1;
    else if(tap(14)||tap(15)){
      const row=current.name==='category'?'category':'rating';
      const inputs=[...form.querySelectorAll('input:enabled[name='+row+']')];
      const index=inputs.findIndex(input=>input.checked);
      const next=inputs[Math.min(inputs.length-1,Math.max(0,index+(tap(14)?-1:1)))];
      if(next){next.focus();next.click();}
    }else if(tap(12)||tap(13)){
      const options=[form.querySelector('[name=category]:checked:enabled'),
        form.querySelector('[name=rating]:checked:enabled')??form.querySelector('[name=rating]:enabled'),
        ...form.querySelectorAll('button:enabled:not([hidden])')].filter(Boolean);
      const i=options.indexOf(current);
      options[(i+options.length+(tap(12)?-1:1))%options.length]?.focus();
    }else if(tap(0)&&form.contains(current)){
      if(current.id==='cancelFeedback')closing=0;
      else current.click();
    }
    last=down;
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}

async function send(endpoint,draft){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(draft),credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
    if(response.status===429)return 'Too many attempts. Wait a minute, then retry.';
    if(response.ok&&(await response.json()).id===draft.id)return '';
  }catch{/* The server may have committed the report before the connection dropped. */}
  finally{clearTimeout(timer);}
  return 'Couldn’t confirm delivery. Your draft is here. Retry or copy it.';
}

export function feedback(openPanel,dialog,details){
  const version=document.querySelector('meta[name="northwoods-build"]')?.content;
  const build=/^[a-f0-9]{7,40}$/i.test(version)?version.slice(0,7).toLowerCase():'local';
  const endpoint=document.querySelector('meta[name="northwoods-feedback"]')?.content;
  let controls='Keyboard / mouse',offered=false;
  document.addEventListener('pointerdown',e=>{controls=e.pointerType==='touch'?'Touch':'Keyboard / mouse';},true);
  document.addEventListener('keydown',()=>{controls='Keyboard / mouse';},true);
  try{offered=localStorage.getItem(invitationKey)==='1';}catch{}
  function remember(){
    offered=true;
    try{localStorage.setItem(invitationKey,'1');}catch{}
  }

  // Preserve uncertain deliveries in memory, including their original context and ID.
  const attempts=new Map();
  function open(scene){
    const panel=openPanel('Northwoods','Rate Northwoods');
    const prior=attempts.get(scene);
    const draft=prior?.draft??{id:reportId(),build,mode:modes[scene],...details(scene),
      controls:buttons().some(Boolean)?'Controller':controls,category:'General',rating:null,comment:''};
    panel.innerHTML=`<form id="feedback" autocomplete="off">
      <div class="feedback-categories" role="radiogroup" aria-label="Category">
        ${categories.map(c=>`<label><input type="radio" name="category" value="${c}">${c}</label>`).join('')}
      </div>
      <div class="line"><strong id="ratingQuestion">How was your trip?</strong><span id="ratingText" role="status"></span></div>
      <div class="rating-stars" role="radiogroup" aria-labelledby="ratingQuestion">${[1,2,3,4,5].map(star).join('')}</div>
      <div class="line"><label for="comments">Comments <small id="noteHint"></small></label><small id="commentCount"></small></div>
      <textarea id="comments" rows="3" maxlength="${commentLimit}" aria-describedby="commentCount"></textarea>
      <small id="gameDetails"></small>
      <small id="delivery"></small>
      <p id="feedbackStatus" role="status" hidden></p>
      <textarea id="manualCopy" aria-label="Feedback to copy" rows="4" readonly hidden></textarea>
      <div class="actions">
        <button type="submit" class="primary" id="submitFeedback">Submit feedback</button>
        <button type="button" class="secondary" id="copyFeedback">Copy feedback</button>
        <button type="button" id="cancelFeedback">Not now</button>
      </div>
    </form>`;
    const form=panel.querySelector('form'),stars=[...form.querySelectorAll('.rating-star')];
    const notes=form.querySelector('#comments'),submit=form.querySelector('#submitFeedback');
    const copy=form.querySelector('#copyFeedback'),manual=form.querySelector('#manualCopy');
    const rating=form.querySelector('#ratingText'),count=form.querySelector('#commentCount');
    const status=form.querySelector('#feedbackStatus'),cancel=form.querySelector('#cancelFeedback');
    const context=[scene==='explore'?'Open world':draft.mode,draft.area,'Build '+draft.build,draft.renderer,draft.graphics,draft.controls].join(' · ');
    form.querySelector('#gameDetails').textContent=context;
    form.querySelector('#delivery').textContent=endpoint?
      'Stored privately for 180 days. No email or save file included. Leave out personal details.':
      'Submissions are off in this build. You can still copy your feedback.';
    form.elements.category.value=draft.category;
    if(draft.rating)form.elements.rating.value=String(draft.rating);
    notes.value=draft.comment;
    submit.hidden=!endpoint;
    copy.hidden=Boolean(endpoint);
    if(!endpoint)copy.className='primary';
    function highlight(n){
      stars.forEach((label,i)=>label.classList.toggle('lit',i<n));
    }
    function update(){
      const {rating:n,category}=draft;
      highlight(n);
      rating.textContent=n?n+' / 5':'Optional';
      count.textContent=notes.value.length+' / '+commentLimit;
      notes.required=category!=='General';
      form.querySelector('#noteHint').textContent=notes.required?'(required)':n?'(optional)':'or pick a star';
      notes.placeholder=category==='Bug'?'What happened? How can we reproduce it?':
        category==='Suggestion'?'What would you like to see?':'What worked? What could be better?';
      submit.disabled=copy.disabled=!validReport(draft);
    }
    function message(text){
      status.hidden=false;status.textContent=text;
    }
    stars.forEach((label,i)=>{
      label.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i+1);};
      label.onpointerleave=()=>highlight(draft.rating);
    });
    form.oninput=()=>{
      if(attempts.has(scene)){
        attempts.delete(scene);
        draft.id=reportId();
      }
      draft.rating=Number(form.elements.rating.value)||null;
      draft.category=form.elements.category.value;
      draft.comment=notes.value;
      status.hidden=manual.hidden=true;
      submit.textContent='Submit feedback';
      update();
    };
    async function pending(attempt){
      for(const field of form.querySelectorAll('input,textarea,button:not(#cancelFeedback)'))field.disabled=true;
      submit.textContent='Sending…';
      manual.hidden=status.hidden=true;
      const error=await attempt.result;
      if(!error){attempts.delete(scene);remember();}
      if(!form.isConnected||!dialog.open)return;
      if(!error){
        form.replaceChildren(status,cancel);
        message('Feedback received. I’ll tell the developer. He’s probably fishing. — Timber');
        cancel.textContent='Done';
        cancel.className='primary';
        cancel.focus();
      }else{
        for(const field of form.elements)field.disabled=false;
        message(error);
        submit.textContent='Retry';
        copy.hidden=false;
        submit.focus();
      }
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if(!endpoint||submit.disabled||!validReport(draft))return;
      const attempt={draft,result:send(endpoint,draft)};
      attempts.set(scene,attempt);
      pending(attempt);
    };
    copy.onclick=async()=>{
      const body=['Northwoods · '+draft.category+(draft.rating?' · '+draft.rating+'/5 stars':''),context,draft.comment].join('\n').trim();
      try{
        await navigator.clipboard.writeText(body);
        message('Copied. Keep this text for later.');
      }catch{
        message('Copy the selected text below.');
        manual.value=body;manual.hidden=false;manual.focus();manual.select();
      }
    };
    cancel.onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>form.remove(),{once:true});
    update();
    (form.querySelector('[name=rating]:checked')??form.querySelector('[name=rating]')).focus({preventScroll:true});
    if(prior)pending(prior);
    controlRating(form,dialog);
  }

  // Only append an invitation to a completed mission. Never interrupt play
  // or store the rating, email or free text in a campaign save.
  function invite(parent,scene){
    if(offered)return;
    remember();
    const row=document.createElement('div');
    row.className='rating-invite';
    row.innerHTML='<button type="button" aria-haspopup="dialog"><span aria-hidden="true">★</span> Rate Northwoods</button>'+
      '<button type="button" aria-label="Dismiss rating invitation">×</button>';
    const [rate,dismiss]=row.children;
    function hide(){
      row.remove();
      parent.querySelector('button')?.focus({preventScroll:true});
    }
    dismiss.onclick=hide;
    rate.onclick=()=>{hide();open(scene);};
    parent.append(row);
  }
  return {open,invite};
}
