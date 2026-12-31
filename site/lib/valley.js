import {nightStars} from './stars.js';
import {understory} from './forest-floor.js';
import {streetFinish,roadBeam} from './street-detail.js';
import {cityPaint} from './city-paint.js';
import {seasonalTree} from './seasons.js';
import {maple} from './weston.js';
import {vehicles} from './fleet.js';
import {valleySleds,riderPose,handlebarCamera} from './valley-sleds.js';
import {maxSpeed,boostSpeed} from './snowmobile.js';
import * as T from '../vendor/three.module.min.js';
import {driveArt,highwayPaint} from './drive-art.js';
import {highwayArt,roadPaint} from './highway-art.js';
import {townArt} from './town-art.js';
import {rink} from './town-sites.js';
import {fieldWorks,brush} from './works.js';
import {drawWildlife} from './fauna.js';
import {forestStands,forestFixtures} from './forest.js';
import {settlement} from './settlement.js';
import {northernSites} from './northern-sites.js';
import {scentDuration} from './journal.js';
import {fieldRepairs} from './machinery.js';
import {pawContacts,looseSnow,winterBreath} from './powder.js';
import {thinZones,thinRadius} from './travel.js';
import {trailHalfWidth} from './sled-trails.js';
import {flyingSaucer,pilotSaucer} from './ufo-art.js';
import {haunting} from './ghost-art.js';
import {scentTrail} from './navigation.js';
import {ravenFlock} from './wildlife.js';
import {winterSky} from './wilderness.js';
import {support,cellSize} from './region.js';
import {wausauSky,landscapeColor,relief,background,cityAndSlopes} from './wausau.js';
import {shade} from './optics.js';
import {strata,reflectCamera} from './ice.js';
import {moonlight} from './moonlight.js';
import {illuminate} from './winter-light.js';
import {snowfall} from './snowfall.js';
import {insideHall,nearPortico} from './wittenberg.js';
import {conifers} from './conifers.js';
import {instances,rockShape,stoneAndSnow} from './banks.js';
import {winterWolf} from './pelt.js';
import {createWolf} from './wolf.js';
import {glow,bolt} from './weapons.js';
import {bodyScale,ease} from './motion.js';
import {clamp} from './mechanics.js';
import {revealCrystals,cameraArm,den,archZ,ground,shoreDistance,destination,distance,aimAt} from './roam.js';

const {sin,cos,PI}=Math;
const V=(...v)=>new T.Vector3(...v);
function mesh(group,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);group.add(o);return o;
}
const basic=color=>new T.MeshBasicMaterial({color});
const surface=color=>new T.MeshStandardMaterial({color,roughness:.86});

export function roamPose(rig,p,t,scale=bodyScale,reduce=false){
  if(p.sled){
    const sled=p.sled;
    roamPose(rig,{x:0,z:0,heading:PI,pace:0,lift:0,phase:0,turn:sled.turn,
      impact:.55+sled.compression,vision:true,chatter:p.chatter,until:p.until,floor:()=>0},t,.64,reduce);
    if(!reduce)rig.body.rotation.x-=sled.turn*.17*Math.min(1,sled.pace/8);
    riderPose(rig.root,sled,reduce);return;
  }
  const {x,z,heading,lift,pace}=p;
  const surfaceAt=p.perch?()=>support(p):p.floor??((x,z)=>support(p,x,z));
  const dir=sin(heading),north=-cos(heading);
  // Support the torso on the snow beneath the four paws. A tangent taken
  // through the belly leaves the feet floating at the crest of a drift.
  const sample=(f,r)=>p.mill!=null?0:surfaceAt(x+scale*(dir*f-north*r),z+scale*(north*f+dir*r));
  const fr=sample(.75,.34),fl=sample(.75,-.34),br=sample(-1,.34),bl=sample(-1,-.34);
  const y=lift&&!p.perch?surfaceAt(x,z):((fr+fl)+(br+bl)*.75)/3.5;
  const pitch=Math.atan((fr+fl-br-bl)/(3.5*scale));
  const bank=Math.atan((fr+br-fl-bl)/(1.36*scale));
  const gallop=ease(5,9,pace),air=p.perch?0:ease(0,.98,lift)*ease(0,.12,t-(p.leftGround??-1));
  const {root}=rig;
  root.scale.setScalar(scale);
  root.position.set(x,y+lift-.009,z);
  root.rotation.set(-bank*(1-air),PI/2-heading,pitch*(1-air),'YZX');
  const crouch=p.impact??0,skid=p.skid??0;
  const reach=reduce?0:clamp(((p.scrambleUntil??0)-t)/.25,0,1);
  const stumble=reduce?0:clamp(((p.stumble??0)-t)/.34,0,1);
  // Load the forelegs first on descent, then settle the hindquarters.
  const descent=reduce?0:clamp(-(p.vertical||0)/5,0,1);
  const settle=reduce?0:sin(PI*ease(0,.28,t-(p.landed??-2)))*crouch;
  // Correct each ankle for the snow left above or below the fitted plane.
  // Apply compression before solving the limbs so landings keep contact.
  const probe=V();
  const floor=(forward,side)=>{
    probe.set(forward,.111,side).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position);
    return clamp((surfaceAt(probe.x,probe.z)+.111*scale-.009-probe.y)/scale,-.13,.13);
  };
  rig.pose(t,ease(0,1.64,pace)*(1-.8*air),0,air,null,0,
    {phase:p.phase,gallop,length:(2.32+2.106*gallop)/scale,floor:lift||p.mill!=null?null:floor,
      descent,compression:.078*crouch+.036*skid+.106*settle+.12*stumble+.15*reach});
  if(!reduce&&(air||reach||stumble)){
    const stretch=clamp((p.vertical||0)/7,-1,1)*air;
    rig.body.rotation.z+=.23*stretch+.17*reach-.11*stumble;
    for(const leg of rig.limbs){
      const curl=leg.front?reach*.42:air*.38*(1-descent);
      leg.upper.rotation.z+=curl;
      leg.knee.rotation.z-=curl*1.6;
      leg.hock.rotation.z+=curl*.6;
    }
  }
  const duck=Math.max(0,Math.sin(PI*clamp(((p.dash??0)-t)/.31,0,1)));
  const flinch=clamp(1-(t-(p.hurt??-2))/.43,0,1);
  const lean=p.dashX*cos(heading)+p.dashZ*sin(heading);
  rig.body.rotation.x=-.136*p.turn-.19*duck*(lean||0);
  rig.body.rotation.z-=.065*flinch;
  rig.neck.rotation.z-=.18*duck+.09*flinch;
  rig.head.rotation.y+=.14*flinch;
  const drive=p.load??0;
  rig.neck.rotation.z+=.047*drive;
  rig.head.rotation.z-=.03*drive;
  const breath=Math.max(0,1-(p.stamina??1));
  rig.jaw.rotation.z-=breath*(.085+.044*sin(9*t));
  rig.head.rotation.z-=.094*crouch+.056*breath-.11*pitch;
  const focus=p.aim||p.vision;
  for(const {ear,s} of rig.ears){
    ear.rotation.y+=s*(focus?.16:.045*sin(t*1.7+s))-.3*p.turn;
    const listen=Math.pow(Math.max(0,sin(t*(s>0?2.03:1.67)+s*2.3)),18);
    ear.rotation.z+=.16*skid+.13*breath+.26*flinch+.19*duck;
    ear.rotation.y+=s*listen*(focus?.04:.27);
    ear.rotation.x+=s*.11*listen;
  }
  const rest=1-ease(.2,1.6,pace);
  // The head steadies as the shoulders roll. The tips of the ears lag
  // behind the stride. Leave the solved torso and planted paws alone.
  const stride=reduce?0:gallop*(1-air);
  rig.neck.rotation.x+=stride*.054*sin(p.phase-.51);
  rig.head.rotation.x-=stride*.038*sin(p.phase-.84);
  rig.head.rotation.z+=stride*.052*cos(p.phase+.41);
  for(const {ear,s} of rig.ears)ear.rotation.z+=stride*(.21+.073*cos(p.phase+s*.33));
  const sniff=p.attention?.target||reduce?0:rest*Math.pow(Math.max(0,sin(t*.89+.8)),6);
  rig.head.rotation.x+=sniff*.09*sin(4.3*t);
  rig.neck.rotation.y+=sniff*.13*sin(3.2*t);
  rig.neck.rotation.z-=.09*skid+sniff*.135;
  rig.head.rotation.z-=sniff*(.09+.017*sin(16*t));
  rig.head.rotation.y+=rest*(focus?0:.062*sin(1.53*t));
  rig.head.rotation.y-=.31*p.turn;
  for(const [i,joint] of rig.tail.entries())joint.rotation.y+=.123*p.turn*cos(i*.31)+.022*drive*sin(i*.46-t*3.2);
  if(p.chatter)expression(rig,p,t,reduce,focus?0:rest);
  const attention=p.attention;
  if(attention&&!reduce&&!focus&&!air){
    const listen=rest*(p.chatter?.caption?.channel==='timber'?0:1);
    const {yaw,pitch,wag}=attention;
    // The neck leads the head, and the ears follow the speaker. Keep
    // the roots of the tail and hind legs clear of one another.
    rig.neck.rotation.y-=yaw*listen*.37;
    rig.head.rotation.y-=yaw*listen*.58;
    rig.neck.rotation.z+=pitch*listen*.43;
    rig.head.rotation.z+=pitch*listen*.57;
    rig.head.rotation.x+=.16*listen*wag*sin(2*t);
    for(const {ear,s} of rig.ears){
      ear.rotation.y+=listen*(.28*yaw+s*.16*wag);
      ear.rotation.z-=.12*wag*listen;
    }
    for(const [i,joint] of rig.tail.entries()){
      joint.rotation.z-=wag*rest*(i===0?.47:.034);
      joint.rotation.y+=wag*rest*.186*sin(9*t-.52*i);
    }
  }
  if(p.howl!=null){
    const call=ease(0,.42,t-p.howl)*(1-ease(1.02,1.56,t-p.howl));
    rig.head.rotation.z+=.47*call;rig.neck.rotation.z+=.27*call;rig.jaw.rotation.z-=.22*call;
  }
}

