// Local entry point only. The deployable worker never accepts this password.
import {handle,purge} from './worker.js';

export default {
  fetch(request,env){
    return handle(request,env,()=>{
      if(request.headers.get('Authorization')!=='Basic '+btoa('owner:'+env.REVIEW_KEY)){
        return new Response(null,{status:401,headers:{
          'WWW-Authenticate':'Basic realm="Northwoods local review"','Cache-Control':'no-store'
        }});
      }
    });
  },
  async scheduled(event,env){await purge(env.DB);}
};
