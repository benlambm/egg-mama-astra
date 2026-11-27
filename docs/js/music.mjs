import { CHAPTERS } from './chapters.mjs';
// Four small phrases share a rising third and a falling answer. A 64-bar arrangement
// moves the tune between voices, thins to a bridge and brings it back over countermelody.
const phrases=[
  [[0,0],[2,2],[4,4],[7,7],[10,4],[12,2]], [[0,4],[3,7],[6,9],[10,7],[13,4]],
  [[0,2],[3,4],[6,7],[9,4],[12,2]], [[0,4],[4,2],[8,0]],
  [[0,9],[2,7],[5,4],[8,2],[12,4]], [[1,4],[4,7],[7,12],[10,9],[14,7]],
  [[0,7],[4,9],[6,7],[9,4],[12,2]], [[0,2],[3,4],[7,2],[11,0]]
];
const keys=[72,74,69,76,70,69,67,74,71,77,68,72,74], bpms=[122,124,106,120,112,102,126,118,99,113,104,116,128];
const voices=['triangle','sine','sine','triangle','triangle','sine','sawtooth','triangle','sine','sine','triangle','triangle','sawtooth'];
export const SONGS=Object.fromEntries(['title',...CHAPTERS.map(c=>c.id),'beacon'].map((id,k)=>{
  const index=Math.max(0,(k-1)%13),beacon=id==='beacon';
  return [id,{id,bpm:id==='title'?106:bpms[index],key:keys[index],voice:voices[index],bars:id==='title'?24:64,index,beacon}];
}));
export function notesAt(song,step) {
  const bar=Math.floor(step/16)%song.bars,tick=step%16,section=Math.floor(bar/8),bridge=section===4,full=section===6||section===7||song.beacon;
  const variation=[0,0,4,0,4,4,0,4][section],phrase=phrases[variation+bar%4],root=song.key;
  const chord=[0,-5,-3,-7][Math.floor(bar/2)%4];
  const notes=[];
  const dark=[4,5,8,10].includes(song.index);
  const modal=n=>dark&&[4,9].includes(n%12)?n-1:n;
  for(const [at,n] of phrase)if(at===tick && (!bridge||at%2===0)){
    const pitch=root+modal(n)+(bridge?-12:section===7&&bar%4===2?12:0);
    notes.push([song.voice,pitch,at===0?2.8:1.9,.13]);
    if(full)notes.push(['sine',pitch-5,2.5,.052]);
    if(song.index===8)notes.push(['echo',pitch,3,.035]);
  }
  if([0,8,12].includes(tick)&&(!bridge||tick===0))notes.push(['triangle',root-24+chord+(tick===12?7:0),tick===0?4:2,.20]);
  if((bar%4===3||full)&&tick===14)notes.push(['sine',root+modal(7),1.1,.065]);
  if((tick===0||tick===8)&&!bridge)notes.push(['kick',0,1,.11]);
  if((tick===4||tick===12)&&section!==4)notes.push(['rim',0,.5,.07]);
  if((full||section===2)&&tick%4===2)notes.push(['hat',0,.3,.035]);
  return notes;
}
