/* BAYT AL-ILM — lecteur radio réel (flux en direct et Corans préenregistrés de la radio du bot Discord).
   Données : assets/data/stations.json (471 stations, station 227 exclue) ou l'API Bayt Al-Ilm si BAYT_API_BASE est renseignée.
   Le moteur audio est unique et survit à la navigation interne (persist.js). */
(function(){
const CFG=window.BAYT_CONFIG||{},BASE=(CFG.BAYT_API_BASE||'').replace(/\/$/,'');
const $= (s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const pad3=n=>String(n).padStart(3,'0');
const norm=t=>(t||'').toLowerCase().normalize('NFD').replace(/[\u064B-\u065F\u0670\u0300-\u036f]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const pageOf=()=>{const p=(location.pathname.split('/').pop()||'index.html');return (p||'index.html').replace(/^\//,'')||'index.html'};
const onRadio=()=>/^radio\.html$/i.test(pageOf());
const SK='bt-radio-now';
const FAVK='bt-radio-fav';
const PLAY_SVG='<svg class="i-pause" width="24" height="24" viewBox="0 0 24 24" fill="#0B1E36"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg><svg class="i-play" width="16" height="16" viewBox="0 0 24 24" fill="#0B1E36"><path d="M8 4.5v15l12-7.5z"/></svg>';

if(window.BaytRadio&&window.BaytRadio._engine){window.BaytRadio.bind();return}

const STATIC=document.documentElement.classList.contains('static');
const audio=new Audio();audio.preload='none';
/* démarrage rapide : connexions TLS ouvertes d'avance vers les serveurs des flux et des sourates */
['https://backup.qurango.net','https://qurango.net','https://cdn.mp3quran.net'].forEach(h=>{try{if(document.querySelector('link[rel=preconnect][href="'+h+'"]'))return;const l=document.createElement('link');l.rel='preconnect';l.href=h;l.crossOrigin='anonymous';document.head.appendChild(l);const d=document.createElement('link');d.rel='dns-prefetch';d.href=h;document.head.appendChild(d)}catch(e){}});
let ST=[],BYID={},SUR=[],cur=null,trk=0,errs=0,preRetry=0,srcTry=0,cands=[],tracks=null,vol=.72,prog=0,level=0;
audio.volume=vol;
let FAV=[];try{FAV=JSON.parse(localStorage.getItem(FAVK)||'[]')}catch(e){}
const saveFav=()=>{try{localStorage.setItem(FAVK,JSON.stringify(FAV))}catch(e){}};

/* ---------- visualiseur (inchangé visuellement, rattaché au canvas du #player) ---------- */
const N=56;let amp=new Array(N).fill(.35),cv=null,ctx=null,W=0,H=0,dpr=devicePixelRatio||1,vizGen=0;
function rs(){if(!cv)return;W=cv.offsetWidth;H=cv.offsetHeight;cv.width=W*dpr;cv.height=H*dpr;if(ctx)ctx.setTransform(dpr,0,0,dpr,0,0)}
function noise(i,t){return .5+.5*(Math.sin(i*.48+t*.0028)*.46+Math.sin(i*1.19-t*.0041)*.32+Math.sin(i*.19+t*.0017)*.22)}
function draw(t){
 const P=document.getElementById('player');
 if(!cv||!ctx||!P||!cv.isConnected)return;
 const playing=!P.classList.contains('paused');level+=((playing?1:0)-level)*.08;
 const live=P.dataset.mode==='live';ctx.clearRect(0,0,W,H);
 const bw=W/N;const light=document.documentElement.dataset.theme==='light';
 for(let i=0;i<N;i++){
  const u=i/(N-1),env=.55+.45*Math.sin(u*Math.PI);
  const rest=.15+.19*Math.abs(Math.sin(i*.42+.7))*env;
  const target=STATIC?noise(i,4000):noise(i,t)*(.62+.38*Math.sin(i*.9+t*.0023));
  amp[i]+=(target-amp[i])*.22;
  const activeH=(amp[i]*Math.max(.35,vol)*1.08*env+.08)*H*.86;
  const h=Math.max(4,rest*H*(1-level)+activeH*level);
  const x=i*bw+bw*.24,w=Math.max(2.5,bw*.52),y=(H-h)/2;
  const played=live?playing:(i/N<=prog);
  const g=ctx.createLinearGradient(0,y,0,y+h);
  if(played){g.addColorStop(0,'#F6E3B0');g.addColorStop(.52,'#D4B06A');g.addColorStop(1,'#9F7832')}
  else{const c1=light?'rgba(15,42,74,.20)':'rgba(195,214,236,.24)',c2=light?'rgba(15,42,74,.10)':'rgba(195,214,236,.12)';g.addColorStop(0,c1);g.addColorStop(1,c2)}
  ctx.fillStyle=g;ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,w/2):ctx.rect(x,y,w,h);ctx.fill()}
 if(!live){const px=Math.max(5,Math.min(W-5,prog*W));ctx.save();ctx.shadowColor='rgba(212,176,106,.65)';ctx.shadowBlur=10;ctx.fillStyle='#F6E3B0';ctx.beginPath();ctx.roundRect?ctx.roundRect(px-1.5,H*.16,3,H*.68,1.5):ctx.rect(px-1.5,H*.16,3,H*.68);ctx.fill();ctx.beginPath();ctx.arc(px,H/2,5,0,Math.PI*2);ctx.fill();ctx.restore()}
}
function attachViz(){
 const P=document.getElementById('player');
 cv=P?$('canvas.viz',P):null;ctx=cv?cv.getContext('2d'):null;
 vizGen++;const g=vizGen;
 if(!cv||!ctx)return;
 rs();
 /* perf : pas de dessin quand l'onglet est masqué ou le lecteur hors écran (batterie iPhone) */
 let vis=true;try{const io=new IntersectionObserver(es=>{vis=es[0].isIntersecting});io.observe(cv)}catch(e){}
 /* à l'arrêt, une fois les barres retombées, on ne redessine que 4 fois/s (barre de progression, thème) */
 let last=0;
 const loop=t=>{if(g!==vizGen)return;
  const idle=cv.closest('#player')&&cv.closest('#player').classList.contains('paused')&&level<.005;
  if(vis&&!document.hidden&&(!idle||t-last>250)){last=t;draw(t)}
  if(!STATIC)requestAnimationFrame(loop)};
 requestAnimationFrame(loop);
}
addEventListener('resize',()=>{rs();if(STATIC)draw(0)});

const isLive=s=>s&&s.t==='l';
const isTheme=s=>(s.f||[]).includes('theme');
const fmt=s=>{if(!isFinite(s))return '';s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')};
const surLabel=n=>{const s=SUR[n-1];return s?`sourate ${n}, ${s.tr}`:`sourate ${n}`};
function liveCands(u){const a=[u];if(/backup\.qurango\.net/.test(u))a.push(u.replace('backup.qurango.net','qurango.net'));else if(/\/\/qurango\.net/.test(u))a.push(u.replace('//qurango.net','//backup.qurango.net'));return a}
function trackUrl(s,n){return s.s+pad3(n)+'.mp3'}
async function ensureTracks(s){if(s.r)return s.r;if(BASE&&CFG.BAYT_API_KEY){try{const r=await fetch(`${BASE}/api/radio/stations/${s.id}`,{headers:{'X-API-Key':CFG.BAYT_API_KEY}});const j=await r.json();const t=(j.data||j).tracks||[];s.r=t.map(x=>x.surah);s.s=s.s||(t[0]&&t[0].url.replace(/\d{3}\.mp3$/,''));return s.r}catch(e){}}return s.r||[]}

function elFull(){
 const P=document.getElementById('player');if(!P)return null;
 return {P,pname:$('.pname',P),pnameAr:$('.pname-ar',P),pst:$('.pst-t',P),pstate:$('.pstate',P),pmeta:$('.pmeta',P),psub:$('.psub',P),t1:$('.t1',P),t2:$('.t2',P),t3:$('.t3',P),pp:$('.pp',P),vr:$('.vr',P)};
}
function paused(b){const P=document.getElementById('player');if(P)P.classList.toggle('paused',b);syncCompactIcons(!b)}
function setState(txt){const e=elFull();if(e&&e.pst)e.pst.textContent=txt}

/* état de lecture gardé d'une page à l'autre (et après un rechargement) : station, sourate, position, lecture en cours */
let pendingSeek=null,leaving=false,lastSave=0;
function readState(){let a=null,b=null;try{a=JSON.parse(sessionStorage.getItem(SK)||'null')}catch(e){}try{b=JSON.parse(localStorage.getItem(SK)||'null')}catch(e){}
 if(a&&b)return (b.at||0)>(a.at||0)?b:a;return a||b}
function persist(){
 if(!cur)return;
 const live=isLive(cur),t=pendingSeek&&pendingSeek.s===cur?pendingSeek.t:(audio.currentTime||0);
 const st={id:cur.id,type:live?'l':'p',mode:live?'l':'p',trk,surah:tracks&&tracks[trk]||null,t:live?0:t,vol,play:(blocked||mutedAuto||!audio.paused)&&!audio.error,at:Date.now(),n:cur.n,a:cur.a||'',sub:live?'':subText()};
 const j=JSON.stringify(st);lastSave=performance.now();
 try{sessionStorage.setItem(SK,j)}catch(e){}try{localStorage.setItem(SK,j)}catch(e){}
}
const bye=()=>{if(leaving)return;persist();leaving=true};
addEventListener('pagehide',bye);addEventListener('beforeunload',bye);
addEventListener('pageshow',ev=>{leaving=false;if(ev.persisted&&cur)persist()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persist()});
/* affichage immédiat de la station et de la sourate mémorisées (avant le chargement des données) : pas de station par défaut qui clignote */
(function paintSaved(){const st=readState();if(!st||!st.n)return;const P=document.getElementById('player');if(!P)return;
 const q=c=>P.querySelector(c),live=st.type==='l';P.dataset.mode=live?'live':'pl';
 if(q('.pname'))q('.pname').textContent=st.n;if(q('.pname-ar'))q('.pname-ar').textContent=st.a||'';
 if(q('.pmeta'))q('.pmeta').textContent='Station n° '+st.id+(live?' · radio 24h/24':' · Coran préenregistré');
 if(q('.psub')&&st.sub)q('.psub').textContent='En cours : '+st.sub;if(q('.t2')&&!live)q('.t2').textContent=fmt(st.t||0);
 const b=q('.pstate');if(b){b.classList.toggle('bdg-live',live);b.classList.toggle('bdg-pre',!live)}})();
/* Lecture bloquée par le navigateur (Safari/iOS après un changement de page) : on garde l'intention
   de lecture et on relance au premier geste de l'utilisateur, n'importe où sur la page. */
let blocked=false;
/* démarrage : audio.play() direct, jamais de lecture « sans son » (iOS reste alors dans un état bancal).
   Si le navigateur refuse (NotAllowedError), le bouton passe simplement sur ▶ « prêt » et le tout premier
   tap sur ▶ relance audio.play() de façon synchrone (un seul tap suffit). */
const mutedAuto=false;
function handlePlayRejection(err,myCur,mySrc){
 if(cur!==myCur||(mySrc&&audio.getAttribute('src')!==mySrc))return;
 clearTimeout(wd);clearTimeout(bufT);
 if(err&&err.name==='NotAllowedError'){blocked=true;paused(true);setState('Touchez ▶ pour écouter');persist();syncCompact();return}
 if(err&&err.name==='AbortError'){if(audio.paused){paused(true);setState('En pause');persist();syncCompact()}return}
 paused(true);setState('Réessayer');persist();syncCompact();
}
function tryPlay(){
 const myCur=cur,mySrc=audio.getAttribute('src');
 arm();
 let p;
 try{p=audio.play()}catch(err){handlePlayRejection(err,myCur,mySrc);return}
 if(p&&typeof p.then==='function'){
  p.then(()=>{
   if(cur!==myCur||audio.getAttribute('src')!==mySrc)return;
   blocked=false;
   if(audio.paused){paused(true);setState('En pause')}
   else{paused(false);if(audio.readyState>=3||audio.currentTime>0){clearTimeout(wd);clearTimeout(bufT);setState(isLive(cur)?'En direct':'En lecture')}}
   persist();syncCompact();
  },err=>handlePlayRejection(err,myCur,mySrc));
 }else if(audio.paused){clearTimeout(wd);clearTimeout(bufT);paused(true);setState('Touchez ▶ pour écouter');persist();syncCompact()}
}
function unblock(ev){
 if(!blocked)return;if(ev&&ev.target&&ev.target.closest&&ev.target.closest('.pp, .player, #bt-dock, button, a, input, select'))return;
 blocked=false;audio.muted=false;paused(false);setState(isLive(cur)?'Connexion…':'Chargement…');tryPlay()}
['click','touchend','keydown'].forEach(t=>document.addEventListener(t,unblock,{capture:true,passive:true}));
function loadSrc(url){clearTimeout(wd);clearTimeout(bufT);audio.muted=false;audio.preload='auto';audio.src=url;tryPlay()}

async function startStation(s,autoplay,opt){opt=opt||{};
 cur=s;errs=0;preRetry=0;srcTry=0;trk=0;tracks=null;clearTimeout(wd);clearTimeout(bufT);audio.pause();
 const live=isLive(s);
 const e=elFull();
 if(e){
  e.P.dataset.mode=live?'live':'pl';
  if(e.pname)e.pname.textContent=s.n;if(e.pnameAr)e.pnameAr.textContent=s.a||'';
  if(e.pstate){e.pstate.classList.toggle('bdg-live',live);e.pstate.classList.toggle('bdg-pre',!live)}
  if(e.pmeta)e.pmeta.textContent='Station n° '+s.id+(live?' · radio 24h/24':' · Coran préenregistré');
  if(e.t1)e.t1.textContent='';if(e.t2)e.t2.textContent='';if(e.t3)e.t3.textContent='';
 }
 prog=live?1:0;scrubMode();
 $$('.qi').forEach(q=>q.classList.toggle('on',q.dataset.id===s.id));
 $$('.st',document).forEach(x=>x.classList.toggle('playing',x.dataset.id===s.id));
 syncFav();
 if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:s.n,artist:'BAYT AL-ILM',album:live?'Radio en direct':'Coran préenregistré'})}catch(x){}}
 if(live){cands=liveCands(s.u);nowKey='';setTimeout(pollNow,400);if(e&&e.psub)e.psub.textContent=(s.f||[]).includes('theme')?'Radio thématique · en direct':'Radio en direct 24h/24';setState(autoplay?'Connexion…':'Prêt à écouter');paused(true);if(autoplay){paused(false);loadSrc(cands[0])}else audio.removeAttribute('src')}
 else{tracks=s.r&&s.r.length?s.r:await ensureTracks(s);if(cur!==s)return;if(!tracks.length){if(e&&e.psub)e.psub.textContent='Aucune sourate disponible';setState('Indisponible');paused(true);syncCompact();return}
  let i=0;if(opt.surah!=null&&tracks.indexOf(+opt.surah)>=0)i=tracks.indexOf(+opt.surah);else if(opt.trk>0&&opt.trk<tracks.length)i=opt.trk;
  playTrack(i,autoplay,opt.t||0)}
 if(onRadio()){try{const u=new URL(location.href);u.searchParams.set('station',s.id);history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(x){}}
 persist();syncCompact();
}

function playTrack(i,autoplay,at){
 const s=cur;if(!s||!tracks)return;
 preRetry=0;trk=(i+tracks.length)%tracks.length;const n=tracks[trk];
 const e=elFull();
 if(e&&e.psub)e.psub.innerHTML=preSub(n,0);loadAyat(s,n);
 pendingSeek=at>0?{s,trk,t:at}:null;if(e&&e.t2)e.t2.textContent=fmt(at>0?at:0)||'00:00';if(e&&e.t3)e.t3.textContent='';prog=0;cands=[trackUrl(s,n)];srcTry=0;
 setState(autoplay?'Chargement…':'Prêt à écouter');
 if(autoplay){paused(false);loadSrc(cands[0])}else{paused(true);audio.src=cands[0];audio.preload='metadata'}
 persist();syncCompact();
}

function toggle(){
 if(!cur){try{localStorage.removeItem('bt-radio-dismissed')}catch(e){}const d=BYID['190']||BYID['455']||ST[0];if(d)return startStation(d,true);return}
 if(audio.paused||(document.getElementById('player')||{}).classList&&document.getElementById('player').classList.contains('paused')){
  try{localStorage.removeItem('bt-radio-dismissed')}catch(e){}
  blocked=false;errs=0;preRetry=0;paused(false);
  if(isLive(cur)){srcTry=0;setState('Connexion…');loadSrc(cands[0]||liveCands(cur.u)[0])}
  else if(audio.getAttribute('src')&&!audio.error){setState(audio.readyState>=3?'En lecture':'Chargement…');tryPlay()}
  else playTrack(trk,true)}
 else{blocked=false;clearTimeout(wd);clearTimeout(bufT);audio.pause();if(isLive(cur)){audio.removeAttribute('src');audio.load()}paused(true);setState('En pause')}
 persist();syncCompact();
}

/* barre de récitation : glisser au doigt ou à la souris (aperçu en direct pendant le glissé, saut à la position au lâcher) */
let scrub=false;
function scrubbable(el){
 if(!el||el.dataset.btScrub==='1')return;el.dataset.btScrub='1';
 el.style.touchAction=cur&&isLive(cur)?'pan-y':'none';el.style.cursor='pointer';el.style.webkitUserSelect='none';el.style.userSelect='none';
 /* glissé fluide (iPad Safari) : le visuel suit le doigt à chaque image (rAF), le son ne saute qu'au plus 4 fois/s (fastSeek), puis position exacte au lâcher */
 let id=null,ratio=0,lastSeek=0,raf=0,rect=null,prevTr='';
 const at=ev=>{const r=rect||el.getBoundingClientRect();return Math.max(0,Math.min(1,(ev.clientX-r.left)/(r.width||1)))};
 const paint=()=>{raf=0;prog=ratio;const e=elFull();if(e&&e.t2&&audio.duration)e.t2.textContent=fmt(ratio*audio.duration);if(cv&&ctx)draw(performance.now())};
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(paint)};
 const softSeek=()=>{const now=performance.now();if(now-lastSeek<250)return;lastSeek=now;const t=ratio*audio.duration;try{if(audio.fastSeek)audio.fastSeek(t);else audio.currentTime=t}catch(x){}};
 let fx0=0,ft0=0,fr0=0;
 el.addEventListener('pointerdown',ev=>{if(!cur||isLive(cur)||!audio.duration||(ev.button&&ev.button!==0))return;id=ev.pointerId;scrub=true;rect=el.getBoundingClientRect();fx0=ev.clientX;ft0=performance.now();fr0=audio.duration?audio.currentTime/audio.duration:0;
  prevTr=el.style.transition;el.style.transition='none';try{el.setPointerCapture(id)}catch(x){}ratio=at(ev);schedule();ev.preventDefault()});
 el.addEventListener('pointermove',ev=>{if(id!==ev.pointerId)return;const L=ev.getCoalescedEvents?ev.getCoalescedEvents():null;ratio=at(L&&L.length?L[L.length-1]:ev);schedule();softSeek();ev.preventDefault()},{passive:false});
 const end=ev=>{if(id!==ev.pointerId)return;id=null;
  /* geste swipe (onde du lecteur principal) : un geste horizontal rapide (> 45 px en moins de 350 ms) change de sourate au lieu de déplacer la lecture */
  const fdx=(ev.clientX||fx0)-fx0;if(el===cv&&ev.type==='pointerup'&&Math.abs(fdx)>45&&performance.now()-ft0<350){if(raf){cancelAnimationFrame(raf);raf=0}ratio=fr0;prog=fr0;el.style.transition=prevTr;rect=null;scrub=false;swipeGo(fdx<0?1:-1);return}
  if(ev.type==='pointerup')ratio=at(ev);if(raf){cancelAnimationFrame(raf);raf=0}paint();seekTo(ratio);el.style.transition=prevTr;rect=null;
  /* on laisse le temps à l'audio d'arriver à la position avant de reprendre la mise à jour par timeupdate */
  setTimeout(()=>{if(id===null)scrub=false},120)};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',ev=>{if(id===ev.pointerId)end(ev)});
 el.addEventListener('touchmove',ev=>{if(id!==null)ev.preventDefault()},{passive:false});
 el.addEventListener('click',ev=>ev.preventDefault());
}
function scrubMode(){$$('[data-bt-scrub="1"]').forEach(el=>{el.style.touchAction=cur&&isLive(cur)?'pan-y':'none'})}
/* ---------- geste swipe sur l'onde sonore (inspiration quranguessr.app) ----------
   gauche = sourate suivante (Coran préenregistré) ou station suivante (direct) ; droite = précédente. Seuil ~45 px horizontal. */
function swipePool(){const th=x=>(x.f||[]).includes('theme'),live=isLive(cur);return ST.filter(x=>isLive(x)===live&&th(x)===th(cur))}
function swipeFx(dir){const el=cv;if(!el||!el.animate)return;try{el.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX('+(-dir*38)+'px)',opacity:.25,offset:.45},{transform:'translateX('+(dir*24)+'px)',opacity:.25,offset:.55},{transform:'translateX(0)',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'})}catch(x){}
 const P=el.parentNode;if(!P)return;let h=P.querySelector('.bt-swipe-hint');if(!h){h=document.createElement('div');h.className='bt-swipe-hint';h.setAttribute('aria-hidden','true');P.insertBefore(h,el.nextSibling)}
 h.textContent=dir>0?(isLive(cur)?'Station suivante →':'Sourate suivante →'):(isLive(cur)?'← Station précédente':'← Sourate précédente');h.classList.remove('on');void h.offsetWidth;h.classList.add('on')}
