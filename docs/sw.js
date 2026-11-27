const prefix='egg-mama:'+self.registration.scope+':';
const cacheName=prefix+'f99a70d5212d';
const assets=[
  "./",
  "./assets/amber-quarry.webp",
  "./assets/beacon-summit.webp",
  "./assets/canyon.webp",
  "./assets/clover-mill.webp",
  "./assets/dawnbridge.webp",
  "./assets/fogwood.webp",
  "./assets/frostline.webp",
  "./assets/glass-coast.webp",
  "./assets/lantern-caverns.webp",
  "./assets/meadow.webp",
  "./assets/orchard.webp",
  "./assets/reedwater.webp",
  "./assets/ridge.webp",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/art-actors.mjs",
  "./js/art-terrain.mjs",
  "./js/artkit.mjs",
  "./js/audio.mjs",
  "./js/chapters.mjs",
  "./js/input.mjs",
  "./js/levelgen.mjs",
  "./js/main.mjs",
  "./js/music.mjs",
  "./js/render.mjs",
  "./js/rng.mjs",
  "./js/save.mjs",
  "./js/sim.mjs",
  "./js/tuning.mjs",
  "./js/ui.mjs",
  "./manifest.webmanifest",
  "./style.css"
];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request))||(e.request.mode==='navigate'&&await c.match('./index.html'))||fetch(e.request)));
});
