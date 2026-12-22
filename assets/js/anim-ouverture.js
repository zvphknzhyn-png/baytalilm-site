/* =====================================================================
   § ANIM-OUVERTURE — ouverture (~0,8 s au total) et fermeture (~0,3 s)
   des éléments affichés après un clic, sur tout le site.
   Principe : on n'enveloppe que l'AFFICHAGE. Les méthodes natives qui
   masquent un élément (attribut hidden, classList, dialog.close,
   remove) sont enveloppées : si l'élément est un panneau suivi, la
   fermeture réelle est rejouée à l'identique après l'animation de sortie.
   La logique existante (auth, radio, paiement, API…) n'est pas modifiée.
   Styles : assets/css/anim-ouverture.css
   ===================================================================== */
(function(){
'use strict';
if(window.__btAnimOuverture)return;window.__btAnimOuverture=1;

/* type :
   cls   : classe d'état « ouvert » portée par l'élément
   body  : classe d'état « ouvert » portée par <body>
   hide  : ouvert quand l'attribut hidden / la propriété hidden est absent(e)
   dlg   : <dialog> (attribut open)
   gm    : menus déroulants masqués par visibility (opacity/visibility)
   parentCls : classe d'état portée par le parent
*/
var REG=[
 {sel:'.mmenu',type:'body',cls:'menu-open',panel:'.mmenu',kind:'menu',items:':scope > *'},
 {sel:'#prof',type:'cls',cls:'open',kind:'drop'},
 {sel:'.bdd',type:'cls',cls:'open',panel:'.bddl',kind:'drop',items:':scope > li'},
 {sel:'#cal-pop',type:'cls',cls:'on',kind:'drop',items:':scope > *'},
 {sel:'.botmenu',type:'cls',cls:'open',panel:'.bm',kind:'drop',items:':scope > a',touchOnly:true},
 {sel:'#bt-surah-dlg',type:'dlg',kind:'modal',dlg:true},
 {sel:'#msg-modal',type:'dlg',kind:'modal',dlg:true},
 {sel:'.gd-ov',type:'cls',cls:'on',panel:'.gd-sheet',kind:'modal',back:true},
 {sel:'#fiche',type:'hide',panel:'.fbox',kind:'modal',back:true},
 {sel:'#lb',type:'cls',cls:'on',panel:'figure',kind:'modal',back:true},
 {sel:'#pwa-guide',type:'added',panel:'.pg',kind:'modal',back:true},
 {sel:'#pay-success',type:'hide',panel:'.box',kind:'modal',back:true},
 {sel:'[data-del-box]',type:'hide',kind:'panel'},
 {sel:'#newkey',type:'hide',kind:'panel'},
 {sel:'.sim-ac',type:'hide',kind:'drop',items:':scope > *'},
 {sel:'#cityForm',type:'hide',kind:'drop'},
 {sel:'.apix-side',type:'cls',cls:'open',kind:'drawer'},
 {sel:'.apix-bd',type:'cls',cls:'on',kind:'back'},
 {sel:'.favmsg',type:'cls',cls:'on',kind:'toast'},
 {sel:'.wtoast',type:'cls',cls:'on',kind:'toast'}
];
var SEL=REG.map(function(r){return r.sel}).join(',');
var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
function reduced(){return !!(rm&&rm.matches)}
function outMs(){return reduced()?150:320}

function entryFor(el){if(!el||el.nodeType!==1||!el.matches)return null;for(var i=0;i<REG.length;i++){try{if(el.matches(REG[i].sel))return REG[i]}catch(e){}}return null}
function isOpen(el,E){
 switch(E.type){
  case 'cls':return el.classList.contains(E.cls);
  case 'body':return document.body&&document.body.classList.contains(E.cls);
  case 'hide':return !el.hasAttribute('hidden');
  case 'dlg':return el.hasAttribute('open');
  case 'added':return el.isConnected;
 }
 return false;
}
function panelOf(el,E){return E.panel?(el.querySelector(E.panel)||el):el}

/* ---------- origine : position du dernier clic / appui ---------- */
var lastPt=null,lastPtT=0,lastTrig=null;
function notePoint(e){
 if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
 var x=e.clientX,y=e.clientY;
 if(e.type==='keydown'||(x===0&&y===0&&e.detail===0)){var t=e.target;if(t&&t.getBoundingClientRect){var r=t.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}}
 lastPt={x:x,y:y};lastPtT=performance.now();lastTrig=e.target;
}
addEventListener('pointerdown',notePoint,true);
addEventListener('click',notePoint,true);
addEventListener('keydown',notePoint,true);

function setOrigin(panel,E){
 var r=panel.getBoundingClientRect();
 if(!r.width||!r.height){panel.style.removeProperty('--ox');panel.style.removeProperty('--oy');return}
 var p=lastPt&&performance.now()-lastPtT<1500?lastPt:null;
 if(p){
  var ox=p.x-r.left,oy=p.y-r.top;
  /* on borne : l'origine reste au plus à 40 px hors du panneau */
  ox=Math.max(-40,Math.min(r.width+40,ox));oy=Math.max(-40,Math.min(r.height+40,oy));
  panel.style.setProperty('--ox',Math.round(ox)+'px');panel.style.setProperty('--oy',Math.round(oy)+'px');
 }else{
  panel.style.removeProperty('--ox');panel.style.removeProperty('--oy');
  if(E.kind==='drop'){panel.style.setProperty('--ox','50%');panel.style.setProperty('--oy','0%')}
 }
}

/* ---------- contenu décalé ---------- */
function clearItems(panel){
 var L=panel.querySelectorAll('.ao-it');
 for(var i=0;i<L.length;i++){L[i].classList.remove('ao-it','ao-row','ao-last');L[i].style.removeProperty('--ao-i')}
}
function prepItems(el,E,panel){
 clearItems(panel);
 var kids;
 if(E.items){try{kids=[].slice.call(panel.querySelectorAll(E.items))}catch(e){kids=[]}}
 else kids=[].slice.call(panel.children);
 kids=kids.filter(function(k){return k.getClientRects().length>0&&!k.matches('style,script,link,br,.gd-grab,.fclose,.mm-x,.x')});
 for(var g=0;g<3&&kids.length===1&&kids[0].children.length>1&&!/^(UL|OL)$/.test(kids[0].tagName);g++){kids=[].slice.call(kids[0].children).filter(function(k){return k.getClientRects().length>0&&!k.matches('style,script,link,br')})}
 if(kids.length>14)kids=kids.slice(0,14);
 kids.forEach(function(k,i){k.classList.add('ao-it');k.style.setProperty('--ao-i',i)});
 if(kids.length){
  /* lignes de liste : décalage de 30 ms, léger rebond sur la dernière */
  var list=null;
  if(E.items)list=panel;
  else{var c=kids.filter(function(k){return /^(UL|OL)$/.test(k.tagName)||k.getAttribute('role')==='listbox'});if(c.length===1)list=c[0]}
  if(list){var rows=[].slice.call(list.children).filter(function(k){return k.getClientRects().length>0});
   if(rows.length>1){clearItems(panel);rows=rows.slice(0,16);rows.forEach(function(k,i){k.classList.add('ao-it','ao-row');k.style.setProperty('--ao-i',i)});rows[rows.length-1].classList.add('ao-last')}}
 }
}

/* ---------- ouverture ---------- */
function play(panel,cls,ms,done){
 panel.classList.remove('ao-in','ao-out','ao-pre');
 void panel.offsetWidth;
 panel.classList.add(cls);
 var fin=false,t;
 function end(e){if(e&&e.target!==panel)return;if(fin)return;fin=true;clearTimeout(t);panel.removeEventListener('animationend',end);done&&done()}
 panel.addEventListener('animationend',end);
 t=setTimeout(end,ms+120);
 return function cancel(){fin=true;clearTimeout(t);panel.removeEventListener('animationend',end)};
}
function kindClass(E){return E.kind==='drawer'?'ao-drawer':E.kind==='menu'?'ao-menu':E.kind==='toast'?'ao-toast':''}
function openAnim(el,E){
 if(E.touchOnly&&!(matchMedia('(hover:none)').matches))return;
 var st=el.__ao||(el.__ao={});
 if(st.closing){ /* réouverture pendant la fermeture : on annule la fermeture différée */
  st.closing=false;st.cancel&&st.cancel();st.pending=null;
  el.classList.remove('ao-closing','ao-out');
  var pn0=panelOf(el,E);pn0.classList.remove('ao-out');
 }
 var panel=panelOf(el,E);
 if(E.kind==='back'){el.classList.remove('ao-out');el.classList.add('ao-back');play(el,'ao-in',500);return}
 panel.classList.add('ao-p');var kc=kindClass(E);if(kc)panel.classList.add(kc);
 if(E.back){el.classList.add('ao-back');el.classList.remove('ao-out');play(el,'ao-in',500)}
 if(E.dlg)el.classList.add('ao-dlg');
 if(E.kind!=='toast'&&E.kind!=='menu'&&E.kind!=='drawer')setOrigin(panel,E);
 if(!reduced())prepItems(el,E,panel);
 st.cancel=play(panel,'ao-in',800,function(){panel.classList.remove('ao-in');clearItems(panel);if(E.back)el.classList.remove('ao-in')});
}
/* masque un panneau dès son insertion, avant la première peinture, pour éviter un éclair */
function prehide(el,E){
 if(E.kind==='back')return;
 var panel=panelOf(el,E);panel.classList.add('ao-p','ao-pre');
 setTimeout(function(){panel.classList.remove('ao-pre')},400);
}

/* ---------- fermeture différée ---------- */
function closeAnim(el,E,replay){
 var st=el.__ao||(el.__ao={});
 if(st.closing){st.pending=replay;return}
 st.closing=true;st.pending=replay;
 var panel=panelOf(el,E);
 st.cancel&&st.cancel();
 el.classList.add('ao-closing');
 if(E.kind==='back'){el.classList.remove('ao-in');}
 else{
  panel.classList.remove('ao-in','ao-pre');clearItems(panel);
  panel.classList.add('ao-p');var kc=kindClass(E);if(kc)panel.classList.add(kc);
  if(E.kind!=='toast'&&E.kind!=='menu'&&E.kind!=='drawer')setOrigin(panel,E);
  panel.classList.add('ao-out');
 }
 if(E.back){el.classList.remove('ao-in');el.classList.add('ao-out')}
 var ms=outMs();
 setTimeout(function(){
  if(!st.closing)return;
  st.closing=false;
  var f=st.pending;st.pending=null;
  panel.classList.remove('ao-out');el.classList.remove('ao-out');
  try{f&&f()}catch(e){console.error(e)}
  el.classList.remove('ao-closing');
  /* si la logique a rouvert l'élément entre-temps, on le laisse ouvert */
 },ms);
}

/* ---------- enveloppes des méthodes natives ---------- */
var P=Element.prototype,D=DOMTokenList.prototype;
var nSet=P.setAttribute,nRemove=P.removeAttribute,nToggle=P.toggleAttribute;
var nAdd=D.add,nRem=D.remove,nTog=D.toggle,nRep=D.replace;
var nRemoveChild=P.removeChild,nElRemove=P.remove;
var dlgClose=window.HTMLDialogElement&&HTMLDialogElement.prototype.close;

function deferHide(el,replay){
 var E=entryFor(el);
 if(!E||el.__aoBypass)return false;
 if(!el.isConnected)return false;
 if(el.__ao&&el.__ao.closing){el.__ao.pending=replay;return true}
 if(!isOpen(el,E))return false;
 closeAnim(el,E,replay);return true;
}
P.setAttribute=function(n,v){
 if((n==='hidden'||n==='open')&&this.nodeType===1){
  var E=entryFor(this);
  if(E&&!this.__aoBypass){
   if(n==='hidden'&&E.type==='hide'&&deferHide(this,replayAttr(this,'hidden',true)))return;
   if(n==='open'&&E.type==='dlg'&&v===undefined){}
  }
 }
 return nSet.call(this,n,v);
};
function replayAttr(el,name,add){return function(){el.__aoBypass=1;try{if(add)nSet.call(el,name,'');else nRemove.call(el,name)}finally{el.__aoBypass=0}}}
P.removeAttribute=function(n){
 if(n==='open'&&this.nodeType===1){var E=entryFor(this);if(E&&E.type==='dlg'&&deferHide(this,replayAttr(this,'open',false)))return}
 return nRemove.call(this,n);
};
P.toggleAttribute=function(n,force){
 if(n==='hidden'){var E=entryFor(this);if(E&&E.type==='hide'){var willHide=force===undefined?!this.hasAttribute('hidden'):!!force;if(willHide){if(deferHide(this,replayAttr(this,'hidden',true)))return false}else if(!this.hasAttribute('hidden'))return false;if(!willHide){return nToggle.call(this,n,force)}return !willHide}}
 return nToggle.call(this,n,force);
};
try{
 var hd=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'hidden');
 if(hd&&hd.set){
  Object.defineProperty(HTMLElement.prototype,'hidden',{configurable:true,enumerable:hd.enumerable,get:hd.get,set:function(v){
   var el=this;
   if(v){var E=entryFor(el);if(E&&E.type==='hide'&&deferHide(el,function(){el.__aoBypass=1;try{hd.set.call(el,true)}finally{el.__aoBypass=0}}))return}
   hd.set.call(el,v);
  }});
 }
}catch(e){}

function classTarget(list){ /* l'élément suivi concerné par cette classList */
 var el=list.__aoOwner;
 if(el===undefined){el=null;for(var n=document.documentElement;n;n=null){}
  /* retrouve le propriétaire : coûteux, on met en cache via marquage */
 }
 return el;
}
function ownerOf(list){
 if(list.__aoOwner)return list.__aoOwner;
 var el=null;
 if(document.body&&document.body.classList===list)el=document.body;
 else{var all=document.querySelectorAll(SEL+',body');for(var i=0;i<all.length;i++){if(all[i].classList===list){el=all[i];break}}}
 list.__aoOwner=el;return el;
}
function affects(el,E,list,tokens,mode){
 /* mode 'remove' : la classe d'état est retirée ; 'add' : ajoutée ; renvoie true si fermeture */
 if(!el)return false;
 if(E.type==='body'){return el===document.body&&tokens.indexOf(E.cls)>-1}
 if(E.type==='cls'){return tokens.indexOf(E.cls)>-1}
 return false;
}
function wrapClass(list,tokens,kind,force,orig,args){
 var el=ownerOf(list);
 if(!el)return null;
 if(el===document.body){
  var E=REG[0];
  var has=document.body.classList.contains('menu-open');
  var closing=kind==='remove'?has:(kind==='toggle'&&has&&force!==true);
  if(tokens.indexOf('menu-open')>-1&&closing){
   var m=document.querySelector('.mmenu');
   if(m&&m.isConnected&&getComputedStyle(m).display!=='none'){
    if(deferHide(m,function(){orig.apply(list,args)}))return {deferred:true};
   }
  }
  return null;
 }
 var E2=entryFor(el);
 if(!E2||E2.type!=='cls'||el.__aoBypass)return null;
 if(tokens.indexOf(E2.cls)<0)return null;
 var open=el.classList.contains(E2.cls);
 var willClose=kind==='remove'?open:(kind==='toggle'?(force===undefined?open:open&&!force):false);
 if(willClose&&deferHide(el,function(){el.__aoBypass=1;try{orig.apply(list,args)}finally{el.__aoBypass=0}}))return {deferred:true};
 return null;
}
D.remove=function(){var t=[].map.call(arguments,String);var r=wrapClass(this,t,'remove',undefined,nRem,arguments);if(r)return;return nRem.apply(this,arguments)};
D.toggle=function(tok,force){var r=wrapClass(this,[String(tok)],'toggle',arguments.length>1?!!force:undefined,nTog,arguments);if(r)return false;return nTog.apply(this,arguments)};
D.replace=function(a,b){if(String(a)!==String(b)){var r=wrapClass(this,[String(a)],'remove',undefined,nRep,arguments);if(r)return false}return nRep.apply(this,arguments)};
if(dlgClose){
 HTMLDialogElement.prototype.close=function(){
  var d=this;
  if(d.hasAttribute('open')&&deferHide(d,function(){d.__aoBypass=1;try{dlgClose.apply(d,arguments)}finally{d.__aoBypass=0}}))return;
  return dlgClose.apply(d,arguments);
 };
}
/* fermeture native par Échap : l'événement cancel est annulable */
document.addEventListener('cancel',function(e){
 var d=e.target;if(!d||d.tagName!=='DIALOG')return;var E=entryFor(d);if(!E)return;
 if(d.__ao&&d.__ao.closing){e.preventDefault();return}
 if(!d.hasAttribute('open'))return;
 e.preventDefault();
 closeAnim(d,E,function(){d.__aoBypass=1;try{dlgClose.call(d)}finally{d.__aoBypass=0}});
},true);
/* formulaires method="dialog" (boutons Fermer / Écouter / ✕) */
document.addEventListener('submit',function(e){
 var f=e.target;if(!f||f.tagName!=='FORM')return;
 var d=f.closest('dialog');if(!d)return;var E=entryFor(d);if(!E)return;
 var m=(f.getAttribute('method')||'').toLowerCase();if(m!=='dialog')return;
 if(d.classList.contains('mm-fb'))return; /* repli admin : géré par compte.js via close() */
 if(e.defaultPrevented)return;
 e.preventDefault();
 var sb=e.submitter,val=sb?(sb.getAttribute('value')||sb.value||''):'';
 if(d.__ao&&d.__ao.closing)return;
 closeAnim(d,E,function(){d.__aoBypass=1;try{dlgClose.call(d,val)}finally{d.__aoBypass=0}});
},true);

/* éléments retirés du DOM (guide .gd-ov, guide PWA) */
function deferRemove(el,replay){
 var E=entryFor(el);
 if(!E||E.type!=='added'&&!(E.sel==='.gd-ov'))return false;
 if(el.__aoBypass||!el.isConnected)return false;
 if(el.__ao&&el.__ao.closing){return true}
 closeAnim(el,E,replay);return true;
}
P.removeChild=function(c){if(c&&c.nodeType===1&&deferRemove(c,replayRemove(this,c)))return c;return nRemoveChild.call(this,c)};
function replayRemove(parent,c){return function(){c.__aoBypass=1;try{if(c.parentNode)nRemoveChild.call(c.parentNode,c)}finally{c.__aoBypass=0}}}
P.remove=function(){var el=this;if(deferRemove(el,function(){el.__aoBypass=1;try{nElRemove.call(el)}finally{el.__aoBypass=0}}))return;return nElRemove.call(el)};

/* ---------- détection des ouvertures (MutationObserver) ---------- */
var known=new WeakMap();
function check(el,E){
 var open=isOpen(el,E),prev=known.get(el);
 known.set(el,open);
 if(prev===undefined){ if(open){ if(E.type==='added')prehide(el,E); requestAnimationFrame(function(){if(isOpen(el,E))openAnim(el,E)}) } return }
 if(open&&!prev)openAnim(el,E);
}
function scan(root){
 if(!root||root.nodeType!==1)return;
 if(root.matches&&root.matches(SEL)){var E=entryFor(root);if(E)check(root,E)}
 if(root.querySelectorAll){var L=root.querySelectorAll(SEL);for(var i=0;i<L.length;i++){var E2=entryFor(L[i]);if(E2)check(L[i],E2)}}
}
var mo=new MutationObserver(function(muts){
 var bodies=false;
 for(var i=0;i<muts.length;i++){
  var m=muts[i];
  if(m.type==='childList'){
   for(var j=0;j<m.addedNodes.length;j++)scan(m.addedNodes[j]);
  }else if(m.type==='attributes'){
   var t=m.target;
   if(t===document.body){bodies=true;continue}
   var E=entryFor(t);
   if(E){
    if(m.attributeName==='class'&&E.type==='cls')check(t,E);
    else if(m.attributeName==='hidden'&&E.type==='hide')check(t,E);
    else if(m.attributeName==='open'&&E.type==='dlg')check(t,E);
   }
   if(m.attributeName==='class'&&t.classList&&t.classList.contains('bdd')){}
  }
 }
 if(bodies){var mm=document.querySelector('.mmenu');if(mm)check(mm,REG[0])}
});
function start(){
 /* état initial : ce qui est déjà ouvert au chargement n'est pas animé */
 var L=document.querySelectorAll(SEL);for(var i=0;i<L.length;i++){var E=entryFor(L[i]);if(E)known.set(L[i],isOpen(L[i],E))}
 mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
/* .gd-ov est retirée après 320 ms par guides.js ; notre fermeture dure 300 ms */

/* chargement de la feuille de style si elle n'est pas déjà liée */
(function(){
 var has=[].some.call(document.querySelectorAll('link[rel=stylesheet]'),function(l){return /anim-ouverture\.css/.test(l.href)});
 if(has)return;
 var s=document.currentScript,base=s&&s.src?s.src.replace(/js\/[^\/]*$/,''):'assets/';
 var l=document.createElement('link');l.rel='stylesheet';l.href=base+'css/anim-ouverture.css?v=20261216e';l.setAttribute('data-ao','');
 (document.head||document.documentElement).appendChild(l);
})();
window.btAnimOuverture={registry:REG};
})();
