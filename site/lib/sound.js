// Entirely synthesized in the browser. Audio is off until explicitly enabled.
export function soundscape() {
  let ctx,bus,wind,enabled=false;
  function enable() {
    if(!ctx) {
      ctx=new AudioContext();
      bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
      const frames=ctx.sampleRate*3, data=ctx.createBuffer(1,frames,ctx.sampleRate);
      const samples=data.getChannelData(0);
      for(let i=0;i<frames;i++)samples[i]=Math.random()*2-1;
      const source=ctx.createBufferSource();source.buffer=data;source.loop=true;
      wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=310;
      source.connect(wind).connect(bus);source.start();
      const air=ctx.createOscillator(), range=ctx.createGain();
      range.gain.value=105;air.frequency.value=.16;air.connect(range).connect(wind.frequency);air.start();
    }
    enabled=!enabled;
    if(enabled)ctx.resume();
    bus.gain.setTargetAtTime(enabled?.34:0,ctx.currentTime,.04);
    return enabled;
  }
  function note(from,to,length,volume,type='sine',pan=0,attack=.02) {
    if(!enabled)return;
    const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
    o.type=type;p.pan.value=pan;
    o.frequency.setValueAtTime(from,t);
    o.frequency.exponentialRampToValueAtTime(to,t+length*.53);
    o.frequency.exponentialRampToValueAtTime(to*.85,t+length);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(volume,t+Math.min(attack,length*.33));
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g).connect(p).connect(bus);o.start();o.stop(t+length+.02);
    o.onended=()=>{o.disconnect();g.disconnect();p.disconnect();};
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden)ctx.suspend();else if(enabled)ctx.resume();
  });
  return {
    enable,
    pulse(){note(98,46,1,.9);note(630,80,.18,.2,'triangle');},
    chime(ok){note(ok?523:93,ok?800:65,.55,.35,'triangle');},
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