function swipeGo(dir){if(!cur)return;
 if(!isLive(cur)){if(!tracks||!tracks.length)return;swipeFx(dir);playTrack(trk+dir,true);return}
 const pool=swipePool();if(pool.length<2)return;const i=Math.max(0,pool.indexOf(cur));swipeFx(dir);startStation(pool[(i+dir+pool.length)%pool.length],true)}
function swipeable(el){if(!el||el.dataset.btSwipe==='1')return;el.dataset.btSwipe='1';
 let sx=null,sy=0,st=0,pid=null;
 const down=(x,y)=>{if(!cur||(!isLive(cur)&&audio.duration))return false;/* préenregistré avec durée connue : géré par scrubbable (glissé lent = déplacer, geste rapide = sourate) */sx=x;sy=y;st=performance.now();return true};
 const up=(x,y)=>{if(sx===null)return;const dx=x-sx,dy=y-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3&&performance.now()-st<900)swipeGo(dx<0?1:-1)};
 if(window.PointerEvent){el.addEventListener('pointerdown',ev=>{if(ev.button&&ev.button!==0)return;if(down(ev.clientX,ev.clientY))pid=ev.pointerId});
  el.addEventListener('pointerup',ev=>{if(ev.pointerId!==pid)return;pid=null;up(ev.clientX,ev.clientY)});el.addEventListener('pointercancel',()=>{sx=null;pid=null})}
 else{el.addEventListener('touchstart',ev=>{const t=ev.changedTouches[0];down(t.clientX,t.clientY)},{passive:true});el.addEventListener('touchend',ev=>{const t=ev.changedTouches[0];up(t.clientX,t.clientY)},{passive:true})}
 el.title='Glissez à gauche ou à droite pour changer de station ou de sourate';el.style.touchAction=cur&&isLive(cur)?'pan-y':'none'}
