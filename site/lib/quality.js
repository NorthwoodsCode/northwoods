export const levels=['Potato','Low','Medium','High','Ultra','Cinematic'];
const limits=[145000,335000,840000,1540000,2540000,4300000];
const reflection=[.22,.28,.38,.5,.63,.8];
export function graphics(mode,software,offline=false){
  const manual=levels.indexOf(mode);
  // A phone held sideways can have a viewport wider than 750 CSS pixels.
  const compact=globalThis.innerWidth<750||(globalThis.innerHeight<750&&globalThis.matchMedia?.('(pointer:coarse)').matches);
  let tier=offline?5:manual>=0?manual:software?1:compact?2:3;
  let elapsed=0,samples=0,fast=0,last=0,fps=0;
  const adaptive=!offline&&manual<0;
  return {
    get tier(){return tier;},
    get light(){return tier<=1;},
    get fps(){return fps;},
    get label(){return levels[tier];},
    get reflection(){return reflection[tier];},
    budget(moving){
      if(offline)return Infinity;
      if(software&&adaptive)return moving?(tier?192000:119000):(tier?422000:345000);
      return limits[tier];
    },
    sample(now,active){
      const delta=last?now-last:0;last=active?now:0;
      if(!active){elapsed=samples=fast=0;return;}
      if(delta<=0||delta>1200)return;
      elapsed+=delta;samples++;
      if(elapsed<800)return;
      fps=Math.round(samples*1000/elapsed);
      elapsed=samples=0;
      if(!adaptive)return;
      fast=fps>=54?fast+1:0;
      if(fps<34&&tier>0)tier--;
      if(fast>=3&&tier<(software?1:4)){tier++;fast=0;}
    }
  };
}