// A raised brow and one ear turned back sell the aside even in chase view.
function expression(rig,p,t,reduce,rest){
  const line=p.chatter.caption;
  const speaking=line?.channel==='timber'&&line.end>t&&!(t<p.until);
  const age=speaking?t-line.start:0;
  const amount=speaking?ease(0,.36,age)*ease(0,.47,line.end-t):0;
  const glance=line?.glance??1,side=glance<0?-1:1;
  const turn=amount*rest*Math.abs(glance);
  if(!reduce){
    rig.neck.rotation.z+=rest*.085;
    rig.head.rotation.z-=rest*.04;
    rig.neck.rotation.y+=side*turn*.26;
    rig.head.rotation.y+=side*turn*.68;
    rig.head.rotation.x+=side*turn*.17;
    rig.head.rotation.z+=amount*(.084+.034*sin(age*5));
    for(const {ear,s} of rig.ears){
      ear.rotation.y+=s*amount*(s===side?.54:.13);
      ear.rotation.z+=amount*(s===side?.28:-.12);
    }
    // A brief jaw drop as the caption appears, then hold the side-eye.
    rig.jaw.rotation.z-=.12*amount*(1-ease(.45,1.25,age));
  }
  const blink=reduce?0:Math.pow(Math.max(0,cos(2.2+t*1.46+.43*sin(t*1.8))),140);
  for(const {socket,s} of rig.eyes){
    const lift=s===side?.16:-.15;
    socket.scale.y*=(1+amount*lift)*(1-.85*blink);
    socket.rotation.z+=lift*amount;
  }
}