function seekTo(ratio){
 if(cur&&!isLive(cur)&&audio.duration){const t=Math.max(0,Math.min(1,ratio))*audio.duration;try{audio.currentTime=t}catch(x){}if(!audio.paused&&audio.readyState>=3){clearTimeout(wd);clearTimeout(bufT);setState('En lecture')}}
}

function setSurah(n){
 if(!cur||isLive(cur)||!tracks)return;
 const i=tracks.indexOf(+n);
 if(i>=0)playTrack(i,true);
}

function openSurahPicker(){
 if(!cur||isLive(cur)||!tracks||!tracks.length)return;
 let d=document.getElementById('bt-surah-dlg');
 if(!d){d=document.createElement('dialog');d.id='bt-surah-dlg';d.style.cssText='border:1px solid rgba(201,164,92,.55);border-radius:16px;padding:18px 20px;background:var(--surf-solid,#10243d);color:var(--text,#e8eef2);max-width:min(92vw,420px);width:100%';document.body.appendChild(d)}
 const opts=tracks.map((n,i)=>`<option value="${n}"${i===trk?' selected':''}>${i+1} / ${tracks.length} — ${surLabel(n)}</option>`).join('');
 d.innerHTML=`<form method="dialog" style="margin:0"><p style="margin:0 0 10px;font-size:14px">Choisir une sourate</p><select class="inp fill" style="width:100%;font:inherit;color:var(--text);margin-bottom:14px">${opts}</select><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-g btn-sm" value="cancel">Fermer</button><button class="btn btn-p btn-sm" value="ok">Écouter</button></div></form>`;
 const sel=$('select',d);
 d.addEventListener('close',()=>{if(d.returnValue==='ok'&&sel)setSurah(+sel.value)},{once:true});
 if(d.showModal)d.showModal();else{const n=prompt('Numéro de sourate',String(tracks[trk]));if(n)setSurah(+n)}
}

