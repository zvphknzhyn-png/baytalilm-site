/* BAYT AL-ILM — simulateur de commandes (Discord / Telegram).
   Rendu fidèle : embeds Discord (barre de couleur, titre, champs, pied), bulles Telegram (HTML : b, i, pre, blockquote).
   Données : assets/data-commandes-bots.json (copie de commandes-bots.json, à tenir à jour par le bot développeur).
   Point d'accroche : #sim[data-sim="discord|telegram"], window.btSimInit(). Aucune requête vers les bots : exemples statiques. */
(function(){
window.btSimInit=function(){
const root=document.getElementById('sim');if(!root||root.dataset.ready)return;
const kind=root.dataset.sim==='telegram'?'telegram':'discord';
root.dataset.ready='1';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches||/[?&]static=1/.test(location.search);
const AR=/[\u0600-\u06FF]/;
/* ---------- rendu Discord (markdown) ---------- */
function mdInline(s){
 s=esc(s);
 s=s.replace(/`([^`\n]+)`/g,'<code>$1</code>');
 s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/__([^_]+)__/g,'<u>$1</u>');
 s=s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,'$1<i>$2</i>');
 return s.replace(/([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u200c\s«»ﷻﷺ()]*)/g,'<span class="arx">$1</span>')}
function md(src){
 const out=[];const parts=String(src).split(/```/);
 parts.forEach((p,i)=>{
  if(i%2){out.push('<pre>'+esc(p.replace(/^\w*\n/,'').replace(/\n$/,''))+'</pre>');return}
  p.split('\n').forEach((ln,j,arr)=>{
   if(!ln.trim()){if(j&&j<arr.length-1)out.push('<div class="gap"></div>');return}
   if(/^-#\s/.test(ln))out.push('<div class="sub">'+mdInline(ln.slice(3))+'</div>');
   else if(/^>\s/.test(ln))out.push('<div class="q">'+mdInline(ln.slice(2))+'</div>');
   else out.push('<div class="ln'+(AR.test(ln)?' rtl':'')+'">'+mdInline(ln)+'</div>')})});
 return out.join('')}
/* ---------- rendu Telegram (HTML restreint) ---------- */
function tg(html){
 let s=String(html).replace(/&/g,'&amp;');
 s=s.replace(/&amp;(amp|lt|gt|quot|#\d+);/g,'&$1;');
 s=s.replace(/<(\/?)(b|i|pre|blockquote|code|u)>/g,'\u0001$1$2\u0002');
 s=s.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\u0001/g,'<').replace(/\u0002/g,'>');
 s=s.replace(/(^|[\s>])(\/[a-zA-Zéè_]+)/g,'$1<span class="cmdl">$2</span>');
 s=s.replace(/([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u200c\s«»ﷻﷺ]*)/g,'<span class="arx">$1</span>');
 return s.replace(/\n/g,'<br>').replace(/<br>(<\/?(blockquote|pre)>)/g,'$1').replace(/(<\/(blockquote|pre)>)<br>/g,'$1')}
const T=n=>new Date(Date.now()).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const LOGO='<span class="av"><img class="th-d" src="assets/img/logo-nuit-256.png" alt=""><img class="th-l" src="assets/img/logo-jour-256.png" alt=""></span>';
const LOCK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
fetch('assets/data-commandes-bots.json').then(r=>r.json()).then(D=>{
 const list=(D[kind]||[]).slice();
 const prem=c=>/💎/.test(c.acces||'');
 root.innerHTML='<div class="sim-cmds" role="tablist" aria-label="Commandes"></div><div class="sim-win '+kind+'"><div class="sim-bar"></div><div class="sim-body" aria-live="polite"></div><div class="sim-in"><span></span></div></div>';
 const cmds=root.querySelector('.sim-cmds'),bar=root.querySelector('.sim-bar'),body=root.querySelector('.sim-body'),inp=root.querySelector('.sim-in span');
 bar.innerHTML=kind==='discord'?'<span class="hash">#</span><b>commandes</b><span class="sep"></span><span class="topic">Essayez les commandes de BAYT AL-ILM</span>':LOGO+'<div><b>BAYT AL-ILM <span class="ar">بيت العلم</span></b><small>bot</small></div>';
 cmds.innerHTML=list.map((c,i)=>'<button type="button" role="tab" class="sc'+(prem(c)?' pm':'')+'" data-i="'+i+'"><code>'+esc(c.cmd)+'</code>'+(prem(c)?'<span class="pb">'+LOCK+'Premium</span>':'')+'<span class="sd">'+esc((c.desc||'').replace(/^[^\p{L}\p{N}/]+/u,''))+'</span></button>').join('');
 let cur=-1,tm=0;
 function bubbleDiscord(c){
  const e=c.exemple;let h='';
  h+='<div class="msg usr"><span class="av u">V</span><div class="mc"><div class="mh"><b>Vous</b><time>'+T()+'</time></div><div class="slash"><span>a utilisé</span> <code>'+esc(c.cmd.split(' ')[0])+'</code></div></div></div>';
  h+='<div class="msg bot">'+LOGO+'<div class="mc"><div class="mh"><b class="bn">BAYT AL-ILM <span class="ar">بيت العلم</span></b><span class="app">APP</span><time>'+T()+'</time></div>';
  if(!e)h+='<div class="note">Cette commande agit dans le salon vocal du serveur : le bot ne publie pas de message ici.</div>';
  else if(e.type==='message')h+='<div class="txt">'+md(e.markdown)+'</div>';
  else{const col=e.color||'#C9A45C';
   h+='<div class="emb" style="--ec:'+esc(col)+'"><div class="et">'+mdInline(e.title||'')+'</div>'+(e.description?'<div class="ed">'+md(e.description)+'</div>':'')+
    (e.fields&&e.fields.length?'<div class="ef">'+e.fields.map(f=>'<div class="fl"><b>'+mdInline(f.name)+'</b><div>'+md(f.value)+'</div></div>').join('')+'</div>':'')+
    (e.footer?'<div class="eft">'+esc(e.footer)+'</div>':'')+'</div>'}
  if(e&&e.note)h+='<div class="note">'+esc(e.note)+'</div>';
  return h+'</div></div>'}
 function bubbleTelegram(c){
  const e=c.exemple;
  let h='<div class="msg usr"><div class="bub u"><span class="cmdl">'+esc(c.cmd)+'</span><time>'+T()+' ✓✓</time></div></div>';
  h+='<div class="msg bot">'+LOGO+'<div class="bub b">'+(e?'<div class="tx">'+tg(e.html)+'</div>':'<div class="note">Pas de réponse affichée pour cette commande.</div>')+'<time>'+T()+'</time></div></div>';
  return h}
 function show(i){
  clearTimeout(tm);cur=i;const c=list[i];
  cmds.querySelectorAll('.sc').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i)});
  inp.textContent=c.cmd;inp.className='typed';
  const full=(kind==='discord'?bubbleDiscord:bubbleTelegram)(c);
  const parts=full.split(/(?=<div class="msg bot">)/);
  body.innerHTML=parts[0];body.scrollTop=0;
  const typing='<div class="msg bot typing">'+LOGO+'<div class="'+(kind==='discord'?'mc':'bub b')+'"><span class="dots"><i></i><i></i><i></i></span></div></div>';
  if(reduce){body.innerHTML=full;return}
  tm=setTimeout(()=>{if(!root.isConnected)return;body.innerHTML=parts[0]+typing;
   tm=setTimeout(()=>{if(!root.isConnected)return;body.innerHTML=parts[0]+parts[1].replace('class="msg bot"','class="msg bot in"');body.scrollTop=0},900)},420)}
 cmds.addEventListener('click',e=>{const b=e.target.closest('.sc');if(b)show(+b.dataset.i)});
 show(0);
}).catch(()=>{root.innerHTML='<p class="muted">Le simulateur est momentanément indisponible.</p>'});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btSimInit);
else window.btSimInit();
})();
