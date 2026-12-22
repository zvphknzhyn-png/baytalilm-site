/* BAYT AL-ILM — navigation interne : le lecteur audio n'est jamais détruit.
   Remplace le contenu entre la nav et le pied de page, met à jour le titre, réexécute les scripts de page. */
(function(){
const $= (s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const PERM=/\/(?:site|config|radio|persist|fonct)\.js(?:\?|$)/;
const PAGE_INIT={
 'radio-ui.js':'btRadioUiInit',
 'fiches.js':'btFichesInit',
 'api.js':'btApiInit',
 'hero-scene.js':'btHeroInit',
 'galerie.js':'btGalerieInit',
 'paiement-ui.js':'btPaiementInit',
 'simulateur.js':'btSimInit',
 'auth-ui.js':'btAuthInit'
};
/* Menu mobile (bouton ☰) — délégation unique sur le document, posée avant tout le reste :
   fonctionne même si un autre script plante, pas de double écouteur, fermeture sur lien/Échap/retour arrière. */
if(!window.__btBurger){window.__btBurger=1;
 const setMenu=open=>{document.body.classList.toggle('menu-open',open);document.querySelectorAll('.burger').forEach(b=>b.setAttribute('aria-expanded',String(open)))};
 document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  if(t.closest('.burger')){e.preventDefault();setMenu(!document.body.classList.contains('menu-open'));return}
  if(t.closest('.mmenu a[href]'))setMenu(false);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body&&document.body.classList.contains('menu-open'))setMenu(false)});
 addEventListener('pageshow',()=>{if(document.body)setMenu(false)});
}
const SKIN_ID='bt-persist-skin';
/* Navigation sans rechargement désactivée (30/11/2026) : elle cassait les pages (CSS de page partiel,
   tableau de bord vide, scripts non réinitialisés, compteurs radio faux). Chaque lien fait un chargement
   normal ; la radio reprend toute seule sur la page suivante (état en sessionStorage, radio.js).
   Pour réactiver : window.BT_SPA=true avant ce script. */
const SPA=window.BT_SPA===true;
const SKIN=`#bt-dock{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:39;width:min(560px,calc(100% - 24px));display:none}
#bt-dock.on{display:block}
#bt-dock .player.big{margin:0;max-width:none;text-align:left}
.player{position:relative;z-index:3;border-radius:20px;padding:20px 22px;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px);border:1px solid var(--line2);box-shadow:var(--shadow)}
.player .row{display:flex;align-items:center;gap:16px}
.pp{width:46px;height:46px;border-radius:50%;background:var(--gold);display:grid;place-items:center;flex:none}
.player.big{margin:34px 0 0;padding:24px 26px;border-radius:22px;max-width:560px}
.player.big .pp{width:56px;height:56px}
.player.big b{font-size:19px!important}
.player.big canvas{height:64px!important}
#bt-dock .bt-dock-close{appearance:none;flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--line2);background:var(--chip);color:var(--text);font-size:20px;line-height:1;display:grid;place-items:center;cursor:pointer;transition:border-color .2s,background .2s}
#bt-dock .bt-dock-close:hover{border-color:var(--gold);background:rgba(201,164,92,.16)}
body.bt-dock-open{padding-bottom:96px}
@media (max-width:760px){body.bt-dock-open{padding-bottom:112px}#bt-dock .player.big{padding:14px 16px}#bt-dock .player.big .pp{width:46px;height:46px}}`;

