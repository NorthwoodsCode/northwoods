import {levels} from './quality.js';

export const commentLimit=500;
export const modes={wake:'Title screen',explore:'Explore',run:'Arcade run',lights:'Winter Lights',machine:'Systems',pack:'Pack'};
export const categories=['General','Bug','Suggestion'];
export const reportFields=['id','category','rating','comment','build','mode','area','renderer','graphics','controls'];

export function validReport(data){
  if(!data||typeof data!=='object'||Object.keys(data).length!==reportFields.length||
    !reportFields.every(key=>Object.hasOwn(data,key)))return false;
  const {id,category,rating,comment,build,mode,area,renderer,graphics,controls}=data;
  return typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)&&categories.includes(category)&&
    (rating===null||(Number.isInteger(rating)&&rating>=1&&rating<=5))&&
    typeof comment==='string'&&comment.length<=commentLimit&&!comment.includes('\0')&&
    Boolean(comment.trim()||(category==='General'&&rating))&&
    typeof build==='string'&&/^(local|[a-f0-9]{7})$/.test(build)&&Object.values(modes).includes(mode)&&
    typeof area==='string'&&/^[^\p{C}]{1,80}$/u.test(area)&&
    ['Canvas','WebGL','Menu'].includes(renderer)&&['Auto',...levels].includes(graphics)&&
    ['Touch','Keyboard / mouse','Controller'].includes(controls);
}
