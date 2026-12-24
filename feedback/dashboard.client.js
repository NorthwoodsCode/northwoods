'use strict';
const $=id=>document.getElementById(id);
const pageSize=6;
const drafts=new Map();
const normalize=value=>value.trim().toLowerCase().replace(/\s+/g,' ');
const issueKey=row=>normalize(row.issue||row.comment);
let exactGroup=false;
let reports=[],matches=[],current,page=0,loading=false,saving=false;

function element(tag,text,style){
  const node=document.createElement(tag);
  node.textContent=text;
  if(style)node.className=style;
  return node;
}
function pair(key,value){
  const node=document.createElement('div');
  node.append(element('dt',key),element('dd',value));
  return node;
}
function average(rows){
  const rated=rows.filter(r=>r.rating!==null);
  return rated.length?(rated.reduce((sum,r)=>sum+r.rating,0)/rated.length).toFixed(1)+' ★':'Unrated';
}
function groups(key){
  const map=new Map();
  for(const row of reports){
    const name=key(row);
    if(!name)continue;
    if(!map.has(name))map.set(name,[]);
    map.get(name).push(row);
  }
  return [...map];
}
function shortcut(parent,label,value,action){
  const button=element('button','');
  button.append(element('span',label),element('span',value));
  button.onclick=action;
  $(parent).append(button);
}
function overview(){
  const bugs=reports.filter(r=>r.category==='Bug');
  const open=bugs.filter(r=>!['Fixed','Dismissed'].includes(r.status));
  $('stats').replaceChildren(pair('Reports',reports.length),pair('Avg. rating',average(reports)),
    pair('Open bugs',open.length),pair('Fixed bugs',bugs.filter(r=>r.status==='Fixed').length),
    pair('Suggestions',reports.filter(r=>r.category==='Suggestion').length));
  $('versions').replaceChildren();
  for(const [build,rows] of groups(r=>r.build)){
    const n=rows.filter(r=>r.rating).length;
    shortcut('versions',build,average(rows)+' · '+n+(n===1?' rating':' ratings'),()=>filterBy('build',build));
  }
  if(!reports.length)$('versions').append(element('p','No builds yet.'));
  $('issues').replaceChildren(...groups(r=>r.issue).map(([name])=>new Option(name)));
  $('recurring').replaceChildren();
  const repeated=groups(issueKey)
    .filter(([,rows])=>rows.length>1).sort((a,b)=>b[1].length-a[1].length);
  for(const [key,rows] of repeated){
    const label=rows[0].issue||rows[0].comment;
    shortcut('recurring',label.length>75?label.slice(0,74)+'…':label,rows.length+' reports',()=>filterBy('search',key));
  }
  if(!repeated.length)$('recurring').append(element('p','Matching comments or shared issue groups appear here after two reports.'));
}
function filterBy(field,value){
  exactGroup=field==='search';
  for(const id of ['search','category','build','state'])$(id).value=field===id?value:'';
  filter();
  $('search').scrollIntoView({block:'center'});
}
function filter(){
  const search=normalize($('search').value);
  const fields={category:$('category').value,build:$('build').value,status:$('state').value};
  matches=reports.filter(row=>{
    if(!Object.entries(fields).every(([key,value])=>!value||row[key]===value))return false;
    if(exactGroup)return issueKey(row)===search;
    return [row.comment,row.issue,row.notes,row.area,row.mode,row.controls,row.graphics,row.renderer]
      .some(str=>normalize(str).includes(search));
  });
  page=0;
  show(matches[0]);
}
function list(){
  $('count').textContent=matches.length+' of '+reports.length;
  $('reports').replaceChildren();
  $('export').disabled=!matches.length||loading;
  const start=page*pageSize;
  for(const r of matches.slice(start,start+pageSize)){
    const button=element('button','');
    button.setAttribute('aria-pressed',String(current===r));
    const row=element('span','','row');
    row.append(element('span',r.category,'tag '+r.category),element('strong',r.rating?'★ '+r.rating+'/5':''));
    button.append(row,element('span',r.comment.trim()||'Rating only','preview'),
      element('small',[r.status,r.build,r.area,drafts.has(r.id)?'Unsaved':''].filter(Boolean).join(' · ')));
    button.onclick=()=>{
      show(r);
      if(matchMedia('(max-width:800px)').matches)$('detail').scrollIntoView({block:'start'});
    };
    $('reports').append(button);
  }
  if(!matches.length)$('reports').append(element('p',reports.length?'No matches. Try clearing the filters.':'No reports yet.'));
  $('pages').hidden=matches.length<=pageSize;
  $('prev').disabled=page===0;
  $('next').disabled=start+pageSize>=matches.length;
  $('range').textContent=(start+1)+'–'+Math.min(matches.length,start+pageSize);
}
function show(row){
  current=row;
  list();
  $('empty').hidden=Boolean(row);
  $('detail').hidden=!row;
  if(!row)return;
  $('title').textContent=row.category+' #'+row.seq;
  $('date').textContent=new Date(row.submitted*1000).toLocaleString();
  $('stars').textContent=row.rating?'★'.repeat(row.rating)+'☆'.repeat(5-row.rating):'Unrated';
  $('comment').textContent=row.comment.trim()||'Rating only';
  $('details').replaceChildren(pair('Build',row.build),pair('Mode',row.mode),pair('Location',row.area),
    pair('Renderer',row.renderer),pair('Graphics',row.graphics),pair('Controls',row.controls));
  const draft=drafts.get(row.id)??row;
  for(const key of ['status','issue','notes'])$(key).value=draft[key];
  $('saved').textContent=draft===row?'':'Unsaved changes';
  $('edit').querySelector('button').disabled=draft===row||saving;
}
$('edit').oninput=()=>{
  const {id,revision}=current;
  drafts.set(id,{id,revision,status:$('status').value,issue:$('issue').value,notes:$('notes').value});
  $('saved').textContent='Unsaved changes';
  $('edit').querySelector('button').disabled=saving;
};
$('edit').onsubmit=async event=>{
  event.preventDefault();
  const row=current,draft=drafts.get(row.id);
  if(!draft||saving)return;
  saving=true;
  $('refresh').disabled=true;
  $('edit').querySelector('button').disabled=true;
  $('saved').textContent='Saving…';
  try{
    const response=await fetch('/admin/reports',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});
    if(response.status===409){
      $('notice').textContent='This report changed. Copy your notes and refresh before saving again.';
      return;
    }
    if(!response.ok)throw Error();
    Object.assign(row,await response.json());
    if(drafts.get(row.id)===draft)drafts.delete(row.id);
    else drafts.get(row.id).revision=row.revision;
    const selected=current;
    overview();
    filter();
    if(matches.includes(selected)){
      page=Math.floor(matches.indexOf(selected)/pageSize);
      show(selected);
    }
    $('notice').textContent='Saved report #'+row.seq+'.';
  }catch{$('notice').textContent='Couldn’t save changes. Please retry.';}
  finally{
    saving=false;
    $('refresh').disabled=false;
    $('edit').querySelector('button').disabled=!current||!drafts.has(current.id);
    if($('saved').textContent==='Saving…')$('saved').textContent='Unsaved changes';
  }
};

