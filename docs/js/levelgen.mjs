import { CHAPTERS, difficulty } from './chapters.mjs';
import { rng, mixSeed } from './rng.mjs';
import { T } from './tuning.mjs';

export const levelSeed = (seed, circuit) => mixSeed(seed, circuit);
const Y = T.groundY;
const signatures = ['banks','switchback','ferry','orchard','shale','canopy','thorns','ferry','transfer','ravine','canopy','arches','ascent'];
const common = ['banks','ravine','switchback','canopy','ferry','arches'];
// The opening is choreographed: players meet each threat before a later room combines them.
const meadow = ['banks','ferry','canopy','ravine','orchard','thorns','switchback','shale','ascent'];
const species = ['native','hopper','charger','diver','flyer'];

export function generateLevel({ circuit = 1, seed }) {
  const level = { circuit, seed, start:{x:0,y:Y}, chapters:[], platforms:[], pickups:[], enemies:[], hazards:[], springs:[], checkpoints:[], cues:[], beats:[] };
  let origin = 0;
  CHAPTERS.forEach((chapter,ch) => {
    const rand = rng(mixSeed(seed,ch));
    const length = chapter.seconds*T.cruise;
    // Later landscapes retain their checkpoint numbering for existing journeys.
    const sections = ch === 0 ? 3 : Math.ceil(chapter.seconds/26);
    level.chapters.push({index:ch,x0:origin,x1:origin+length,flag:level.checkpoints.length});
    const pickup = (kind,x,y) => level.pickups.push({kind,x,y,ch});
    const row = (x,y,count,spacing=26) => {
      for(let k=0;k<count;k++) pickup('egg',x+k*spacing,y-23);
    };
    const arc = (x,y) => {
      for(const fraction of [.17,.49,.82]){
        const t=fraction*2*T.jumpSpeed/T.gravity;
        pickup('egg',x-15+T.cruise*t,y-17-T.jumpSpeed*t+T.gravity*t*t/2);
      }
    };
    const platform = (kind,x,y,w,motion) => {
      const p={kind,x,y,w,ch,h:kind==='ground'?154:15,ice:!!chapter.ice};
      if(motion)p.motion=motion;
      level.platforms.push(p);return p;
    };
    const floor=(a,b,y=Y)=>platform('ground',a,y,b-a);
    const motion=(axis,amp)=>({axis,amp,period:rand.range(3.3,4.7),phase:rand.range(0,6.28)});
    function flag(x,p){level.checkpoints.push({id:level.checkpoints.length,ch,x,y:p.y,surface:p});}
    function enemy(type,x,y,demand){
      if(type==='diver'||type==='flyer'){
        level.enemies.push({kind:'flyer',species:type==='diver'?'kingfisher':chapter.skin.flyer,behavior:type,
          cx:x+22,cy:y-(type==='diver'?81:77),ax:31,ay:type==='diver'?48:26,period:rand.range(2.7,3.9),phase:rand.range(0,6.28),ch});
      }else{
        level.enemies.push({kind:'walker',species:type==='native'?chapter.skin.walker:type,behavior:type,
          x0:x,x1:x+rand.int(45,61),homeY:y,y,speed:rand.int(21,32)+Math.floor(demand*.65),period:rand.range(1.7,2.25),phase:rand(),ch});
      }
    }
    function upperTrack(x,y,kind){
      // Two consecutive landings make a genuine alternative route over the lower encounter.
      platform('ledge',x,y,115);
      platform(kind,x+145,y-38,126,kind==='mover'?motion('x',9):undefined);
      platform('ledge',x+301,y-13,86);
      row(x+20,y,4);row(x+159,y-38,3);
      pickup('gold',x+232,y-67);row(x+319,y-13,2);
    }
    const cue=(x,text,kind)=>level.cues.push({x:origin+x,text,kind});
    if(ch!==0){cue(65,chapter.story,'story');cue(475,chapter.tip,'tip');}
    chapter.trail.forEach(t=>cue(length*t.at,t.text,'story'));

    let deck=[],previous='',ordinal=0;
    for(let section=0;section<sections;section++){
      const start=origin+Math.round(length*section/sections);
      const stop=origin+Math.round(length*(section+1)/sections);
      const cells=ch===0?3:Math.max(4,Math.round((stop-start)/(ch<5?535:500)));
      for(let k=0;k<cells;k++,ordinal++){
        const a=start+Math.round((stop-start)*k/cells);
        const b=start+Math.round((stop-start)*(k+1)/cells);
        const opening=ch===0&&ordinal===0;
        const demand=difficulty(ch,circuit,(a-origin)/length);
        if(!deck.length)deck=rand.shuffle([...common,signatures[ch],ch<4?'orchard':'thorns',ch>=4?'shale':'switchback',ch>=8?'transfer':'ferry']);
        let kind=ch===0?meadow[ordinal]:ordinal%7===0?signatures[ch]:deck.pop();
        if(ch!==0&&kind===previous)kind=kind==='arches'?'banks':'arches';
        previous=kind;
        level.beats.push({x0:a,x1:b,name:kind,kind:k===0?'opening':k===cells-1?'closing':'middle'});
        // A safe checkpoint approach, then a patrol, then a terrain decision.
        const approach=opening?315:rand.int(191,217);
        const lip=a+approach;
        const initial=floor(opening?-800:a,lip);
        if(k===0)flag(a,initial);
        if(opening){
          row(a+40,Y,2);pickup('gold',a+102,Y-24);flag(a+170,initial);
          enemy('native',a+213,Y,demand);
        }else{
          const type=species[(ordinal+ch)%species.length];
          enemy(type,a+rand.int(78,94),Y,demand);
          if(k===0&&section%2===0)pickup('gold',a+44,Y-22);
          else row(a+27,Y,2);
        }
        const gap=rand.int(34,Math.min(57,43+Math.floor(demand)));
        const rise=rand.int(23,42), low=Y+12;
        let exit=lip;
        switch(kind){
          case 'banks': case 'switchback': {
            const top=Y-rise;
            const ledgeEnd=lip+(opening?100:116);
            floor(lip,ledgeEnd,top);row(lip+13,top,3);arc(ledgeEnd,top);
            exit=ledgeEnd+gap;
            if(kind==='switchback')upperTrack(a+34,Y-62,'ledge');
            break;
          }
          case 'ferry': case 'transfer': case 'shale': case 'ascent': {
            arc(lip,Y);
            const middle=lip+35;
            const crumble=kind==='shale';
            const movingKind=kind==='ferry'?'mover':'lift';
            const doubleDeck=kind==='transfer'||kind==='ascent';
            const width=doubleDeck?Math.min(100,b-middle-30-68-27-36):crumble?87:110;
            platform(crumble?'crumble':movingKind,middle,Y-9,width,crumble?undefined:motion(movingKind==='mover'?'x':'y',movingKind==='mover'?13:17));
            row(middle+13,Y-12,3);exit=middle+width+34;
            if(doubleDeck){
              platform('crumble',exit,Y-14,68);exit+=95;
            }
            if(kind==='ascent')platform('ledge',lip+52,Y-94,112);
            break;
          }
          case 'arches': case 'ravine': {
            arc(lip,Y);const bottom=lip+gap,edge=bottom+rand.int(83,101);
            floor(bottom,edge,kind==='arches'?Y-13:low);row(bottom+15,kind==='arches'?Y-13:low,3);
            exit=edge+gap-7;break;
          }
          case 'canopy': case 'orchard': {
            floor(lip,lip+102,low);exit=lip+102+gap;
            if(kind==='orchard')level.springs.push({x:a+42,y:Y,w:25,ch});
            upperTrack(a+56,Y-(kind==='orchard'?79:60),'mover');
            break;
          }
          case 'thorns': {
            const top=Y-24;
            floor(lip,lip+177,top);
            level.hazards.push({kind:'spikes',x:lip+115,y:top,w:26,h:16,ch,...(section%2?{cycle:{period:3,up:1.8,phase:0}}:{})});
            row(lip+104,top-76,2);exit=lip+177;break;
          }
        }
        // Final landing is always solid and also forms the approach to the next room.
        floor(exit,b+(ch===12&&section===sections-1&&k===cells-1?180:0));
        if(k===cells-1&&section%3===1)pickup('shield',b-29,Y-25);
        else if(k===cells-1&&section%4===2)pickup('magnet',b-28,Y-26);
        else if((ordinal+1)%3===0)pickup('gold',b-34,Y-26);
        else if(b-exit>65)row(b-58,Y,2);
        if(ch>=4 && ordinal%4===2 && kind!=='orchard' && kind!=='canopy'){
          platform('ledge',lip+9,Y-79,138);row(lip+24,Y-79,4);
          enemy('diver',lip+58,Y-100,demand);
        }
      }
    }
    origin+=length;
  });
  const byX=p=>p.x??p.x0??p.cx;
  for(const list of [level.platforms,level.pickups,level.enemies,level.springs,level.hazards,level.cues]){
    list.sort((a,b)=>byX(a)-byX(b));list.forEach((p,id)=>p.id=id);
  }
  for(const f of level.checkpoints){f.platform=f.surface.id;delete f.surface;}
  level.beacon={x:origin,y:Y};level.endX=origin+140;
  return level;
}
