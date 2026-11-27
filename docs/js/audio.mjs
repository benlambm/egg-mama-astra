import { SONGS, notesAt } from './music.mjs';
const hz=m=>440*2**((m-69)/12);
function tone(ac,dest,type,freq,end,time,duration,volume){
  const osc=ac.createOscillator(),gain=ac.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,time);
  if(end!==freq)osc.frequency.exponentialRampToValueAtTime(end,time+duration);
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(volume,time+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(gain);gain.connect(dest);osc.start(time);osc.stop(time+duration+.005);
}
function beat(ac,bus,song,step,time){
  const dur=15/song.bpm;
  for(const [voice,n,len,vol] of notesAt(song,step)){
    if(voice==='kick')tone(ac,bus,'sine',145,53,time,.12,vol);
    else if(voice==='rim'||voice==='hat')tone(ac,bus,voice==='rim'?'triangle':'square',voice==='rim'?790:3510,voice==='rim'?340:2100,time,.034,vol);
    else{const f=hz(n);tone(ac,bus,voice==='echo'?'sine':voice,f,f,time+(voice==='echo'?2*dur:0),len*dur,vol*(voice==='sawtooth'?.45:1));}
  }
}
const cues={egg:[1047,1568],gold:[880,1175,1480,1760,2349], 'duckling-lost':[1568,1175,784,523],checkpoint:[784,1047,1568],beacon:[523,659,784,1047,1319,1568,2093],jump:[310,540],spring:[330,659,988],stomp:[210,530],hit:[230,130],shield:[659,988,1319],magnet:[440,660,880],'shield-break':[1319,660,330],dead:[330,262,196],land:[135], 'crumble-fall':[180,123]};
export class GameAudio {
  constructor({muted=false}={}){this.muted=muted;this.song=null;this.step=0;this.timer=null;this.paused=true;}
  unlock(){
    if(!this.ac){const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)return;
      this.ac=new Ctor();const a=this.ac;
      this.master=a.createGain();this.master.gain.value=this.muted?0:.65;
      const limiter=a.createDynamicsCompressor();this.master.connect(limiter);limiter.connect(a.destination);
      this.duck=a.createGain();this.duck.gain.value=.66;const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;this.duck.connect(hp);hp.connect(this.master);
      try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
    }
  }
  setMuted(m){
    this.muted=m;
    if(this.master)this.master.gain.setTargetAtTime(m?0:.65,this.ac.currentTime,.04);
  }
  playSong(id,{fade=.35}={}){
    if(this.song?.id===id)return;
    this.tail?.bus.disconnect();this.tail=null;
    if(this.ac&&this.bus&&this.song)this.tail={song:this.song,step:this.step,next:this.next,bus:this.bus,end:this.ac.currentTime+fade};
    this.song=SONGS[id];this.step=0;
    if(this.ac){
      const t=this.ac.currentTime,old=this.bus;
      if(old){old.gain.cancelScheduledValues(t);old.gain.setTargetAtTime(.0001,t,Math.max(.01,fade/4));}
      this.bus=this.ac.createGain();this.bus.gain.setValueAtTime(.001,t);this.bus.gain.linearRampToValueAtTime(1,t+fade);this.bus.connect(this.duck);
      this.next=t+.03;
    }
  }
  resume(){
    this.unlock();if(!this.ac)return;
    if(!this.bus&&this.song){const id=this.song.id;this.song=null;this.playSong(id);}
    this.paused=false;this.ac.resume().catch(()=>{});this.next=this.ac.currentTime+.03;
    if(this.timer===null){this.timer=setInterval(()=>this.schedule(),35);this.schedule();}
  }
  schedule(){if(!this.song||!this.bus||this.paused||this.ac.state!=='running')return;
    const t=this.ac.currentTime;
    if(this.tail){
      const tail=this.tail;
      if(t>=tail.end){tail.bus.disconnect();this.tail=null;}
      else{
        tail.next=Math.max(t,tail.next);
        while(tail.next<Math.min(t+.13,tail.end)){
          beat(this.ac,tail.bus,tail.song,tail.step,tail.next);
          tail.step=(tail.step+1)%(tail.song.bars*16);tail.next+=15/tail.song.bpm;
        }
      }
    }
    this.next=Math.max(t,this.next);
    while(this.next<t+.13){beat(this.ac,this.bus,this.song,this.step,this.next);this.step=(this.step+1)%(this.song.bars*16);this.next+=15/this.song.bpm;}
  }
  suspend(){this.paused=true;clearInterval(this.timer);this.timer=null;this.ac?.suspend().catch(()=>{});}
  handle(e){
    if(this.muted||!this.ac||!cues[e.type])return;
    const a=this.ac,t=a.currentTime,notes=cues[e.type],special=['gold','beacon','checkpoint','duckling-lost'].includes(e.type);
    if(special){this.duck.gain.cancelScheduledValues(t);this.duck.gain.setTargetAtTime(.21,t,.02);this.duck.gain.setTargetAtTime(.66,t+.4+notes.length*.07,.16);}
    notes.forEach((f,i)=>tone(a,this.master,e.type==='hit'?'triangle':'sine',f,f*(e.type==='jump'?1.25:1),t+i*(special?.085:.038),special?.24:.10,special?.25:.16));
  }
  async renderOffline(id,seconds,rate=22050){const ctx=new OfflineAudioContext(1,Math.ceil(seconds*rate),rate),song=SONGS[id],gain=ctx.createGain();gain.gain.value=.5;gain.connect(ctx.destination);
    for(let i=0;i*15/song.bpm<seconds;i++)beat(ctx,gain,song,i,i*15/song.bpm);return ctx.startRendering();}
}
