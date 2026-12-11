const motifs = {
  jump:[{hz:292,end:520,duration:.12,type:'square',volume:.045}],
  word:[{hz:523,duration:.09},{hz:659,duration:.09},{hz:784,duration:.16}],
  stamp:[{hz:988,duration:.09,type:'sine'},{hz:1319,duration:.09,type:'sine'}],
  bump:[{hz:184,end:95,duration:.2,type:'triangle',volume:.09}],
  bridge:[{hz:349,duration:.12},{hz:440,duration:.12},{hz:523,duration:.19}],
  carve:[{hz:523,duration:.06,type:'triangle'},{hz:698,duration:.10}],
  cart:[{hz:152,end:102,duration:.14,type:'square',volume:.038}],
  order:[{hz:660,duration:.09},{hz:880,duration:.11},{hz:1109,duration:.19}],
  gate:[{hz:392,duration:.12},{hz:523,duration:.17}],
  start:[{hz:392,duration:.09},{hz:523,duration:.14}],
  delivered:[{hz:523,duration:.14},{hz:659,duration:.14},{hz:784,duration:.14},{hz:1047,duration:.32}],
  step:[{hz:105,end:74,duration:.034,type:'triangle',volume:.026}],
};
const scores = {
  workshop:{tune:[74,0,76,81,79,0,76,0,74,0,69,74,76,79,76,0],bass:[50,45,48,47],step:.24},
  alley:{tune:[72,0,76,79,76,0,74,0,72,0,67,72,74,76,74,0],bass:[48,55,45,52],step:.23},
  river:{tune:[69,72,76,0,74,0,72,0,67,71,74,0,72,0,76,0],bass:[45,52,43,55],step:.20},
  hills:{tune:[72,76,79,84,0,81,79,0,76,79,83,84,81,79,76,0],bass:[48,52,53,55],step:.25},
  'market-gate':{tune:[74,0,77,81,79,0,77,74,76,0,79,81,79,76,74,0],bass:[50,57,48,55],step:.19},
  'fish-stall':{tune:[69,0,76,74,72,0,69,0,67,0,72,74,76,0,74,0],bass:[45,52,48,55],step:.235},
  'lantern-yard':{tune:[67,71,74,79,0,76,74,0,72,76,79,81,79,76,72,0],bass:[43,50,48,52],step:.265},
};
const hz = note => 440 * 2 ** ((note-69)/12);

export function createSound(AudioContextClass) {
  let context;
  let master;
  let timer;
  let playing=false;
  let generation=0;
  let beat=0;
  let next=0;
  let scene=null;

  function note(time,{hz:frequency,end,duration,type='triangle',volume=.065}) {
    const wave=context.createOscillator();
    const envelope=context.createGain();
    wave.type=type;
    wave.frequency.setValueAtTime(frequency,time);
    if (end) wave.frequency.exponentialRampToValueAtTime(end,time+duration);
    envelope.gain.setValueAtTime(.001,time);
    envelope.gain.linearRampToValueAtTime(volume,time+.009);
    envelope.gain.exponentialRampToValueAtTime(.001,time+duration);
    wave.connect(envelope).connect(master);
    wave.start(time);
    wave.stop(time+duration+.02);
    wave.onended=()=>{wave.disconnect();envelope.disconnect();};
  }

  function schedule() {
    if (!playing || !scene) return;
    const {tune,bass,step}=scores[scene];
    const now=context.currentTime;
    if (next<now-.2) next=now+.03;
    while (next<now+.22) {
      const pitch=tune[beat%tune.length];
      if (pitch) note(next,{hz:hz(pitch),duration:step*.72,volume:.028,type:scene==='river'?'sine':'triangle'});
      if (beat%4===0) note(next,{hz:hz(bass[Math.floor(beat/4)%bass.length]),duration:step*1.8,volume:.04});
      if (beat%4===2 && scene!=='hills') note(next,{hz:108,end:65,duration:.05,volume:.025});
      beat++;
      next+=step;
    }
  }

  async function toggle() {
    const request=++generation;
    if (!AudioContextClass) return false;
    if (playing) {
      playing=false;
      clearInterval(timer);
      master.gain.setValueAtTime(0,context.currentTime);
      return false;
    }
    try {
      if (!context) {
        context=new AudioContextClass();
        master=context.createGain();
        master.connect(context.destination);
      }
      await context.resume();
      if (generation!==request) return playing;
      master.gain.setValueAtTime(.55,context.currentTime);
      playing=true;
      next=context.currentTime+.04;
      schedule();
      timer=setInterval(schedule,130);
      return true;
    } catch {
      return false;
    }
  }

  function setScene(nextScene) {
    if (nextScene===scene) return;
    scene=nextScene;
    beat=0;
    if(playing) {
      next=context.currentTime+.11;
      schedule();
    }
  }

  function play(effect) {
    if (!playing) return;
    let start=context.currentTime+.01;
    for (const item of motifs[effect]) {
      note(start,item);
      start+=item.duration*.88;
    }
  }
  return {toggle,play,setScene};
}
