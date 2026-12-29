export const ivory='#fff1cc',gold='#ffca70',mint='#7ce5c8',ink='#11232b',red='#ff7762',blue='#69bfff';
export const tau=2*Math.PI;
export function box(c,x,y,w,h,fill,r=0){
  c.fillStyle=fill;
  if(!r)c.fillRect(x,y,w,h);
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
}
export function dot(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
export function line(c,x,y,u,v,color,width=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
export function label(c,text,x,y,size,color=ivory,align='center'){
  c.font='600 '+size+'px Barlow,sans-serif';c.fillStyle=color;
  c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
}
export function shade(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
export function marble(c,x,y,r,col){
  dot(c,x+1,y+3,r,'#0006');dot(c,x,y,r,col);
  const light=c.createRadialGradient(x-r*.36,y-r*.45,r*.04,x,y,r);
  for(const [a,v] of [[0,'#fffe'],[.21,'#fff4'],[.56,'#fff0'],[1,'#02071799']])light.addColorStop(a,v);
  dot(c,x,y,r,light);
}
export function wood(c,x,y,w,h,vertical=false){
  c.save();c.translate(x,y);
  if(vertical){c.transform(0,1,1,0,0,0);[w,h]=[h,w];}
  box(c,0,0,w,h,shade(c,0,h,'#e4a359','#ffe1a2','#c68243'));
  for(let i=0;i<h;i+=16){
    box(c,0,i,w,1,'#61311955');
    for(let j=0;j<3;j++)line(c,0,i+4*j,w,i+4*j+3,'#81431114',2);
    box(c,(i*47)%w,i,1,16,'#713a1844');
  }
  c.restore();
}
export function aimLine(c,p,angle,length=145){
  const x=Math.cos(angle),y=Math.sin(angle);
  c.setLineDash([7,7]);line(c,p.x,p.y,p.x+x*length,p.y+y*length,ivory,3);c.setLineDash([]);
  dot(c,p.x+x*length,p.y+y*length,4,gold);
}