/* préenregistré : « Sourate <Nom> <N°> · Verset <X> » avec les vrais minutages verset par verset de mp3quran.net
   (assets/data/ayat-timing.json : station → récitation). Sans minutage exact : « · Préenregistré » (jamais de faux verset). */
const esc2=x=>String(x==null?'':x).replace(/[&<>"]/g,'');
const roll=v=>'<span class="bt-roll"><span class="bt-roll-num">'+v+'</span></span>';
let AYT=null,aytP=null,ayah={k:'',list:null,cur:0};
function aytMap(){if(AYT)return Promise.resolve(AYT);return aytP||(aytP=fetch('assets/data/ayat-timing.json?v=20261222g').then(r=>r.json()).then(j=>AYT=j.reads||{}).catch(()=>AYT={}))}
function preSub(n,v){const so=SUR[n-1];return 'Sourate '+esc2(so?so.tr:'')+' '+n+' · '+(v?'Verset '+roll(v):'Préenregistré')}
function loadAyat(s,n){const k=s.id+'|'+n;ayah={k,list:null,cur:0};
 aytMap().then(m=>{const rd=m[s.id];if(!rd||ayah.k!==k)return;return fetch('https://www.mp3quran.net/api/v3/ayat_timing?surah='+n+'&read='+rd).then(r=>r.json()).then(a=>{
  if(ayah.k!==k||!Array.isArray(a))return;const l=a.filter(x=>+x.ayah>0&&isFinite(+x.start_time)).map(x=>[+x.ayah,+x.start_time]).sort((x,y)=>x[1]-y[1]);if(l.length){ayah.list=l;syncAyah(true)}})}).catch(()=>{})}
function syncAyah(force){if(!cur||isLive(cur)||!tracks||!ayah.list)return;const n=tracks[trk];if(ayah.k!==cur.id+'|'+n)return;
 const t=(audio.currentTime||0)*1000;let v=ayah.list[0][0];for(const x of ayah.list){if(x[1]<=t+120)v=x[0];else break}
 if(v===ayah.cur&&!force)return;ayah.cur=v;const e=elFull();if(e&&e.psub)e.psub.innerHTML=preSub(n,v);try{syncCompact()}catch(x){}}
function subText(){
 if(!cur)return '';
 if(isLive(cur))return (cur.f||[]).includes('theme')?'Radio thématique · en direct':'En direct';
 if(!tracks||!tracks.length)return 'Coran préenregistré';
 const vv=(ayah&&ayah.list&&ayah.cur&&ayah.k===cur.id+'|'+tracks[trk])?' · verset '+ayah.cur:'';
 return surLabel(tracks[trk])+vv+(tracks.length>1?` · ${trk+1} sur ${tracks.length}`:'');
}

/* bandeau radio de l'accueil (.marq-in) : la station en cours (ou la dernière écoutée, sinon la station par défaut), mise à jour à chaque changement */
const LASTK='bt-radio-last';
function marqStation(){if(cur)return cur;let id=null;try{const r=sessionStorage.getItem(SK);if(r)id=JSON.parse(r).id}catch(e){}if(!id)try{id=localStorage.getItem(LASTK)}catch(e){}
 return (id&&BYID[id])||BYID['455']||ST.find(x=>isLive(x)&&!isTheme(x))||null}
function syncMarq(){const ms=$$('.marq-in');if(!ms.length||!ST.length)return;const s=marqStation();if(!s)return;
 const playing=!!(cur&&cur.id===s.id&&!audio.paused);const live=isLive(s);
 const esc=t=>String(t||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const what=live?(isTheme(s)?'radio thématique en direct':'en direct'):(tracks&&cur===s&&tracks.length?subText():'Coran préenregistré');
 const one='<span>● '+(playing?'<strong class="en-ecoute">En écoute :</strong> ':'À l’antenne : ')+'<b>'+esc(s.n)+'</b>'+(s.a?' · '+esc(s.a):'')+' · '+esc(what)+'</span><span>● Station n° '+esc(s.id)+' · '+(playing?'touchez ▶ pour l’ouvrir':'touchez ▶ pour écouter')+'</span>';
 const key=s.id+'|'+playing+'|'+what;
 ms.forEach(m=>{if(m.dataset.btNow===key)return;m.dataset.btNow=key;const h=one+one+one;m.innerHTML=h+h});
 $$('.live a.play[href^="radio.html"]').forEach(a=>{a.href='radio.html?station='+encodeURIComponent(s.id)+'#ecouter';a.setAttribute('aria-label',playing?'Mettre la radio en pause':'Écouter '+s.n);
  const sv=a.querySelector('svg path');if(sv)sv.setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4v16l13-8z')});
 const short=String(s.n||'').split(' · ')[0].trim()||s.n;const isPaused=!!(cur&&cur.id===s.id&&audio.paused);
 $$('.live .live-title').forEach(t=>{if(t.textContent!==short)t.textContent=short;t.title=s.n});
 $$('.live').forEach(l=>{l.classList.toggle('is-playing',playing);l.classList.toggle('is-paused',!playing)});
 $$('.live .bdg-live,.live .bdg-state').forEach(b=>{b.classList.add('bdg-state');b.classList.toggle('bdg-live',!playing&&!isPaused);b.classList.toggle('bdg-playing',playing);b.classList.toggle('bdg-paused',isPaused);const tx=playing?'En écoute':(isPaused?'En pause':(live?'En direct':'À l’antenne'));const n=[...b.childNodes].find(x=>x.nodeType===3);if(n){if(n.nodeValue!==tx)n.nodeValue=tx}else b.append(tx)});
 try{if(cur)localStorage.setItem(LASTK,cur.id)}catch(e){}}

function syncCompactIcons(playing){
 $$('.player.big .pp, #bt-dock .pp').forEach(pp=>{
  const play=$('.i-play',pp),pause=$('.i-pause',pp);
  if(play)play.style.display=playing?'none':'block';
  if(pause)pause.style.display=playing?'block':'none';
 });
}

function syncCompact(){
 const boxes=$$('.player.big, #bt-dock .player');
 boxes.forEach(box=>{
  const meta=$('.faint, .bt-dock-meta',box)||$('[style*="font-size:12.5px"]',box);
  const name=$('b',box);
  const bdg=$('.bdg',box);
  if(!cur)return;
  if(name)name.textContent=cur.n;
  if(meta)meta.textContent='Station n° '+cur.id+(isLive(cur)?'':' · ')+(!isLive(cur)&&tracks&&tracks.length?subText():(isLive(cur)?' · en direct':''));
  if(isLive(cur)&&meta)meta.textContent='Station n° '+cur.id+' · en direct';
  if(!isLive(cur)&&meta)meta.textContent='Station n° '+cur.id+' · '+subText();
  if(bdg){const ps=audio.paused;bdg.className='bdg '+(ps?'bdg-paused':(isLive(cur)?'bdg-live':'bdg-pre'));bdg.innerHTML=ps?'<i></i>En pause':(isLive(cur)?'<i></i>En direct':'Préenregistré')}
 });
 syncCompactIcons(cur&&!audio.paused);try{syncMarq()}catch(x){}
 const dock=document.getElementById('bt-dock');
 if(dock&&window.BaytPersist&&window.BaytPersist.syncDock)window.BaytPersist.syncDock();
}

function bindCompact(){
 $$('.player.big, #bt-dock .player').forEach(box=>{
  if(box.dataset.btBound==='1'){/* re-sync only */return}
  box.dataset.btBound='1';
  const pp=$('.pp',box);if(!pp)return;
  if(!$('.i-play',pp)||!$('.i-pause',pp))pp.innerHTML=PLAY_SVG;
  pp.setAttribute('role','button');pp.tabIndex=0;pp.style.cursor='pointer';
  const go=e=>{e.preventDefault();if(!cur)startStation(BYID['190']||BYID['455']||ST[0],true);else toggle()};
  pp.addEventListener('click',go);
  pp.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(e)}});
  const cvx=$('canvas',box);
  if(cvx)scrubbable(cvx);
  const name=$('b',box),meta=$('.faint',box);
  [name,meta].forEach(n=>{if(!n)return;n.style.cursor='pointer';n.addEventListener('click',()=>{if(cur&&!isLive(cur))openSurahPicker()})});
 });
 syncCompact();
}

function bindFull(){
 const e=elFull();if(!e)return;
 attachViz();
 if(e.P.dataset.btBound==='1'){syncTimes();syncFav();syncCompact();return}
 e.P.dataset.btBound='1';
 if(e.pp)e.pp.onclick=toggle;
 if(e.vr){e.vr.value=String(Math.round(vol*100));e.vr.style.setProperty('--v',e.vr.value+'%');e.vr.oninput=()=>{vol=e.vr.value/100;audio.volume=vol;audio.muted=false;e.vr.style.setProperty('--v',e.vr.value+'%');persist()}}
 const recBtns=$$('.ctrl2 .rec-only',e.P),prevB=recBtns[0],nextB=recBtns[1],favB=$('.ctrl2 .fav',e.P);
 if(prevB)prevB.onclick=()=>{if(cur&&!isLive(cur)){if(audio.currentTime>5)audio.currentTime=0;else playTrack(trk-1,true)}};
 if(nextB)nextB.onclick=()=>{if(cur&&!isLive(cur))playTrack(trk+1,true)};
 if(favB)favB.onclick=()=>{if(cur)toggleFav(cur.id)};
 const volIcon=$('.vol svg',e.P);
 if(volIcon){volIcon.style.cursor='pointer';volIcon.setAttribute('role','button');volIcon.tabIndex=0;volIcon.title='Muet';
  const mute=()=>{audio.muted=!audio.muted;volIcon.style.opacity=audio.muted?'.4':'1'};
  volIcon.addEventListener('click',mute);volIcon.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();mute()}})}
 if(cv){scrubbable(cv);swipeable(cv)}
 if(e.psub){e.psub.style.cursor='pointer';e.psub.title='Choisir une sourate';e.psub.setAttribute('role','button');e.psub.tabIndex=0;
  e.psub.addEventListener('click',openSurahPicker);e.psub.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();openSurahPicker()}})}
 if(e.t2||e.t3){[e.t2,e.t3].forEach(x=>{if(!x)return;x.style.cursor='pointer';x.title='Choisir une sourate';x.addEventListener('click',openSurahPicker)})}
 if(cur){/* ré-afficher l'état courant sans relancer le flux */
  const live=isLive(cur);e.P.dataset.mode=live?'live':'pl';
  if(e.pname)e.pname.textContent=cur.n;if(e.pnameAr)e.pnameAr.textContent=cur.a||'';
  if(e.pstate){e.pstate.classList.toggle('bdg-live',live);e.pstate.classList.toggle('bdg-pre',!live)}
  if(e.pmeta)e.pmeta.textContent='Station n° '+cur.id+(live?' · radio 24h/24':' · Coran préenregistré');
  if(e.psub&&!isLive(cur)&&tracks&&tracks.length){e.psub.innerHTML=preSub(tracks[trk],ayah.k===cur.id+'|'+tracks[trk]?ayah.cur:0)}else if(e.psub)e.psub.textContent=isLive(cur)?((cur.f||[]).includes('theme')?'Radio thématique · en direct':'Radio en direct 24h/24'):('En cours : '+subText());
  paused(audio.paused);setState(audio.paused?(cur?'En pause':'Prêt à écouter'):(isLive(cur)?'En direct':'En lecture'));
  syncTimes();syncFav();
 }else paused(true);
}

