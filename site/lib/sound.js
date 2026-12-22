import {plateDelay} from './motion.js';

// Entirely synthesized in the browser. Audio is off until explicitly enabled.
export function soundscape(offline=null) {
  let ctx,bus,wind,noise,enabled=false;
  function enable() {
    if(!ctx) {
      ctx=offline?.context??new AudioContext();
      bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
      const frames=ctx.sampleRate*3, data=ctx.createBuffer(1,frames,ctx.sampleRate);
      noise=data;
      const samples=data.getChannelData(0);
      for(let i=0;i<frames;i++)samples[i]=Math.random()*2-1;
      const source=ctx.createBufferSource();source.buffer=data;source.loop=true;
      wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=310;
      source.connect(wind).connect(bus);source.start();
      const air=ctx.createOscillator(), range=ctx.createGain();
      range.gain.value=105;air.frequency.value=.16;air.connect(range).connect(wind.frequency);air.start();
    }
    enabled=!enabled;
    if(enabled&&!offline)ctx.resume();
    bus.gain.setTargetAtTime(enabled?.34:0,ctx.currentTime,.04);
    return enabled;
  }
  function note(from,to,length,volume,type='sine',pan=0,attack=.02) {
    if(!enabled)return;
    const t=offline?.time??ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
    o.type=type;p.pan.value=pan;
    o.frequency.setValueAtTime(from,t);
    o.frequency.exponentialRampToValueAtTime(to,t+length*.53);
    o.frequency.exponentialRampToValueAtTime(to*.85,t+length);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(volume,t+Math.min(attack,length*.33));
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g).connect(p).connect(bus);o.start(t);o.stop(t+length+.02);
    o.onended=()=>{o.disconnect();g.disconnect();p.disconnect();};
  }
  function hiss(pitch,length,volume,pan=0){
    if(!enabled)return;
    const t=offline?.time??ctx.currentTime,source=ctx.createBufferSource(),g=ctx.createGain();
    const filter=ctx.createBiquadFilter(),p=ctx.createStereoPanner();
    filter.type='bandpass';filter.frequency.value=pitch;filter.Q.value=.65;
    source.buffer=noise;p.pan.value=pan;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+length*.12);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    source.connect(filter).connect(g).connect(p).connect(bus);
    source.start(t,Math.random());source.stop(t+length);
    source.onended=()=>{source.disconnect();g.disconnect();filter.disconnect();p.disconnect();};
  }
  // Fire from the same clock as the visible latches, even after pausing or
  // switching tabs. Skipping prevents the remaining cues from being triggered.
  const cues=[
    [.14,()=>{note(48,104,.83,.74);note(84,438,.67,.16,'triangle');}],
    [.57,()=>{hiss(4600,.16,.33);note(1140,580,.152,.096,'triangle');}],
    [.97,()=>note(236,569,.39,.097,'triangle',-.51)],
    [1.21,()=>note(198,533,.45,.09,'triangle',.51)],
    [1.38,()=>{hiss(610,1.36,.7);note(47,93,1.22,.61,'sine',0,.22);}],
    [2.64,()=>{note(106,37,.51,.72);hiss(2800,.32,.24,-.4);}],
    [2.83,()=>{note(63,124,1.821,.71,'triangle',0,.41);hiss(1950,.95,.34);}],
    [3.72,()=>{hiss(330,.47,.73,-.41);note(112,43,.48,.87);}],
    [4.47,()=>{note(135,51,.52,.9);hiss(460,.56,.6,.3);}],
    [4.93,()=>{hiss(3400,.78,.38,-.28);hiss(1362,1.05,.45,.36);}],
    [5.16,()=>{note(82,39,.52,.53);hiss(4100,.23,.21,.35);}],
    [5.8,()=>{hiss(522,1.12,.51);note(141,282,1.65,.45,'sine',-.12,.27);note(280,574,1.47,.149,'triangle',.18,.28);}],
    [6.78,()=>{note(105,213,1.46,.28,'sine',.67,.39);note(179,427,1.73,.108,'sine',-.62,.49);}],
    [7.7,()=>{note(88,33,.892,.56);hiss(480,.8,.41);}]
  ];
  for(let i=0;i<8;i++)cues.push([plateDelay(7-i),()=>{
    note(382-i*21,113,.18,.18,'triangle',i*.136-.6);
    hiss(2240,.128,.296,i*.136-.6);
  }]);
  document.addEventListener('visibilitychange',()=>{
    if(!ctx||offline)return;
    if(document.hidden)ctx.suspend();else if(enabled)ctx.resume();
  });
  return {
    enable,
    quiet(mute){
      if(bus&&enabled)bus.gain.setTargetAtTime(mute?0:.34,ctx.currentTime,.02);
    },
    score(from,run){
      if(!enabled)return;
      const t=run.time,beat=Math.floor(t/.35);
      if(beat!==Math.floor(from/.35)){
        const bass=[55,65.41,49,41.2][Math.floor(beat/8)%4];
        if(beat%4===0)note(bass,bass,1.65,.23,'triangle',0,.16);
        if(beat%2===0||t>37)note(91,35,.28,t>37?.33:.18);
        if(t>14&&beat%2)hiss(3100,.14,.13,Math.sin(beat)*.7);
      }
      if(from<26.6&&t>=26.6)this.howl(720,-.83);
      if(from<29&&t>=29)this.howl(260,.77);
      if(from<32&&t>=32&&run.discovery)this.howl(820,.9);
    },
    awaken(from,to){if(enabled)for(const [time,play] of cues)if(from<time&&time<=to)play();},
    pulse(){note(98,46,1,.9);note(630,80,.18,.2,'triangle');},
    fire(weapon,side){
      const pan=side*.38;
      if(weapon===0){
        note(1340,186,.24,.33,'sine',pan,.004);
        note(645,86,.16,.17,'triangle',pan,.006);
      }else if(weapon===1){
        hiss(2750,.085,.61,pan);note(216,61,.1,.32,'triangle',pan,.002);
      }else{
        hiss(630,.47,.89,pan);note(187,37,.44,.5,'triangle',pan,.018);
      }
    },
    dartThrow(){hiss(1650,.21,.15);},
    dartHit(hit){
      const pan=hit.x/365;
      hiss(3100,.055,.37,pan);
      note(hit.points?210:342,84,.16,.56,'triangle',pan,.002);
      note(94,56,.13,.28,'sine',pan,.004);
    },
    shatter(side){
      const pan=side*.57;
      hiss(4300,.31,.63,pan);note(230,48,.23,.42,'triangle',pan,.002);
      for(const f of [1494,2736,3527])note(f,f*.82,.34,.085,'sine',pan,.004);
    },
    chime(ok){note(ok?523:93,ok?800:65,.55,.35,'triangle');},
    paw(side){
      hiss(2270,.094,.14,side*.29);
      note(81,39,.126,.19,'sine',side*.29,.005);
    },
    crack(){
      note(184,38,.89,.52,'triangle');
      note(825,123,.19,.17,'sawtooth',-.75);
      note(386,54,.42,.25,'triangle',.52);
    },
    howl(ms,pan=0){
      const f=ms>370?220:294;
      note(f*.63,f,ms/1000+.56,.48,'sine',pan,.14);
      note(f*.63*2,f*2.018,ms/1000+.65,.17,'triangle',pan,.12);
      note(f*.63*3,f*2.986,ms/1000+.44,.085,'sine',pan,.15);
    }
  };
}
