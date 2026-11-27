import { SpriteCache, oval, paint, star } from './artkit.mjs';
import { CHAPTERS } from './chapters.mjs';
import { T, clamp, smooth, lerp } from './tuning.mjs';
import { drawMama, drawDuckling, drawPickup, drawFlag, drawEnemy, drawBeacon } from './art-actors.mjs';
import { drawPlatform, drawSpring, drawSpikes, flowers, signpost } from './art-terrain.mjs';
import { chapterSlotAt } from './sim.mjs';

// Binary-search static spawn positions. Moving entities can drift slightly beyond their spawn window.
function visible(list,a,b,key=p=>p.x) {
  let lo=0,hi=list.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(key(list[mid])<a)lo=mid+1;else hi=mid;}
  const out=[];for(let i=lo;i<list.length&&key(list[i])<=b;i++)out.push(list[i]);return out;
}
export class Renderer {
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.cache=new SpriteCache();this.images=new Map();this.fx=[];this.camera=0;}
  preload(i){
    if(!CHAPTERS[i] || this.images.has(i))return;
    const img=new Image();img.src=CHAPTERS[i].bg;this.images.set(i,img);
  }
  resize(w,h,dpr){
    this.w=w;this.h=h;this.d=Math.min(dpr,3,Math.sqrt(3600000/(w*h)));
    this.canvas.width=Math.round(w*this.d);this.canvas.height=Math.round(h*this.d);
    this.s=Math.min(h/T.viewH,w/T.viewMinW);this.width=w/this.s;this.height=h/this.s;this.cache.setScale(this.s*this.d);
  }
  resetCamera(g){this.camera=g.mama.x-this.width*T.mamaScreenX;this.fx=[];}
  spawn(events,g){
    for(const e of events){
      if(!['egg','gold','hatch','stomp','spring','hit','checkpoint','beacon','shield-break','duckling-lost','land','crumble-fall'].includes(e.type))continue;
      const p=g.platforms[e.id];this.fx.push({ ...e,x:e.x??p?.x,y:e.y??p?.cy,born:g.t });
    }
  }
  background(i,alpha,cam){
    this.preload(i);const im=this.images.get(i);
    if(!im?.complete||!im.naturalWidth)return;
    const c=this.c,w=this.w,h=this.h,k=Math.max(w/im.naturalWidth,h/im.naturalHeight);
    const tw=im.naturalWidth*k,th=im.naturalHeight*k,offset=cam*T.backgroundParallax*this.s;
    const origin=-((offset%(2*tw)+2*tw)%(2*tw));
    c.save();c.imageSmoothingEnabled=false;c.globalAlpha=alpha;
    for(let j=0;origin+j*tw<w;j++){
      c.save();c.translate(origin+j*tw+(j%2?tw:0),(h-th)*.5);c.scale(j%2?-1:1,1);c.drawImage(im,0,0,tw+.5,th);c.restore();
    }c.restore();
  }
  draw(g,mode,now,alpha,reduced,dt){
    const c=this.c, title=mode==='title', t=title?now:g.t, m=g.mama;
    const target=lerp(m.px,m.x,alpha)-this.width*(T.mamaScreenX-(m.vx>T.cruise+5?.04:0));
    if(Math.abs(this.camera-target)>this.width*1.5)this.camera=target;
    this.camera=lerp(this.camera,target,1-Math.exp(-dt*8));
    const cam=title?0:this.camera,left=cam-40,right=cam+this.width+40;
    const i=chapterSlotAt(g.level,m.x),ch=CHAPTERS[i];
    c.setTransform(this.d,0,0,this.d,0,0);c.fillStyle=ch.palette.sky;c.fillRect(0,0,this.w,this.h);
    this.background(i,1,cam);
    const boundary=g.level.chapters[i]; const nearRight=boundary.x1-m.x,nearLeft=m.x-boundary.x0;
    if(nearRight<2200)this.preload(i+1);
    if(!title && nearRight<T.blendHalf && i<12)this.background(i+1,smooth((T.blendHalf-nearRight)/(2*T.blendHalf)),cam);
    if(!title && nearLeft<T.blendHalf && i>0)this.background(i-1,1-smooth((T.blendHalf+nearLeft)/(2*T.blendHalf)),cam);
    for(const idx of this.images.keys())if(Math.abs(idx-i)>1)this.images.delete(idx);
    c.scale(this.s,this.s);c.translate(-cam,this.height-360);
    if(!reduced){c.fillStyle=ch.dark?'#faf6a7aa':'#fff9ca88';for(let j=0;j<20;j++){
      const ex=((j*167+t*(ch.fx==='snow'?-4:4)-cam*.13)%this.width+this.width)%this.width+cam,ey=(j*71+t*(ch.fx==='snow'?15:3))%300;
      c.fillRect(ex,ey,j%3===0?2:1,1.2);
    }}
    if(ch.water){c.fillStyle=ch.palette.water;c.fillRect(left,320,right-left,80);c.fillStyle='#ffffff88';for(let j=0;j<18;j++)c.fillRect(left+(j*77+t*5)%this.width,323+(j*13)%32,12,1);}
    if(title){
      const floor=288, width=this.width;
      drawPlatform(c,this.cache,{kind:'ground',cx:-100,cy:floor,w:width+210,id:15},ch,-100,width+100,t);
      const base=width*.51;
      signpost(c,width*.165,floor);
      for(let j=0;j<3;j++){const x=base-42-j*28;this.shadow(x,floor,10,1);drawDuckling(c,this.cache,x,floor,{t,phase:reduced?0:t*7+j*8,size:1.24});}
      this.shadow(base,floor,22,1);drawMama(c,this.cache,base,floor,{t,size:1.34,phase:t*52,walking:reduced?0:.55,rock:reduced?0:Math.sin(t*4)*.034});
      for(let j=0;j<3;j++)drawPickup(c,this.cache,{id:j,x:width*.7+j*24,y:floor-19-j*8,kind:j===2?'gold':'egg'},t);
      for(const [x,s] of [[.075,1.3],[.28,1.1],[.58,1.4],[.91,1.15]])flowers(c,width*x,floor,s);
      return;
    }
    const platforms=visible(g.platforms,left-3900,right+80);
    for(const p of platforms)if(p.cx+p.w>=left&&p.cx<=right)drawPlatform(c,this.cache,p,CHAPTERS[p.ch],left,right,t);
    for(const h of visible(g.level.hazards,left-50,right))drawSpikes(c,h,CHAPTERS[h.ch],t);
    for(const s of visible(g.springs,left,right))drawSpring(c,s,t);
    for(const f of visible(g.level.checkpoints,left,right))drawFlag(c,f.x,f.y,f.id<=g.checkpoint,t);
    const beacon=g.level.beacon;if(beacon.x<right+70&&beacon.x>left-80)drawBeacon(c,beacon.x,beacon.y,g.beaconLit,t);
    for(const p of visible(g.level.pickups,left-180,right+180)){const item=g.pickups[p.id];if(!item.taken)drawPickup(c,this.cache,item,t);}
    for(const e of visible(g.level.enemies,left-170,right+170,e=>e.x0??e.cx)){const enemy=g.enemies[e.id];if(!enemy.defeated)drawEnemy(c,this.cache,enemy,CHAPTERS[e.ch],t);}
    const bird=(b,chick,index)=>{
      const x=lerp(b.px,b.x,alpha),y=lerp(b.py,b.y,alpha);
      let surface=Infinity;for(const p of platforms)if(p.state!=='fall'&&x>=p.cx&&x<=p.cx+p.w&&p.cy>=y-1)surface=Math.min(surface,p.cy);
      if(surface<Infinity){const f=clamp(1-(surface-y)/180,.35,1);this.shadow(x,surface,(chick?8:16)*f,f);}
      c.save();if(!chick&&m.invuln>0&&m.hurtT>0)c.globalAlpha=.65;
      const draw=chick?drawDuckling:drawMama;
      draw(c,this.cache,x,y,{face:b.face,t,walking:reduced?0:Math.min(1,Math.abs(m.vx)/55),air:chick?b.air:!m.onGround,phase:reduced?0:m.phase+index*11,rock:Math.sin(m.phase*.075)*(reduced?.017:chick?.065:.18),squash:chick?0:m.squash,hurt:!chick&&m.hurtT>.2});
      if(!chick&&g.shield){oval(c,x,y-21,25,28);paint(c,'#9be9ff36','#c7fcff',1.8);}c.restore();
    };
    g.followers.forEach((f,j)=>bird(f,true,j));bird(m,false,0);
    this.fx=this.fx.filter(f=>t-f.born<1);
    for(const f of this.fx){const u=t-f.born;c.save();c.globalAlpha=1-u;
      const count=reduced?3:f.type==='beacon'?36:7;
      for(let j=0;j<count;j++){const a=j*2.4+f.born;const r=7+u*(f.type==='beacon'?90:23);star(c,f.x+Math.cos(a)*r,f.y-9+Math.sin(a)*r-u*12,2.3*(1-u)+.5,4,.3);paint(c,j%2?'#fff8cd':'#f8c258');}
      if(f.points){c.font='bold 10px system-ui';c.textAlign='center';c.strokeStyle='#534530';c.lineWidth=2.3;c.strokeText('+'+f.points,f.x,f.y-16-u*23);c.fillStyle='#fff6c7';c.fillText('+'+f.points,f.x,f.y-16-u*23);}c.restore();
    }
  }
  shadow(x,y,r,f){oval(this.c,x,y+1,r,Math.max(1,r*.19));paint(this.c,`rgba(57,54,35,${.24*f})`);}
}