export function roamCamera(camera,s,photo,reduce=false){
  const surge=s.sled&&!reduce?T.MathUtils.smoothstep(s.pace,maxSpeed,boostSpeed)*7:0;
  if(s.sled?.firstPerson&&!s.sled.flight&&!s.sled.rear&&!photo){
    handlebarCamera(camera,s.sled,reduce);
    camera.fov+=surge;camera.far=1640;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();return;
  }
  if(s.room){
    const p=s.room;
    camera.position.set(.65*p.x,3.75,p.z+5.4);
    camera.lookAt(p.x,.77,p.z-1.58);
    camera.far=48;camera.fov=camera.aspect<.8?72:55;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();return;
  }
  if(photo&&s.lens){
    const y=support(s)+1.45+s.lift;
    camera.position.set(s.x,y,s.z);
    camera.lookAt(s.x+sin(s.yaw),y-Math.tan(s.pitch),s.z-cos(s.yaw));
    camera.far=1640;camera.fov=(camera.aspect<.85?45:32)*s.zoom;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    return;
  }
  const profile=vehicles[s.sled?.type],truck=profile?.cab,semi=s.sled?.type==='semi',cinematic=s.sled?.cinematic&&!photo&&!s.sled.rear;
  const reach=(profile?.air||s.sled?.type==='train'?14:semi?13:truck||s.sled?.type==='boat'?9.45:s.sled?7.85:s.aim?3.25:camera.aspect<.85?6.7:5.9)*s.zoom;
  const a=cameraArm(s,reach);
  // Retract immediately for cover. Ease back out instead of snapping from
  // a trunk or wall straight to the full chase distance.
  const last=s.cameraSpring;
  if(last&&!photo&&last.reach===reach&&s.time>last.at){
    const blend=1-Math.exp(-8*(s.time-last.at));
    a.length=Math.min(a.length,last.length+blend*(a.length-last.length));
    a.rise=Math.max(a.rise,last.rise+blend*(a.rise-last.rise));
  }
  s.cameraSpring={at:s.time,length:a.length,rise:a.rise,reach};
  const lift=cinematic?-.61:semi?2.75:truck?1.42:s.sled?.92:s.aim?.15:photo?0:.28;
  // Looking across the court, the house behind Timber shortens the camera
  // arm. Ease up over his ears so both pets stay in the group shot.
  const dx=maple.x-s.x,dz=maple.z-s.z;
  const visit=s.sled||s.aim||Math.abs(dx)>8||dz>0||dz< -8?0:ease(8,4,Math.hypot(dx,dz))*ease(0,2,-dz)*
    ease(2.8,.6,Math.abs(dx*a.z-dz*a.x))*ease(0,2,-dx*a.x-dz*a.z);
  a.shoulder+=visit*1.96;
  const height=Math.max(a.y+a.length*a.slope+lift+a.rise+visit*3.28,support(s,s.x+a.x*a.length,s.z+a.z*a.length)+.45);
  camera.position.set(s.x+a.x*a.length+a.z*a.shoulder,height,s.z+a.z*a.length-a.x*a.shoulder);
  const focus=s.aim?12:1.4+visit*1.82;
  if(cinematic){
    const lead=camera.aspect<.85?.35:1.18;
    camera.lookAt(s.x+sin(s.heading)*lead,a.y-.22,s.z-cos(s.heading)*lead);
  }else camera.lookAt(s.x-a.x*focus,a.y+(semi?1.04:s.sled?.4:s.aim?-(s.pitch-.096)*focus:.025),s.z-a.z*focus);
  camera.far=1640;
  camera.fov=cinematic?(camera.aspect<.85?68:45)+surge:s.sled?(camera.aspect<.85?78:63)+surge:s.aim?43:camera.aspect<.85?68:57;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

// The terrain mesh and paws sample the same height field. The shore
// attribute blends wet snow into the ice with no separate water plane.
function terrain(maps,low,sun,reflection,focus){
  return new T.ShaderMaterial({
    defines:low?{FROSTED:1}:{},
    uniforms:{...sun,focus:{value:focus},horizon:{value:maps.horizon},lake:{value:maps.lake},rock:{value:maps.granite},
      grains:{value:maps.graniteNormal},inclusions:{value:maps.inclusions},ignition:{value:0},
      wolves:{value:[new T.Vector4(),new T.Vector4()]},paws:{value:Array.from({length:8},()=>V())},
      weak:{value:thinZones.map(p=>new T.Vector2(p.x,p.z))},fracture:{value:V(0,0,100)},
      camp:{value:new T.Vector4()},fieldLight:{value:V()},scan:{value:V()},
      stress:{value:0},wake:{value:0},stabilized:{value:false},rinkOpen:{value:false},
      rink:{value:new T.Vector4(rink.x,rink.z,rink.w,rink.d)},
      denArch:{value:new T.Vector2(den.x,archZ)},
      mirror:{value:reflection.texture},resolution:{value:new T.Vector2()},mirrorWeight:{value:0}},
    vertexShader:`
      attribute vec3 terrain;
      attribute vec3 byway;
      varying vec3 highway;
      attribute float groomed;
      varying float trail;
      uniform vec2 focus;
      uniform vec3 paws[8];
      varying vec3 world,n;
      varying vec3 detail;
      void main(){
        world=position;n=normal;detail=terrain;trail=groomed;highway=byway;
        if(terrain.x>0. && distance(position.xz,focus)<10.){
          for(int j=0;j<8;j++){
            vec2 d=position.xz-paws[j].xy;
            float r2=dot(d,d);
            world.y+=paws[j].z*(.027*exp(-r2*6.)-.118*exp(-r2*19.));
          }
        }
        world.y-=4.5*smoothstep(51.,63.,distance(focus,position.xz));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      ${wausauSky}
      ${landscapeColor}
      ${shade}
      ${moonlight}
      ${strata}
      ${streetFinish}
      ${roadBeam}
      uniform sampler2D rock,grains;
      uniform vec4 wolves[2];
      uniform vec3 paws[8];
      uniform vec2 denArch,weak[${thinZones.length}];
      uniform vec4 camp,headlight;
      uniform float lightBar;
      uniform vec3 fieldLight,scan;
      uniform float stress,wake;
      uniform bool stabilized,rinkOpen;
      uniform vec4 rink;
      uniform vec3 fracture;
      varying vec3 highway;
      varying float trail;
      varying vec3 world,n;
      varying vec3 detail;
      void main(){
        float edge=detail.x;
        float d=distance(world,cameraPosition);
        if(d>=53.){
          gl_FragColor=vec4(foothills(world,n,edge,detail.y,detail.z,d),1.);
          return;
        }
        vec2 q=world.xz;
        vec3 ray=normalize(world-cameraPosition);
        vec3 slab=texture2D(lake,q*.116+vec2(.031,.24)).rgb;
        float powder=texture2D(lake,mat2(.3,.95,-.95,.3)*q*.067).g;
        float dust=texture2D(rock,q*.48).g;
        float pale=texture2D(lake,q*1.32).g;
        float open=clearing(world);
        vec2 bump=texture2D(grains,q*.63).rg-.5;
        vec3 normal=normalize(n+vec3(bump.x,0.,bump.y)*.22);
        vec3 lightRay=winterKey();
        float key=max(0.,dot(normal,lightRay));
        float ripple=sin(q.x*1.9+q.y*.52+dust*4.);
        float light=.36+.17*open+.55*open*key;
        vec3 snow=vec3(.57,.75,.94)*light*(.55+dust*.39+.59*pale+.46*slab.g+ripple*.032);
        // Fine, wind-aligned streaks break up broad snowfields close by.
        vec2 windUV=mat2(.82,.572,-.572,.82)*q;
        float crust=texture2D(lake,windUV*vec2(.088,.57)+.045*slab.rg).g;
        float comb=sin(windUV.y*46.+crust*5.+.69*sin(windUV.x*7.));
        float pathLight=pow(max(0.,dot(reflect(ray,normal),lightRay)),6.);
        snow*=.894+.31*crust+.037*comb*(1.-smoothstep(3.,12.,d));
        snow+=vec3(.216,.12,.044)*climate.y*(.21+pathLight)*open;
        snow+=vec3(.008,.039,.091)*(1.-key)*open;
        snow+=vec3(.075,.037,.012)*climate.y*key*key;
        snow+=vec3(.023,.083,.092)*northernLight(world);
        float rim=edge+slab.g*.82+dust*.56;
        float drift=sin(dot(q,vec2(.61,1.2))-.82*weather.x+dust*2.);
        snow+=vec3(.098,.11,.128)*climate.w*smoothstep(.46,.97,drift)*powder;
        // Cross-lit wind crust and isolated ice crystals close to the camera.
        float grainLight=pow(max(0.,dot(reflect(ray,normal),lightRay)),16.);
        snow+=vec3(.36,.43,.55)*grainLight*smoothstep(.69,.84,pale+.31*bump.x)*(1.-smoothstep(5.,19.,d));
        vec2 court=q-rink.xy;
        bool skating=rinkOpen&&all(lessThan(abs(court),rink.zw));
        if(skating)rim=-3.;
        // Keep pale markings and sidewalks independent from the meadow.
        vec3 field=snow;
        if(season>0.){
          vec3 grass=season==1.?vec3(.275,.486,.126):season==2.?vec3(.088,.337,.079):vec3(.247,.265,.066);
          vec3 soil=vec3(.239,.147,.074);
          float tuft=smoothstep(.11,.48,powder+.19*dust+.1*ripple);
          field=mix(soil,grass,.54+.46*tuft)*light*(.61+.49*dust+.53*pale+.21*slab.g);
          if(season==3.){
            float litter=smoothstep(.13,.32,powder+.046*sin(q.y*.87+sin(q.x)));
            field=mix(field,vec3(.47,.155,.021)*light*(.65+dust),litter);
            field+=vec3(.26,.109,.006)*step(.34,pale)*litter;
          }
          if(season==1.)field+=vec3(.23,.177,.14)*smoothstep(.68,.86,pale)*tuft;
          field*=1.-climate.z*.2;
          snow=vec3(.395,.454,.521)*light*(.91+.53*dust);
        }
        vec3 color=field;
        if(rim<.82){
          vec2 scratches=vec2(slab.g-.175,powder-.17)*.71;
          vec3 reflectedRay=reflect(ray,normalize(vec3(.28*scratches.x,1.,.31*scratches.y)));
          float frost=smoothstep(.18,.48,slab.g+.48*(powder-.165));
          float fresnel=.34+.53*pow(1.-clamp(-ray.y,0.,1.),3.);
          vec3 reflection=mountains(reflectedRay,1.8);
          if(mirrorWeight>0.){
            vec2 uv=gl_FragCoord.xy/resolution;
            uv.x=1.-uv.x;
            uv+=scratches*vec2(.058,.16);
            vec2 spread=vec2(.001,.002+.014*frost);
            vec3 scene=texture2D(mirror,uv).rgb*.56;
            scene+=.22*(texture2D(mirror,uv+spread).rgb+texture2D(mirror,uv-spread).rgb);
            reflection=mix(reflection,scene,mirrorWeight);
          }
          float glint=pow(max(0.,dot(reflectedRay,lightRay)),46.);
          reflection+=vec3(1.,.587,.241)*glint*(.23+climate.y)*(1.-climate.z);
          vec3 deep=slab*vec3(.44,.78,1.07)+vec3(.002,.028,.063);
          deep*=.82+(powder-.1)*1.8;
          vec3 ice=mix(deep,reflection*vec3(.82,.98,1.08),fresnel*(1.-.78*frost));
          #ifdef FROSTED
            vec3 veins=texture2D(inclusions,q*.228).rgb;
            ice+=vec3(.43,.75,.91)*dot(veins,vec3(.8,.42,.44))*(1.-frost*.63);
          #else
            ice+=strata(q,-ray,scratches,frost);
          #endif
          ice+=vec3(.42,.62,.76)*frost*.57;
          ice*=.7+.33*open;
          ice+=vec3(.015,.082,.074)*northernLight(world);
          ice+=vec3(.18,.24,.29)*open*pow(max(0.,dot(reflectedRay,lightRay)),83.)*(.56+slab.r+frost*.6);
          if(!stabilized||q.y< -500.){
            float radius=distance(q,weak[0]);
            for(int i=1;i<${thinZones.length};i++)radius=min(radius,distance(q,weak[i]));
            float thin=1.-smoothstep(-1.5,1.5,radius-${thinRadius.toFixed(1)}+powder);
            if(thin>0.){
              float seams=texture2D(inclusions,q*.054+scratches*.028).r;
              ice=mix(ice,ice*vec3(.42,.81,.83)+vec3(.02,.105,.102),thin*.81);
              ice+=seams*thin*vec3(.61+.83*stress,.92,1.12);
            }
          }
          if(fracture.z<9.){
            vec2 delta=q-fracture.xy;
            float dist=length(delta);
            float phase=atan(delta.y,delta.x)*5.+powder*2.+dust*.55;
            float crack=1.-smoothstep(.01,.095,abs(sin(phase))*max(.28,dist));
            float radius=min(4.,fracture.z*18.);
            ice+=vec3(.56,.87,1.)*crack*(1.-smoothstep(radius-.9,radius,dist))*(1.-smoothstep(5.,9.,fracture.z));
          }
          // Narrow leads of open water within the frozen river.
          if(q.y< -297. && q.y> -495.){
            float line=abs(q.x-49.-21.*sin(q.y*.036)-2.8*sin(q.y*.33));
            float flow=weather.x*2.6;
            float foam=texture2D(lake,vec2(q.x*.17,(q.y-flow)*.076)).g;
            float lead=1.-smoothstep(3.2,4.65,line+.78*sin(q.y*.65)+foam);
            vec3 current=mix(vec3(.014,.057,.088),reflection,.29+.19*sin(q.x*4.+q.y*6.-flow+5.*foam));
            current+=vec3(.37,.62,.69)*foam*smoothstep(2.5,4.3,line);
            if(wake>0.){
              vec2 rel=q-headlight.xy;
              float back=-dot(rel,headlight.zw);
              float side=abs(dot(rel,vec2(-headlight.w,headlight.z)));
              float band=abs(side-.56-.22*back);
              current+=vec3(.66,.94,1.)*wake*(1.-smoothstep(.03,.39,band))*
                smoothstep(.2,2.,back)*(1.-smoothstep(2.,8.,back))*(.4+foam);
            }
            ice=mix(ice,current,lead);
          }
          if(skating){
            float line=min(abs(length(court)-1.69),abs(court.x));
            float border=min(rink.z-abs(court.x),rink.w-abs(court.y));
            ice=mix(ice,vec3(.14,.52,.75),.39)+vec3(.14,.18,.16)*open;
            ice=mix(ice,vec3(.76,.91,.96),.75*(1.-smoothstep(.036,.082,line)));
            ice+=vec3(.44,.22,.08)*exp(-border*1.6);
          }
          if(season>0.&&!skating)ice=ice*vec3(.53,.86,.83)+vec3(.005,.037,.012);
          color=mix(ice,field,smoothstep(-.48,.82,rim));
        }
        // A packed blue bed with pairs of ski grooves and raised edges.
        if(trail<4. && edge>0.){
          float lip=trail-${trailHalfWidth}+.16*(powder-.3);
          float bed=1.-smoothstep(-.23,.16,lip);
          float grooves=1.-smoothstep(.048,.15,abs(abs(trail-1.46)-.53));
          float bank=1.-smoothstep(.03,.42,abs(lip-.19));
          if(season>0.){
            vec3 earth=vec3(.322,.222,.132)*light*(.88+.57*dust-.29*grooves-.26*climate.z);
            color=mix(color,earth,bed);
          }else{
            color*=1.-bed*(.16+.19*grooves+.04*powder);
            color+=vec3(.027,.08,.113)*bed+vec3(.14,.167,.18)*bank;
          }
        }
        ${roadPaint}
        ${cityPaint}
        ${highwayPaint}
        // Tire ruts lead around the plow turnaround above the supper club.
        if(q.x>179.&&q.x<273.&&abs(q.y+109.)<13.){
          vec2 road=q-vec2(260.,-109.);
          float bend=abs(length(road)-8.7);
          float line=min(bend,max(road.x,abs(road.y)));
          float tread=1.-smoothstep(.11,.29,abs(line-.86)+.11*powder);
          color*=1.-(.094+.16*tread)*(1.-smoothstep(2.,3.6,line));
        }
        // Sample contacts on the actual surface to keep them attached to
        // sloping banks. Paw weight fades as each foot leaves the ground.
        float contact=1.;
        for(int i=0;i<2;i++){
          vec2 delta=q-wolves[i].xy;
          if(dot(delta,delta)>5.)continue;
          vec2 axis=wolves[i].zw;
          vec2 local=vec2(dot(delta,axis),dot(delta,vec2(axis.y,-axis.x)));
          contact*=1.-.62*max(0.,1.65-length(axis)*.65)*exp(-dot(local*local,vec2(1.14,4.4)));
          for(int j=0;j<4;j++){
            vec3 paw=paws[4*i+j];
            vec2 offset=q-paw.xy;
            contact*=1.-paw.z*.68*exp(-dot(offset,offset)*46.);
          }
        }
        // World-space footing and warm light bounce stay on the slope
        // when Timber orbits the fire or moves the shelter to a new site.
        if(dot(camp.zw,camp.zw)>.5){
          vec2 v=q-camp.xy;
          vec2 tent=vec2(dot(v,camp.zw),dot(v,vec2(-camp.w,camp.z)));
          contact*=1.-.72*exp(-.75*dot(tent,tent));
          vec2 pit=tent-vec2(1.25,1.8);
          float heat=exp(-dot(pit,pit)*.57)*(.93+.07*sin(weather.x*19.));
          color+=vec3(.98,.318,.046)*(.12+.88*lamplight())*(heat+.23*exp(-length(tent-vec2(0.,1.31))));
        }
        if(fieldLight.z!=0.){
          vec2 v=q-fieldLight.xy;
          float r2=dot(v,v);
          contact*=1.-.67*exp(-r2*2.6);
          vec3 tint=fieldLight.z>0.?vec3(.94,.34,.047):vec3(.045,.64,.57);
          color+=tint*abs(fieldLight.z)*exp(-r2*.63);
        }
        vec2 cave=q-denArch;
        contact*=1.-.67*exp(-dot(cave*cave,vec2(.043,.21)));
        color*=contact*mix(sunlight(world+vec3(0.,.035,0.)),1.,.69*climate.z);
        // Amber light spills onto the launch and tapers at the waterline.
        vec2 dock=vec2(abs(q.x)-4.56,q.y-19.3);
        float radial=dot(dock,dock);
        float pool=(.76*exp(-radial*.38)+.27*exp(-radial*.079))*lamplight();
        color+=vec3(.98,.39,.086)*pool*(.57+crust*.65);
        vec2 lamp=cave-vec2(2.3,-2.);
        color+=vec3(.52,.21,.035)*exp(-dot(lamp,lamp)*.42);
        color+=(vec3(.23,.148,.05)*detail.y+vec3(.92,.46,.12)*detail.z)*lamplight();
        if(dot(headlight.zw,headlight.zw)>.5){
          float beam=beamAt(q,headlight,lightBar);
          color+=vec3(1.,.83,.55)*beam*(.048+lamplight()*.34);
        }
        if(scan.z>0.){
          float r=length(q-scan.xy);
          color+=vec3(.036,.68,.51)*scan.z*(1.-smoothstep(.45,2.76,r)+.33*exp(-12.*abs(r-2.31)));
        }
        color=winterColor(color,d);
        vec3 farColor=foothills(world,n,edge,detail.y,detail.z,d);
        gl_FragColor=vec4(mix(color,farColor,smoothstep(highway.x<4.3?34.:14.,53.,d)),1.);
      }`
  });
}

// Tile geometries and instance buffers belong to a tile. Materials, rock
// shapes, branch geometry and textures are shared for the scene lifetime.
function streamScene(group,land,material,maps,low,lighting,focus){
  const shake=V(),plant=conifers(maps,low,lighting,focus,shake),stone=stoneAndSnow(maps,lighting.uniforms);
  const carpet=understory(lighting.uniforms,low);
  const stems=forestStands(lighting.uniforms,low,focus);
  const shapes=[0,1,2].map(i=>rockShape(low,i)),tiles=new Map();
  // Exposed granite breaks into low shelves. Use the boulder material for
  // the same snow line and relief on the broad tops and steep joint faces.
  const ledge=new T.CylinderGeometry(.85,1,1.56,7,1,false,0,2*PI);
  ledge.translate(0,.21,0);
  const m=new T.Object3D(),normal=V(),up=V(0,1,0);
  const patch=new T.PlaneGeometry(2,2).rotateX(-PI/2);
  const shade=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st; varying float strength; void main(){st=uv;vec4 p=instanceMatrix*vec4(position,1.);strength=1.-smoothstep(18.,44.,distance(cameraPosition,p.xyz));gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 st; varying float strength; void main(){gl_FragColor=vec4(.006,.046,.087,.54*strength*(1.-smoothstep(.0,.48,length(st-.5))));}`
  });
  function build(tile,season){
    const {x,z}=tile;
    const props=season?tile.props.map(p=>seasonalTree(p,season)):tile.props;
    const groundMesh=mesh(land,relief(x,z,cellSize,low?32:56),material);
    const stand=new T.Group();group.add(stand);
    stems(stand,{props,cover:tile.cover});
    const floor=carpet(stand,tile);
    const rock=[[],[],[]],shelves=[],clusters=new Map(),shadows=[];
    for(const p of props){
      if(p.tree){
        const trunk=p.kind==='pine'?.46:p.kind==='cedar'?.29:0;
        if(!p.kind||p.kind==='sapling'||trunk){
          const u=Math.floor(p.x/16)*16+8,v=Math.floor(p.z/16)*16+8,key=u+v*2048;
          if(!clusters.has(key))clusters.set(key,{x:u,z:v,trees:[]});
          clusters.get(key).trees.push({...p,y:p.y+p.h*trunk-.24,h:p.h*(1-trunk),near:true});
        }
      }else if(p.ledge){
        for(let j=0;j<3;j++){
          m.position.set(p.x+.12*j,p.y+p.h*(j*.34-.04),p.z);
          m.scale.set(p.r*(1.04-.056*j),p.h*.34,p.r*.94);
          m.rotation.set(.06,.08*p.angle+.11*j,-.085);
          m.updateMatrix();shelves.push(m.matrix.clone());
        }
      }else{
        m.position.set(p.x,p.y,p.z);m.scale.set(p.r,p.h*1.17,p.r*.88);
        m.rotation.set(0,p.angle,.11);m.updateMatrix();rock[p.type%3].push(m.matrix.clone());
      }
      normal.set(ground(p.x-.6,p.z)-ground(p.x+.6,p.z),1.2,ground(p.x,p.z-.6)-ground(p.x,p.z+.6)).normalize();
      m.quaternion.setFromUnitVectors(up,normal);
      m.position.set(p.x,p.y+.09,p.z);m.scale.setScalar(p.tree?p.h*.26:p.r*1.64);
      m.updateMatrix();shadows.push(m.matrix.clone());
    }
    instances(stand,patch,shade,shadows);
    instances(stand,ledge,stone,shelves);
    rock.forEach((list,i)=>instances(stand,shapes[i],stone,list));
    for(const c of clusters.values())c.select=plant(stand,c.trees);
    return {
      draw(s,tier){
        groundMesh.visible=nearest(tile,s)<63;
        stand.visible=distance(s,tile)<89;
        if(floor)floor.visible=nearest(tile,s)<(tier>1?44:26);
        if(stand.visible)for(const c of clusters.values())c.select(tier>1&&distance(s,c)<(tier===2?22:33));
      },
      dispose(){
        groundMesh.removeFromParent();groundMesh.geometry.dispose();floor?.geometry.dispose();
        stand.removeFromParent();stand.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      }
    };
  }
  let active,pending=[],leafy=false;
  function nearest(tile,s){
    const dx=Math.max(0,Math.abs(tile.x-s.x)-cellSize/2);
    const dz=Math.max(0,Math.abs(tile.z-s.z)-cellSize/2);
    return Math.hypot(dx,dz);
  }
  return (s,tier,update=false)=>{
    if(leafy!==!!s.season){
      for(const tile of tiles.values())tile.dispose();
      tiles.clear();active=null;leafy=!!s.season;
    }
    if(active!==s.tiles){
      active=s.tiles;
      for(const [key,tile] of tiles)if(!active.has(key)){tile.dispose();tiles.delete(key);}
      pending=[...active].filter(([key])=>!tiles.has(key));
    }
    // The detailed surface meets the distant mesh by 63 m. Stream the
    // reserve row one tile per animation frame, prioritising visible gaps
    // on first entry, restore or a sudden change in direction.
    if(update&&pending.length){
      pending.sort((a,b)=>nearest(a[1],s)-nearest(b[1],s));
      do{
        const [key,tile]=pending.shift();
        tiles.set(key,build(tile,s.season));
      }while(pending.length&&nearest(pending[0][1],s)<63);
    }
    stems.foliage(s.season);
    focus.set(s.x,s.z);
    if(s.shake&&lighting.uniforms.weather.value.x>0)shake.set(s.shake.x,s.shake.z,s.time-s.shake.time);
    else shake.set(0,0,100);
    for(const tile of tiles.values())tile.draw(s,tier);
  };
}

// Rough, tapered prisms catch thin highlights along their broken faces.
function frozenShards(maps){
  const geometry=new T.CylinderGeometry(.54,.78,2.9,6,3, false);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const tip=y>1,base=y< -1;
    pos.setXYZ(i,x*(tip?.48:base?.72:1)+.12*y,y+.27*x-.23*z,z*(tip?.42:1));
  }
  geometry.computeVertexNormals();
  function material(trapped){
    return new T.ShaderMaterial({
      transparent:trapped,uniforms:{veins:{value:maps.inclusions},lake:{value:maps.lake},
        horizon:{value:maps.horizon},opacity:{value:trapped?.69:1}},
      vertexShader:`
        varying vec3 point,n;
        varying vec2 st;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          n=normalize(mat3(modelMatrix)*normal);
          point=p.xyz;st=uv;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        ${wausauSky}
        uniform sampler2D veins,lake;
        uniform float opacity;
        varying vec3 point,n;
        varying vec2 st;
        void main(){
          vec3 ray=normalize(point-cameraPosition),normal=normalize(n);
          vec3 reflected=mountains(reflect(ray,normal),1.);
          float frost=texture2D(lake,st*vec2(1.7,.63)).g;
          float crack=texture2D(veins,st*vec2(1.4,.74)).r;
          float rim=pow(1.-abs(dot(normal,ray)),2.);
          vec3 ice=mix(vec3(.023,.11,.26),vec3(.21,.73,.87),st.y*.68+frost);
          ice+=reflected*.42+vec3(.69,.93,1.)*(.57*rim+crack*1.25);
          gl_FragColor=vec4(ice,opacity);
        }`
    });
  }
  const clear=material(true),blue=material(false);
  return (cluster,trapped)=>{
    for(let j=-2;j<=2;j++){
      const side=Math.abs(j),size=1.32-.25*side+.09*sin(9*j);
      const shard=mesh(cluster,geometry,trapped?clear:blue,j*.63,size*1.37,.31*cos(j*4));
      shard.rotation.set(.14*sin(j),j*.93,-.16*j);
      shard.scale.set(.88,size,.93);
    }
  };
}

function landmarks(group,s,maps,lighting){
  const stone=stoneAndSnow(maps,lighting.uniforms),rocks=[0,1,2].map(i=>rockShape(false,i));
  const shards=frozenShards(maps),repairs=fieldRepairs(group,maps,shards,s.locks);
  const metal=surface(0x243849),light=basic(0xffbb61);
  const arch=new T.Group();group.add(arch);
  // Offset granite shelves frame the open passage between the two pillars.
  const y=ground(den.x,archZ);
  for(const [i,[x,dy,z,w,h,d,roll]] of [
    [-3.8,.63,0,2.02,2.76,1.56,-.24],[3.8,1.15,.1,1.83,2.67,1.52,.18],
    [-3.6,2.86,.2,2.12,1.25,1.62,.23],[2.5,3.74,.32,2.78,1.1,1.58,-.08],
    [-.89,3.2,-.11,3.44,.93,1.33,.05],[.88,4.26,.14,2.33,.63,1.5,.08],
    [3.87,.16,-1.34,1.35,1.2,1,.06],[-3.13,-.13,-1.3,1.06,1.14,.85,-.15]
  ].entries()){
    const b=mesh(arch,rocks[i%3],stone,den.x+x,y+dy,archZ+z);
    b.scale.set(w,h,d);b.rotation.set(.03*i,.16*cos(i),roll);
  }
  const beacon=new T.Group();group.add(beacon);
  const ember=glow(beacon);
  ember(2.3,ground(2.3,archZ-2)+1.42,archZ-2,2.3,0xff9933,1.05);
  const lamp=mesh(beacon,new T.OctahedronGeometry(.41),light,2.3,ground(2.3,archZ-2)+1.4,archZ-2);
  const sites=s.targets.map((target,i)=>{
    const cluster=new T.Group();group.add(cluster);
    cluster.position.set(target.x,target.y,target.z);
    const halo=glow(cluster);
    // Off the trail, the crystal's solid footprint reads as a granite
    // outcrop. Keep it visible and avoid invisible collision boundaries.
    const cairn=i>1?mesh(group,rocks[i%3],stone,target.x,target.y,target.z):null;
    if(cairn){cairn.scale.set(.93,1.21,.79);cairn.rotation.set(.09,i*.8,-.16);}
    if(i===1){
      mesh(cluster,new T.CylinderGeometry(.16,.32,7,10),metal,0,3.5,0);
      for(let j=0;j<3;j++){
        mesh(cluster,new T.BoxGeometry(1.26,1,.65),metal,0,1+j*1.35);
        mesh(cluster,new T.BoxGeometry(1.32,.09,.74),light,0,1.3+j*1.35);
      }
      mesh(cluster,new T.ConeGeometry(.45,1,12),light,0,7.3,0);
    }else{
      shards(cluster,i===0);
      if(i>1)cluster.scale.setScalar(.52);
    }
    return (s,t)=>{
      const obj=s.targets[i];
      cluster.visible=!obj.broken||i===1;
      const shown=revealCrystals(s);
      if(i>1){
        cluster.visible=!obj.broken&&shown;
        cairn.visible=!obj.broken&&!shown;
        cluster.rotation.y=t*.74;cluster.position.y=obj.y+.4+.14*sin(t*1.82+i);
      }
      halo(0,i===1?7.35:1.76,0,i===1?3:4.6,obj.broken?0x6dffbb:i===1?0xff8b33:0x48e7ff,i>1?.82:i===0&&!shown?.13:1.25);
    };
  });
  return (s,t,camera)=>{
    // Cut away the roof when the camera is inside or behind the den.
    const {x,z}=camera.position;
    arch.visible=Math.min(Math.abs(x),Math.abs(s.x))>6||
      Math.min(z,s.z)>archZ+2.1||Math.max(z,s.z)<archZ-2.1;
    beacon.visible=distance(camera.position,lamp.position)>2;
    repairs(s,t);
    lamp.rotation.y=t;sites.forEach(draw=>draw(s,t));
  };
}

function trails(group){
  const fly=ravenFlock(group);
  let roost=null,stepId=0,owner;
  const stamps=new T.InstancedMesh(new T.PlaneGeometry(.205,.25),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv-.5;
          gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        void main(){
          vec2 a=vec2(abs(st.x),st.y);
          float pad=length((a-vec2(.0,-.13))*vec2(1.,1.35))-.31;
          float toe=length((a-vec2(.115,.27))*vec2(1.,.74))-.10;
          float outer=length((a-vec2(.325,.102))*vec2(1.,.78))-.091;
          float edge=min(pad,min(toe,outer));
          float lip=smoothstep(-.058,.014,edge);
          vec3 packed=mix(vec3(.028,.075,.129),vec3(.74,.86,.95),lip);
          gl_FragColor=vec4(packed*(.81+.39*st.y),.81*(1.-smoothstep(.007,.062,edge)));
        }`
    }),512);
  stamps.count=0;stamps.frustumCulled=false;group.add(stamps);
  const foot=new T.Object3D(),normal=V(),axis=V(0,0,1);
  return (s,reduce,prints)=>{
    if(owner!==s){owner=s;stepId=stamps.count=0;roost=null;fly(-1,0,0,0,1);}
    if(!reduce&&(!roost||s.time-roost.at>6)){
      const tree=s.props.find(p=>p.tree&&!p.kind&&p.h>7&&distance(s,p)<(s.time-s.howl<.4?16:7)&&
        (p.x-s.x)*sin(s.yaw)-(p.z-s.z)*cos(s.yaw)>1.4);
      if(tree)roost={...tree,at:s.time};
    }
    if(roost)fly(reduce?-1:s.time-roost.at,roost.x,roost.y+2.4,roost.z,roost.x>s.x?1:-1);
    if(s.season){stepId=stamps.count=0;return;}
    if(!prints.length)return;
    for(const {x,z,front,side} of prints){
      if(shoreDistance(x,z)<-.4)continue;
      foot.scale.setScalar(front?1.04:.9);
      normal.set(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize();
      foot.quaternion.setFromUnitVectors(axis,normal);foot.rotateZ(-s.heading-side*.074);
      foot.position.set(x,ground(x,z)+.027,z);foot.updateMatrix();
      stamps.setMatrixAt(stepId++%512,foot.matrix);
    }
    stamps.count=Math.min(stepId,512);stamps.instanceMatrix.needsUpdate=true;
  };
}

