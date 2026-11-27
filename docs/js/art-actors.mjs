import { eggPath, oval, poly, paint, radial, linear, star, rr } from './artkit.mjs';
const ink = '#563e32', foot = '#e59640', footInk = '#92582e';
const ellipse = (c,x,y,rx,ry,fill,stroke=null,w=1,angle=0) => { oval(c,x,y,rx,ry,angle); paint(c,fill,stroke,w); };
function shape(c, data, fill, stroke, width=1) {
  const path = new Path2D(data);
  if (fill) { c.fillStyle=fill; c.fill(path); }
  if (stroke) {c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(path);}
}
function drawBonnet(p){
  // Gathered lawn at the back, with a scalloped ivory brim that frames the freckles.
  shape(p,'M -16 -30 C -21 -34 -18 -39 -15 -41 C -16 -45 -12 -48 -8 -47 C -5 -51 2 -50 4 -47 C 9 -48 14 -44 14 -40 Q -1 -42 -14 -29 Z',
    linear(p,-12,-48,5,-29,[0,'#fff2ed',.49,'#f3c9cb',1,'#cf9bab']),'#926e73',1.1);
  shape(p,'M -16 -38 Q -11 -39 -9 -42 M -11 -45 Q -9 -44 -8 -44 M -5 -47 Q -3 -45 -3 -43',null,'#dfb2bb',.85);
  shape(p,'M -16 -29 C -12 -42 4 -48 14 -42 Q 18 -40 16 -37 Q 14 -35 12 -38 Q 9 -35 7 -38 Q 4 -35 2 -37 Q -1 -33 -4 -35 Q -5 -30 -8 -32 Q -10 -27 -13 -29 Q -14 -26 -16 -29 Z',
    '#fff0dd','#a88583',1.05);
  shape(p,'M -15 -32 C -8 -43 5 -46 13 -41',null,'#d0919f',1.2);
  shape(p,'M -14 -31 Q -11 -25 -9 -23 M -9 -23 Q -6 -20 -5 -16',null,'#ba798a',1.25);
  shape(p,'M -10 -23 C -16 -29 -19 -25 -15 -22 Q -12 -21 -10 -23 C -9 -28 -4 -29 -5 -25 Q -6 -22 -10 -23 Z',
    '#edbecb','#996775',.8);
  ellipse(p,-10,-23,1.45,1.35,'#ffdbd7','#a17279',.65);
}
function shoeSprite(cache,near){
  return cache.get(near?'mama-near-shoe':'mama-far-shoe',16,9,7,8,p=>{
    ellipse(p,-1.8,-4.9,3.25,2.1,near?'#fff3d9':'#e4d1bf','#92766b',.75);
    shape(p,'M -5.5 -4.9 Q -3.7 -5.7 -2.8 -4.4 Q -.4 -2.9 1.2 -4.4 Q 4.5 -5.6 6.7 -3.1 Q 8 -.6 4.6 -.4 L -3.9 -.4 Q -6.2 -.5 -5.5 -4.9 Z',
      near?'#ba6e77':'#925f68','#704c50',.95);
    shape(p,'M -4.7 -1.2 Q .8 -.2 6.2 -1.3',null,'#edb6a4',.85);
    shape(p,'M -.7 -5.1 L 1 -3.1',null,'#f3cfad',1.2);
  });
}
export function drawMama(c,cache,x,y,{face=1,t=0,phase=0,walking=0,rock=0,squash=0,air=false,size=1,hurt=false}={}){
  const blink=t%4.8>4.64;
  const expression=hurt?'hurt':blink?'blink':air?'jump':'smile';
  const sprite=cache.get('mama-bonnet-'+expression,43,52,22,51,p=>{
    eggPath(p,0,-22,17.6,22);
    paint(p,radial(p,-7,-34,1,39,[0,'#fffdf2',.44,'#ffedce',.79,'#efd4b3',1,'#c39d80']),'#715944',1.65);
    p.save();eggPath(p,0,-22,17.6,22);p.clip();
    shape(p,'M -20 -13 Q -2 -4 20 -14 L 20 -9 Q -1 1 -20 -8 Z','#4d907f');
    shape(p,'M -18 -11 Q 0 -3 18 -12',null,'#b8dcc0',.8);
    for(const [x,y,r] of [[-8,-34,1.3],[-5,-38,.85],[-1,-36,1],[-11,-30,.7],[4,-39,.75],[12,-16,.75],[-12,-15,1.1]]){
      ellipse(p,x,y,r,r*.74,'#bf9874',null,0,-.4);
    }
    ellipse(p,-8,-29,1.5,3.2,'#fff8e4',null,0,.4);
    p.restore();
    ellipse(p,-6,-18,3,1.7,'#e99e8c');ellipse(p,11,-18,2.6,1.55,'#e99e8c');
    for(const ex of [-3.5,8.6]){
      if(blink||hurt){shape(p,`M ${ex-2} -22 q 2 -2.4 4 0`,null,ink,1.35);}
      else{ellipse(p,ex,-23,2,2.8,ink);ellipse(p,ex+.5,-24,.66,.8,'#fffaf0');}
    }
    if(hurt)shape(p,'M 0 -17 Q 3 -20 5 -17',null,ink,1.3);
    else if(air)ellipse(p,3,-17.3,1.6,2,ink);
    else shape(p,'M 0 -18 Q 2.2 -14.7 5.1 -18.4',null,ink,1.35);
    shape(p,'M -6 -28 Q -4 -29.8 -2 -29 M 7 -29.1 Q 9 -30 11 -28.5',null,'#a58260',.85);
    drawBonnet(p);
  });
  // Each shoe travels backward while planted and swings forward while lifted.
  const angle=phase*.077*face, amplitude=air?0:walking;
  const stride=Math.sin(angle)*amplitude, swing=Math.cos(angle)*amplitude;
  const drawShoe=(near)=>{
    const side=near?1:-1;
    const lift=air?(near?1.7:2.7):Math.max(0,side*swing)*3.6;
    const offset=side*(5.8+stride*4.6)+(air?side*1.4:0);
    const tilt=air?side*.23:-side*stride*.23;
    cache.stamp(c,shoeSprite(cache,near),x+face*offset*size,y-lift*size,face*size,size,face*tilt);
  };
  drawShoe(false);
  const bob=amplitude*Math.sin(angle)**2*1.15;
  cache.stamp(c,sprite,x,y-(3.7+bob)*size,face*size*(1+squash*.09),size*(1-squash*.09),rock);
  drawShoe(true);
}
export function drawDuckling(c, cache, x, y, { face=1, t=0, phase=0, rock=0, squash=0, air=false, size=1, hurt=false }={}) {
  const blink = hurt || (t % 4.8 > 4.64);
  const sprite = cache.get('duckling'+blink,54,55,27,51, p => {
    const coat = ['#fff7aa','#ffd65d','#e5a63e'];
    const edge = '#9c652d';
    for (const fx of [-7,7]) ellipse(p,fx,-1,5.6,2.6,foot,footInk,1.2,-.08);
    shape(p,'M -14 -14 Q -26 -20 -24 -14 Q -23 -7 -14 -8 Z',coat[1],edge,1.4);
    eggPath(p,0,-20,18.8,20);
    paint(p,radial(p,-7,-32,1,34,[0,coat[0],.47,coat[1],1,coat[2]]),edge,1.65);
    shape(p,'M -3 -40 Q -8 -46 -5 -46 Q -1 -46 0 -42 Q 3 -46 6 -43 L 4 -39 Z',coat[1],edge,1.2);
    ellipse(p,-8,-14,7.5,4.4,coat[2],edge,1,-.35);
    shape(p,'M -13 -15 Q -9 -11 -5 -15',null,coat[0],1.3);
    ellipse(p,8,-22.7,4.5,2.4,'#f6a45b');
    shape(p,'M 15 -29 Q 22 -31 24 -27 Q 20 -24 15 -25 Z',foot,footInk,1.1);
    if (blink) shape(p,'M 6 -29 Q 9 -31 11 -29',null,ink,1.8);
    else {ellipse(p,9,-29,2.25,3,ink);ellipse(p,9.6,-30,.7,.8,'#fff8e4');}
    ellipse(p,-7,-33,3.5,1.5,'#fff9e5',null,0,-.75);
  });
  const scale = size*.48;
  const hop = air ? 0 : Math.abs(Math.sin(phase*.105))*1.7;
  cache.stamp(c,sprite,x,y-hop*scale,face*scale*(1+squash*.1),scale*(1-squash*.09),rock);
}
// Older installed renderers may still request this entry point during a cache upgrade.
export function drawBird(c,cache,x,y,options={}){
  const draw=options.chick?drawDuckling:drawMama;
  draw(c,cache,x,y,options);
}
export function drawPickup(c,cache,p,t) {
  const gold=p.kind==='gold', y=p.y+Math.sin(t*3+p.id)*1.9;
  if (gold) {
    c.fillStyle=radial(c,p.x,y,2,25,[0,'#fff09fc0',1,'#fff1ac00']);c.fillRect(p.x-25,y-25,50,50);
  }
  const sprite=cache.get('item'+p.kind,36,37,18,18,ctx=>{
    if (p.kind==='shield') {shape(ctx,'M 0 -14 Q 8 -10 12 -10 Q 13 4 0 13 Q -13 4 -12 -10 Q -6 -11 0 -14 Z','#71c6ce','#36587a',2);shape(ctx,'M -6 -1 L -1 4 L 7 -6',null,'#fff3cb',2.5);return;}
    if (p.kind==='magnet') {shape(ctx,'M -8 -9 L -8 1 A 8 8 0 0 0 8 1 L 8 -9',null,'#64434c',7);shape(ctx,'M -8 -9 L -8 1 A 8 8 0 0 0 8 1 L 8 -9',null,'#ee7162',4.5);for(const x of [-8,8]){ctx.fillStyle='#cbe5db';ctx.fillRect(x-2.6,-12,5.2,6);}return;}
    const r=gold?11:7.3;eggPath(ctx,0,0,r,r*1.3);paint(ctx,radial(ctx,-4,-6,1,r*2,[0,gold?'#fffaac':'#fff8dc',.48,gold?'#ffdc58':'#f8e5bc',1,gold?'#da963a':'#cdb594']),gold?'#99652c':'#856e54',1.4);
    if(gold){star(ctx,1,2,4,4,.4);paint(ctx,'#fff8ae','#c89843',.7);}else{for(const [x,y] of [[-2,3],[3,5],[-1,7]])ellipse(ctx,x,y,1.1,.8,'#be9c78');}
    ellipse(ctx,-3,-5,1.6,3,'#fff9d5',null,0,.45);
  });
  cache.stamp(c,sprite,p.x,y);
  if(gold){star(c,p.x+11,y-9,3+Math.sin(t*5),4,.23);paint(c,'#fff8cf','#b88e47',.45);}
}
export function drawEnemy(c,cache,e,chapter,t) {
  const flying=e.kind==='flyer', species=e.species??chapter.skin[flying?'flyer':'walker'];
  const flap=Math.sin(t*12)>0;
  const sprite=cache.get('enemy'+species+flap,50,37,25,32,p=>{
    if(species==='hopper'){
      const leg=flap?-18:-13;
      shape(p,`M -3 -9 Q -12 -18 -16 -9 L ${leg} -2 L -6 -3`,'#77ae58','#375c3b',1.6);
      ellipse(p,-2,-11,12,9,'#8dcf67','#3e6944',1.5);
      ellipse(p,8,-16,8,7,'#a9db78','#3e6944',1.5);
      ellipse(p,11,-21,3.7,4,'#f5edbc','#42563a');ellipse(p,12,-21,1.7,2,ink);
      ellipse(p,5,-3,6,2.3,'#d4d889','#486341');
      shape(p,'M 9 -13 Q 12 -12 15 -14',null,'#547a43',1);
    }else if(species==='charger'){
      for(const dx of [-10,-2,6])shape(p,`M ${dx} -7 l -3 6 h 5`,null,'#633e39',2);
      ellipse(p,-3,-12,13,10,'#ce644d','#6c3941',1.7);
      shape(p,'M -11 -16 Q -4 -23 3 -18',null,'#fbb782',2);
      for(const dx of [-8,-1,4])ellipse(p,dx,-12,1.6,2.4,'#7c3e40');
      ellipse(p,10,-10,6,6,'#80514b','#533d3c',1.4);
      shape(p,'M 12 -12 Q 19 -14 20 -21 Q 23 -11 15 -7 Z','#efd297','#724b3b',1.3);
      ellipse(p,11,-11,1.6,1.6,'#ffe4a5');
    }else if(species==='kingfisher'){
      shape(p,'M -10 -18 L -22 -23 L -18 -13 L -7 -9 Z','#527888','#2f5564',1.4);
      ellipse(p,-1,-14,13,7,'#f6b277','#875c43',1.4);
      ellipse(p,8,-19,7,6,'#5aabb3','#315867',1.5);
      poly(p,[13,-20,24,-19,13,-16]);paint(p,'#d19759','#6d563e',1);
      shape(p,flap?'M -7 -12 Q -19 -24 -16 -30 Q -3 -27 4 -15 Z':'M -8 -16 Q -12 -7 -16 -6 Q -2 -5 4 -16 Z','#5897a9','#315867',1.6);
      ellipse(p,10,-20,1.5,1.6,ink);
    }else if(flying){
      const moth=['bee','moth','bat'].includes(species), col=species==='bee'?'#f3c567':moth?'#c4a1cc':'#c5a981';
      ellipse(p,-5,-14,14,flap?9:4,col,'#654c67',1.5,flap?.6:-.4);
      ellipse(p,7,-13,10,8,col,'#654c67',1.4);ellipse(p,11,-16,2.2,2.3,ink);
      if(!moth){poly(p,[15,-14,22,-12,15,-10]);paint(p,foot,footInk,1);}else shape(p,'M 10 -20 Q 14 -28 17 -25',null,ink,1.4);
    }else{
      const col=species==='crab'?'#ec956e':species==='mite'?'#b8d9e5':'#a4b569';
      ellipse(p,0,-5,16,5,col,'#5d6543',1.2);
      ellipse(p,-3,-12,10,10,species==='snail'?'#c38b62':col,'#735b4a',1.5);
      shape(p,'M 2 -8 C -11 -4 -12 -19 -3 -18 C 4 -18 3 -10 -2 -12',null,'#8c674d',1.4);
      shape(p,'M 10 -7 L 11 -16 M 14 -7 L 17 -14',null,'#616042',1.6);
      ellipse(p,11,-16,2,2,ink);ellipse(p,17,-14,2,2,ink);
    }
  });cache.stamp(c,sprite,e.x,e.y+(flying?12:0),e.face,1);
}
export function drawFlag(c,x,y,active,t) {
  rr(c,x-1.6,y-42,3.2,42,1.5);paint(c,'#cfad7c','#715939',.9);
  const wave=Math.sin(t*3)*2;
  shape(c,`M ${x+1} ${y-42} q 9 -3 18 ${wave} l -4 5 l 4 5 q -10 -2 -18 0 Z`,active?'#ecb54d':'#75a892','#4b644e',1);
  star(c,x+7,y-37,2.9,4,.45);paint(c,'#fff3cb');
}
export function drawBeacon(c,x,y,lit,t) {
  c.save();c.translate(x,y);
  shape(c,'M -17 0 L -10 -58 L 10 -58 L 17 0 Z','#baa789','#605a58',2);
  for(let i=0;i<4;i++) {c.fillStyle='#dfcb9f';c.fillRect(-12-i,-10-i*10,18,2);}
  rr(c,-16,-80,32,22,4);paint(c,lit?'#ffe48a':'#788c8d','#554e50',2);
  poly(c,[-21,-81,0,-96,21,-81]);paint(c,'#916c55','#554e50',2);
  if(lit){const r=58+6*Math.sin(t*3);c.fillStyle=radial(c,0,-68,2,r,[0,'#fff6acdc',1,'#ffeb8200']);c.fillRect(-r,-68-r,r*2,r*2);}
  c.restore();
}