function syncTimes(){
 const e=elFull();
 if(!e||!cur||isLive(cur))return;
 if(audio.duration){prog=audio.currentTime/audio.duration;if(e.t2)e.t2.textContent=fmt(audio.currentTime);if(e.t3)e.t3.textContent=fmt(audio.duration)}
}

audio.addEventListener('playing',()=>{clearTimeout(wd);clearTimeout(bufT);blocked=false;paused(false);errs=0;preRetry=0;setState(isLive(cur)?'En direct':'En lecture');if(cur&&isLive(cur)){const e=elFull();if(e&&e.psub&&!nowKey)e.psub.textContent=((cur.f||[]).includes('theme')?String(cur.n).split(' · ').pop():'Récitation')+' · En direct';setTimeout(pollNow,30)}try{document.dispatchEvent(new CustomEvent('bt:playing',{detail:cur}))}catch(x){}persist();syncCompact()});
/* chien de garde : si le flux (direct ou préenregistré) ne démarre pas ou se fige sur Safari/iPadOS, on relance ou on resynchronise l'état proprement */
let wd=0;function arm(){clearTimeout(wd);const me=cur,src=audio.getAttribute('src');if(!me||!src)return;wd=setTimeout(()=>{if(cur!==me||audio.getAttribute('src')!==src)return;if(!audio.paused&&(audio.readyState>=3||audio.currentTime>0)){clearTimeout(bufT);paused(false);setState(isLive(cur)?'En direct':'En lecture');syncCompact();return}
 if(audio.paused){clearTimeout(bufT);paused(true);setState('Touchez ▶ pour écouter');persist();syncCompact();return}
 if(isLive(cur)){srcTry=(srcTry+1)%cands.length;setState('Reconnexion…');loadSrc(cands[srcTry])}
 else if(preRetry<1){preRetry++;setState('Reconnexion…');try{audio.load()}catch(x){}tryPlay()}
 else{clearTimeout(bufT);try{audio.pause()}catch(x){}paused(true);setState('Réessayer');persist();syncCompact()}},isLive(cur)?6000:8000)}
