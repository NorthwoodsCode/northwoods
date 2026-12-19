// Milestones refer to the public résumé and proof hub. Even a first-time
// player who misses a turn receives the four main transmissions.
import {gateAt} from './mechanics.js';

const tool='Milwaukee Tool',finance='Foundation Finance';
export const records=[
  {at:gateAt(0),life:2.8,company:tool,title:'Device setup in under 1 minute',
    text:'I built a Python CLI and APIs that cut secure device provisioning from roughly 10 minutes to under a minute per device across development, test and production.',
    slug:'secure-provisioning'},
  {at:gateAt(2),life:4,company:finance,title:'1,200+ hours of data entry saved',
    text:'I automated manual data entry with Java and SQL Server, saving more than 1,200 hours of work and about $40,000.',
    slug:'java-etl'},
  {at:gateAt(5),life:4.2,company:tool,title:'About 40% smaller MQTT payloads',
    text:'I changed constrained devices to send only the fields that changed. Payloads shrank by about 40% overall. One example went from 476 bytes to 15.',
    slug:'secure-provisioning',fragment:'y2025:~:text=Implemented%20MQTT%20delta%20updates'},
  {at:gateAt(8),life:4.2,company:finance,title:'Roughly $85M in payments',
    text:'I shipped a payment portal that processed roughly 250,000 payments worth about $85 million.',
    slug:'payment-portal'},
  {company:tool,title:'Partner API results in seconds',
    text:'I prototyped a request pipeline with API Gateway, Step Functions and Lambda that validated, transformed and enriched partner requests in seconds.',
    slug:'serverless-bus'}
];

// Keep the bonus clear of prompts and the closing camera sequence.
export function transmissions(run){
  const entries=records.slice(0,4).filter(entry=>entry.at<=run.time);
  if(run.airGate!==null){
    const at=run.airGate<=30.1?30.1:Math.max(36.3,run.airGate);
    entries.push({...records[4],at,life:Math.min(3.6,46.6-at),bonus:true});
  }
  return entries;
}

export function fieldLog($,openPanel){
  const ping=$('transmission');
  let log=[],shown=null;
  function refresh(){
    for(const key of ['pauseLog','finishLog']){
      $(key).hidden=!log.length;
      $(key).textContent='Field log · '+log.length+'/'+records.length;
    }
  }
  function read(){
    const panel=openPanel('Brandon S. Clark / Project history','Field log');
    for(const entry of log){
      const card=document.createElement('article');
      const source=document.createElement('small'),heading=document.createElement('h3');
      const detail=document.createElement('p'),link=document.createElement('a');
      source.textContent=(entry.bonus?'Airborne signal · ':'')+entry.company;
      heading.textContent=entry.title;detail.textContent=entry.text;
      link.href='https://northwoodscode.github.io/resume/proof-hub.html#'+(entry.fragment??'case-'+entry.slug);
      link.target='_blank';link.rel='noopener';link.textContent='View project ↗';
      card.append(source,heading,detail,link);panel.append(card);
    }
    if(!log.some(entry=>entry.bonus)){
      const hint=document.createElement('small');
      hint.textContent='Hidden signal · Cross an amber gate in midair to unlock another project.';
      panel.append(hint);
    }
  }
  $('pauseLog').onclick=$('finishLog').onclick=read;
  return {
    clear(){log=[];refresh();shown=null;ping.hidden=true;},
    update(run,playing){
      if(!playing){ping.hidden=true;shown=null;return;}
      const entries=transmissions(run);
      if(entries.length!==log.length){log=entries;refresh();}
      const active=log.find(entry=>entry.at<=run.time&&run.time-entry.at<entry.life)??null;
      if(active?.at===shown?.at)return;
      shown=active;ping.hidden=!active;
      if(!active)return;
      $('station').textContent=(active.bonus?'Airborne signal':"Brandon’s log 0"+(log.indexOf(active)+1))+' / '+active.company;
      $('highlight').textContent=active.title;
    }
  };
}
