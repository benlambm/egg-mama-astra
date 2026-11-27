import { paint, poly, oval, linear, rr } from './artkit.mjs';
import { rng } from './rng.mjs';
import { hazardActive, hazardWarn } from './sim.mjs';

export function flowers(c,x,y,size=1,variant=0) {
  c.save();c.translate(x,y);c.scale(size,size);
  for(let i=0;i<3;i++){
    const bx=i*4-4,by=-4-(i*7+variant*2)%7;
    c.strokeStyle='#426e46';c.lineWidth=1.1;c.beginPath();c.moveTo(bx+1,1);c.quadraticCurveTo(bx-1,-3,bx,by);c.stroke();
    for(let j=0;j<5;j++){const a=j*Math.PI*2/5;oval(c,bx+Math.cos(a)*1.7,by+Math.sin(a)*1.7,1.65,1.35,a);paint(c,variant?'#ffcd8b':'#fff3c8');}
    oval(c,bx,by,1.2,1.2);paint(c,'#d99142');
  }c.restore();
}
function tile(cache,ch){
  return cache.get('ground'+ch.id,192,145,0,0,c=>{
    const p=ch.palette,r=rng(ch.seconds),grass=ch.skin.ground==='grass'||ch.skin.ground==='mud';
    c.fillStyle=linear(c,0,0,0,92,[0,p.rock,.15,p.soil,1,p.shadow]);c.fillRect(0,0,192,145);
    for(let i=0;i<55;i++){
      const x=r.int(2,189),y=r.int(13,134),w=r.int(2,10),h=r.int(1,5);
      poly(c,[x-w,y,x-1,y-h,x+w,y-h+1,x+w+2,y+1,x+1,y+h]);paint(c,i%3?p.rock:p.shadow);
      if(i%3){c.fillStyle='#ffe8b92b';c.fillRect(x-2,y-h,w,h/2);}
    }
    c.beginPath();c.moveTo(0,0);c.lineTo(192,0);c.lineTo(192,7);
    for(let x=192;x>0;x-=12){const depth=r.int(9,grass?17:11);c.quadraticCurveTo(x-3,depth,x-6,depth);c.lineTo(x-12,7);}
    c.closePath();paint(c,p.fringe);c.fillStyle=p.top;c.fillRect(0,0,192,6);c.fillStyle=p.light;c.fillRect(0,0,192,2);
    for(let x=2;x<192;x+=r.int(8,17)){c.fillStyle=p.light;c.fillRect(x,3,r.int(2,5),1.2);}
  });
}
export function drawPlatform(c,cache,p,ch,left,right,t){
  const x=p.cx,y=p.cy,pal=ch.palette;
  if(p.kind==='ground'){
    const s=tile(cache,ch);c.save();c.beginPath();c.rect(x,y,p.w,150);c.clip();
    const first=Math.floor((Math.max(x,left)-x)/192)*192+x;
    for(let at=first;at<Math.min(x+p.w,right+1);at+=192) cache.stamp(c,s,at,y,1.006,1);
    c.restore();
    if(['grass','mud','sand','cloud'].includes(ch.skin.ground)){
      const start=Math.ceil((Math.max(x,left)-x+6)/55);
      for(let i=start;x+i*55<Math.min(right,p.w+x)-5;i++){
        const at=x+i*55;
        if((i+p.id)%4===1)flowers(c,at,y,.75,(i+p.id)%2);
        else {poly(c,[at-4,y+1,at-6,y-4,at-1,y-2,at+2,y-7,at+2,y-2,at+6,y-4,at+4,y+1]);paint(c,pal.fringe);}
      }
    }
  }else{
    const dx=p.state==='rumble'?Math.sin(t*48)*1.5:0;
    rr(c,x+dx,y,p.w,p.h,4);paint(c,linear(c,x,y,x,y+p.h,[0,pal.light,.23,pal.top,.3,pal.rock,1,pal.soil]),pal.outline,1.5);
    for(let at=x+14;at<x+p.w-8;at+=29){
      if(p.kind==='crumble'){poly(c,[at,y,at+6,y+5,at+1,y+10,at+8,y+p.h,at+4,y+9,at+9,y+5]);paint(c,pal.outline);}
      else{c.fillStyle=pal.light;c.fillRect(at,y+6,4,1.8);}
    }
    if(p.motion){for(let i=0;i<2;i++){const at=x+12+i*(p.w-24);oval(c,at,y+p.h+1,4.5,4);paint(c,pal.rock,pal.outline,1.5);}}
  }
}
export function drawSpring(c,s,t){
  const h=t-s.bounceT<.23?6:13;
  rr(c,s.x-4,s.y-h,8,h,2);paint(c,'#efe0ba','#715d48',1.2);
  c.beginPath();c.moveTo(s.x-15,s.y-h);c.bezierCurveTo(s.x-11,s.y-h-14,s.x+9,s.y-h-14,s.x+15,s.y-h);c.quadraticCurveTo(s.x,s.y-h+5,s.x-15,s.y-h);paint(c,'#e88965','#825646',1.3);
  for(const d of [-7,2,8]){oval(c,s.x+d,s.y-h-4-Math.cos(d)*2,2.3,1.4);paint(c,'#fff0cb');}
}
export function drawSpikes(c,h,ch,t){
  const height=hazardActive(h,t)?h.h:2+hazardWarn(h,t)*3;
  for(let x=h.x;x<h.x+h.w;x+=10){
    poly(c,[x,h.y,x+5,h.y-height,x+10,h.y]);paint(c,ch.dark?'#ead7fe':'#c48d77','#6a4e58',1);
    poly(c,[x+5,h.y-height+1,x+6,h.y,x+3,h.y]);paint(c,'#ffedc8');
  }
}
export function signpost(c,x,y){
  c.save();c.translate(x,y);c.rotate(-.055);
  rr(c,-2,-28,4,28,1);paint(c,'#af8150','#78583b',1);
  poly(c,[-17,-31,12,-31,20,-24,12,-17,-17,-17]);paint(c,'#d5ad72','#775238',1.3);
  c.fillStyle='#f3d298';c.fillRect(-15,-30,26,1.5);
  c.lineWidth=2;c.strokeStyle='#805733';c.beginPath();c.moveTo(-8,-24);c.lineTo(9,-24);c.lineTo(5,-27);c.moveTo(9,-24);c.lineTo(5,-21);c.stroke();c.restore();
}
