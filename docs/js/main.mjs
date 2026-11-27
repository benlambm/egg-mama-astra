import { CHAPTERS } from './chapters.mjs';
import { T } from './tuning.mjs';
import { generateLevel, levelSeed } from './levelgen.mjs';
import { createGame, startRun, easeIn, step, act, drainEvents, snapshotCarry } from './sim.mjs';
import { newJourney, randomSeed, writeSave, loadSave, saveAt, loadSettings, writeSettings, flagOf, resolveFlag } from './save.mjs';
import { createUI, icon } from './ui.mjs';
import { Renderer } from './render.mjs';
import { Input } from './input.mjs';
import { GameAudio } from './audio.mjs';
const stage=document.querySelector('#stage'),pauseButton=document.querySelector('#pause-btn');
const caption=document.querySelector('#caption'),eggCount=document.querySelector('#egg-count');
let store=null;try{store=window.localStorage;}catch{}
const settings=loadSettings(store);let save=loadSave(store),base=save||newJourney(randomSeed());
const subtitle=document.querySelector('#story-caption');
const introLength=11;
let normalJourney=null,practice=false,intro=false;
let g,level,screen='title',menuParent='title',rotateBack=null,seconds=base.playSeconds,portrait=false;
let clock=0,captionUntil=0,countUntil=0,acc=0,previous=performance.now(),musicChapter=base.chapter;
const audio=new GameAudio(settings),renderer=new Renderer(document.querySelector('#game')),ui=createUI(document.querySelector('#ui'),action);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const input=new Input(stage,{onAction:a=>act(g,a),onPause:escape,onMute:()=>action('sound'),isActive:()=>screen==='play'&&g.status==='running'});
input.tapToJump=settings.tapToJump;pauseButton.innerHTML=icon('pause');pauseButton.onclick=()=>action('pause');
function stopIntro(){
  intro=false;subtitle.hidden=true;
}
function introCaption(){
  const elapsed=g.t;
  if(elapsed>=introLength){stopIntro();return;}
  const line=elapsed<2.2?'“Oh, my poor little eggs!”':elapsed<5.6?'“The storm scattered them all over the meadow.”':elapsed<8.5?'“Help me gather as many as you can.”':'“Golden eggs hatch into ducklings!”';
  subtitle.hidden=false;
  if(subtitle.textContent!==line)subtitle.textContent=line;
}
function build(){
  stopIntro();
  base=save||base;const seed=levelSeed(base.journeySeed,base.circuit);
  if(!level||level.seed!==seed)level=generateLevel({circuit:base.circuit,seed});
  g=createGame(level,base,{checkpoint:resolveFlag(level,base)});seconds=base.playSeconds;
  musicChapter=g.slot;renderer.preload(g.slot);renderer.resetCamera(g);clearHud();
}
function clearHud(){caption.textContent='';eggCount.hidden=true;captionUntil=countUntil=0;}
function say(text,duration=2.5){caption.textContent=text;captionUntil=g.t+duration;}
function refresh(){
  if(screen==='play'){ui.hide();return;}

  ui.show(screen,{chapter:g.slot,circuit:level.circuit,...snapshotCarry(g),saved:!!save,muted:settings.muted,tap:settings.tapToJump,
    percent:Math.floor(Math.min(1,Math.max(0,g.mama.x/level.beacon.x))*100),seconds,practice,portrait});
}
function open(screenName){
  screen=screenName;input.clear();pauseButton.hidden=screen!=='play';acc=0;
  if(screen!=='play')subtitle.hidden=true;
  if(screen==='play'){ui.hide();audio.playSong(CHAPTERS[g.slot].song);musicChapter=g.slot;audio.resume();}
  else{clearHud();if(screen==='title'){audio.playSong('title');if(audio.ac)audio.resume();}else if(screen!=='finish')audio.suspend();refresh();}
}
function saveCheckpoint(data){
  save=saveAt(base,{...data,carry:snapshotCarry(g),playSeconds:seconds});base=save;
  if(practice)return true;
  settings.best.score=Math.max(settings.best.score,g.score);settings.best.eggs=Math.max(settings.best.eggs,g.eggs);
  writeSettings(store,settings);return writeSave(store,save);
}
function start(fresh=false){
  if(fresh||!save){save=newJourney(randomSeed());writeSave(store,save);}
  build();intro=g.slot===0&&g.checkpoint===0;audio.unlock();startRun(g);open('play');say('Chapter '+(g.slot+1)+' · '+CHAPTERS[g.slot].name,2);
}
function practiceChapter(index){
  if(!Number.isInteger(index)||!CHAPTERS[index])return;
  if(!practice)normalJourney={save,base};
  practice=true;
  save={...newJourney(base.journeySeed),circuit:level.circuit,chapter:index};
  start();
}
function mainTitle(){
  if(practice){
    ({save,base}=normalJourney);normalJourney=null;practice=false;
  }
  build();menuParent='title';open('title');
}
function action(name,chapter){
  switch(name){
    case 'play':case 'continue':case 'retry':case 'keep-going':start();break;
    case 'pause':if(screen==='play'&&g.status==='running'){open('pause');}break;
    case 'resume':easeIn(g);open('play');break;
    case 'title':mainTitle();break;
    case 'practice':practiceChapter(Number(chapter));break;
    case 'start-over':open('reset-confirm');break;
    case 'cancel-start-over':open('title');break;
    case 'confirm-start-over':start(true);break;
    case 'help':case 'journal':menuParent=screen;open(name);break;
    case 'close':open(menuParent);break;
    case 'sound':settings.muted=!settings.muted;audio.setMuted(settings.muted);writeSettings(store,settings);
      if(screen==='title'&&!settings.muted){audio.unlock();audio.playSong('title');audio.resume();}
      if(screen!=='play')refresh();else say(settings.muted?'Sound off':'Sound on',1.1);break;
    case 'tap-to-jump':settings.tapToJump=!settings.tapToJump;input.tapToJump=settings.tapToJump;writeSettings(store,settings);refresh();break;
    case 'fullscreen':if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else stage.requestFullscreen?.().catch(()=>{});break;
    case 'rotate-continue':if(!portrait){const to=rotateBack||'title';rotateBack=null;if(to==='play'){easeIn(g);}open(to);if(to==='finish'){audio.playSong('beacon');audio.resume();}}break;
  }
}
function escape(){
  if(screen==='play')action('pause');else if(screen==='pause')action('resume');
  else if(['help','journal'].includes(screen))action('close');else if(screen==='reset-confirm')action('cancel-start-over');
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;renderer.resize(w,h,window.devicePixelRatio||1);
  portrait=h>w&&Math.min(w,h)<900;
  if(!g)return;
  if(portrait&&screen!=='rotate'){rotateBack=screen;open('rotate');}
  else if(screen==='rotate')refresh();
}
function backgrounded(){
  if(screen==='play'&&g.status==='running')open('pause');
  else if(screen==='play'){rotateBack='play';open('rotate');}
  audio.suspend();input.clear();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)backgrounded();});