let bufT=0;audio.addEventListener('waiting',()=>{if(audio.paused){paused(true);return}arm();clearTimeout(bufT);/* pas de « Mise en mémoire… » pour un simple à-coup : affiché seulement si l'attente dure */bufT=setTimeout(()=>{if(!audio.paused&&audio.readyState<3)setState('Chargement…')},1800)});
const onReady=()=>{clearTimeout(wd);clearTimeout(bufT);if(!audio.paused){paused(false);setState(isLive(cur)?'En direct':'En lecture');syncCompact()}else{paused(true)}};
audio.addEventListener('canplay',onReady);
audio.addEventListener('canplaythrough',onReady);
audio.addEventListener('seeked',()=>{if(!audio.paused&&(audio.readyState>=3||audio.currentTime>=0)){clearTimeout(wd);clearTimeout(bufT);paused(false);setState(isLive(cur)?'En direct':'En lecture')}});
audio.addEventListener('stalled',()=>{if(audio.paused){paused(true);return}arm()});
audio.addEventListener('suspend',()=>{if(audio.paused){const P=document.getElementById('player');if(P&&!P.classList.contains('paused')){clearTimeout(wd);clearTimeout(bufT);paused(true);setState('Touchez ▶ pour écouter');syncCompact()}}});
audio.addEventListener('pause',()=>{clearTimeout(wd);clearTimeout(bufT);if(leaving)return;/* pause imposée par le départ de la page : on garde l'intention de lecture */if(!audio.ended){paused(true);setState(blocked?'Touchez ▶ pour écouter':'En pause')}persist();syncCompact()});
audio.addEventListener('play',()=>{paused(false);syncCompact()});
function applySeek(){if(!pendingSeek||pendingSeek.s!==cur||pendingSeek.trk!==trk||!isFinite(audio.duration)||!audio.duration)return;const t=Math.min(pendingSeek.t,Math.max(0,audio.duration-1));pendingSeek=null;try{audio.currentTime=t}catch(e){}prog=t/audio.duration;const e=elFull();if(e&&e.t2)e.t2.textContent=fmt(t)}
audio.addEventListener('canplay',applySeek);audio.addEventListener('durationchange',applySeek);
audio.addEventListener('loadedmetadata',()=>{applySeek();if(!isLive(cur)&&isFinite(audio.duration)){const e=elFull();if(e&&e.t3)e.t3.textContent=fmt(audio.duration)}});
audio.addEventListener('timeupdate',()=>{if(cur&&!audio.paused&&(audio.currentTime>0||audio.readyState>=3)){clearTimeout(wd);clearTimeout(bufT);const e=elFull();if(e&&e.P&&e.P.classList.contains('paused'))paused(false);if(e&&e.pst&&/Mise en mémoire|Chargement|Connexion|Reconnexion|Prêt|Touchez|Réessayer/.test(e.pst.textContent))setState(isLive(cur)?'En direct':'En lecture')}if(scrub||pendingSeek)return;syncAyah(false);if(cur&&!isLive(cur)&&audio.duration){prog=audio.currentTime/audio.duration;const e=elFull();if(e&&e.t2)e.t2.textContent=fmt(audio.currentTime);if(e&&e.t3)e.t3.textContent=fmt(audio.duration);if(performance.now()-lastSave>250)persist()}});
audio.addEventListener('ended',()=>{if(cur&&!isLive(cur))playTrack(trk+1,true)});
audio.addEventListener('error',()=>{
 if(!cur||!audio.getAttribute('src'))return;
 if(srcTry+1<cands.length){srcTry++;loadSrc(cands[srcTry]);return}
 if(isLive(cur)&&errs<4){errs++;srcTry=0;setState('Reconnexion…');const me=cur;setTimeout(()=>{if(cur===me&&isLive(cur)&&!document.getElementById('player')?.classList.contains('paused'))loadSrc(cands[errs%cands.length])},errs===1?150:600);return}
 if(!isLive(cur)&&tracks&&errs<4){errs++;setState('Sourate suivante…');playTrack(trk+1,true);return}
 paused(true);setState('Flux indisponible');const e=elFull();if(e&&e.psub)e.psub.textContent='Ce flux ne répond pas pour le moment. Essayez une autre station.';syncCompact();
});
if('mediaSession' in navigator){try{navigator.mediaSession.setActionHandler('play',()=>toggle());navigator.mediaSession.setActionHandler('pause',()=>toggle());navigator.mediaSession.setActionHandler('nexttrack',()=>{if(cur&&!isLive(cur))playTrack(trk+1,true)});navigator.mediaSession.setActionHandler('previoustrack',()=>{if(cur&&!isLive(cur))playTrack(trk-1,true)})}catch(x){}}

function syncFav(){const on=cur&&FAV.includes(cur.id);const favB=document.querySelector('#player .ctrl2 .fav');if(favB)favB.classList.toggle('on',!!on);$$('#stations .st').forEach(c=>{const f=$('.fav',c);if(!f)return;const o=FAV.includes(c.dataset.id);f.classList.toggle('on',o);f.textContent=o?'★':'☆'})}
function toggleFav(id){const i=FAV.indexOf(id);if(i>=0)FAV.splice(i,1);else FAV.push(id);saveFav();syncFav();if(F==='fav')render()}

/* ---------- bibliothèque (page Radio uniquement) ---------- */
let F='all',asc=true,shown=60,showAll=false,FEAT=[],more=null,tplL=null,tplP=null,libWired=false;
const RIW=s=>{const f=s.f||[];const r=f.includes('warsh')?'Warsh':f.includes('qalun')?'Qalun':'Hafs';return r+(f.includes('mujawwad')?' · mujawwad':'')+' · '+(f.includes('114')?'114 sourates':(s.r?s.r.length:'')+' sourates')};
function card(s){
 const live=isLive(s),c=(live?tplL:tplP).cloneNode(true);
 c.dataset.kind=live?'live':'pl';c.dataset.id=s.id;c.dataset.ar=s.a||'';c.dataset.label=s.n;c.dataset.name=norm(s.n+' '+(s.a||''));
 c.dataset.tags=(live?'live':'playlist pl')+' '+(s.f||[]).join(' ');
 c.classList.remove('playing','hide');if(cur&&cur.id===s.id)c.classList.add('playing');
 $('.cv .ar',c).textContent=(s.a||s.n).split(' ')[0];
 $('b',c).textContent=s.n;
 const sp=$$('.meta span',c);if(sp[1])sp[1].textContent='n° '+s.id;
 const m=$$('.meta',c);m[m.length-1].textContent=live?((s.f||[]).includes('theme')?'Radio thématique':'Radio 24h/24'):RIW(s);
 const fv=$('.fav',c),pl=$('.pl',c);const o=FAV.includes(s.id);fv.classList.toggle('on',o);fv.textContent=o?'★':'☆';
 [fv,pl].forEach(x=>{x.setAttribute('role','button');x.tabIndex=0});
 return c}
function matches(s){
 if(F==='fav'&&!FAV.includes(s.id))return false;
 if(F==='live'&&(!isLive(s)||isTheme(s)))return false;if(F==='pl'&&isLive(s))return false;
 if(!['all','fav','live','pl'].includes(F)&&!(s.f||[]).includes(F))return false;
 const q=$('#q');const v=norm(q?q.value:'').trim();return !v||norm(s.n+' '+(s.a||'')).includes(v)}
function render(){
 const grid=$('#stations'),q=$('#q'),cnt=$('#cnt'),empty=$('#empty');if(!grid)return;
 const v=q?q.value.trim():'',def=(F==='all'&&!v&&!showAll);
 let list=ST.filter(matches);if(def)list=list.filter(s=>FEAT.includes(s.id));
 list.sort((a,b)=>(asc?1:-1)*a.n.localeCompare(b.n));
 const total=ST.filter(matches).length;
 const vis=def?list:list.slice(0,shown);
 grid.replaceChildren(...vis.map(card));
 if(cnt)cnt.textContent=vis.length;if(empty)empty.style.display=total?'none':'block';
 if(more){const rest=total-vis.length;const canFold=!def&&rest<=0&&vis.length>FEAT.length;more.style.display=(rest>0||canFold)?'':'none';more.dataset.fold=canFold?'1':'';more.textContent=canFold?'Replier la liste ↑':def?`Afficher toutes les stations (${total})`:`Afficher plus (${rest})`}
 syncFav()}
