// Offline film export only. Gameplay never constructs the lake set.
import * as T from '../vendor/three.module.min.js';
import {openingShot,createEffects} from './cinema.js';
import {bodyScale,ease} from './motion.js';
import {wilderness} from './film-landscape.js';
import {companions} from './trail.js';

export function createFilm(scene,maps,renderer,lens,quality,wolf,pelt){
  const set=new T.Group(),fx=createEffects();
  scene.add(set);
  const pack=companions(set,maps,false,lens.sun);
  const landscape=wilderness(set,maps,renderer,scene,false,quality,lens.sun,lens.lighting);
  let camera;
  return {
    dispose:landscape.dispose,
    effects(air,t){fx.overlay(air,wolf,camera,t);},
    draw(view,run,t,poseOnly){
      camera=view;
      wolf.root.position.set(0,0,0);wolf.root.scale.setScalar(bodyScale);
      wolf.root.rotation.y=Math.PI/2;
      wolf.pose(t,0,0,0,t);
      openingShot(wolf,camera,t);
      fx.emit(wolf,t);
      if(poseOnly)return;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();wolf.root.updateMatrixWorld();
      scene.fog.density=.036+.049*(1-ease(1.6,5.4,t));
      scene.fog.color.set(0x19364e);
      wolf.finish.snow.value=1-.83*ease(4.71,5.64,t);
      wolf.finish.signal.value.set(1000,1000);
      pelt.show(t,run.wind,0,false);
      lens.shadow(set,0);
      pack(run);landscape(camera,run,t,t,false,wolf);
      lens.draw(camera,camera.position.distanceTo(wolf.eyes[0].focus.getWorldPosition(new T.Vector3())),false);
    }
  };
}
