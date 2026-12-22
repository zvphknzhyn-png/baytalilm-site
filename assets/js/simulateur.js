/* BAYT AL-ILM — simulateur de commandes (Discord / Telegram).
   Rendu fidèle : embeds Discord (barre de couleur, titre, champs, pied, boutons), bulles Telegram (HTML : b, i, pre, blockquote, clavier).
   Conversation réaliste : saisie lettre par lettre, autocomplétion « / », indicateur « est en train d'écrire… », horodatage, ✓✓ Telegram.
   Données : assets/data-commandes-bots.json (copie de commandes-bots.json, à tenir à jour par le bot développeur).
   Mode gratuit / premium : window.BAYT_PREMIUM_PUBLIC (assets/js/config.js). false = commandes premium_only masquées, textes sans 💎.
   Point d'accroche : #sim[data-sim="discord|telegram"], window.btSimInit(). Aucune requête vers les bots : exemples statiques. */
(function(){
window.btSimInit=function(){
const root=document.getElementById('sim');if(!root||root.dataset.ready)return;
const kind=root.dataset.sim==='telegram'?'telegram':'discord';
root.dataset.ready='1';
const PP=window.BAYT_PREMIUM_PUBLIC===true;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches||/[?&]static=1/.test(location.search);
const AR=/[\u0600-\u06FF]/;
/* ---------- rendu Discord (markdown) ---------- */
function mdInline(s){
 s=esc(s);
 s=s.replace(/`([^`\n]+)`/g,'<code>$1</code>');
 s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/__([^_]+)__/g,'<u>$1</u>');
 s=s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,'$1<i>$2</i>');
 return s.replace(/([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u200c\s«»ﷻﷺ()]*)/g,'<span class="arx" lang="ar" dir="rtl">$1</span>')}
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
 s=s.replace(/([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u200c\s«»ﷻﷺ]*)/g,'<span class="arx" lang="ar" dir="rtl">$1</span>');
 return s.replace(/\n/g,'<br>').replace(/<br>(<\/?(blockquote|pre)>)/g,'$1').replace(/(<\/(blockquote|pre)>)<br>/g,'$1')}
const HM=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const T=()=>kind==='discord'?'Aujourd’hui à '+HM():HM();
const LOGO='<span class="av"><img src="assets/img/logo-128.png?v=20261222g" alt=""></span>';
const LOCK='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const SEND='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>';
fetch('assets/data-commandes-bots.json?v=20261222g').then(r=>r.json()).then(D=>{
 const list=(D[kind]||[]).filter(c=>PP||!c.premium_only);
 const ALIAS={};Object.entries(D.alias_telegram||{}).forEach(([k,v])=>k.split(/\s+/).forEach(a=>ALIAS[a.toLowerCase()]=v));
 const ex=c=>(PP&&c.exemple_premium)||c.exemple;
 const prem=c=>PP&&/💎/.test(c.acces_premium||c.acces||'');
 const key=c=>c.cmd.split(' ').filter(t=>t.indexOf(':')<0&&t!=='Paris').join(' ');
 const short=c=>(c.desc||'').replace(/^[^\p{L}\p{N}/]+/u,'');
 const isD=kind==='discord';
 root.innerHTML='<div class="sim-cmds" role="toolbar" aria-label="Commandes à essayer"></div>'+
  '<div class="sim-win '+kind+'"><div class="sim-bar"></div><div class="sim-body" aria-live="polite"></div>'+
  '<div class="sim-ac" role="listbox" hidden></div>'+
  '<form class="sim-in" autocomplete="off"><input type="text" maxlength="80" spellcheck="false" aria-label="Écrire une commande" placeholder="'+(isD?'Envoyer un message dans #commandes':'Message')+'"><button type="submit" aria-label="Envoyer">'+SEND+'</button></form>'+
  (isD?'<div class="sim-typ" aria-hidden="true"></div>':'')+'</div>';
 const cmds=root.querySelector('.sim-cmds'),bar=root.querySelector('.sim-bar'),body=root.querySelector('.sim-body'),form=root.querySelector('.sim-in'),inp=form.querySelector('input'),ac=root.querySelector('.sim-ac'),typ=root.querySelector('.sim-typ');
 bar.innerHTML=isD?'<span class="hash">#</span><b>commandes</b><span class="sep"></span><span class="topic">Essayez les commandes de BAYT AL-ILM</span>'
  :LOGO+'<div><b>BAYT AL-ILM <span class="ar" lang="ar" dir="rtl">بيت العلم</span></b><small class="st">bot</small></div>';
 body.innerHTML=isD?'<div class="sim-wel"><div class="wh">#</div><b>Bienvenue dans #commandes !</b><span>Tapez <code>/</code> ou choisissez une commande ci-dessus.</span></div>':'<div class="sim-day"><span>Aujourd’hui</span></div>';
 cmds.innerHTML=list.map((c,i)=>'<button type="button" class="sc'+(prem(c)?' pm':'')+'" data-i="'+i+'" title="'+esc(short(c))+'"><code>'+esc(key(c))+'</code>'+(prem(c)?'<span class="pb">'+LOCK+'</span>':'')+'</button>').join('');
 let tms=[],busy=false,acSel=-1,acItems=[];
 const later=(fn,ms)=>{const t=setTimeout(()=>{tms=tms.filter(x=>x!==t);if(root.isConnected)fn()},reduce?0:ms);tms.push(t);return t};
 function clearT(){tms.forEach(clearTimeout);tms=[]}
 function scroll(){body.scrollTo({top:body.scrollHeight,behavior:reduce?'auto':'smooth'})}
 function add(html){const w=document.createElement('div');w.innerHTML=html;const n=w.firstElementChild;body.appendChild(n);
  const msgs=body.querySelectorAll('.msg');for(let k=0;k<msgs.length-8;k++)msgs[k].remove();
  /* réponse longue : on montre son début (comme quand on remonte lire), sinon on colle en bas */
  if(n.classList.contains('bot')&&!n.classList.contains('typing')&&n.offsetHeight>body.clientHeight*.8){const anc=isD||!n.previousElementSibling?n:n.previousElementSibling;body.scrollTo({top:Math.max(0,anc.offsetTop-10),behavior:reduce?'auto':'smooth'})}else scroll();return n}
 function find(text){
  let t=text.trim().replace(/\s+/g,' ');const low=t.toLowerCase();
  let first=low.split(' ')[0];if(!isD&&ALIAS[first]){t=ALIAS[first]+t.slice(first.length);}
  const l2=t.toLowerCase();let best=null,bl=-1;
  list.forEach(c=>{const k=key(c).toLowerCase();if((l2===k||l2.startsWith(k+' '))&&k.length>bl){best=c;bl=k.length}});
  return best}
 function buttons(c){const b=c.boutons||[];if(!b.length)return'';
  return isD?'<div class="dbt">'+b.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>':'<div class="kb">'+b.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'}
 function botDiscord(c,used){
  const e=c?ex(c):null;let h='<div class="msg bot in"><div class="ireply"><span class="av u mini">V</span><b>Vous</b> a utilisé <code>'+esc(used)+'</code></div><div class="mrow">'+LOGO+'<div class="mc"><div class="mh"><b class="bn">BAYT AL-ILM <span class="ar" lang="ar" dir="rtl">بيت العلم</span></b><span class="app">✓ APP</span><time>'+T()+'</time></div>';
  if(!c)h+='<div class="eph"><div class="txt">❓ Commande inconnue. Tapez <code>/</code> pour voir la liste des commandes.</div><div class="sub">👁 Seul·e vous pouvez voir ceci</div></div>';
  else if(!e)h+='<div class="eph"><div class="txt">✅ C’est fait : cette commande agit dans le salon vocal du serveur.</div><div class="sub">👁 Seul·e vous pouvez voir ceci</div></div>';
  else if(e.type==='message')h+='<div class="txt">'+md(e.markdown)+'</div>';
  else{const col=e.color||'#C9A45C';
   h+='<div class="emb" style="--ec:'+esc(col)+'"><div class="et">'+mdInline(e.title||'')+'</div>'+(e.description?'<div class="ed">'+md(e.description)+'</div>':'')+
    (e.fields&&e.fields.length?'<div class="ef">'+e.fields.map(f=>'<div class="fl">'+(f.name&&f.name.trim()?'<b>'+mdInline(f.name)+'</b>':'')+'<div>'+md(f.value)+'</div></div>').join('')+'</div>':'')+
    (e.footer?'<div class="eft">'+esc(e.footer)+'</div>':'')+'</div>'}
  if(c)h+=buttons(c);
  if(e&&e.note)h+='<div class="note">'+esc(e.note)+'</div>';
  return h+'</div></div></div>'}
 function botTelegram(c,typed){
  const e=c?ex(c):null;let inner;
  if(!c)inner='<div class="tx">'+tg('Je n’ai pas compris 🙂\nTape /commandes pour voir tout ce que je sais faire.')+'</div>';
  else if(!e)inner='<div class="note">Pas de réponse affichée pour cette commande.</div>';
  else inner='<div class="tx">'+tg(e.html)+'</div>';
  let h='<div class="msg bot in">'+LOGO+'<div class="bcol"><div class="bub b">'+inner+'<time>'+HM()+'</time></div>'+(c?buttons(c):'')+'</div></div>';
  return h}
 function typing(on){
  if(isD){typ.innerHTML=on?'<span class="dots"><i></i><i></i><i></i></span><b>BAYT AL-ILM</b> est en train d’écrire…':'';return}
  const st=bar.querySelector('.st');if(st){st.textContent=on?'écrit…':'bot';st.classList.toggle('on',on)}
  const old=body.querySelector('.msg.typing');if(old)old.remove();
  if(on)add('<div class="msg bot typing">'+LOGO+'<div class="bub b"><span class="dots"><i></i><i></i><i></i></span></div></div>')}
 function send(text){
  text=String(text||'').trim();if(!text)return;clearT();typing(false);hideAc();inp.value='';busy=true;
  const isCmd=text[0]==='/';const c=isCmd?find(text):null;
  if(isD){
   if(!isCmd){add('<div class="msg usr in"><span class="av u">V</span><div class="mc"><div class="mh"><b>Vous</b><time>'+T()+'</time></div><div class="txt">'+esc(text)+'</div></div></div>');
    later(()=>{add('<div class="msg sys in"><div class="eph"><div class="txt">💡 Le bot répond aux commandes : tapez <code>/</code> pour les voir.</div><div class="sub">👁 Seul·e vous pouvez voir ceci</div></div></div>');busy=false},500);return}
  }else{
   const u=add('<div class="msg usr in"><div class="bub u">'+(isCmd?'<span class="cmdl">'+esc(text)+'</span>':esc(text))+'<time>'+HM()+' <span class="ck">✓</span></time></div></div>');
   later(()=>{const k=u.querySelector('.ck');if(k){k.textContent='✓✓';k.classList.add('rd')}},350);
  }
  const e=c&&ex(c);const len=e?String(e.markdown||e.html||e.description||'').length+(e.fields?e.fields.length*120:0):60;
  later(()=>typing(true),isD?250:500);
  later(()=>{typing(false);const n=add(isD?botDiscord(c,c?key(c):text.split(' ')[0]):botTelegram(c,text));
   if(c&&!isD&&/^\/salat\s+(?!paris\b)\S/i.test(text)){n.querySelector('.bcol').insertAdjacentHTML('beforeend','<div class="note">Exemple affiché pour Paris.</div>')}
   busy=false},(isD?250:500)+Math.min(1500,650+len*1.1));
 }
 function typeAndSend(text){clearT();typing(false);hideAc();inp.value='';busy=true;
  if(reduce){send(text);return}
  let k=0;(function step(){inp.value=text.slice(0,++k);if(k<text.length)later(step,28+Math.random()*40);else later(()=>send(text),260)})()}
 function hideAc(){ac.hidden=true;ac.innerHTML='';acSel=-1;acItems=[]}
 function showAc(){const v=inp.value.toLowerCase();if(v[0]!=='/'||v.indexOf(' ')>-1&&!list.some(c=>key(c).toLowerCase().startsWith(v))){hideAc();return}
  acItems=list.filter(c=>key(c).toLowerCase().startsWith(v)||(!isD&&Object.keys(ALIAS).some(a=>a.startsWith(v)&&ALIAS[a]===key(c))));
  if(!acItems.length){ac.hidden=false;ac.innerHTML='<div class="ah">'+(isD?'Aucune commande correspondante':'Aucune commande')+'</div>';return}
  acSel=Math.min(Math.max(acSel,0),acItems.length-1);
  ac.innerHTML=(isD?'<div class="ah">Commandes de BAYT AL-ILM</div>':'')+acItems.slice(0,7).map((c,j)=>'<div class="ai'+(j===acSel?' on':'')+'" role="option" data-j="'+j+'">'+(isD?'':LOGO)+'<code>'+esc(key(c))+'</code><span>'+esc(short(c))+'</span></div>').join('');ac.hidden=false}
 cmds.addEventListener('click',e=>{const b=e.target.closest('.sc');if(!b)return;cmds.querySelectorAll('.sc').forEach(x=>x.classList.toggle('on',x===b));typeAndSend(key(list[+b.dataset.i]))});
 inp.addEventListener('input',()=>{if(busy){clearT();busy=false;typing(false)}showAc()});
 inp.addEventListener('focus',showAc);
 inp.addEventListener('keydown',e=>{if(ac.hidden||!acItems.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();acSel=(acSel+(e.key==='ArrowDown'?1:-1)+Math.min(7,acItems.length))%Math.min(7,acItems.length);showAc()}
  else if(e.key==='Tab'){e.preventDefault();inp.value=key(acItems[acSel])+' ';showAc()}
  else if(e.key==='Escape')hideAc()});
 ac.addEventListener('mousedown',e=>{const it=e.target.closest('.ai');if(!it)return;e.preventDefault();send(key(acItems[+it.dataset.j]))});
 inp.addEventListener('blur',()=>setTimeout(hideAc,120));
 form.addEventListener('submit',e=>{e.preventDefault();const v=inp.value.trim();
  if(!ac.hidden&&acItems.length&&v.indexOf(' ')<0&&v!==key(acItems[acSel]).toLowerCase())send(key(acItems[acSel]));else send(v)});
 /* première démo quand le simulateur devient visible */
 const first=()=>{const b=cmds.querySelector('.sc');if(b){b.classList.add('on');typeAndSend(key(list[0]))}};
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();first()}},{threshold:.35});io.observe(root)}else first();
}).catch(()=>{root.innerHTML='<p class="muted">Le simulateur est momentanément indisponible.</p>'});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btSimInit);
else window.btSimInit();
})();