function pageStyle(doc){return (doc||document).querySelector('head style')}
function viewNodes(doc){
 const body=(doc||document).body,nodes=[];
 let started=false;
 for(const n of [...body.childNodes]){
  if(n.nodeType===1&&n.matches&&n.matches('nav')){started=true;continue}
  if(n.nodeType===1&&n.matches&&(n.matches('footer')||n.id==='bt-dock'||n.id==='bt-surah-dlg'||n.id==='fiche'||n.id==='bt-toast'))break;
  if(started)nodes.push(n);
 }
 return nodes;
}
function wrapView(){
 if($('#bt-view'))return $('#bt-view');
 const nav=$('nav'),footer=$('footer');
 if(!nav||!footer)return null;
 const view=document.createElement('div');view.id='bt-view';
 const nodes=viewNodes(document);
 nodes.forEach(n=>view.appendChild(n));
 nav.after(view);
 const st=pageStyle(document);if(st&&!st.id)st.id='bt-page-css';
 return view;
}
function ensureSkin(){
 if(document.getElementById(SKIN_ID))return;
 const s=document.createElement('style');s.id=SKIN_ID;s.textContent=SKIN;document.head.appendChild(s);
}
function ensureDock(){
 let d=document.getElementById('bt-dock');
 if(d)return d;
 d=document.createElement('div');d.id='bt-dock';d.setAttribute('hidden','');
 d.innerHTML='<div class="player big"><div class="row"><div class="pp" role="button" tabindex="0" title="Lecture / pause"><svg class="i-pause" width="24" height="24" viewBox="0 0 24 24" fill="#0B1E36"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg><svg class="i-play" width="16" height="16" viewBox="0 0 24 24" fill="#0B1E36"><path d="M8 4.5v15l12-7.5z"/></svg></div><div style="flex:1"><div style="font-size:12.5px" class="faint bt-dock-meta"></div><b style="font-size:15px" class="bt-dock-name"></b></div><span class="bdg bdg-live bt-dock-bdg"><i></i>En direct</span><button type="button" class="bt-dock-close" aria-label="Fermer le lecteur radio" title="Fermer la radio">×</button></div></div>';
 const x=d.querySelector('.bt-dock-close');
 if(x)x.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();try{localStorage.setItem('bt-radio-dismissed','1')}catch(err){}if(window.BaytRadio&&window.BaytRadio.close)window.BaytRadio.close();else if(window.BaytRadio&&window.BaytRadio.pause)window.BaytRadio.pause();d.classList.remove('on');d.setAttribute('hidden','');document.body.classList.remove('bt-dock-open')});
 document.body.appendChild(d);
 return d;
}
function pageName(href){
 try{const u=new URL(href,location.href);const p=(u.pathname.split('/').pop()||'index.html');return p||'index.html'}catch(e){return 'index.html'}
}
function isHome(name){return /^(index|accueil)\.html$/i.test(name)||name===''||name==='/'}
function syncDock(){
 const d=ensureDock();
 const name=pageName(location.href);
 const hasFull=!!document.getElementById('player');
 const hasHome=!!document.querySelector('#bt-view .player.big, body > .player.big, .rsec .player.big');
 let dismissed=false;try{dismissed=localStorage.getItem('bt-radio-dismissed')==='1'}catch(e){}
 const active=window.BaytRadio&&(window.BaytRadio.current&&window.BaytRadio.current());
 const show=!dismissed&&!!active&&!hasFull&&!(isHome(name)&&hasHome);
 d.classList.toggle('on',show);
 if(show)d.removeAttribute('hidden');else d.setAttribute('hidden','');
 if(document.body)document.body.classList.toggle('bt-dock-open',show);
 if(show&&window.BaytRadio&&window.BaytRadio.bind){/* compact déjà lié */}
}
function syncNav(doc){
 const cur=pageName(location.href);
 $$('nav a, .mmenu a').forEach(a=>{
  const href=a.getAttribute('href')||'';
  if(!href||href.startsWith('#')||href.startsWith('http'))return;
  const target=pageName(href);
  const on=target===cur||(isHome(cur)&&isHome(target));
  a.classList.toggle('on',on);
  const li=a.closest('li');if(li)li.classList.toggle('on',on);
 });
 /* reprendre les états .on du document chargé si la structure diffère */
}
function sameOrigin(u){
 try{const x=new URL(u,location.href);return x.origin===location.origin}catch(e){return false}
}
function isInternal(a){
 if(!a||!a.href||a.target==='_blank'||a.hasAttribute('download')||a.hasAttribute('data-no-persist'))return false;
 if(a.getAttribute('rel')&&/\bexternal\b/.test(a.rel))return false;
 const u=new URL(a.href,location.href);
 if(u.origin!==location.origin)return false;
 if(/^(mailto|tel|javascript):/i.test(a.getAttribute('href')||''))return false;
 const path=u.pathname;
 if(/\.(pdf|zip|png|jpe?g|gif|svg|mp3|json)$/i.test(path))return false;
 /* pages du site (html ou /) */
 if(path.endsWith('/')||path.endsWith('.html')||!path.split('/').pop().includes('.'))return true;
 return false;
}
function runInline(code){
 try{(0,eval)(code)}catch(e){console.warn('bt persist script',e)}
}
function runPageScripts(doc){
 const seen=new Set();
 [...doc.querySelectorAll('script')].forEach(s=>{
  const src=s.getAttribute('src')||'';
  if(src){
   const file=(src.split('?')[0].split('/').pop());
   if(PERM.test(src)||/site\.js$/.test(src))return;
   const hook=PAGE_INIT[file];
   if(hook&&typeof window[hook]==='function'){window[hook]();return}
   if(hook){
    /* script jamais chargé (page d'arrivée différente) : on l'injecte ; il s'initialise seul au chargement */
    if(!document.querySelector('script[data-bt-lazy="'+file+'"]')){     const ns=document.createElement('script');ns.src=src;ns.async=false;ns.dataset.btLazy=file;document.body.appendChild(ns);return}
    /* script déjà chargé, init pas encore exposé : on retente après un tick */
    setTimeout(()=>{if(typeof window[hook]==='function')window[hook]()},0);return}
   return;
  }
  const code=s.textContent;if(!code||!code.trim())return;
  const k=code.slice(0,200)+code.length;
  if(seen.has(k))return;seen.add(k);
  runInline(code);
 });
}
let navLock=false;
async function go(url,push){
 const u=new URL(url,location.href);
 /* ancre sur la même page : défilement seulement */
 if(u.pathname===location.pathname&&u.search===location.search&&u.hash&&push!==false){
  const el=document.getElementById(decodeURIComponent(u.hash.slice(1)));
  if(push!==false&&u.href!==location.href)history.pushState({bt:1},'',u.href);
  if(el)el.scrollIntoView();
  return;
 }
 if(navLock)return;navLock=true;
 try{
  const res=await fetch(u.pathname+u.search,{headers:{Accept:'text/html'},credentials:'same-origin'});
  if(!res.ok)throw new Error('HTTP '+res.status);
  const html=await res.text();
  const doc=new DOMParser().parseFromString(html,'text/html');
  const view=wrapView();if(!view)throw new Error('no view');
  document.title=doc.title||document.title;
  const fresh=pageStyle(doc);
  let cur=document.getElementById('bt-page-css')||pageStyle(document);
  if(fresh){
   if(cur&&cur.id!==SKIN_ID){cur.id='bt-page-css';cur.textContent=fresh.textContent}
   else{const st=document.createElement('style');st.id='bt-page-css';st.textContent=fresh.textContent;document.head.appendChild(st)}
  }
  /* remplacer le contenu ; garder le dock hors de la vue */
  const next=document.createElement('div');
  const mid=viewNodes(doc);
  mid.forEach(n=>next.appendChild(document.importNode(n,true)));
  view.replaceChildren(...[...next.childNodes]);
  if(push!==false)history.pushState({bt:1},'',u.pathname+u.search+u.hash);
  syncNav(doc);
  const foot=$('footer'),newFoot=doc.querySelector('footer');
  if(foot&&newFoot)foot.replaceWith(document.importNode(newFoot,true));
  if(window.btFonctInit)window.btFonctInit();
  if(window.BaytRadio&&window.BaytRadio.bind)await window.BaytRadio.bind();
  runPageScripts(doc);
  if(window.btSiteEnhance)window.btSiteEnhance(view);
  syncDock();
  if(u.hash){const el=document.getElementById(decodeURIComponent(u.hash.slice(1)));if(el)setTimeout(()=>el.scrollIntoView(),40)}
  else scrollTo(0,0);
 }catch(e){
  console.warn('bt persist nav',e);
  location.href=u.href;
 }finally{navLock=false}
}

if(SPA)document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const a=e.target.closest&&e.target.closest('a');
 if(!isInternal(a))return;
 const u=new URL(a.href,location.href);
 if(u.pathname===location.pathname&&u.search===location.search&&!u.hash){e.preventDefault();scrollTo(0,0);return}
 e.preventDefault();
 go(u.href,true);
},true);

if(SPA)addEventListener('popstate',()=>{go(location.href,false)});

document.addEventListener('bt:playing',syncDock);
ensureSkin();
function boot(){wrapView();ensureDock();syncDock();if(window.BaytRadio&&window.BaytRadio.bind)window.BaytRadio.bind()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();

window.BaytPersist={go:SPA?go:(url)=>{location.href=new URL(url,location.href).href},syncDock};
})();
