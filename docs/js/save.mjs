export const SAVE_KEY='egg-mama-save-v2', SETTINGS_KEY='egg-mama-settings-v1';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
function read(store,key){try{return JSON.parse(store?.getItem(key));}catch{return null;}}
function put(store,key,value){try{store.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export const randomSeed=()=>Math.floor(Math.random()*4294967296);
export const newJourney=seed=>({v:2,journeySeed:seed>>>0,circuit:1,chapter:0,flag:0,eggs:0,score:0,flock:0,beacons:0,reached:{circuit:1,chapter:0},playSeconds:0,savedAt:0});
export function loadSave(store){
  const s=read(store,SAVE_KEY);
  if(s?.v===2&&[s.journeySeed,s.circuit,s.chapter,s.flag,s.eggs,s.score,s.flock,s.beacons].every(nat)&&s.chapter<13&&s.circuit>=1&&s.flock<=5)
    return {...s,playSeconds:Number.isFinite(s.playSeconds)?Math.max(0,s.playSeconds):0,reached:s.reached??{circuit:s.circuit,chapter:s.chapter}};
  const old=read(store,'egg-hero-journey-v1'),o=old?.state;
  if(old?.format!==1||!o||o.over||![o.stage,o.collected,o.points,o.ducklings,o.beaconsLit].every(nat))return null;
  const circuit=Math.floor(o.stage/13)+1,chapter=o.stage%13;
  const migrated={...newJourney(randomSeed()),circuit,chapter,reached:{circuit,chapter},eggs:o.collected,score:o.points,flock:Math.min(5,o.ducklings),beacons:o.beaconsLit};
  writeSave(store,migrated);return migrated;
}
export const writeSave=(store,save)=>put(store,SAVE_KEY,save);
export function flagOf(level,index){const cp=level.checkpoints[index];return {chapter:cp.ch,flag:index-level.chapters[cp.ch].flag};}
export function resolveFlag(level,s){const start=level.chapters[s.chapter].flag,end=level.chapters[s.chapter+1]?.flag??level.checkpoints.length;return Math.min(start+s.flag,end-1);}
export function saveAt(prev,{circuit,chapter,flag,carry,playSeconds,beaconLit=false}){
  const reached=prev.reached.circuit>circuit || (prev.reached.circuit===circuit&&prev.reached.chapter>chapter)?prev.reached:{circuit,chapter};
  return {...prev,...carry,circuit,chapter,flag,playSeconds,reached,beacons:prev.beacons+Number(beaconLit),savedAt:Date.now()};
}
export function loadSettings(store){
  let muted=false;try{muted=store?.getItem('egg-hero-sound')==='off';}catch{}
  const s=read(store,SETTINGS_KEY)||{},best=read(store,'egg-hero-best');
  return {muted:s.muted??muted,tapToJump:s.tapToJump??true,best:s.best??{score:Number(best)||0,eggs:0}};
}
export const writeSettings=(store,s)=>put(store,SETTINGS_KEY,s);
