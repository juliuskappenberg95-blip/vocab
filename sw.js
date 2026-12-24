const CACHE='phasevocab-v2';
const FILES=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)));
});
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('phasevocab-meta',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function kvGet(k){const d=await idb();return new Promise(res=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result)})}
async function kvSet(k,v){const d=await idb();return new Promise(res=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res})}
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
async function check(){
  const s=await kvGet('summary');if(!s||!s.notify)return;
  const now=new Date(),t=now.getTime(),n=s.p1+s.dues.filter(x=>x<=t).length;if(!n)return;
  const [h,m]=s.time.split(':').map(Number),at=new Date();at.setHours(h,m,0,0);
  const today=dk(now);if(now<at||(await kvGet('last'))===today)return;
  await self.registration.showNotification(s.title||'Phase Vocab',{body:(s.body||'{n}').replace('{n}',n),icon:'icon-192.png',badge:'icon-192.png',tag:'daily'});
  await kvSet('last',today);
}
self.addEventListener('periodicsync',e=>{if(e.tag==='vocab-due')e.waitUntil(check())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
