import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, JOURNEY_SECONDS } from '../docs/js/chapters.mjs';
import { T } from '../docs/js/tuning.mjs';
import { generateLevel, levelSeed } from '../docs/js/levelgen.mjs';
import { newJourney, saveAt, loadSave, writeSave, resolveFlag, flagOf } from '../docs/js/save.mjs';
import { classifySwipe } from '../docs/js/input.mjs';
import { SONGS } from '../docs/js/music.mjs';
import { createGame, startRun, step, act, cloneGame } from '../docs/js/sim.mjs';
const ceil=Math.ceil;
test('journeys regenerate, flags round-trip, routes fit the hour, songs develop for at least 100 seconds',()=>{
  for(const circuit of [1,2,3]){
    const seed=levelSeed(72,circuit),level=generateLevel({circuit,seed});
    assert.deepEqual(level,generateLevel({circuit,seed}));assert.equal(level.chapters.length,13);
    assert.equal(level.beacon.x/T.cruise,JOURNEY_SECONDS);assert.ok(JOURNEY_SECONDS/60>54&&JOURNEY_SECONDS/60<66);
    for(const cp of level.checkpoints){const p=level.platforms[cp.platform];assert.ok(cp.x>=p.x&&cp.x<p.x+p.w);assert.equal(p.kind,'ground');assert.equal(resolveFlag(level,flagOf(level,cp.id)),cp.id);}
    for(const [i,ch] of CHAPTERS.entries()){
      const slot=level.chapters[i],song=SONGS[ch.id];assert.ok(song.bars*240/song.bpm>=100);
      assert.equal((slot.x1-slot.x0)/T.cruise,ch.seconds);
      assert.ok(level.pickups.filter(p=>p.kind==='gold'&&p.ch===i).length>=5);
    }
  }
  assert.notDeepEqual(generateLevel({circuit:1,seed:11}).pickups,generateLevel({circuit:2,seed:12}).pickups);
});
test('Meadow is a short opening with patrols, a ferry, rising ground and a playable upper route',()=>{
  for(const seed of [3,14,78,563]){
    const level=generateLevel({circuit:1,seed});
    assert.equal(CHAPTERS[0].seconds,42);
    for(const slot of level.chapters){
      const enemies=level.enemies.filter(e=>e.ch===slot.index);
      const positions=[slot.x0,...enemies.map(e=>e.x0??e.cx),slot.x1];
      for(let i=1;i<positions.length;i++)assert.ok(positions[i]-positions[i-1]<=700);
      assert.equal(new Set(enemies.map(e=>e.behavior)).size,5);
      const ground=level.platforms.filter(p=>p.ch===slot.index&&p.kind==='ground');
      assert.ok(new Set(ground.map(p=>p.y)).size>=3);
    }
    assert.ok(level.platforms.every(p=>p.w>0));
    const opening=level.platforms.filter(p=>p.ch===0);
    assert.ok(opening.some(p=>p.motion?.axis==='x')&&opening.some(p=>p.motion?.axis==='y'));
    assert.ok(opening.some(p=>p.y<=T.groundY-100));
    assert.ok(level.enemies[0].x0<270);
    assert.ok(level.pickups.some(p=>p.kind==='gold'&&p.x<level.enemies[0].x0));
  }
});
test('legacy progress migrates once, valid new saves take precedence, malformed input is harmless',()=>{
  const map=new Map();const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  map.set('egg-hero-journey-v1',JSON.stringify({format:1,state:{stage:17,collected:62,ducklings:7,points:625,beaconsLit:1}}));
  const s=loadSave(storage);assert.equal(s.chapter,4);assert.equal(s.circuit,2);assert.equal(s.flock,5);assert.equal(s.eggs,62);
  assert.deepEqual(s,loadSave(storage));const n=newJourney(17);writeSave(storage,n);assert.deepEqual(loadSave(storage),n);
  assert.equal(loadSave({getItem:()=>'{'}),null);
  const next=saveAt(s,{circuit:3,chapter:0,flag:0,carry:s,playSeconds:4000,beaconLit:true});assert.equal(next.beacons,2);
});
test('swipes work in either horizontal direction and allow small and large landscape phones',()=>{
  for(const h of [300,390,430]){assert.equal(classifySwipe(1,-45,h),'jump');assert.equal(classifySwipe(-58,5,h),'brake');assert.equal(classifySwipe(61,1,h),'push');assert.equal(classifySwipe(3,-3,h),null);}
});

