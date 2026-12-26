// Cross sections run from the rear lip to the nose. Build the two white
// stripes into the paint surface so they follow its contours without
// flickering through the hood, roof or bumpers at a distance.
export function viperBody(paint,panel,box,light){
  const white=0xffffff,black=0x101724,glass=0x20445d,alloy=0xb4c5d0;
  // z, half width, centre height, fender height, bottom of wheel arch
  const profile=[
    [-2.21,.834,.809,.747,.262],[-2.07,.922,.834,.79,.215],
    [-1.73,.978,.804,.828,.197],[-1.65,.985,.809,.845,.388],
    [-1.56,.986,.812,.854,.621],[-1.42,.987,.82,.876,.718],
    [-1.26,.982,.812,.878,.751],[-1.08,.972,.798,.858,.71],
    [-.94,.948,.794,.82,.602],[-.851,.927,.786,.788,.364],
    [-.788,.902,.77,.753,.179],[-.42,.879,.761,.723,.177],
    [.36,.893,.768,.747,.177],[.79,.92,.739,.771,.186],
    [.854,.938,.742,.791,.366],[.946,.958,.748,.812,.603],
    [1.084,.966,.752,.839,.715],[1.26,.969,.739,.841,.752],
    [1.43,.964,.714,.818,.717],[1.58,.958,.675,.789,.611],
    [1.67,.95,.651,.759,.369],[1.74,.945,.637,.738,.181],
    [1.98,.899,.592,.652,.167],[2.19,.774,.54,.504,.171]
  ];
  const roof=[
    [-1.73,.768,.804],[-1.55,.718,.895],[-1.03,.644,1.175],
    [-.89,.629,1.233],[-.48,.63,1.258],[-.264,.648,1.214],[.36,.795,.768]
  ];
  for(const k of [-1,1]){
    const pt=(x,y,z)=>[k*x,y,z];
    function strip(a,b,colors,start=0){
      for(let j=start;j<colors.length;j++){
        const face=[a[j],b[j],b[j+1],a[j+1]];
        panel(colors[j],k===1?face:face.reverse(),colors[j]===glass?'glass':'body');
      }
    }
    const top=(z,y)=>[pt(0,y,z),pt(.052,y,z),pt(.327,y-.004,z)];
    let prev;
    for(const [z,w,h,f,cut] of profile){
      const row=[...top(z,h),pt(.49,h-.026,z),pt(.81*w,f,z),pt(w*.97,f-.044,z),
        pt(w,Math.max(cut+.018,f-.144),z),pt(w*.971,cut,z)];
      // Leave the cabin open underneath the roof and windscreen.
      const cabin=z> -1.73&&z<=.36;
      const start=cabin?(z> -.788?4:3):0;
      if(prev)strip(prev,row,[paint,white,paint,paint,paint,paint,paint],start);
      // Close the back edge of the hood against the dashboard.
      if(z===.36)strip(row.slice(0,6).map(([x])=>[x,.61,z]),row,[black,black,black,black,black]);
      prev=row;
    }
    for(const [z,w,h,f,cut] of [profile[0],profile.at(-1)]){
      const row=[...top(z,h),pt(.49,h-.026,z),pt(.81*w,f,z),pt(w*.97,f-.044,z),pt(w,f-.144,z)];
      const lip=row.map(([x])=>[x,cut,z]);
      const colors=[paint,white,paint,paint,paint,paint];
      if(z<0)strip(lip,row,colors);else strip(row,lip,colors);
    }
    let roofLine;
    for(const [i,[z,w,y]] of roof.entries()){
      const line=[...top(z,y),pt(w-.043,y-.035,z),pt(w,y-.064,z)];
      const pane=i===2||i===6;
      if(roofLine){
        strip(roofLine,line,pane?[glass,glass,glass,paint]:[paint,white,paint,paint]);
        const a=roof[i-1],bottom=t=>pt(.825,t< -1?.822:.729,t);
        strip([roofLine[4],bottom(a[0])],[line[4],bottom(z)],[i<=2?paint:glass]);
      }
      roofLine=line;
    }
    box(k*.744,.509,-.23,.144,.42,1.314,black);
    // Black inner arches close the gap above the tires as the body rolls.
    for(const z of [-1.26,1.26])box(k*.58,.474,z,.077,.488,.936,black);
    box(k*.882,.197,0,.104,.116,1.686,black);
    box(k*.923,.224,-.648,.044,.092,.267,alloy);
    box(k*.951,.225,-.651,.015,.068,.203,black);
    box(k*.821,.782,.112,.072,.122,.066,black);
    box(k*.906,.846,.112,.233,.108,.157,paint);
    box(k*.906,.849,.021,.184,.069,.029,glass);
    box(k*.885,.664,-.604,.062,.038,.171,black);
    box(k*.897,.503,.586,.056,.268,.247,black,-.26);
    for(let i=0;i<3;i++)box(k*.929,.424+i*.074,.593,.021,.021,.236,paint,-.1);
    // Twin banks of heat extractors and swept-back lamp housings.
    for(let i=0;i<5;i++)box(k*.544,.728+.008*i,.677+.12*i,.224,.018,.065,black,.16, k*.15);
    box(k*.602,.527,2.168,.354,.123,.083,black,0,k*.14);
    light(k*.607,.546,2.215,.279,.051,.032,0xf1fbff);
    box(k*.614,.684,-2.211,.465,.172,.052,black,0,k*.073);
    light(k*.616,.695,-2.243,.388,.074,.032,0xff261e);
    light(k*.615,.712,-2.262,.354,.018,.012,0xff8555);
    light(k*.491,.649,-2.244,.081,.028,.031,0xffebca);
    light(k*.733,.643,-2.244,.128,.027,.03,0xff4a29);
    box(k*.593,.32,2.192,.215,.136,.046,black);
    box(k*.622,.273,-2.205,.294,.146,.089,black);
  }
  // The full-width dash closes the footwell behind the steering column.
  box(0,.552,.287,1.57,.342,.332,black);
  box(0,.277,0,1.49,.25,4.25,black);
  box(0,.158,2.021,1.68,.058,.414,black);
  box(0,.322,2.203,.843,.206,.043,black);
  box(0,.327,2.229,.037,.192,.023,paint);
  box(0,.328,2.229,.818,.031,.024,paint);
  box(0,.25,-2.188,1.708,.111,.125,black);
  box(0,.489,-2.229,.334,.141,.044,black);
  box(0,.497,-2.257,.265,.094,.019,alloy);
  light(0,.828,-2.166,.342,.021,.039,0xf13d30);
}