function counts(){const c={all:ST.length,live:ST.filter(s=>isLive(s)&&!isTheme(s)).length,pl:ST.filter(s=>!isLive(s)).length};['114','mp','warsh','qalun','mujawwad','tafsir','trad','theme'].forEach(k=>c[k]=ST.filter(s=>(s.f||[]).includes(k)).length);
 $$('#chips .chip').forEach(ch=>{const n=$('.n',ch);if(n&&c[ch.dataset.f]!=null)n.textContent=c[ch.dataset.f]});
 $$('[data-count]').forEach(e=>{if(e.dataset.count==='472')e.dataset.count=String(ST.length)});
 /* compteurs du haut alignés sur les données (direct hors thématiques + thématiques + préenregistrées = total) */
 const K={live:c.live,them:c.theme,pre:c.pl,all:c.all};
 Object.keys(K).forEach(k=>{const e=$('[data-k="'+k+'"]');if(!e)return;const was=e.dataset.count;e.dataset.count=String(K[k]);if(was!==String(K[k])&&/\d/.test(e.textContent)&&e.textContent.replace(/\D/g,'')===was)e.textContent=K[k].toLocaleString('fr-FR')});
 return c}
/* index A→Z reconstruit depuis les données : toutes les stations, chacune jouable, comptes justes */
function buildIndex(){
 const box=$('#index'),ixs=$$('#index .ix');if(!box||ixs.length<3||box.dataset.btBuilt==='1')return;box.dataset.btBuilt='1';
 const groups=[ST.filter(s=>isLive(s)&&!isTheme(s)),ST.filter(isTheme),ST.filter(s=>!isLive(s))];
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 groups.forEach((G,gi)=>{const ix=ixs[gi];if(!ix)return;
  G=G.slice().sort((a,b)=>a.n.localeCompare(b.n,'fr'));let L='',h='';
  G.forEach(s=>{const l=(s.n.normalize('NFD').replace(/[\u0300-\u036f]/g,'')[0]||'#').toUpperCase();if(l!==L){L=l;h+='<div class="ix-l">'+esc(l)+'</div>'}
   const f=s.f||[];const em=!isLive(s)?(f.includes('warsh')?'<em>Warsh</em>':f.includes('qalun')?'<em>Qalun</em>':''):'';
   h+='<div class="ix-i" data-sid="'+esc(s.id)+'"><span class="ix-p">▸</span><span><b>'+esc(s.n)+'</b>'+em+'</span><span class="ix-ar" lang="ar">'+esc(s.a||'')+'</span></div>'});
  ix.innerHTML=h;
  /* liste repliée (comme avant) : 40 premières entrées, le reste masqué jusqu'au clic sur « Afficher toutes… » */
  let k=0,lastL=null,any=false;[...ix.children].forEach(c=>{if(c.classList.contains('ix-l')){if(lastL&&!any)lastL.classList.add('xh');lastL=c;any=false;return}if(k++>=40)c.classList.add('xh');else any=true});if(lastL&&!any)lastL.classList.add('xh');
  const head=ix.previousElementSibling&&ix.previousElementSibling.matches('.ix-head')?ix.previousElementSibling:null;
  const sub=head&&$('.faint',head);if(sub)sub.textContent=sub.textContent.replace(/^\d+/,String(G.length));
  let m=ix.nextElementSibling;if(m&&m.classList.contains('ix-more'))m.textContent=m.textContent.replace(/\s*\(\d+\)/,'').replace(/\s*↓\s*$/,'')+' ('+G.length+') ↓'});
}
/* rotation à chaque visite : cartes mises en avant, listes rapides du lecteur */
let rotated=false;
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rotate(){
 const lv=shuffle(ST.filter(s=>isLive(s)&&!isTheme(s))),th=shuffle(ST.filter(isTheme)),pl=shuffle(ST.filter(s=>!isLive(s)));
 if(FEAT.length){const n=FEAT.length;FEAT=[...lv.slice(0,Math.ceil(n*.45)),...th.slice(0,2),...pl].slice(0,n).map(s=>s.id)}
 const qL=$$('#player .qi[data-kind="live"]'),qP=$$('#player .qi[data-kind="pl"]');
 const fill=(q,s,extra)=>{if(!q||!s)return;q.dataset.id=s.id;const b=$('b',q);if(b)b.textContent=s.n;const sm=$('small',q);if(sm)sm.textContent='n° '+s.id+(extra||'');const av=$('.qav',q);if(av)av.textContent=(s.a||s.n).split(' ')[0];q.classList.toggle('on',!!(cur&&cur.id===s.id))};
 qL.forEach((q,i)=>fill(q,lv[i]));qP.forEach((q,i)=>fill(q,pl[i]));
}
function wireLib(){
 const grid=$('#stations'),q=$('#q'),sortB=$('#sort');
 if(!grid||grid.dataset.btWired==='1')return;
 grid.dataset.btWired='1';libWired=true;
 if(q)q.addEventListener('input',()=>{shown=60;render()});
 $$('#chips .chip').forEach(c=>c.onclick=()=>{$$('#chips .chip').forEach(x=>x.classList.toggle('on',x===c));F=c.dataset.f;shown=60;render()});
 if(sortB)sortB.onclick=()=>{asc=!asc;const b=sortB.querySelector('b');if(b)b.textContent=asc?'A → Z':'Z → A';render()};
 grid.addEventListener('click',e=>{const c=e.target.closest('.st');if(!c)return;const s=BYID[c.dataset.id];if(!s)return;
  if(e.target.closest('.fav')){toggleFav(s.id);return}
  startStation(s,true);const P=document.getElementById('player');if(P){const r=P.getBoundingClientRect();scrollTo({top:scrollY+r.top-90,behavior:STATIC?'auto':'smooth'})}});
 grid.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.fav,.pl')){e.preventDefault();e.target.click()}});
 $$('.qi').forEach(x=>{x.tabIndex=0;x.setAttribute('role','button');x.addEventListener('click',()=>{const s=BYID[x.dataset.id];if(s)startStation(s,true)});x.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();x.click()}})});
 const byName={l:{},p:{}};ST.forEach(s=>{const k=norm(s.n.replace(/\s*[—–·]\s*/g,' · '));(byName[s.t][k]=byName[s.t][k]||s)});
 $$('#index .ix').forEach(ix=>{const head=ix.previousElementSibling&&ix.previousElementSibling.matches('.ix-head')?ix.previousElementSibling:null;const pre=head&&/enregistr/i.test(head.textContent);
  $$('.ix-i',ix).forEach(it=>{const b=$('b',it);if(!b)return;const bySid=it.dataset.sid&&BYID[it.dataset.sid];const k=norm(b.textContent.replace(/\s*[—–·]\s*/g,' · '));const s=bySid||byName[pre?'p':'l'][k]||byName[pre?'l':'p'][k]||ST.find(x=>norm(x.n).startsWith(k)&&(pre?!isLive(x):isLive(x)));
   const p=$('.ix-p',it);if(!p||!s)return;p.style.cursor='pointer';p.setAttribute('role','button');p.tabIndex=0;p.title='Écouter';p.addEventListener('click',()=>{startStation(s,true);const P=document.getElementById('player');if(P){const r=P.getBoundingClientRect();scrollTo({top:scrollY+r.top-90,behavior:STATIC?'auto':'smooth'})}});p.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();p.click()}})})});
 if(!window.__btFichesOpen)$$('.ix-more').forEach(a=>{a.setAttribute('role','button');a.tabIndex=0;a.style.cursor='pointer';const open=()=>{const ix=a.previousElementSibling;if(ix&&ix.classList.contains('ix')){ix.style.maxHeight='none';ix.style.webkitMaskImage='none';ix.style.maskImage='none'}a.style.display='none'};a.addEventListener('click',e=>{e.preventDefault();open()});a.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();open()}})});
}
function bindLibrary(){
 const grid=$('#stations');if(!grid||!ST.length)return;
 const c0=$$('#stations .st');
 if(c0.length){tplL=c0.find(c=>c.dataset.kind==='live')||null;tplP=c0.find(c=>c.dataset.kind!=='live')||null;FEAT=c0.map(c=>c.dataset.id)}
 if(!tplL||!tplP)return;
 counts();try{buildIndex()}catch(e){}if(!rotated){rotated=true;try{rotate()}catch(e){}}
 const cnt=$('#cnt');
 if(cnt&&cnt.parentElement&&!more){const foot=cnt.parentElement;more=document.createElement('button');more.type='button';more.className='btn btn-g btn-sm';more.addEventListener('click',()=>{if(more.dataset.fold==='1'){showAll=false;shown=60;if(F!=='all'){F='all';$$('#chips .chip').forEach(x=>x.classList.toggle('on',x.dataset.f==='all'))}render();const g=$('#stations');if(g)scrollTo({top:g.getBoundingClientRect().top+scrollY-120});return}if(F==='all'&&!($('#q')||{}).value&&!showAll){showAll=true;shown=60;render();return}shown+=60;render()});foot.insertBefore(more,foot.lastElementChild)}
 if(!$('#chips .chip[data-f="theme"]')){const ch=document.createElement('button');ch.className='chip';ch.dataset.f='theme';ch.innerHTML='Radios thématiques<span class="n">'+ST.filter(s=>(s.f||[]).includes('theme')).length+'</span>';const fav=$('#chips .chip[data-f="fav"]');if(fav){$('#chips').insertBefore(ch,fav)}}
 F='all';shown=60;showAll=false;libWired=false;
 wireLib();
 render();
}

