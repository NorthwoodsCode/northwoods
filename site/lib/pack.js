import {addNote,howlFragment,maxNotes,payloadInfo,readHowl,timeline,validCall} from './mechanics.js';

export function createPack($,air,audio,open,active) {
  const rhythm=$('wave'), howl=$('howl'), id=crypto.getRandomValues(new Uint32Array(2)).join('-');
  const bars=Array.from({length:48},()=>rhythm.appendChild(document.createElement('i')));
  const scheduled=new Set();
  const relay=!!(document.querySelector('meta[name=northwoods-relay]')&&window.EventSource);
  const hint=$('rhythmHint').textContent;
  let call=[],start=null,up=0,listening=false,source,channel,room='',online=false,peers=0,pending=null;
  function after(fn,delay){
    const ref=setTimeout(()=>{scheduled.delete(ref);fn();},delay);scheduled.add(ref);
  }
  function cancel(){
    for(const ref of scheduled)clearTimeout(ref);
    scheduled.clear();howl.classList.remove('held');
    start=null;listening=false;air.clear();
  }
  function showNotes() {
    const notes=timeline(call);
    const info=payloadInfo(call);
    $('bytes').textContent=call.length+' pulse'+(call.length===1?'':'s')+' · '+info.bytes+' B JSON';
    const n=notes.at(-1), total=n.offset+n.length;
    bars.forEach((b,i)=>{
      const pos=i*total/bars.length;
      const part=notes.find(p=>pos>=p.offset && pos<p.offset+p.length);
      b.style.height=(part?4+40*Math.sin(Math.PI*(pos-part.offset)/part.length)**.5:2)+'px';
    });
    $('packet').disabled=$('replay').disabled=false;
    linkLabel();
  }
  function echo(fromPeer=false){
    if(!validCall(call)||!active())return;
    listening=false;
    $('packStatus').textContent=fromPeer?'A visitor is calling':'The pack answers';
    for(const note of timeline(call)){
      after(()=>{
        air.ping(performance.now(),note.length);audio.howl(note.length,fromPeer?-.65:.45);
      },note.offset);
    }
    const last=timeline(call).at(-1);
    after(()=>{$('packStatus').textContent='Signal received';},last.offset+last.length+940);
  }
  function emit(){
    const signal={id,call};
    if(online) {
      fetch('./pack/'+room,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(signal)})
        .then(r=>{if(!r.ok)throw Error();})
        .catch(()=>{$('bytes').textContent='Local replay · relay unavailable';});
    }else channel?.postMessage(signal);
    echo();
  }
  function end(){
    if(start===null)return;
    const born=start;start=null;up=performance.now();
    addNote(call,born-lastEnd,up-born);howl.classList.remove('held');
    lastEnd=up;
    showNotes();audio.howl(up-born,0);
    if(call.length>=maxNotes)emit();
    else after(emit,820);
  }
  let lastEnd=0;
  function begin(){
    if(!active()||start!==null)return;
    if(location.hash.startsWith('#howl/')){hash('');sharedHint(false);}
    if(!listening||performance.now()-up>820)call=[];
    cancel();start=performance.now();listening=true;
    $('packStatus').textContent='Recording rhythm';howl.classList.add('held');
    $('bytes').textContent='Listening · up to 8 pulses';
    $('replay').disabled=$('packet').disabled=true;
    after(end,1400);
  }
  howl.onpointerdown=e=>{if(e.button===0){howl.setPointerCapture(e.pointerId);begin();}};
  howl.onpointerup=howl.onpointercancel=howl.onlostpointercapture=end;
  howl.onclick=e=>{if(e.detail===0 && performance.now()-up>160){begin();end();}};
  $('replay').onclick=()=>{cancel();echo();};
  $('packet').onclick=()=>{
    const p=open('Telemetry / local simulation','Your signal');
    const {body,bytes}=payloadInfo(call);
    p.innerHTML='<p>Each pair is a pause and a howl duration, in 10 ms ticks. Only the rhythm is captured. No microphone is used.</p><pre></pre><p>Compare the size of your call with a compact binary representation.</p><output></output><small>Payload only. Network headers and sender ID are excluded. Live calls use JSON. Replay links use hex-encoded timing pairs.</small>';
    p.querySelector('pre').textContent=body;
    p.querySelector('output').textContent='JSON · '+bytes+' bytes\nUint8 · '+new Uint8Array(call.flat()).byteLength+' bytes';
  };
  function receive(data){
    if(!active()||listening||!data||data.id===id||!validCall(data.call))return;
    // Tabs sharing the static build usually take turns being visible.
    if(document.hidden){pending=data;return;}
    cancel();call=data.call;showNotes();echo(true);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&pending){const message=pending;pending=null;receive(message);}
  });
  function linkLabel(){
    const action=relay?'Join a pack ↗':validCall(call)?'Share howl ↗':'Try two tabs ↗';
    $('link').textContent=!room?action:online?'Pack · '+peers+' online':channel?'Local pack':source?.readyState===2?'Retry pack':'Connecting…';
  }
  function leave(){
    pending=null;source?.close();channel?.close();source=channel=null;room='';online=false;peers=0;linkLabel();
  }
  function join(token){
    leave();room=token;
    if(relay){
      const stream=new EventSource('./pack/'+room);source=stream;
      stream.onmessage=e=>{
        if(source!==stream)return;
        const data=JSON.parse(e.data);
        if(data.count){online=true;peers=data.count;linkLabel();}
        else receive(data);
      };
      stream.onerror=()=>{if(source===stream){online=false;linkLabel();}};
    }else if(window.BroadcastChannel){
      channel=new BroadcastChannel('howl-'+room);channel.onmessage=e=>receive(e.data);
    }else{
      leave();$('packStatus').textContent='Sharing unavailable in this browser';
    }
    linkLabel();
  }
  function hash(token){
    history.replaceState(null,'',location.pathname+location.search+(token?'#pack/'+token:''));
  }
  function copyControl(panel,value){
    const input=panel.querySelector('input');
    input.value=value;input.onclick=()=>input.select();
    const copy=panel.querySelector('button');
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(value);copy.textContent='Copied';}
      catch{input.select();copy.textContent='Select and copy';}
    };
  }
  function sharedHint(ready){
    $('rhythmHint').textContent=ready?
      'Turn on sound and press Replay. Tap Howl to record your reply.':hint;
    $('replay').className=ready?'primary':'secondary';
    $('howl').className=ready?'secondary':'primary';
  }
  $('link').onclick=()=>{
    if(!relay&&!room&&validCall(call)){
      const p=open('Wake the Pack','Share your howl');
      p.innerHTML='<p>Send this replay to anyone. The link contains only your rhythm. They can play it and send their own reply.</p><label for="shareUrl">Replay link</label><input id="shareUrl" readonly type="text"><div class="actions"><button class="primary">Copy link</button><button class="secondary" id="localTabs">Try two tabs</button></div>';
      copyControl(p,location.origin+location.pathname+howlFragment(call));
      $('localTabs').onclick=()=>{$('close').click();invite();};
    }else invite();
  };
  function invite(){
    if(room && source?.readyState===2)join(room);
    if(!room){
      const bytes=crypto.getRandomValues(new Uint8Array(16));
      const token=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
      join(token);if(!room)return;hash(token);
    }
    const p=open('Multiplayer / call and response','Join a pack');
    p.innerHTML='<p></p><label for="invite">Invite link</label><input type="text" readonly id="invite"><div class="actions"><button class="primary">Copy invite</button><button class="secondary">Leave pack</button></div><small>Anyone with this link can join. Only rhythm timings and a temporary sender ID are shared while in the pack scene.</small>';
    if(channel){
      p.querySelector('small').textContent='Live calls stay in this browser. To share a replay with anyone, leave the pack and record a howl.';
    }
    const localHost=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
    p.querySelector('p').textContent=channel?
      'Open this link in another tab of this browser to exchange calls. This static edition uses local tabs only.':
      'Open this link in another '+(localHost?'browser on this computer':'browser connected to this server')+'. Stay in the pack scene and send a rhythm for the other player to hear and see.';
    sharedHint(false);
    copyControl(p,location.href);
    const exit=p.querySelectorAll('button')[1];
    exit.onclick=()=>{leave();hash('');$('close').click();};
  }
  function enter(){
    const phrase=readHowl(location.hash);
    if(phrase)call=phrase;
    sharedHint(!!phrase);
    const invitation=location.hash.match(/^#pack\/([0-9a-f]{32})$/);
    if(invitation && room!==invitation[1])join(invitation[1]);
    if(call.length)showNotes();
    else $('bytes').textContent='Listening for your rhythm';
    $('packStatus').textContent=phrase?'A howl for you':'Signal ready';
    linkLabel();
  }
  return {begin,end,enter,stop(){cancel();leave();}};
}
