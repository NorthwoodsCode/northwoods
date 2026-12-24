// The indices also identify the four Northwoods Journey landscapes.
export const seasons=[
  {id:'winter',name:'Winter',dawn:450,dusk:990,height:.44,front:'Snow front',ground:[209,215,232]},
  {id:'spring',name:'Spring',dawn:360,dusk:1170,height:.78,front:'Showers',ground:[144,172,91]},
  {id:'summer',name:'Summer',dawn:315,dusk:1230,height:.96,front:'Thunderstorm',ground:[84,146,68]},
  {id:'fall',name:'Fall',dawn:405,dusk:1080,height:.59,front:'Rain',ground:[174,114,55]}
];
export function seasonIndex(choice,date){
  if(choice==='auto'){
    const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'numeric'}).format(date??new Date()));
    return Math.floor(month%12/3);
  }
  return Math.max(0,seasons.findIndex(p=>p.id===choice));
}

// Mix hardwoods into the general forest without moving trees or changing
// collision radii. Named stands retain their own species in all seasons.
export function seasonalTree(tree,season){
  if(!season||tree.kind||!tree.tree||(tree.type!==4&&tree.type!==5))return tree;
  return {...tree,kind:tree.type===4?'maple':'birch'};
}
