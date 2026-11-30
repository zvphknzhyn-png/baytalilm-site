/* Remplace les grands tirets (— –) isolés des noms de stations par un point médian.
   Indépendant du JS métier : simple observateur de texte, sans état partagé. */
(function(){
if(window.__btTirets)return;window.__btTirets=1;
var RE=/\s[—–]\s/g,SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1};
function clean(root){
 var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,list=[];
 while((n=w.nextNode())){if(n.parentNode&&SKIP[n.parentNode.nodeName])continue;if(/[—–]/.test(n.nodeValue))list.push(n)}
 list.forEach(function(t){var v=t.nodeValue.replace(RE,' · ');if(v!==t.nodeValue)t.nodeValue=v});
 if(root.querySelectorAll)root.querySelectorAll('[data-label],[title],[aria-label]').forEach(function(e){['data-label','title','aria-label'].forEach(function(a){var v=e.getAttribute(a);if(v&&RE.test(v)){RE.lastIndex=0;e.setAttribute(a,v.replace(RE,' · '))}RE.lastIndex=0})})}
var q=0;function sched(){if(q)return;q=requestAnimationFrame(function(){q=0;clean(document.body)})}
function go(){clean(document.body);new MutationObserver(sched).observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
