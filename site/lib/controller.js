// Use the standard gamepad mapping. Edge detection prevents a held stick
// from repeating a menu action.
export function controller(){
  let previous=[];
  return function poll(press){
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard');
    if(!pad){previous=[];return;}
    const keys=['left','right','up','down','accept','back','calendar','play'];
    const button=i=>pad.buttons[i]?.pressed;
    const down=[button(14)||pad.axes[0]<-.52,button(15)||pad.axes[0]>.52,
      button(12)||pad.axes[1]<-.52,button(13)||pad.axes[1]>.52,
      button(0),button(1),button(3),button(2)||button(9)];
    down.forEach((active,i)=>{if(active&&!previous[i])press(keys[i]);});
    previous=down;
  };
}

// Copy the rendered frame synchronously before WebGL clears its buffer.
// UI controls live outside both canvases and never enter the download.
export function saveFrame(source,air){
  const copy=document.createElement('canvas'),ctx=copy.getContext('2d');
  copy.width=source.width;copy.height=source.height;
  ctx.drawImage(source,0,0);
  ctx.drawImage(air,0,0,copy.width,copy.height);
  copy.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='Northwoods-'+Date.now()+'.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}
