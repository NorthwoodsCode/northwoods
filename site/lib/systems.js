const proof='https://northwoodscode.github.io/resume/proof-hub.html#case-';
const button=(key,label)=>'<button class="secondary" data-key="'+key+'">'+label+'</button>';
const encoder=new TextEncoder();
function controls(panel,labels,update) {
  let state=0;
  panel.innerHTML='<div class="actions">'+labels.map((label,i)=>button(i,label)).join('')+'</div><output aria-live="polite"></output>';
  function show(i){
    state=i;
    panel.querySelectorAll('button').forEach((b,j)=>{
      b.className=j===state?'primary':'secondary';b.setAttribute('aria-pressed',String(j===state));
    });
    panel.querySelector('output').textContent=update(i);
  }
  panel.querySelectorAll('button').forEach(b=>b.onclick=()=>show(Number(b.dataset.key)));
  show(0);
}

export const systems=[
  {
    name:'Optical sensor',field:'Observability',point:[.881,.34],
    text:'What happens when one device stops reporting? Three simulated sensors send a heartbeat every second. After three missed beats the monitor raises an alert.',
    source:'https://northwoodscode.github.io/resume/resume-signal.html?focus=opex',
    demo(el){controls(el,['Live','1 missed','3 missed','Reconnect'],i=>[
      'Optics     ●    0s\nComms      ●    0s\nPower      ●    0s\n\n3 sensors healthy',
      'Optics     ○    1s\nComms      ●    0s\nPower      ●    0s\n\nWaiting for the next heartbeat',
      'Optics     ×    3s\nComms      ●    0s\nPower      ●    0s\n\nAlert · optical data is stale',
      'Optics     ●    0s\nComms      ●    0s\nPower      ●    0s\n\nRecovered · clear the alert'][i]);}
  },
  {
    name:'Control core',field:'Quadflow',point:[.783,.207],
    text:'Try sending a change through four engineering roles. Quadflow enforces stage order, file ownership and human approval in code.',
    source:'https://github.com/NorthwoodsCode/quadflow/tree/main/docs/runs/live-demo-01',
    demo(el){
      const phases=['Scout · scope the change','Builder · implement the change','QA · check the result','Reviewer · inspect the patch','Human · approve the patch','Patch accepted'];
      let phase=0;
      el.innerHTML='<output></output><div class="actions">'+button('next','Advance')+button('fail','Fail QA')+'</div>';
      const [next,fail]=el.querySelectorAll('button');
      function update(msg='') {
        el.querySelector('output').textContent=msg+phases[phase];
        next.textContent=phase===4?'Approve':phase===5?'New run':'Advance';
        fail.disabled=phase!==2;
      }
      next.onclick=()=>{phase=(phase+1)%6;update();};
      fail.onclick=()=>{phase=1;update('Checks failed · back to Builder\n');};
      update();
    }
  },
  {
    name:'Shoulder motor',field:'Request orchestration',point:[.628,.406],
    text:'Step Functions coordinates Lambda tasks in this simplified request bus. Remove the item ID to see where processing stops.',
    source:proof+'serverless-bus',
    demo(el){
      el.innerHTML='<label><input type="checkbox"> Omit item ID</label><output>POST /items/lookup</output>'+button('send','Send request');
      const send=el.querySelector('button'),input=el.querySelector('input'),log=el.querySelector('output');
      send.onclick=async()=>{
        send.disabled=input.disabled=true;
        const stages=['API Gateway → Step Functions','Validate item ID',...(input.checked?['400 · itemId required\nSkipped transform and link tasks']:['Transform T-204','Add link /items/T-204','200 · result returned'])];
        log.textContent='';
        for(const stage of stages){
          if(!el.isConnected)return;
          log.textContent+=stage+'\n';
          await new Promise(resolve=>setTimeout(resolve,330));
        }
        send.disabled=input.disabled=false;
      };
    }
  },
  {
    name:'Spinal link',field:'MQTT delta updates',point:[.474,.227],
    text:'Send the whole device state or only the changed field. The byte counts below are computed from this sample JSON. At Milwaukee Tool one real update went from 476 B to 15 B. The overall reduction was about 40%.',
    source:proof+'secure-provisioning',
    demo(el){
      const after={id:'NW-01',mode:'tracking',battery:91,heading:127,online:true,temperature:-11};
      const full=JSON.stringify(after);
      controls(el,['Full state','Delta only'],i=>{
        const body=i?JSON.stringify({heading:after.heading}):full;
        return body+'\n\n'+encoder.encode(body).length+' bytes · UTF-8 payload';
      });
    }
  },
  {
    name:'Armor plating',field:'Device authorization',point:[.326,.294],
    text:'Test an illustrative device policy. A device can publish to its own telemetry topic. A separate service controls commands.',
    source:proof+'secure-provisioning',
    demo(el){controls(el,['Own data','Peer data','Commands'],i=>{
      const topic=['NW-01/data','NW-02/data','NW-01/commands'][i];
      return 'Principal · NW-01\nPublish · '+topic+'\n\n'+(topic==='NW-01/data'?'Allowed · own telemetry':'Denied · outside granted scope');
    });}
  },
  {
    name:'Foreleg actuator',field:'Device provisioning',point:[.745,.605],
    text:'The Python CLI and APIs I built automated registration, certificate generation and bootstrapping across dev, test and production. Setup fell from roughly ten minutes to under one minute per device.',
    source:proof+'secure-provisioning',
    demo(el){controls(el,['Manual','Automated'],i=>i?
      'Select environment\n  → Register → Issue certificate\n  → Bootstrap → Ready\n\nUnder 1 minute per device':
      'Open console → Register manually\nSwitch tools → Create certificate\nConfigure device → Check environment\n\nAbout 10 minutes per device');}
  },
  {
    name:'Hindleg encoder',field:'Data migration',point:[.243,.55],
    text:'Compare a legacy store and a new document store before switching reads. Matching row counts can hide mismatched values.',
    source:proof+'data-foundations',
    demo(el){
      const source=[18,22,14];
      controls(el,['Compare','Repair and check'],i=>{
        const copy=[18,i?22:12,14];
        const rows=source.map((v,k)=>'NW-0'+(k+1)+'      '+v+'      '+copy[k]+'    '+(v===copy[k]?'✓':'×'));
        return ['         Old     New',...rows,'',source.every((v,k)=>v===copy[k])?'Parity verified · ready to switch':'Hold cutover · mismatch in NW-02'].join('\n');
      });
    }
  }
];