async function load(){
  if(drafts.size&&!confirm('Discard your unsaved changes and refresh reports?'))return;
  loading=true;
  $('refresh').disabled=$('export').disabled=true;
  $('edit').inert=true;
  $('notice').textContent='Loading reports…';
  try{
    const rows=[];
    let before,statuses;
    do{
      const response=await fetch('/admin/reports'+(before?'?before='+before:''));
      if(!response.ok)throw Error();
      const result=await response.json();
      rows.push(...result.reports);
      before=result.before;
      statuses=result.statuses;
    }while(before);
    reports=rows;
    drafts.clear();
    const build=$('build').value,state=$('state').value;
    $('build').replaceChildren(new Option('All builds',''),...groups(r=>r.build).map(([name])=>new Option(name)));
    $('build').value=build;
    if(!$('build').value)$('build').value='';
    $('status').replaceChildren(...statuses.map(s=>new Option(s)));
    $('state').replaceChildren(new Option('All statuses',''),...statuses.map(s=>new Option(s)));
    $('state').value=state;
    overview();
    filter();
    $('notice').textContent='';
  }catch{$('notice').textContent='Couldn’t load reports. Check your sign-in and refresh.';}
  finally{
    loading=false;
    $('edit').inert=false;
    $('refresh').disabled=false;
    $('export').disabled=!matches.length;
  }
}

// Quote every cell and neutralize spreadsheet formulas, including after whitespace.
function csvCell(value){
  const text=String(value??'');
  const safe=/^\s*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text)?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
}
$('export').onclick=()=>{
  const keys=['seq','submitted','category','rating','comment','build','mode','area','renderer','graphics','controls','status','issue','notes'];
  const lines=matches.map(row=>keys.map(key=>csvCell(key==='submitted'?new Date(row.submitted*1000).toISOString():row[key])).join(','));
  const url=URL.createObjectURL(new Blob([[keys.join(','),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='northwoods-feedback.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
for(const id of ['category','state','build'])$(id).oninput=filter;
$('search').oninput=()=>{exactGroup=false;filter();};
$('reset').onclick=()=>filterBy(null,'');
$('prev').onclick=()=>show(matches[--page*pageSize]);
$('next').onclick=()=>show(matches[++page*pageSize]);
$('refresh').onclick=load;
if(location.protocol==='https:'){
  $('logout').hidden=false;
  $('logout').onclick=async()=>{
    if(drafts.size&&!confirm('Discard unsaved changes and sign out?'))return;
    try{
      const response=await fetch('/admin/logout',{method:'POST'});
      if(!response.ok)throw Error();
      drafts.clear();
      location.replace('/admin/login');
    }catch{$('notice').textContent='Couldn’t sign out. Check the connection and try again.';}
  };
}
window.onbeforeunload=event=>{if(drafts.size){event.preventDefault();event.returnValue=true;}};
load();