function effects(group){
  const a=V(),b=V(),c=V();
  const rounds=Array.from({length:6},()=>({line:bolt(group),flash:glow(group)}));
  const scent=new T.InstancedMesh(new T.OctahedronGeometry(.095),basic(0xffcb68),42);
  const m=new T.Object3D();group.add(scent);scent.frustumCulled=false;
  const echo=mesh(group,new T.RingGeometry(.974,1,64),new T.MeshBasicMaterial({
    color:0x8dece6,transparent:true,depthWrite:false,side:T.DoubleSide}));
  echo.rotation.x=-PI/2;
  return (s,reduce,photo)=>{
    const age=s.time-s.howl,target=destination(s);
    echo.visible=age<1.55&&!reduce;
    echo.scale.setScalar(age*4+.24);echo.material.opacity=.78-age*.49;
    echo.position.set(s.x,support(s)+.2,s.z);
    scent.visible=!photo&&!!target&&!target.roadTown&&(s.vision||age<scentDuration(s));
    if(scent.visible){
      const path=scentTrail(s,target);
      scent.count=path.length;
      for(let i=0;i<scent.count;i++){
        const {x,z}=path[i];
        m.position.set(x,ground(x,z)+.32+(reduce?0:.15*sin(s.time*4-i*.62)),z);
        m.scale.setScalar(i%3===0?1.4:.78);m.updateMatrix();scent.setMatrixAt(i,m.matrix);
      }
      scent.instanceMatrix.needsUpdate=true;
    }
    rounds.forEach(({line,flash},i)=>{
      const shot=s.shots[i];
      if(!shot){line(null,null,0,0);flash(0,0,0,0,0,0);return;}
      a.copy(shot);b.copy(shot.end);
      const age=s.time-shot.hit;
      const u=shot.weapon===0?1:clamp((s.time-shot.time)/(shot.hit-shot.time),0,1);
      c.lerpVectors(a,b,u);
      if(shot.weapon===2)c.y+=4*u*(1-u);
      const power=shot.weapon===0?1-age*4:age<0?1:0;
      if(shot.weapon!==0)a.lerp(c,.87);
      line(a,c,shot.weapon,Math.max(0,power),false);
      flash(c.x,c.y,c.z,age<0?.85:1.6+age*5,shot.weapon===2?0xff7223:0xffcf72,
        (reduce?.8:2.8)*clamp(1-age*3,0,1));
    });
  };
}

