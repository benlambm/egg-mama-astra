import { CHAPTERS } from './chapters.mjs';
const pixels={E:['11111','11000','11000','11110','11000','11000','11111'],G:['01111','11000','11000','11011','11001','11001','01111'],M:['1100011','1110111','1111111','1101011','1100011','1100011','1100011'],A:['01110','11011','11011','11111','11011','11011','11011']};
function pixelWord(word){let x=0,path='';for(const letter of word){
  if(letter===' '){x+=2;continue;}
  const rows=pixels[letter];rows.forEach((row,y)=>[...row].forEach((v,i)=>{if(v==='1')path+=`M${x+i} ${y}h1v1h-1z`;}));x+=rows[0].length+1;
}return path;}
const logoPath=pixelWord('EGG MAMA');
const logo=`<svg class="logo" role="img" aria-label="Egg Mama" viewBox="-2 -2 52 13" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="honey" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fffde6"/><stop offset=".45" stop-color="#fff1ae"/><stop offset=".46" stop-color="#ffdd79"/><stop offset="1" stop-color="#ffb945"/></linearGradient><path id="letters" d="${logoPath}"/></defs><g stroke-linejoin="round"><use href="#letters" transform="translate(.3 1.65)" stroke="#263f34" stroke-width="1.6" fill="#263f34"/><use href="#letters" transform="translate(0 .78)" stroke="#714729" stroke-width="1.5" fill="#714729"/><use href="#letters" stroke="#513c2b" stroke-width="1.25"/><use href="#letters" fill="url(#honey)" stroke="url(#honey)" stroke-width=".035"/></g></svg>`;
const paths={
  play:'M7 3v18l14-9z',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  book:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
  help:'M9 8a3 3 0 0 1 6 0c0 3-3 3-3 6 M12 17v.5',flag:'M5 21V3q4-2 8 0t7 0l-2 4 2 4q-4 2-8 0t-7 0',
  pause:'M8 5v14 M16 5v14',back:'M15 5l-7 7 7 7',egg:'M12 2c5 0 9 9 9 14a9 9 0 0 1-18 0c0-5 4-14 9-14z',
  mountain:'M2 19l8-14 5 8 2-4 6 10z M7 11l3 1 2-2',lock:'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4',rotate:'M3 15V6h14 M21 9v9H7 M3 6l3 3 M21 18l-3-3',
  home:'M3 11l9-8 9 8 M6 9v12h12V9',check:'M3 12l6 6L21 5',expand:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6'
};
export const icon=(name)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?4:1.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function button(action,label,symbol,cls=''){return `<button data-action="${action}" class="${cls}">${symbol?icon(symbol):''}<span>${label}</span></button>`;}
const num=n=>String(n).padStart(2,'0');
export function createUI(root,onAction){
  let current=null;
  root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)onAction(b.dataset.action,b.dataset.chapter);});
  function show(screen,d){
    const oldFocus=document.activeElement?.dataset.action;
    current=screen;root.dataset.mode=screen;
    const ch=CHAPTERS[d.chapter],sound=button('sound',d.muted?'Sound off':'Sound on',d.muted?'mute':'sound','sound');
    const back=button('close','Back','back','light');
    const resume=button('resume','Resume journey','play','primary');
    const journal=button('journal','Trail journal','book','light'),help=button('help','How to play','help','light');
    const stats=`<dl class="stats"><div><dt>Eggs</dt><dd>${d.eggs}</dd></div><div><dt>Ducklings</dt><dd>${d.flock} / 5</dd></div><div><dt>Score</dt><dd>${d.score}</dd></div></dl>`;
    let content='';
    if(screen==='title'){
      content=`<div class="corner location"><i>${icon('mountain')}</i><div><small>CHAPTER ${num(d.chapter+1)} / 13</small><b>${ch.name}</b></div></div><div class="sound-corner">${sound}</div>
      <section class="title-menu" aria-label="Main title"><h1>${logo}</h1><div class="ribbon"><span>THE SCATTERED CLUTCH</span></div>
      <p class="premise">Gather the eggs. Guide your flock home.</p><div class="main-choice">${button(d.saved?'continue':'play',d.saved?'Continue journey':'Play adventure','play','primary hero')}</div>
      <div class="title-links">${journal}${help}${d.saved?button('start-over','Start over',null,'light'):''}</div></section>
      <div class="key-guide"><span><kbd>←</kbd><kbd>→</kbd> Move</span><span><kbd>Space</kbd> Jump</span><span><kbd>P</kbd> Pause</span></div><div class="touch-guide">Swipe up to jump &nbsp; · &nbsp; Swipe sideways to steer</div>`;
    } else {
      let body='',title='',eyebrow='',buttons='';
      if(screen==='pause'){
        title='Trail break';eyebrow=`${d.practice?'PRACTICE · ':''}CHAPTER ${num(d.chapter+1)} · ${ch.name}`;body=stats+`<p>Circuit ${d.circuit} · ${d.percent}% of the trail · ${Math.floor(d.seconds/60)} min played</p>`;
        buttons=resume+journal+help+sound+button('tap-to-jump','Tap to jump '+(d.tap?'on':'off'),null,'light')+button('title','Main title','home','light')+(document.fullscreenEnabled?button('fullscreen','Fullscreen','expand','light'):'');
      }else if(screen==='help'){
        title='How to play';body=`<div class="scroll guide-list"><p><b>Jump</b>Swipe up anywhere, tap with tap-to-jump on, or press Space, W or ↑.</p><p><b>Steer</b>Swipe left to back up or right to push ahead. Use A/D or ←/→ on a keyboard. Hold Shift to sprint.</p><p><b>Grow your flock</b>Follow the egg arcs. Golden eggs hatch up to 5 ducklings. Each duckling protects Mama from one mistake.</p><p><b>Read the trail</b>Stomp enemies from above. Frogs crouch and hop, horn beetles pause before charging, and kingfishers dive low. Springs launch you. Lifts move, cracked ledges fall, and ice slows braking.</p><p><b>Power-ups and flags</b>A shield takes the next hit. A magnet draws eggs closer. Flags save your progress on this device.</p><p><b>Take a break</b>Press P or Esc to pause. Press M for sound.</p></div>`;buttons=back;
      }else if(screen==='journal'){
        title='Trail journal';eyebrow='CHAPTER PRACTICE';
        body='<p>Jump into any landscape. Your journey checkpoint stays saved.</p><div class="scroll entries">'+CHAPTERS.map((c,i)=>`
          <article class="journal-entry"><details><summary><img src="${c.bg}" alt=""><span><small>CHAPTER ${num(i+1)}</small><strong>${c.name}</strong></span></summary>
          <div class="notes"><p>${c.story}</p><p>${c.learn}</p>${c.trail.map(s=>`<p>${s.text}</p>`).join('')}</div></details>
          <button class="light" data-action="practice" data-chapter="${i}" aria-label="Play ${c.name}">${icon('play')} Play</button></article>`).join('')+'</div>';buttons=back;
      }else if(screen==='reset-confirm'){
        title='Start a new journey?';body='<p>Your saved checkpoint, eggs and ducklings will be replaced. You’ll begin in Meadow.</p>';buttons=button('cancel-start-over','Keep my journey','back','primary')+button('confirm-start-over','Start over',null,'light');
      }else if(screen==='dead'){
        title='Oh no, Mama!';eyebrow=ch.name;body=stats+'<p>Your last checkpoint is ready.</p>';buttons=button('retry','Retry checkpoint','flag','primary')+button('title','Main title','home','light');
      }else if(screen==='finish'){
        title='The beacon is lit!';eyebrow='BEACON SUMMIT';body=stats+`<p>Mama gathered ${d.eggs} eggs. The whole flock can go home!</p>`;buttons=button('keep-going','Keep going','play','primary')+button('title','Main title','home','light');
      }else if(screen==='rotate'){
        title=d.portrait?'Turn your phone sideways':'Ready to roll?';body=`<p>${d.portrait?'The trail plays in landscape. Your place is safe.':'Continue when you’re ready.'}</p>`;buttons=d.portrait?'':button('rotate-continue','Continue','play','primary');
      }
      content=`<section class="panel" role="dialog" aria-label="${title}">${eyebrow?`<small>${eyebrow}</small>`:''}<h2>${title}</h2>${body}<div class="buttons">${buttons}</div></section>`;
    }
    root.innerHTML=content;
    const focus=[...root.querySelectorAll('button')].find(b=>b.dataset.action===oldFocus)||root.querySelector('.primary')||root.querySelector('button');
    if (oldFocus || screen !== 'title') focus?.focus({preventScroll:true});
  }
  return {show,hide(){current=null;root.innerHTML='';root.dataset.mode='play';},get current(){return current;}};
}
