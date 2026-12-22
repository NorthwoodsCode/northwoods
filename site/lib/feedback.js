export const contactEmail='bsc_pro@protonmail.com';
export const commentLimit=500;
const invitationKey='northwoods.ratingOffered.v1';
const modes={wake:'Title screen',explore:'Explore',run:'Arcade run',lights:'Winter Lights',machine:'Systems',pack:'Pack'};

// Only fixed game labels enter the subject. Keep the player's words in the
// encoded body, even when they contain newlines or look like mail headers.
export function feedbackDraft(stars,comment,scene,version){
  if(!Number.isInteger(stars)||stars<1||stars>5)throw new RangeError('Choose 1 to 5 stars');
  const mode=modes[scene]??'Northwoods';
  const build=/^[a-f0-9]{7,40}$/i.test(version)?version.slice(0,7):'local';
  const subject='Northwoods · '+stars+'/5 stars · '+mode;
  const note=comment.slice(0,commentLimit).trim().replace(/\r\n?|\n/g,'\r\n');
  const body=['Northwoods feedback',stars+'/5 stars · '+mode+' · Build '+build].join('\r\n')+(note?'\r\n\r\n'+note:'');
  const query=new URLSearchParams({subject,body}).toString().replaceAll('+','%20');
  return {body,href:'mailto:'+contactEmail+'?'+query};
}

const star=n=>`<label class="rating-star">
  <input type="radio" name="rating" value="${n}" aria-label="${n} star${n===1?'':'s'}" required>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 8.38 22 9.4 16.94 14.4 18.2 21.46 12 18.04 5.8 21.46 2 9.4 9 8.38Z"/></svg>
</label>`;

// Pause menus and mission summaries can be opened with a controller.
// Consume the opening press and close on release so B cannot also resume play.
function controlRating(form,dialog){
  const inputs=[...form.querySelectorAll('input')];
  const buttons=()=>Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')?.buttons.map(b=>b.pressed)??[];
  let last=buttons(),closing;
  function poll(){
    if(!dialog.open||!form.isConnected)return;
    const down=buttons(),tap=i=>down[i]&&!last[i];
    const current=document.activeElement;
    if(closing!=null){
      if(!down[closing]){dialog.close();return;}
    }else if(tap(1))closing=1;
    else if(tap(14)||tap(15)){
      const index=inputs.findIndex(input=>input.checked);
      const next=inputs[Math.min(4,Math.max(0,index+(tap(14)?-1:1)))];
      next.focus();next.click();
    }else if(tap(12)||tap(13)){
      const options=[form.querySelector(':checked')??inputs[0],...form.querySelectorAll('a[href],button:enabled')];
      const i=options.indexOf(current);
      options[(i+options.length+(tap(12)?-1:1))%options.length].focus();
    }else if(tap(0)&&form.contains(current)){
      if(current.id==='cancelFeedback')closing=0;
      else current.click();
    }
    last=down;
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}

export function feedback(openPanel,dialog){
  const version=document.querySelector('meta[name="northwoods-build"]')?.content;
  let offered=false;
  try{offered=localStorage.getItem(invitationKey)==='1';}catch{}
  function remember(){
    offered=true;
    try{localStorage.setItem(invitationKey,'1');}catch{}
  }

  function open(scene){
    const panel=openPanel('Northwoods / '+modes[scene],'Rate Northwoods');
    panel.innerHTML=`<form id="feedback" autocomplete="off">
      <div class="line"><strong id="ratingQuestion">How was your trip?</strong><span id="ratingText" role="status"></span></div>
      <div class="rating-stars" role="radiogroup" aria-required="true" aria-labelledby="ratingQuestion">${[1,2,3,4,5].map(star).join('')}</div>
      <div class="line"><label for="comments">Comments <small>(optional)</small></label><small id="commentCount"></small></div>
      <textarea id="comments" rows="3" maxlength="${commentLimit}" placeholder="What worked? What could be better?" aria-describedby="commentCount"></textarea>
      <small id="delivery">Send the draft from your email app to <b>${contactEmail}</b>. Brandon will see your email address.</small>
      <div class="actions">
        <a class="primary" id="emailFeedback" aria-describedby="delivery">Open email ↗</a>
        <button type="button" class="secondary" id="copyFeedback">Copy feedback</button>
        <button type="button" id="cancelFeedback">Not now</button>
      </div>
      <p id="feedbackStatus" role="status" hidden></p>
      <textarea id="manualCopy" aria-label="Feedback to copy" rows="4" readonly hidden></textarea>
    </form>`;
    const form=panel.querySelector('form'),stars=[...form.querySelectorAll('.rating-star')];
    const notes=form.querySelector('#comments'),mail=form.querySelector('#emailFeedback');
    const copy=form.querySelector('#copyFeedback'),manual=form.querySelector('#manualCopy');
    const rating=form.querySelector('#ratingText'),count=form.querySelector('#commentCount');
    const status=form.querySelector('#feedbackStatus');
    let draft;
    function highlight(n){
      stars.forEach((label,i)=>label.classList.toggle('lit',i<n));
    }
    function update(){
      const n=Number(form.elements.rating.value);
      highlight(n);
      rating.textContent=n?n+' / 5':'Choose a star';
      count.textContent=notes.value.length+' / '+commentLimit;
      status.hidden=manual.hidden=true;
      draft=n?feedbackDraft(n,notes.value,scene,version):null;
      if(draft)mail.href=draft.href;
      else mail.removeAttribute('href');
      mail.setAttribute('aria-disabled',String(!draft));
      copy.disabled=!draft;
    }
    function message(text){
      status.hidden=false;status.textContent=text;
    }
    stars.forEach((label,i)=>{
      label.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i+1);};
      label.onpointerleave=()=>highlight(Number(form.elements.rating.value));
    });
    form.oninput=update;
    form.onsubmit=e=>e.preventDefault();
    mail.onclick=e=>{
      if(!draft){e.preventDefault();return;}
      remember();
      message('Finish sending in your email app. Timber has no thumbs. If the app didn’t open, use Copy feedback.');
    };
    copy.onclick=async()=>{
      const selected=draft;
      try{
        await navigator.clipboard.writeText(selected.body);
        if(selected!==draft)return;
        remember();
        message('Copied. Paste the report into a message to '+contactEmail+'.');
      }catch{
        if(selected!==draft)return;
        message('Copy the selected text below and email it to '+contactEmail+'.');
        manual.value=selected.body;manual.hidden=false;manual.focus();manual.select();
      }
    };
    form.querySelector('#cancelFeedback').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>form.remove(),{once:true});
    update();
    form.querySelector('input').focus({preventScroll:true});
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