// Isolate one flag-to-flag stretch, retaining the actual generated geometry and physics.
// Safe approaches let the planner evaluate jump timing at the ordinary cruise speed.
function stretch(level,idx){
  const first=level.checkpoints[idx],next=level.checkpoints[idx+1];
  const finish=next?.x??level.beacon.x;
  const slice={...level,chapters:undefined,beacon:next?null:level.beacon,endX:finish,cues:[],checkpoints:[]};
  for(const name of ['platforms','pickups','hazards','enemies','springs']){
    slice[name]=level[name].filter(p=>{
      const x=p.x??p.x0??p.cx;return x+(p.w||130)>=first.x-32&&x<=finish+100;
    }).map((p,id)=>({...p,id,original:p.id}));
  }
  slice.checkpoints=[{...first,platform:slice.platforms.find(p=>p.original===first.platform).id}];return slice;
}
function ahead(g,seconds,jumpTime=Infinity){
  const sim=cloneGame(g),n=ceil(seconds/T.step);
  for(let f=0;f<n;f++){
    if(f===Math.round(jumpTime/T.step))act(sim,'jump');step(sim);
    if(sim.stats.hits||sim.stats.falls||sim.status!=='running')return {safe:sim.status==='exit'||sim.status==='beacon',time:f*T.step,x:sim.mama.x};
  }return {safe:sim.mama.y<310,time:seconds,x:sim.mama.x};
}
// When consecutive hazards need different inputs, search from the safe approach.
// Each branch uses the same fixed-step physics and the same gestures as the player.
function crossEncounter(before,targetX){
  let paths=[before];
  for(let tick=0;tick<34;tick++){
    const next=new Map();
    for(const path of paths){
      for(const action of ['roll','jump','push','brake']){
        if(action==='jump'&&!path.mama.onGround&&path.mama.coyote<=0)continue;
        const sim=cloneGame(path);
        if(action!=='roll')act(sim,action);
        for(let j=0;j<18&&sim.status==='running';j++)step(sim);
        if(sim.stats.hits||sim.stats.falls)continue;
        if(sim.status==='exit'||sim.status==='beacon')return sim;
        const m=sim.mama;
        if(m.x>targetX&&m.onGround&&ahead(sim,.44).safe)return sim;
        const key=[Math.round(m.x/10),Math.round(m.y/15),Math.round(m.vy/110),Math.round(m.vx/35)].join(',');
        if(!next.has(key))next.set(key,sim);
      }
    }
    paths=[...next.values()].sort((a,b)=>b.mama.x-a.mama.x).slice(0,64);
  }
  return null;
}
function complete(slice){
  let g=createGame(slice),wait=0,recent=[],lastRepair=-Infinity;
  startRun(g);
  while(g.stats.time<40&&g.status==='running'){
    recent.push(cloneGame(g));if(recent.length>18)recent.shift();
    const m=g.mama,coast=ahead(g,1.2);
    if(wait<=0&&(m.onGround||m.coyote>0)&&(!coast.safe||coast.x-m.x<40)){
      if(m.onGround&&m.vx<1&&coast.x-m.x<2){
        act(g,'jump');wait=2;
      }else{
        let best=null;
        for(const delay of [0,.1,.2,.3,.4,.5,.6,.7,.8,.9]){
          const forecast=ahead(g,1.45,delay);
          const score=(forecast.safe?10000:0)+forecast.time*100+forecast.x-m.x;
          if(!best||score>best.score+.01)best={score,delay};
        }
        if(best.delay===0){act(g,'jump');wait=2;}
      }
    }
    for(let j=0;j<12&&g.status==='running';j++)step(g);
    wait--;
    if(g.stats.hits||g.stats.falls){
      const x=recent.at(-1).mama.x;
      if(x<lastRepair+10)break;
      const repaired=crossEncounter(recent[0],x+64);
      if(!repaired)break;
      g=repaired;recent=[];wait=0;lastRepair=x;
    }
  }
  return {ok:['exit','beacon'].includes(g.status)&&!g.stats.hits&&!g.stats.falls,time:g.stats.time,x:g.mama.x};
}
test('a thumb-input planner clears generated checkpoint stretches without damage',()=>{
  const full=process.env.FULL==='1';
  for(const circuit of [1,2]){
    const level=generateLevel({circuit,seed:levelSeed(142,circuit)});
    let total=0;
    for(const cp of level.checkpoints){
      const rel=cp.id-level.chapters[cp.ch].flag;
      if(!full&&rel!==Math.min(2,circuit)&&cp.id!==level.checkpoints.length-1)continue;
      const result=complete(stretch(level,cp.id));
      assert.ok(result.ok,`Circuit ${circuit}, ${CHAPTERS[cp.ch].name}, flag ${rel}, x +${Math.round(result.x-cp.x)}`);total+=result.time;
    }
    if(full)assert.ok(total/60>=54&&total/60<=66);
  }
});