window.addEventListener('blur',backgrounded);window.addEventListener('pagehide',backgrounded);
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
function events(){
  const list=drainEvents(g);renderer.spawn(list,g);
  for(const e of list){
    audio.handle(e);
    switch(e.type){
      case 'egg':case 'gold':
        eggCount.innerHTML=icon('egg')+g.eggs;eggCount.hidden=false;countUntil=g.t+2;
        if(e.type==='gold'&&!e.hatched)say('The flock is full! +50');break;
      case 'hatch':say('Duckling hatched! '+e.flock+' / 5');break;
      case 'respawn':renderer.resetCamera(g);break;
      case 'duckling-lost':say('A duckling saved Mama!');break;
      case 'shield':say('Shield ready');break;
      case 'shield-break':say('Shield absorbed the hit');break;
      case 'magnet':say('Egg magnet!');break;
      case 'checkpoint':{
        const ok=saveCheckpoint({circuit:level.circuit,...flagOf(level,e.index)});
        say(practice?'Practice checkpoint':ok?'Checkpoint saved':'Checkpoint reached · browser storage unavailable');break;
      }
      case 'chapter-enter':say('Chapter '+(e.index+1)+' · '+CHAPTERS[e.index].name);break;
      case 'cue':say(e.text,e.kind==='story'?4:2.8);break;
      case 'beacon':saveCheckpoint({circuit:level.circuit+1,chapter:0,flag:0,beaconLit:true});audio.playSong('beacon');say('The summit beacon is lit!',3);break;
    }
  }
}
function frame(now){
  const dt=Math.max(0,Math.min(T.maxFrame,(now-previous)/1000));previous=now;
  if(screen==='play'){
    acc+=dt;
    while(acc>=T.step&&screen==='play'){
      if(g.status==='running')seconds+=T.step;step(g,input.held);events();acc-=T.step;
      if(g.status==='dead'&&g.statusT>=T.deadSeconds)open('dead');
      else if(g.status==='beacon'&&g.statusT>=2.5)open('finish');
    }
    if(g.status==='running'&&g.slot!==musicChapter&&g.mama.x-level.chapters[g.slot].x0>T.blendHalf/2){musicChapter=g.slot;audio.playSong(CHAPTERS[g.slot].song,{fade:3.5});}
    if(intro)introCaption();if(g.t>captionUntil)caption.textContent='';if(g.t>countUntil)eggCount.hidden=true;
  }
  if(screen==='title')clock+=dt;
  const titleScene=screen==='title'||(['journal','help','reset-confirm'].includes(screen)&&menuParent==='title')||screen==='rotate'&&rotateBack==='title';
  renderer.draw(g,titleScene?'title':screen,clock,screen==='play'?Math.max(0,acc/T.step):1,reduced.matches,dt);
  requestAnimationFrame(frame);
}
resize();build();open('title');resize();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