export function showSystem(index,open) {
  const s=systems[index];
  const panel=open('System 0'+(index+1)+' / '+s.name,s.field);
  const intro=document.createElement('p');intro.textContent=s.text;
  const label=document.createElement('small');label.textContent='Interactive example · simulated data';
  const demo=document.createElement('div');demo.className='demo';
  const more=document.createElement('a');more.href=s.source;more.target='_blank';more.rel='noopener';
  more.textContent=index===1?'See the recorded Quadflow run ↗':'Explore related work ↗';
  panel.append(intro,label,demo,more);s.demo(demo);
}
// A simulated fault stays on the assembly until recovery or a new run.
const scenarios=[
  ['Drop heartbeat','Optics offline','Reconnect',2,3],
  ['Reject build','QA blocked the release','Rebuild and approve','fail','next'],
  ['Omit item ID','Request stopped at validation','Retry with ID','send','send'],
  ['Saturate link','Full state exceeds the 32-byte radio budget','Send delta',0,1],
  ['Send peer data','Unauthorized topic blocked','Send own data',1,0],
  ['Reset identity','Registration required','Provision device',0,1],
  ['Corrupt reading','NW-02 failed parity check','Repair and verify',0,1]
];

export function diagnostics(index,root,failed,change){
  const [trigger,issue,restore,on,off]=scenarios[index];
  const card=document.createElement('div');
  card.className='fault';
  card.innerHTML='<strong role="status"></strong><button class="secondary" id="faultAction"></button>';
  const demo=root.querySelector('.demo');
  demo.before(card);
  const action=card.querySelector('button'),status=card.querySelector('strong');
  const control=key=>demo.querySelector('[data-key="'+key+'"]');
  function display(value){
    failed=value;
    status.textContent=failed?issue:'Assembly online';
    action.textContent=failed?restore:trigger;
    change(failed);
  }
  demo.addEventListener('click',e=>{
    const key=e.target.dataset.key;
    if(key===undefined)return;
    if(index===1){
      if(key==='fail')display(true);
      if(demo.querySelector('output').textContent==='Patch accepted')display(false);
    }else if(index===2)display(demo.querySelector('input').checked);
    else if(key===String(on)||index===4&&key==='2')display(true);
    else if(key===String(off)||index===0&&key==='0')display(false);
  });
  action.onclick=()=>{
    if(index===1){
      const next=control('next');
      for(let i=0;i<6;i++){
        if(failed?next.textContent==='New run':!control('fail').disabled)break;
        next.click();
      }
      if(!failed&&!control('fail').disabled)control('fail').click();
      return;
    }
    if(index===2)demo.querySelector('input').checked=!failed;
    control(failed?off:on).click();
  };
  if(index===2){
    const send=control('send');
    new MutationObserver(()=>{action.disabled=send.disabled;}).observe(send,{attributes:true,attributeFilter:['disabled']});
  }
  if(failed) {
    failed=false;action.click();
  }else display(false);
}