export function valley(scene,initial,maps,low,lens,quality,renderer){
  const root=new T.Group(),group=new T.Group(),inside=new T.Group();
  scene.add(root);root.add(group,inside);
  const {lighting}=lens;
  const sun={...lens.sun,headlight:{value:new T.Vector4(0,0,0,0)},lightBar:{value:0},roadY:{value:0}};
  const sky=winterSky(maps,low,lighting,undefined,wausauSky);
  sky.scale.setScalar(12.8);group.add(sky);
  const focus=new T.Vector2();
  const lights=cityAndSlopes(group,maps,lighting.uniforms);
  const works=fieldWorks(group,inside,sun),thicket=brush(group,low);
  const forest=forestFixtures(group,sun),town=townArt(group,sun),roads=highwayArt(group,sun);
  const village=settlement(group,sun),north=northernSites(group,sun);
  const signs=driveArt(group);
  const sleds=valleySleds(group,low,sun,maps.horizon);
  const saucer=flyingSaucer(group);
  const ghosts=haunting(group);
  const playerShips=[];
  const stars=nightStars(group,lighting.uniforms);
  const flakes=snowfall(group,low);
  const reflection=new T.WebGLRenderTarget(1,1);
  const mirror=new T.PerspectiveCamera(),toward=V();
  const land=new T.Group();group.add(land);
  const material=terrain(maps,low,sun,reflection,focus),lake=material.uniforms;
  const distantTrees=background(group,maps,focus,low,lake);
  const trees=streamScene(group,land,material,maps,low,lighting,focus);
  const sites=landmarks(group,initial,maps,lighting);
  const drawEffects=effects(group),tracks=trails(group),steps=pawContacts();
  const wildlife=drawWildlife(group,ground,true),snow=looseSnow(group),breath=winterBreath(group);
  const friend=createWolf(false,true);group.add(friend.root);
  const coat=winterWolf(friend,sun,true,true,true,maps.mask);
  const foot=V();
  function contacts(i,o,rig){
    const scale=(i?1.17:1)*(1+.71*o.lift);
    lake.wolves.value[i].set(o.x,o.z,sin(o.heading)*scale,-cos(o.heading)*scale);
    for(const [j,leg] of rig.limbs.entries()){
      leg.foot.getWorldPosition(foot);
      const height=foot.y-ground(foot.x,foot.z);
      lake.paws.value[4*i+j].set(foot.x,foot.z,1-ease(.09,.33,height));
    }
  }
  const aim=V();
  function reflect(camera,s){
    if(s.room)return;
    // Fade to the panorama inland. The mirrored forest is deliberately
    // rendered with its distant crowns at the smaller reflection scale.
    const shore=shoreDistance(s.x,s.z);
    lake.mirrorWeight.value=quality.light?0:1-ease(10,23,shore);
    if(!lake.mirrorWeight.value)return;
    const {x,y}=renderer.getDrawingBufferSize(lake.resolution.value);
    const scale=quality.reflection;
    reflection.setSize(Math.ceil(x*scale),Math.ceil(y*scale));
    reflectCamera(mirror,camera,toward);
    const falling=flakes.mesh.visible;
    flakes.mesh.visible=false;land.visible=false;sky.position.copy(mirror.position);trees(s,0);
    // The distant ice shares this target. Unbind it during the mirror pass.
    lake.mirror.value=null;
    renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
    lake.mirror.value=reflection.texture;
    renderer.setRenderTarget(null);
    flakes.mesh.visible=falling;land.visible=true;sky.position.copy(camera.position);trees(s,quality.tier);
  }
  return {group:root,reflect,dispose(){signs.dispose();works.dispose();reflection.dispose();town.dispose();roads.dispose();village.dispose();north.dispose();},draw(camera,s,reduce,wolf,photo){
    const t=reduce?0:s.time;
    illuminate(lighting.uniforms,s,reduce);
    inside.visible=!!s.room;group.visible=!s.room;works.update(s,t);
    if(s.room)return {x:0,y:0,locked:false};
    if(s.sled)sun.roadY.value=support(s);
    lake.lightBar.value=s.sled?.kit?.lights?1:0;
    signs.update(s,photo);
    sleds(s,reduce,lake.headlight.value,photo);
    saucer(s.ufo);
    ghosts(s,camera,reduce);
    let count=0,playerPose;
    for(const ship of s.sleds){
      if(ship.type!=='ufo'||distance(s,ship)>=68)continue;
      const pose=pilotSaucer(ship,s.time,reduce);
      const drawShip=playerShips[count++]??=flyingSaucer(group);
      drawShip(pose);
      if(!playerPose||ship===s.sled)playerPose=pose;
    }
    for(;count<playerShips.length;count++)playerShips[count](null);
    const scan=s.ufo??playerPose;
    if(scan)lake.scan.value.set(scan.x,scan.z,scan.beam);
    else lake.scan.value.z=0;
    lake.wake.value=!reduce&&!s.sled?.flight&&s.sled?.type==='boat'?clamp(s.sled.speed/9,0,1):0;
    stars(s.sky,renderer.domElement.height);
    thicket(s);flakes.draw(s,reduce||insideHall(s)||nearPortico(s),renderer.domElement.height);
    lights(t,s);
    village.draw(s,t);north.draw(s,t);town.draw(s,t,photo);roads.draw(s);forest(s);wildlife(s,reduce);
    const camp=s.outfit.camp;
    if(camp&&distance(s,camp)<55)lake.camp.value.set(camp.x,camp.z,cos(camp.yaw),-sin(camp.yaw));
    else lake.camp.value.set(0,0,0,0);
    const source=s.waypoint?.event&&!s.boss&&s.stage!==2?s.waypoint:s.events.signal;
    if(source)lake.fieldLight.value.set(source.x,source.z,
      ['laser','thaw','howl'].includes(source.action)?-.41:source.action==='stove'?.91:.22);
    else lake.fieldLight.value.z=0;
    lake.rinkOpen.value=s.relay.city;lake.stress.value=s.stress;lake.stabilized.value=s.relay.lake;
    const f=s.fracture;
    if(f)lake.fracture.value.set(f.x,f.z,s.time-f.time);
    else lake.fracture.value.z=100;
    lighting.landscape(s.props,s.cx*cellSize,s.cz*cellSize,s.minutes);
    lighting.uniforms.course.value=0;
    sky.position.copy(camera.position);
    distantTrees(s);trees(s,quality.tier,true);sites(s,t,camera);drawEffects(s,reduce,photo);
    const p=s.companion;
    friend.root.visible=distance(s,p)<52;
    if(friend.root.visible){
      friend.finish.snow.value=s.season?0:.21+s.sky.snow*.52;
      roamPose(friend,p,s.time,.61,reduce);coat.show(t,reduce?0:.4+s.sky.storm,0,distance(s,p)>12,0,true);
    }
    breath(s,wolf,friend,reduce||!!s.season||insideHall(s));
    contacts(0,s,wolf);
    const prints=steps(s,wolf.limbs,lake.paws.value);
    tracks(s,reduce,prints);snow(s,reduce,prints);
    if(friend.root.visible)contacts(1,p,friend);
    else{
      lake.wolves.value[1].set(1000,1000,0,1);
      for(let i=4;i<8;i++)lake.paws.value[i].z=0;
    }
    const point=aimAt(s);
    aim.copy(point).project(camera);
    return {x:aim.x,y:aim.y,locked:!!point.lock};
  }};
}
