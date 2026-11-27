export function classifySwipe(dx,dy,height){
  const threshold=Math.max(13,Math.min(32,height*.045));
  if(Math.max(Math.abs(dx),Math.abs(dy))<threshold)return null;
  if(Math.abs(dy)>Math.abs(dx))return dy<0?'jump':'down';
  return dx<0?'brake':'push';
}
export class Input {
  constructor(stage,{onAction,onPause,onMute,isActive}){
    this.held={left:false,right:false};this.tapToJump=true;const pointers=new Map();
    this.clear=()=>{pointers.clear();this.held.left=this.held.right=false;};
    stage.addEventListener('pointerdown',e=>{
      if(!isActive()||e.target.closest('button,[data-ui]')||e.button!==0)return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,time:performance.now(),done:false});stage.setPointerCapture(e.pointerId);
    });
    const gesture=e=>{
      const p=pointers.get(e.pointerId);if(!p||p.done||!isActive())return;
      const action=classifySwipe(e.clientX-p.x,e.clientY-p.y,stage.clientHeight);
      if(action){p.done=true;if(action!=='down')onAction(action);}
    };
    stage.addEventListener('pointermove',gesture);
    stage.addEventListener('pointerup',e=>{
      gesture(e);const p=pointers.get(e.pointerId);
      if(p&&!p.done&&this.tapToJump&&performance.now()-p.time<400&&isActive())onAction('jump');pointers.delete(e.pointerId);
    });
    stage.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.code==='KeyM'&&!e.repeat){onMute();return;}
      if(['Escape','KeyP'].includes(e.code)&&!e.repeat){e.preventDefault();onPause();return;}
      if(!isActive())return;
      if(['ArrowUp','KeyW','Space','ArrowLeft','ArrowRight','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
        e.preventDefault();
        if(['Space','ArrowUp','KeyW'].includes(e.code)&&!e.repeat)onAction('jump');
        if(['ArrowLeft','KeyA'].includes(e.code))this.held.left=true;
        if(['ArrowRight','KeyD','ShiftLeft','ShiftRight'].includes(e.code))this.held.right=true;
      }
    });
    window.addEventListener('keyup',e=>{if(['ArrowLeft','KeyA'].includes(e.code))this.held.left=false;if(['ArrowRight','KeyD','ShiftLeft','ShiftRight'].includes(e.code))this.held.right=false;});
    for(const name of ['touchmove','gesturestart','gesturechange','dblclick','contextmenu','selectstart'])stage.addEventListener(name,e=>{if(!e.target.closest('.scroll'))e.preventDefault();},{passive:false});
  }
}