async function loadData(){
 if(BASE&&CFG.BAYT_API_KEY){try{const r=await fetch(`${BASE}/api/radio/stations?limit=500`,{headers:{'X-API-Key':CFG.BAYT_API_KEY}});const j=await r.json();const L=(j.data||j).stations;if(L&&L.length>100){const st=await (await fetch('assets/data/stations.json')).json();const fl={};st.stations.forEach(x=>fl[x.id]=x.f);return L.filter(x=>x.id!=='227').map(x=>({id:x.id,n:x.name_arabic&&x.name===x.name_arabic?x.name:x.name,a:x.name_arabic,t:x.type==='live'?'l':'p',u:x.stream_url||undefined,s:x.server,f:fl[x.id]}))}}catch(e){}}
 const r=await fetch('assets/data/stations.json');return (await r.json()).stations}

let dataReady=null;
function ensureData(){
 if(dataReady)return dataReady;
 dataReady=(async()=>{
  const sp=fetch('assets/data/surahs.json').then(r=>r.json()).catch(()=>[]);
  ST=await loadData();SUR=await sp;
  ST.forEach(s=>BYID[s.id]=s);
 })();
 return dataReady;
}

async function bind(){
 try{await ensureData()}catch(e){setState('Données indisponibles');return}
 bindFull();
 bindCompact();
 if($('#stations'))bindLibrary();
}

/* accueil : ▶ de la barre .live lance / met en pause la radio sur place (sans ouvrir radio.html) */
document.addEventListener('click',ev=>{const a=ev.target.closest&&ev.target.closest('.live a.play');if(!a||onRadio()||!ST.length)return;ev.preventDefault();
 const s=marqStation();if(!s)return;if(cur&&cur.id===s.id)toggle();else startStation(s,true);setTimeout(()=>{try{syncMarq()}catch(x){}},60)});
/* radio.html : sourate en cours d'une station en direct (métadonnées ICY via le backend, cache 10 s) */
const NOW_API=(CFG.AUTH_API||'').replace(/\/$/,'');let nowT=0,nowKey='';
async function pollNow(){clearTimeout(nowT);if(!NOW_API||!cur||!isLive(cur)||!onRadio())return;const s=cur;
 try{const r=await fetch(NOW_API+'/radio/now?station='+encodeURIComponent(s.id));const j=await r.json();const e=elFull();
  const theme=(s.f||[]).includes('theme');
  if(cur===s&&e&&e.psub&&j&&theme){const k=s.id+'|t|'+(j.court||'');if(k!==nowKey){nowKey=k;e.psub.textContent=j.court?j.court+' · En direct':String(s.n).split(' · ').pop()+' · En direct'}}
  else if(cur===s&&e&&e.psub&&j&&j.sourate){const k=s.id+'|'+j.sourate.numero;if(k!==nowKey||!e.psub.querySelector('.bt-roll')){nowKey=k;const so=SUR[j.sourate.numero-1];
   e.psub.innerHTML='Sourate '+esc2(so&&so.tr||j.sourate.nom||'')+' '+roll(j.sourate.numero)+' · En direct'}}}catch(x){}
 nowT=setTimeout(pollNow,document.hidden?60000:15000)}
window.BaytRadio={
 _engine:true,_ready:false,audio,
 play:id=>{const s=BYID[id]||BYID[String(id)];if(s)startStation(s,true)},
 toggle,seek:seekTo,setSurah,bind,get:id=>BYID[id],
 current:()=>cur,tracks:()=>tracks,playing:()=>!!(cur&&!audio.paused)
};

/* chiffres du site (accueil, bots, abonnements…) : toujours calculés depuis les données des stations */
function fillStats(){
 const th=s=>(s.f||[]).includes('theme'),L=ST.filter(s=>s.t==='l');
 const K={all:ST.length,live:L.filter(s=>!th(s)).length,theme:ST.filter(th).length,liveall:L.length,pre:ST.filter(s=>s.t!=='l').length,mp:ST.filter(s=>(s.f||[]).includes('mp')).length,full:ST.filter(s=>(s.f||[]).includes('114')).length};
 window.BT_STATS=K;$$('[data-stat]').forEach(e=>{const v=K[e.dataset.stat];if(v!=null)e.textContent=v.toLocaleString('fr-FR')});
}
ensureData().then(async()=>{
 try{fillStats()}catch(e){}
 try{syncMarq()}catch(e){}
 window.BaytRadio._ready=true;
 await bind();
 let restored=false;
 try{
  const st=readState();const s=st&&BYID[st.id];
  const want0=onRadio()&&new URLSearchParams(location.search).get('station');
  if(s&&!(want0&&BYID[want0]&&want0!==s.id)){vol=typeof st.vol==='number'?st.vol:vol;audio.volume=vol;
   const age=Math.max(0,Date.now()-(st.at||0));
   /* reprise : même sourate, même position (+ le temps écoulé pendant le changement de page si la lecture continuait) */
   const t=isLive(s)?0:Math.max(0,(+st.t||0)+(st.play&&age<10*60e3?age/1000:0));
   let dismissed=false;try{dismissed=localStorage.getItem('bt-radio-dismissed')==='1'}catch(e){}
   const play=!dismissed&&st.play&&age<6*3600e3;
   if(play||onRadio()){await startStation(s,play||onRadio(),{trk:st.trk,surah:st.surah,t});restored=true}}
 }catch(e){}
 if(!restored&&onRadio()){
  const want=new URLSearchParams(location.search).get('station')||(location.hash.match(/^#station-(\d+)$/)||[])[1];
  const pool=ST.filter(s=>isLive(s)&&!isTheme(s));const first=BYID[want]||pool[Math.floor(Math.random()*pool.length)]||BYID['455']||ST[0];
  if(first)await startStation(first,true);
  if(want&&BYID[want]){const P=document.getElementById('player');if(P&&!STATIC){const r=P.getBoundingClientRect();scrollTo({top:scrollY+r.top-90})}}
 }
}).catch(()=>{setState('Données indisponibles')});
})();
