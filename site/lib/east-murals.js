// Original paintings for the village. Render once per panel, using the
// shared sign material. These are not reproductions of local artists' work.
export function paintMural(c,name){
  const night=name==='North Star',fall=name==='Flyway';
  const ink=night?'#102047':'#193044',light=night?'#fff6d3':'#ffe7a1';
  function path(fill,...points){
    c.fillStyle=fill;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function circle(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  const sky=c.createLinearGradient(0,0,0,340);
  sky.addColorStop(0,night?'#0c2c60':fall?'#a23555':'#347dae');
  sky.addColorStop(.38,night?'#2d96a4':fall?'#ff8651':'#f59f81');
  sky.addColorStop(.66,night?'#91edd3':'#ffd066');
  sky.addColorStop(1,night?'#045376':'#187583');
  c.fillStyle=sky;c.fillRect(0,0,768,358);
  const sun=fall?182:530;
  circle(sun,124,104,night?'#dcffe31a':'#ffe9a940');circle(sun,124,82,light);
  if(night){
    for(let j=0;j<42;j++){
      const x=(171*j+38)%765,y=(187*j+15)%131;
      circle(x,y,1.2+j%3*.5,light);
    }
    path(light,260,26,265,56,295,61,265,66,260,96,255,66,225,61,255,56);
  }else for(let j=0;j<6;j++){
    const x=83+(j*171)%680,y=30+j*19;
    path('#ffead891',x-117,y,x-44,y-6,x+87,y,x-8,y+4);
  }
  for(let i=0;i<3;i++){
    const pts=[0,231];
    for(let x=0;x<=780;x+=26)pts.push(x,150+24*i+14*Math.sin(x*.023+i)+11*Math.sin(x*.049-i*3));
    path([night?'#39758a':'#a15760','#376679','#174452'][i],...pts,780,231);
  }
  for(let i=0;i<74;i++){
    const x=(i*93+43)%782,y=235+i*37%104;
    const color=Math.abs(x-sun)<14+(y-210)*.96?light:i%2?'#75c9bd':'#266680';
    path(color,x-13,y,x+25,y-2,x+48,y,x-7,y+2);
  }
  const pine=(x,y,h,color)=>{
    path(color,x-h*.021,y,x,y-h,x+h*.021,y);
    for(let i=0;i<6;i++){
      const v=y-h+h*i*.129,w=h*(.075+i*.021);
      path(color,x-w,v+h*.29,x,v,x+w,v+h*.29,x,v+h*.256);
    }
  };
  for(let i=0;i<36;i++)pine(i*22,228,20+i*37%65,'#174452');
  path(ink,0,192,123,238,198,292,312,317,395,358,0,358);
  path(ink,443,358,502,322,600,306,730,236,768,231,768,358);
  for(let j=0;j<6;j++){
    pine(18+j*25,251+j*7,236-(j*51)%161,j%2?ink:'#184a54');
    pine(751-j*21,274+j*8,260-(j*27)%155,j%2?'#194558':ink);
  }
  if(night){
    // Wolf calling from a granite ledge.
    path(ink,142,308,181,261,213,231,242,174,232,130,257,152,272,142,310,98,324,102,313,130,
      289,161,295,190,284,182,297,211,284,205,268,260,274,303,251,302,245,245,218,285,206,313);
    path('#5cb5b4',312,127,285,162,276,219,260,234,269,195,255,175,280,173);
    circle(274,157,3,light);
  }else{
    for(let i=0;i<4;i++){
      c.save();c.translate(196+i*104,73+i%2*40+i*9);c.scale(1-i*.13,1-i*.13);
      path(ink,-71,-19,-26,-11,-5,4,31,-18,69,-23,29,-8,12,10,25,10,40,16,17,16,-12,12,-27,0);
      c.restore();
    }
    for(let i=0;i<30;i++){
      const x=i*31%295,y=273+i*41%69;
      path('#4d8261',x-2,358,x,y,x+3,358);
      for(let j=0;j<7;j++)circle(x+8*Math.cos(j*.9),y+8*Math.sin(j*.9),6,i%3?'#e46243':'#ffbc48');
      circle(x,y,5,ink);
    }
  }
  c.strokeStyle='#efd698';c.lineWidth=7;c.strokeRect(4,4,760,350);
  c.fillStyle=light;c.font='bold 19px Georgia, serif';c.textAlign='right';c.fillText('W I T T E N B E R G',745,337);
}
