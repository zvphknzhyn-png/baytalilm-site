/* LAVIS — habillage « encre au lavis » commun aux scènes (hero-scene et desert-scene).
   Papier crème / bleu nuit, grain de papier tiré des deux peintures de référence, lavis à bords irréguliers,
   silhouettes au pinceau, lune en feuille d'or, révélation « l'encre se répand ». Aucune logique de scène ici. */
(function(){
if(window.LAVIS)return;
var me=document.currentScript, base=me&&me.src?me.src.replace(/[^\/]*(\?.*)?$/,''):'';
var Q=new URLSearchParams(location.search);
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.get('static')==='1';
var MOB=matchMedia('(max-width:760px)').matches||matchMedia('(hover:none)').matches;
function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function isLight(){return document.documentElement.dataset.theme==='light'}
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var rgba=function(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+clamp(a,0,1)+')'};
var mixc=function(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function lum(c){return .3*c[0]+.59*c[1]+.11*c[2]}

/* ---------- palettes papier / encre (relevées sur les peintures) ---------- */
var PAPER={light:[237,230,218],dark:[10,29,55]};
var INK={light:[27,45,70],dark:[214,224,232]};      /* encre principale : bleu nuit sur crème, blanc d'écume sur bleu nuit */
var INKM={light:[70,92,122],dark:[150,172,196]};    /* encre diluée */
var GOLD=[201,164,92],GOLDHI=[240,214,146],GOLDLO=[150,112,52];

/* ---------- grain de papier (textures tuilables synthétisées depuis les peintures) ---------- */
var grains={},pats={};
['clair','nuit'].forEach(function(k){var im=new Image();im.onload=function(){grains[k]=im;pats={};window.__lavisGrainReady=true};im.src='assets/img/lavis/grain-'+k+'.webp'});
function grainPattern(ctx,L){var k=L?'clair':'nuit';if(!grains[k])return null;if(!pats[k])pats[k]=ctx.createPattern(grains[k],'repeat');return pats[k]}

/* ---------- formes de lavis : blob irrégulier, bords de flaque, traces de pinceau sec ---------- */
var blobCache={};
function blobPath(seed,rough){var key=seed+'|'+rough;if(blobCache[key])return blobCache[key];
 var r=mul(seed*7919+3),p=new Path2D(),n=56,ph=[];for(var j=0;j<6;j++)ph.push(r()*6.28);
 for(var i=0;i<=n;i++){var a=i/n*Math.PI*2;
  var rr=1+rough*(.16*Math.sin(3*a+ph[0])+.11*Math.sin(5*a+ph[1])+.07*Math.sin(8*a+ph[2])+.045*Math.sin(13*a+ph[3])+.03*Math.sin(21*a+ph[4])+.02*Math.sin(34*a+ph[5]));
  var x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?p.lineTo(x,y):p.moveTo(x,y)}
 p.closePath();blobCache[key]=p;return p}
/* un lavis : 3 passes (auréole diluée, corps, cœur) + liseré de pigment au bord */
function wash(c,x,y,rx,ry,rot,col,a,seed,o){o=o||{};var rough=o.rough==null?1:o.rough;
 c.save();c.translate(x,y);c.rotate(rot||0);
 var p=blobPath(seed,rough);
 c.save();c.scale(rx*1.08,ry*1.08);c.fillStyle=rgba(col,a*.28);c.fill(p);c.restore();
 c.save();c.scale(rx,ry);c.fillStyle=rgba(col,a*.62);c.fill(p);c.restore();
 c.save();c.scale(rx*.8,ry*.78);c.rotate(.3);c.fillStyle=rgba(col,a*.45);c.fill(blobPath(seed+11,rough));c.restore();
 if(o.rim!==false){c.save();c.scale(rx*1.02,ry*1.02);c.strokeStyle=rgba(col,a*.55);c.lineWidth=(o.rimW||1.2)/Math.max(1,Math.sqrt(rx*ry));c.stroke(p);c.restore()}
 if(o.dry){ /* touches de pinceau sec qui s'échappent du lavis */
  var r=mul(seed*31+7);c.strokeStyle=rgba(col,a*.5);c.lineCap='round';
  for(var k=0;k<o.dry;k++){var an=r()*6.28,d=.9+r()*.25,len=(.25+r()*.45),sx=Math.cos(an)*rx*d,sy=Math.sin(an)*ry*d;
   c.lineWidth=.6+r()*1.6;c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx+Math.cos(an+.4)*rx*len*.5,sy+Math.sin(an+.4)*ry*len*.5,sx+Math.cos(an)*rx*len,sy+Math.sin(an)*ry*len);c.stroke()}}
 c.restore()}
/* coup de pinceau : trait effilé, légèrement irrégulier */
function stroke(c,x0,y0,x1,y1,w,col,a,seed){var r=mul((seed||1)*977),dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 var n=10,top=[],bot=[];for(var i=0;i<=n;i++){var t=i/n,cx=x0+dx*t,cy=y0+dy*t,ww=w*(Math.sin(Math.PI*Math.min(1,t*1.15))**.7)*(.75+.5*r())*.5+(i===n?0:0);
  top.push([cx+nx*ww,cy+ny*ww]);bot.push([cx-nx*ww,cy-ny*ww])}
 c.fillStyle=rgba(col,a);c.beginPath();c.moveTo(top[0][0],top[0][1]);top.forEach(function(p){c.lineTo(p[0],p[1])});for(var k=bot.length-1;k>=0;k--)c.lineTo(bot[k][0],bot[k][1]);c.closePath();c.fill()}

/* ---------- fond papier + lavis de ciel (mis en cache, recalculé seulement quand la lumière change) ---------- */
var skyCache=new WeakMap();
function skyLayer(cv,W,H,dpr,L,sky,night,day,warm,t,opt){
 opt=opt||{};var key=skyCache.get(cv);
 var q=Math.round(night*24)+'|'+Math.round(warm*12)+'|'+(L?1:0)+'|'+W+'x'+H+'|'+dpr;
 var drift=MOB?0:1;
 if(key&&key.q===q){return key}
 var c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);var g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 var paper=PAPER[L?'light':'dark'],ink=INK[L?'light':'dark'],inkm=INKM[L?'light':'dark'];
 /* le papier prend une pointe de la couleur du ciel d'origine (aube, couchant) pour garder le cycle lisible */
 var tint=sky?mixc(paper,sky,L?.10:.22):paper;
 g.fillStyle=rgba(tint,1);g.fillRect(0,0,W,H);
 var U=clamp(Math.min(W,H)/720,.5,1.4);
 var hz=opt.hz||H*.62;
 /* masse d'encre en haut à droite, comme sur les peintures */
 var dens=L?(.34+.30*night):(.30+.34*night);
 var dark=L?ink:mixc(paper,[2,8,20],.55);
 var pale=L?inkm:ink;
 /* jour : lavis bleu pâle léger ; nuit : masse plus dense */
 var cloudCol=L?mixc(inkm,[120,140,165],day*.5):mixc(pale,[150,170,195],.3);
 if(warm>.05){cloudCol=mixc(cloudCol,L?[150,110,70]:[214,170,110],warm*.45)}
 var R=mul(5),blobs=[];
 /* grande masse sombre en haut à droite */
 blobs.push([.93,-.02,.46,.40,dark,dens*1.05,1,{dry:MOB?0:7}]);
 blobs.push([.76,.10,.30,.26,dark,dens*.8,2,{dry:MOB?0:5}]);
 blobs.push([1.02,.30,.26,.30,dark,dens*.75,3,{}]);
 /* nuages clairs (encre diluée côté clair / blanc côté nuit) au centre droit */
 blobs.push([.62,.16,.26,.16,cloudCol,(L?.30:.46)*(.55+.45*day+.3*night),4,{dry:MOB?0:6,rough:1.3}]);
 blobs.push([.50,.30,.20,.12,cloudCol,(L?.24:.36)*(.55+.45*day+.3*night),5,{rough:1.3}]);
 blobs.push([.80,.40,.22,.12,cloudCol,(L?.22:.40),6,{rough:1.2}]);
 blobs.push([.40,.08,.18,.10,cloudCol,(L?.16:.26),7,{rough:1.4}]);
 /* éclaboussures */
 var nS=MOB?10:22;for(var s=0;s<nS;s++){var bx=.45+R()*.6,by=R()*.5,sz=.006+R()*.018;blobs.push([bx,by,sz*1.4,sz,R()<.5?dark:cloudCol,.25+R()*.35,20+s,{rim:false,rough:1.6}])}
 blobs.forEach(function(b){wash(g,b[0]*W,b[1]*H,b[2]*W,b[3]*H,(b[6]%3)*.4,b[4],b[5],b[6],b[7])});
 /* gauche : papier nu, juste quelques fibres et un voile très léger */
 wash(g,.08*W,.18*H,.22*W,.18*H,.2,cloudCol,L?.05:.07,31,{rim:false,rough:1.5});
 var out={q:q,c:c,blobs:blobs};skyCache.set(cv,out);return out}
function drawSky(ctx,cv,W,H,dpr,L,sky,night,day,warm,t,opt){
 var k=skyLayer(cv,W,H,dpr,L,sky,night,day,warm,t,opt);
 if(MOB||reduce){ctx.drawImage(k.c,0,0,W,H);return}
 /* respiration lente des lavis : très léger zoom + dérive */
 var s=1.012+.008*Math.sin(t*.05),dx=Math.sin(t*.037)*W*.006,dy=Math.cos(t*.029)*H*.004;
 ctx.save();ctx.translate(W*.7+dx,H*.2+dy);ctx.scale(s,s);ctx.translate(-W*.7,-H*.2);ctx.drawImage(k.c,0,0,W,H);ctx.restore()}

/* ---------- grain par-dessus toute la scène ---------- */
function grain(ctx,W,H,L,a){var p=grainPattern(ctx,L);if(!p)return;ctx.save();ctx.globalCompositeOperation=L?'multiply':'overlay';ctx.globalAlpha=a==null?(L?.55:.5):a;ctx.fillStyle=p;ctx.fillRect(0,0,W,H);ctx.restore()}

/* ---------- lune en feuille d'or, vraie phase conservée ---------- */
function moon(c,x,y,r,phi,glow,t,L){
 c.save();
 /* halo discret en lavis doré, pas de néon */
 if(glow>0){wash(c,x,y,r*2.6,r*2.4,.4,GOLD,(.10+.10*glow)*(L?.8:1),41,{rim:false,rough:1.2})}
 c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(L?[120,130,150]:[30,50,80],.28);c.fill();
 var ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);for(var i=0;i<=30;i++){var tt=i/30*Math.PI;c.lineTo(k*r*Math.sin(tt),r*Math.cos(tt))}
 c.closePath();c.save();c.clip();
 var g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#E9CE8C');g.addColorStop(.45,'#C9A45C');g.addColorStop(1,'#A8843F');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
 /* feuille d'or : éclats irréguliers */
 var rr=mul(9);for(var j=0;j<26;j++){var fx=(rr()-.5)*2*r,fy=(rr()-.5)*2*r,fs=r*(.06+rr()*.16);c.fillStyle=rr()<.5?'rgba(255,236,180,'+(.12+rr()*.22)+')':'rgba(120,84,30,'+(.08+rr()*.16)+')';c.beginPath();c.ellipse(fx,fy,fs,fs*(.4+rr()*.6),rr()*3,0,7);c.fill()}
 /* reflet qui balaie lentement */
 if(!reduce&&!MOB){var sw=((t||0)*.08)%1.6-.3,sx=-r+sw*2*r;var sg=c.createLinearGradient(sx-r*.35,0,sx+r*.35,0);sg.addColorStop(0,'rgba(255,246,214,0)');sg.addColorStop(.5,'rgba(255,246,214,.55)');sg.addColorStop(1,'rgba(255,246,214,0)');c.fillStyle=sg;c.fillRect(-r,-r,2*r,2*r)}
 c.restore();
 /* bord au pinceau */
 c.strokeStyle='rgba(120,86,34,.55)';c.lineWidth=Math.max(.8,r*.05);c.stroke();
 c.restore()}
/* soleil en lavis d'or, sans halo néon */
function sun(c,x,y,r,low,t,L){var warm=mixc([226,184,104],[214,140,70],low);
 wash(c,x,y,r*2.3,r*2.2,.2,warm,.16+.12*low,43,{rim:false});
 wash(c,x,y,r*1.02,r*.98,1.1,warm,.92,44,{rim:true,rimW:1.4,rough:.7});
 c.save();c.translate(x,y);c.strokeStyle=rgba(GOLDLO,.6);c.lineWidth=1;c.beginPath();c.arc(0,0,r*1.0,0,7);c.stroke();c.restore()}

/* ---------- étoile filante : coup de pinceau rapide ---------- */
function shootingStar(c,x,y,k,len,col){var a=Math.sin(Math.PI*Math.min(1,k*1.1));
 var tx=x-len,ty=y-len*.4;
 stroke(c,tx,ty,x,y,2.4,col,.85*a,3);
 c.fillStyle=rgba(col,.9*a);c.beginPath();c.arc(x,y,1.8,0,7);c.fill();
 /* éclaboussures derrière la tête */
 var r=mul(Math.floor(k*20)+2);for(var i=0;i<4;i++){var d=(.15+r()*.6)*len;c.fillStyle=rgba(col,.5*a*(1-d/len));c.beginPath();c.arc(x-d+(r()-.5)*4,y-d*.4+(r()-.5)*5,.5+r()*.8,0,7);c.fill()}}

/* ---------- silhouettes au pinceau ---------- */
/* chameau de profil, pattes animées comme l'original */
function camel(c,x,y,s,ph,col,load){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 var sw=Math.sin(ph)*.075*s,sw2=Math.sin(ph+Math.PI)*.075*s;
 /* pattes : traits de pinceau */
 c.lineWidth=Math.max(1,s*.055);
 [[.22,sw,.0],[.15,sw2,.012],[-.23,sw2,.0],[-.31,sw,.012]].forEach(function(l){c.beginPath();c.moveTo(l[0]*s,-.48*s);c.quadraticCurveTo(l[0]*s+l[1]*.4,-.24*s,l[0]*s+l[1],-l[2]*s);c.stroke()});
 /* corps + bosse : contour irrégulier */
 c.beginPath();c.moveTo(-.42*s,-.60*s);c.quadraticCurveTo(-.36*s,-.72*s,-.22*s,-.70*s);c.quadraticCurveTo(-.17*s,-.88*s,-.06*s,-.87*s);c.quadraticCurveTo(.05*s,-.86*s,.08*s,-.70*s);
 c.quadraticCurveTo(.22*s,-.70*s,.30*s,-.62*s);c.quadraticCurveTo(.38*s,-.56*s,.30*s,-.47*s);c.quadraticCurveTo(.05*s,-.42*s,-.20*s,-.44*s);c.quadraticCurveTo(-.40*s,-.45*s,-.42*s,-.60*s);c.closePath();c.fill();
 if(load){c.beginPath();c.moveTo(-.30*s,-.74*s);c.lineTo(-.24*s,-.95*s);c.lineTo(.06*s,-.93*s);c.lineTo(.12*s,-.72*s);c.closePath();c.fill();
  c.save();c.globalAlpha*=.0;c.restore()}
 /* cou et tête */
 c.lineWidth=Math.max(1.4,s*.095);c.beginPath();c.moveTo(.28*s,-.60*s);c.quadraticCurveTo(.40*s,-.70*s,.46*s,-.86*s);c.quadraticCurveTo(.48*s,-.96*s,.52*s,-1.0*s);c.stroke();
 c.beginPath();c.moveTo(.47*s,-1.03*s);c.quadraticCurveTo(.58*s,-1.06*s,.66*s,-1.0*s);c.quadraticCurveTo(.60*s,-.95*s,.50*s,-.96*s);c.closePath();c.fill();
 /* queue */
 c.lineWidth=Math.max(.8,s*.035);c.beginPath();c.moveTo(-.41*s,-.62*s);c.quadraticCurveTo(-.48*s,-.52*s,-.44*s,-.36*s);c.stroke();
 /* poils secs sous le ventre */
 c.globalAlpha*=.55;c.lineWidth=Math.max(.6,s*.02);for(var i=0;i<4;i++){var bx=(-.3+i*.14)*s;c.beginPath();c.moveTo(bx,-.45*s);c.lineTo(bx+.02*s,-.40*s);c.stroke()}
 c.restore()}
/* bédouin : cape et capuche, vu de dos / profil, jamais de visage */
function bedouin(c,x,y,s,ph,col,dir){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
 var bob=Math.abs(Math.sin(ph))*.014*s;c.translate(0,-bob);var st=Math.sin(ph)*.03*s;
 /* cape ample jusqu'au sol, pan qui flotte */
 c.beginPath();c.moveTo(-.06*s,-.70*s);c.quadraticCurveTo(-.15*s,-.50*s,-.17*s-st,-.02*s);c.quadraticCurveTo(-.19*s,.01*s,-.12*s,0);c.lineTo(.12*s,0);c.quadraticCurveTo(.17*s,-.01*s,.15*s+st*.5,-.06*s);c.quadraticCurveTo(.13*s,-.45*s,.06*s,-.70*s);c.closePath();c.fill();
 /* capuche pointue */
 c.beginPath();c.moveTo(-.075*s,-.68*s);c.quadraticCurveTo(-.09*s,-.84*s,.0*s,-.90*s);c.quadraticCurveTo(.085*s,-.83*s,.075*s,-.68*s);c.quadraticCurveTo(0,-.64*s,-.075*s,-.68*s);c.closePath();c.fill();
 /* pli de cape */
 c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=.35;c.lineWidth=Math.max(.6,s*.018);c.beginPath();c.moveTo(-.01*s,-.62*s);c.quadraticCurveTo(-.03*s,-.3*s,-.04*s,-.02*s);c.stroke();c.restore();
 /* bâton */
 c.lineWidth=Math.max(.9,s*.03);c.beginPath();c.moveTo(.19*s,-.86*s);c.lineTo(.21*s+Math.sin(ph)*.025*s,0);c.stroke();c.restore()}

/* ---------- révélation « l'encre se répand » ---------- */
function reveal(cv){if(reduce||Q.get('reveal')==='0')return;var host=cv.parentElement;if(!host||host.__lavisReveal)return;host.__lavisReveal=1;
 var L=isLight(),W=host.clientWidth,H=host.clientHeight;var sc=MOB?.16:.24;
 var mw=Math.max(8,Math.round(W*sc)),mh=Math.max(8,Math.round(H*sc));
 var nc=document.createElement('canvas');nc.width=mw;nc.height=mh;var ng=nc.getContext('2d');
 /* bruit fractal : somme d'octaves */
 var img=ng.createImageData(mw,mh),acc=new Float32Array(mw*mh),amp=1,tot=0;
 for(var o=0;o<4;o++){var f=3*Math.pow(2.1,o),gw=Math.ceil(f)+2,gh=Math.ceil(f*mh/mw)+2,r=mul(17+o*101),grd=new Float32Array(gw*gh);for(var i=0;i<grd.length;i++)grd[i]=r();
  for(var y=0;y<mh;y++)for(var x=0;x<mw;x++){var gx=x/mw*f,gy=y/mw*f,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
   var v=grd[iy*gw+ix]*(1-fx)*(1-fy)+grd[iy*gw+ix+1]*fx*(1-fy)+grd[(iy+1)*gw+ix]*(1-fx)*fy+grd[(iy+1)*gw+ix+1]*fx*fy;acc[y*mw+x]+=v*amp}
  tot+=amp;amp*=.55}
 var mn=1e9,mx=-1e9;for(i=0;i<acc.length;i++){acc[i]/=tot;if(acc[i]<mn)mn=acc[i];if(acc[i]>mx)mx=acc[i]}
 for(i=0;i<acc.length;i++)acc[i]=(acc[i]-mn)/(mx-mn);
 var ov=document.createElement('canvas');ov.width=W;ov.height=H;ov.style.cssText='position:absolute;left:0;top:0;width:'+W+'px;height:'+H+'px;pointer-events:none;z-index:5';
 host.appendChild(ov);var og=ov.getContext('2d');
 var paper=PAPER[L?'light':'dark'],ink=INK[L?'light':'dark'];
 var t0=performance.now(),DUR=2500,last=-1;
 (function step(now){var k=clamp((now-t0)/DUR,0,1);if(!ov.isConnected)return;
  if(k>=1){ov.remove();return}
  var e=k*k*(3-2*k),thr=-.15+e*1.3,soft=.16;
  if(now-last>20){last=now;
   for(var p=0;p<acc.length;p++){var v=acc[p];var a=clamp((thr-v)/soft+1,0,1); /* a=1 : pas encore révélé */
    var edge=a>0&&a<1?1-Math.abs(a-.5)*2:0;
    var q=p*4;img.data[q]=paper[0]+(ink[0]-paper[0])*edge*.55;img.data[q+1]=paper[1]+(ink[1]-paper[1])*edge*.55;img.data[q+2]=paper[2]+(ink[2]-paper[2])*edge*.55;
    img.data[q+3]=Math.round(255*Math.max(a,edge*.0)*(k>.85?1-(k-.85)/.15:1))}
   ng.putImageData(img,0,0);og.clearRect(0,0,W,H);og.imageSmoothingEnabled=true;og.imageSmoothingQuality='high';og.drawImage(nc,0,0,W,H)}
  requestAnimationFrame(step)})(t0)}

window.LAVIS={MOB:MOB,reduce:reduce,PAPER:PAPER,INK:INK,INKM:INKM,GOLD:GOLD,rgba:rgba,mixc:mixc,wash:wash,stroke:stroke,drawSky:drawSky,grain:grain,moon:moon,sun:sun,shootingStar:shootingStar,camel:camel,bedouin:bedouin,reveal:reveal,isLight:isLight,base:base};
})();

/* Scène du désert « Encre de nuit » : dunes, oasis, caravanes de chameaux menées par des bédouins en silhouette (aucun visage),
   cycle jour/nuit selon l'heure locale, vraie phase de lune, étoiles, vent et grains de sable.
   Montage : <canvas class="desert" data-desert></canvas>. Passe par le planificateur partagé window.__btAni (30 i/s, pause hors écran).
   Essais : ?h=21.5 (heure) ?lune=0.5 (phase) ?vitesse=600 (temps accéléré). */
(function(){
var LV=window.LAVIS;
var Q=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.get('static')==='1';
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))},mixn=function(a,b,t){return a+(b-a)*t},sstep=function(a,b,v){var t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
var mixc=function(a,b,t){return[mixn(a[0],b[0],t),mixn(a[1],b[1],t),mixn(a[2],b[2],t)]};
var rgba=function(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')'};
function moonPhase(){if(Q.has('lune'))return parseFloat(Q.get('lune'));var jd=Date.now()/864e5+2440587.5;return(((jd-2451550.1)/29.530588853)%1+1)%1}
function sunTimes(){var d=new Date(),doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),decl=23.44*Math.sin(2*Math.PI*(doy-81)/365)*Math.PI/180,lat=34*Math.PI/180;
 var dl=24/Math.PI*Math.acos(clamp(-Math.tan(lat)*Math.tan(decl),-1,1));return[12.4-dl/2,12.4+dl/2]}
var PAL={night:[[6,14,34],[16,38,74],[40,74,124]],dawn:[[22,38,78],[104,86,122],[238,152,100]],rise:[[64,112,172],[222,172,150],[255,204,124]],day:[[70,140,205],[140,190,230],[218,234,246]],gold:[[58,98,160],[236,172,122],[255,172,82]],dusk:[[24,34,76],[122,72,100],[236,112,72]]};
function skyAt(h,SR,SS,L){var K=[[SR-1.6,'night'],[SR-.6,'dawn'],[SR+.2,'rise'],[SR+2.6,'day'],[SS-2.4,'day'],[SS-.8,'gold'],[SS+.05,'dusk'],[SS+1.3,'night']],a,b;
 if(h<K[0][0]){a=K[K.length-1];b=K[0];h+=24;var a0=a[0]-24;return mixP(PAL[a[1]],PAL[b[1]],clamp((h-24-a0)/(b[0]-a0),0,1),L,a0)}
 for(var i=0;i<K.length-1;i++){if(h>=K[i][0]&&h<K[i+1][0]){a=K[i];b=K[i+1];return mixP(PAL[a[1]],PAL[b[1]],(h-a[0])/(b[0]-a[0]),L)}}
 return mixP(PAL.night,PAL.night,0,L)}
function mixP(A,B,t,L){t=t*t*(3-2*t);var o=[];for(var i=0;i<3;i++){var c=mixc(A[i],B[i],t);if(L)c=mixc(c,[168,190,214],.2);o.push(c)}return o}
function dayness(h,SR,SS){var p=(h-SR)/(SS-SR);if(p<0||p>1)return-.3;return Math.sin(Math.PI*p)}
function drawMoon(c,x,y,r,phi,glow,lit,dark){
 var g=c.createRadialGradient(x,y,r*.6,x,y,r*4.2);g.addColorStop(0,rgba(lit,.4*glow));g.addColorStop(1,rgba(lit,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*4.2,0,7);c.fill();
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(dark,.5);c.fill();
 var ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);for(var i=0;i<=30;i++){var t=i/30*Math.PI;c.lineTo(k*r*Math.sin(t),r*Math.cos(t))}
 c.closePath();c.fillStyle=rgba(lit,1);c.fill();c.restore()}
function camel(){return window.LAVIS.camel.apply(null,arguments)}
function camelOld(c,x,y,s,ph,col,load){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 var sw=Math.sin(ph)*.075*s,sw2=Math.sin(ph+Math.PI)*.075*s;c.lineWidth=Math.max(1,s*.06);
 c.beginPath();c.moveTo(.22*s,-.5*s);c.lineTo(.22*s+sw,0);c.moveTo(.14*s,-.5*s);c.lineTo(.14*s+sw2,0);c.moveTo(-.24*s,-.5*s);c.lineTo(-.24*s+sw2,0);c.moveTo(-.32*s,-.5*s);c.lineTo(-.32*s+sw,0);c.stroke();
 c.beginPath();c.ellipse(-.02*s,-.58*s,.4*s,.15*s,0,0,7);c.fill();c.beginPath();c.ellipse(-.08*s,-.76*s,.13*s,.1*s,0,0,7);c.fill();
 if(load){c.beginPath();c.moveTo(-.28*s,-.7*s);c.lineTo(.12*s,-.7*s);c.lineTo(.1*s,-.92*s);c.lineTo(-.24*s,-.9*s);c.closePath();c.fill()}
 c.lineWidth=Math.max(1.4,s*.1);c.beginPath();c.moveTo(.3*s,-.62*s);c.quadraticCurveTo(.46*s,-.74*s,.5*s,-.98*s);c.stroke();
 c.beginPath();c.ellipse(.55*s,-1*s,.1*s,.05*s,.35,0,7);c.fill();
 c.lineWidth=Math.max(.8,s*.04);c.beginPath();c.moveTo(-.4*s,-.62*s);c.quadraticCurveTo(.46*-s,-.5*s,-.43*s,-.38*s);c.stroke();c.restore()}
function bedouin(){return window.LAVIS.bedouin.apply(null,arguments)}
function bedouinOld(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
 var bob=Math.abs(Math.sin(ph))*.012*s;c.translate(0,-bob);
 c.beginPath();c.moveTo(-.05*s,-.66*s);c.lineTo(.07*s,-.66*s);c.lineTo(.13*s,0);c.lineTo(-.13*s,0);c.closePath();c.fill();
 c.beginPath();c.arc(.01*s,-.75*s,.07*s,0,7);c.fill();c.beginPath();c.ellipse(.01*s,-.8*s,.09*s,.045*s,0,0,7);c.fill();
 c.lineWidth=Math.max(.9,s*.035);c.beginPath();c.moveTo(.19*s,-.92*s);c.lineTo(.2*s+Math.sin(ph)*.025*s,0);c.stroke();c.restore()}
function palm(c,px,py,s,lean,t,id,wind,col){c.strokeStyle=col;c.fillStyle=col;c.lineCap='round';c.lineWidth=Math.max(1.4,s*.07);
 var sway=Math.sin(t*.9+id)*.04+wind*.1,tx=px+(lean+sway)*s,ty=py-s;
 c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+(lean*.3)*s,py-s*.55,tx,ty);c.stroke();
 c.lineWidth=Math.max(1,s*.035);for(var i=0;i<9;i++){var a=-Math.PI+i/8*Math.PI,sw=Math.sin(t*1.3+i*.7+id)*.06+wind*.12*(i>4?1:.4);
  c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a+sw)*s*.34,ty+Math.sin(a)*s*.3-s*.22,tx+Math.cos(a+sw)*s*.66,ty+Math.sin(a)*s*.2+s*.14+Math.abs(Math.cos(a))*s*.1);c.stroke()}}

function mount(cv){
 if(cv.__btDesert)return;var host=cv.parentElement;if(!host)return;var ctx=cv.getContext('2d');if(!ctx)return;
 var dpr=cv.hasAttribute('data-soft')?((innerWidth<=760)?Math.min(devicePixelRatio||1,2):1):cv.hasAttribute('data-sharp')?Math.min(devicePixelRatio||1,3):(cv.hasAttribute('data-lite')?1:Math.min(devicePixelRatio||1,1.5)),W=0,H=0,U=1,t0=performance.now(),seed=17,stars=[],sand=[],cars=[],nextCar=0,shoot=null,nextShoot=12,dead=false;
 var rnd=function(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646},R=Math.random;
 var SR=sunTimes(),PH=moonPhase(),speed=Q.has('vitesse')?parseFloat(Q.get('vitesse')):1,startH=Q.has('h')?parseFloat(Q.get('h')):null;
 var lite=cv.hasAttribute('data-lite'),calm=cv.hasAttribute('data-calm'),SY=0,PYF=[.02,.04,.07,.11],MQ=matchMedia('(max-width:760px)'),starsOnly=cv.dataset.mobile==='stars',fstars=[],fkey='',onScroll=function(){SY=Math.min(scrollY,1400)};var TOUCH=matchMedia('(hover:none)').matches;if(!reduce&&!TOUCH)addEventListener('scroll',onScroll,{passive:true});
 var ph1=[rnd()*6,rnd()*6,rnd()*6,rnd()*6],ph2=[rnd()*6,rnd()*6,rnd()*6,rnd()*6],OX=[0,0,0,0];
 function nowH(t){var d=new Date(),h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;if(startH!=null)h=startH;return((h+t*speed/3600)%24+24)%24}
 var LAY=[{b:.37,a:.07,n:[3,7],s:.8},{b:.46,a:.09,n:[4,9],s:1.05},{b:.55,a:.1,n:[3,8],s:1.35},{b:.67,a:.11,n:[2,6],s:1.8}],PANF=[.25,.5,1,1.8];
 function crest(i,x){var L=LAY[i],k=2*Math.PI/(W*2.4),xx=x+OX[i];return H*L.b-H*L.a*(.5+.34*Math.sin(xx*k*L.n[0]+ph1[i])+.2*Math.sin(xx*k*L.n[1]+ph2[i]))}
 function size(){var r=host.getBoundingClientRect();W=Math.max(2,Math.round(r.width));H=Math.max(2,Math.round(r.height));cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);U=clamp(Math.min(W,H*.85)/620,.55,1.25);
  seed=29;stars=[];var n=Math.round(clamp(W*H/4300,60,170));for(var i=0;i<n;i++)stars.push({x:rnd()*W,y:rnd()*H*.44,r:.4+rnd()*1.1,p:rnd()*6.3,s:.6+rnd()*1.8,g:rnd()<.14});
  sand=[];var m=Math.round(clamp(W*H/7000,34,90));for(var j=0;j<m;j++)sand.push({x:R()*W,y:H*(.5+R()*.5),v:.6+R()*1.2,r:.5+R()*1.1,z:R()});}
 function spawn(init){if(calm){var s0=22*U*LAY[1].s;cars.push({lane:1,dir:1,n:4,s:s0,gap:s0*1.05,span:s0*1.05*5,sp:9*U*LAY[1].s,x:init?W*.25:-s0*1.05*5-30,ph:0,load:true,t:0});return}
 var lane=R()<.34?0:(R()<.6?1:2),n=3+((R()*4)|0),dir=R()<.5?-1:1,s=22*U*LAY[lane].s,gap=s*(.95+R()*.25),span=gap*(n+1);
  var sp=(6+R()*18)*U*LAY[lane].s*(.8+R()*.5);var x=init?W*(.12+R()*.6):(dir>0?-span-30:W+span+30);
  cars.push({lane:lane,dir:dir,n:n,s:s,gap:gap,span:span,sp:sp,x:x,ph:R()*6,load:R()<.6,t:0})}
 function starsFrame(now){var t=(now-t0)/1000,L=document.documentElement.dataset.theme==='light',k=W+'x'+H;
  if(fkey!==k){fkey=k;fstars=[];seed=41;var n=Math.round(clamp(W*H/5200,70,170));for(var i=0;i<n;i++)fstars.push({x:rnd()*W,y:rnd()*H,r:.4+rnd()*1.0,p:rnd()*6.3,s:.5+rnd()*1.5,g:rnd()<.12})}
  LV.drawSky(ctx,cv,W,H,dpr,L,null,1,0,0,t,{});
  for(var i=0;i<fstars.length;i++){var s=fstars[i],tw=.5+.5*Math.sin(t*s.s+s.p);ctx.fillStyle=L?'rgba(27,45,70,'+(.18+.3*tw)+')':(s.g?'rgba(232,196,120,'+(.25+.6*tw)+')':'rgba(232,238,242,'+(.2+.65*tw)+')');ctx.beginPath();ctx.arc(s.x,s.y-SY*.03*(.5+s.r),s.r,0,7);ctx.fill()}LV.grain(ctx,W,H,L)}
 function frame(now){
  if(dead||!cv.isConnected){dead=true;return}
  if(starsOnly&&MQ.matches){starsFrame(now);return}
  var t=(now-t0)/1000,h=nowH(t),L=document.documentElement.dataset.theme==='light',S=skyAt(h,SR[0],SR[1],L),alt=dayness(h,SR[0],SR[1]),night=1-sstep(-.12,.2,alt),day=1-night,hzS=H*.42;
  ctx.clearRect(0,0,W,H);
  var warm=Math.max(sstep(SR[0]-1.4,SR[0]+.3,h)*(1-sstep(SR[0]+.6,SR[0]+2.4,h)),sstep(SR[1]-2.2,SR[1]-.4,h)*(1-sstep(SR[1]+.2,SR[1]+1.2,h)));
  LV.drawSky(ctx,cv,W,H,dpr,L,S[1],night,day,warm,t,{});
  /* étoiles */
  if(night>.04){for(var i=0;i<stars.length;i++){var s=stars[i],tw=.55+.45*Math.sin(t*s.s+s.p);ctx.fillStyle=s.g?rgba([232,196,120],night*tw):rgba([232,238,242],night*.9*tw);ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();
    if(s.r>1.05){ctx.fillStyle=rgba([232,238,242],night*.22*tw);ctx.fillRect(s.x-3,s.y-.4,6,.8);ctx.fillRect(s.x-.4,s.y-3,.8,6)}}
   if(night>.7&&!reduce&&!calm){nextShoot-=1/30;if(!shoot&&nextShoot<0){shoot={x:W*(.15+R()*.6),y:H*(.05+R()*.2),t:0};nextShoot=18+R()*30}
    if(shoot){shoot.t+=1/30;var k=shoot.t/.9;if(k>1)shoot=null;else{var x=shoot.x+k*200*U,y=shoot.y+k*80*U;LV.shootingStar(ctx,x,y,k,100*U,L?[27,45,70]:[245,238,214])}}}}
  /* lune (vraie phase) et soleil */
  var tm=(12+24*PH)%24;function body(rise,set){var p=(h-rise)/(set-rise);if(p<0)p=(h+24-rise)/(set-rise);if(p<0||p>1)return null;var a=Math.sin(Math.PI*p);return{a:a,x:W*(.12+.76*p),y:hzS-a*hzS*.82}}
  var mn=body(tm-6.2,tm+6.2)||body(tm+24-6.2,tm+24+6.2);
  if(mn){ctx.globalAlpha=sstep(0,.12,mn.a)*(.3+.7*night);LV.moon(ctx,mn.x,mn.y,clamp(30*U,20,36),PH,.4+night*.6,t,L);ctx.globalAlpha=1}
  var sun=body(SR[0],SR[1]);
  if(sun){var ga=sstep(0,.05,sun.a);ctx.globalAlpha=ga;LV.sun(ctx,sun.x,sun.y,clamp(26*U,18,32),clamp((1-sun.a)*1.2,0,1),t,L);ctx.globalAlpha=1}
  /* voiles de nuages minces */
  var cc=L?LV.INKM.light:LV.INKM.dark;for(var q=0;q<3;q++){var cx0=((q*.37+t*.004*(1+q*.4))%1.5-.25)*W,cy0=H*(.16+q*.1),rx=W*(.24+q*.05);LV.wash(ctx,cx0,cy0,rx,rx*.09,0,cc,(.05+.12*day),50+q,{rim:false,rough:1.4})}
  /* vent : rafales */
  var wind=.45+.35*Math.sin(t*.27)+.35*Math.max(0,Math.sin(t*.11+1.3)*Math.sin(t*.43));
  var ink=L?mixc(S[2],[40,56,92],.7):mixc(S[2],[3,8,18],.82);
  for(var oi=0;oi<4;oi++)OX[oi]=Math.sin(t*.035)*W*.05*PANF[oi];
  /* lumière : lune la nuit, soleil le jour ; côté éclairé des dunes */
  var illum=(1-Math.cos(2*Math.PI*PH))/2,mlA=mn?sstep(0,.25,mn.a):0,moonL=night*clamp(.45+.55*illum,0,1)*(.55+.45*mlA),sunL=day*.55,lt=Math.max(moonL,sunL);
  var lx=sun&&sun.a>.02?sun.x:(mn?mn.x:W*.3),lsd=lx<W/2?-1:1;
  var rim=mixc([176,206,238],[255,222,170],day*.8);
  var NT=[[44,76,122],[30,58,98],[20,42,78],[11,26,52]];
  /* voile de brume lumineuse à l'horizon */
  LV.wash(ctx,W*.62,H*.40,W*.55,H*.07,0,L?LV.INKM.light:[190,205,220],.10*lt,61,{rim:false,rough:1.5});
  var colC=L?rgba(mixc(S[2],[28,42,70],.88),.95):rgba(mixc(S[2],[2,6,14],.9),1);
  for(var li=0;li<4;li++){
   ctx.save();ctx.translate(0,-SY*PYF[li]);
   var step=6,N=Math.ceil(W/step)+2,ys=[],xs=[],miny=1e9;for(var xi=0;xi<N;xi++){var xx=xi*step;xs.push(xx);var yy0=crest(li,xx);ys.push(yy0);if(yy0<miny)miny=yy0}
   var dBase=L?mixc(S[2],[60,84,128],.25+li*.2):mixc(S[2],[5,14,30],.45+li*.18),dT=mixc(dBase,NT[li],night);
   var dL=L?mixc([214,214,210],[92,110,138],li/3*.8+.05):mixc([40,62,96],[6,16,34],li/3*.9);if(!L)dL=mixc(dL,dT,.18);
   ctx.fillStyle=rgba(dL,1);ctx.beginPath();ctx.moveTo(0,H+200);for(var a1=0;a1<N;a1++)ctx.lineTo(xs[a1],ys[a1]);ctx.lineTo(W+step,H+200);ctx.closePath();ctx.fill();
   ctx.save();ctx.clip();
   /* reflet de lumière sur le dessus des dunes */
   var bh=H*.11;ctx.fillStyle=rgba(L?[236,230,218]:[196,210,224],(L?.22:.20)*lt);ctx.beginPath();for(var b1=0;b1<N;b1++)ctx.lineTo(xs[b1],ys[b1]);for(var b2=N-1;b2>=0;b2--)ctx.lineTo(xs[b2],ys[b2]+bh);ctx.closePath();ctx.fill();
   /* ombres des versants abrités (relief) */
   var lee=-lsd,sh=L?'rgba(20,34,70,'+(.2+.04*li)+')':'rgba(2,7,18,'+(.3+.06*li)+')';ctx.fillStyle=sh;
   for(var p=2;p<N-2;p++){if(!(ys[p]<=ys[p-1]&&ys[p]<ys[p+1]&&ys[p]<ys[p-2]&&ys[p]<ys[p+2]))continue;
    var q=p,lim=Math.round(150*U*(.5+li*.22)/step);while(q+lee>0&&q+lee<N-1&&(ys[q+lee]>=ys[q])&&Math.abs(q-p)<lim)q+=lee;if(Math.abs(q-p)<4)continue;
    var vx=xs[q],vy=ys[q],px0=xs[p],py0=ys[p];ctx.beginPath();ctx.moveTo(px0,py0);for(var w=p;w!==q;w+=lee)ctx.lineTo(xs[w+lee],ys[w+lee]);
    ctx.quadraticCurveTo((px0+vx)/2+(vx-px0)*.08,(py0+vy)/2+Math.abs(vy-py0)*.3+3*U,px0,py0+(vy-py0)*.04);ctx.closePath();ctx.fill()}
   /* hachures d'encre */
   ctx.strokeStyle=rgba(L?[40,66,110]:[180,204,230],.05+.03*li);ctx.lineWidth=.7;for(var hx=0;hx<W;hx+=11+li*3){var y0=crest(li,hx)+4+((hx*7)%9);ctx.beginPath();ctx.moveTo(hx,y0);ctx.lineTo(hx+14*U,y0+3*U);ctx.stroke()}
   ctx.restore();
   /* arête : or gravé + liseré lumineux côté éclairé */
   ctx.beginPath();for(var x2=0;x2<N;x2++){x2?ctx.lineTo(xs[x2],ys[x2]):ctx.moveTo(xs[x2],ys[x2])}ctx.strokeStyle=rgba([201,164,92],(.16+.22*(night*.6+.4*Math.max(0,1-Math.abs(alt)*2)))*(1-li*.15));ctx.lineWidth=1;ctx.stroke();
   if(lt>.03){ctx.strokeStyle=rgba(rim,.7*lt);ctx.lineWidth=1.5;for(var e=0;e<N-1;e++){if((ys[e+1]-ys[e])*lsd>0){ctx.beginPath();ctx.moveTo(xs[e],ys[e]);ctx.lineTo(xs[e+1],ys[e+1]);ctx.stroke()}}}
   if(li===2&&!lite){oasis(t,night,wind,ink,L,S,mn,moonL);camp(t,night,ink)}
   for(var ci=0;ci<cars.length;ci++){var cr=cars[ci];if(cr.lane!==li)continue;
    for(var k=0;k<cr.n+1;k++){var cxk=cr.x-cr.dir*k*cr.gap;if(cxk<-cr.s||cxk>W+cr.s)continue;
     var yk=crest(li,cxk)+2*U,sl=Math.atan2(crest(li,cxk+5)-crest(li,cxk-5),10)*.7,phk=t*(2.6+cr.sp*.02)+k*.9+cr.ph;
     for(var pass=lt>.05?0:1;pass<2;pass++){
      ctx.save();ctx.translate(cxk+(pass?0:lsd*1.2),yk+(pass?0:-1.1));if(cr.dir<0)ctx.scale(-1,1);ctx.rotate(cr.dir<0?-sl:sl);
      var cc2=pass?colC:rgba(rim,.6*lt);
      if(k===0)bedouin(ctx,0,0,cr.s*.98,phk,cc2);else if(k===cr.n&&cr.n>3&&cr.load)bedouin(ctx,0,0,cr.s*.98,phk,cc2);else camel(ctx,0,0,cr.s,phk,cc2,cr.load);ctx.restore()}}}
  ctx.restore()}
  /* lueur du soir sur l'avant-plan */
  ctx.fillStyle=L?'rgba(27,45,70,.07)':'rgba(3,9,20,.22)';ctx.fillRect(0,H*.72,W,H*.28);
  /* sable porté par le vent */
  var sc=L?[60,80,112]:[214,222,228],sa=(.12+.5*night)*(.5+.5*wind);ctx.lineCap='round';
  for(var p=0;p<sand.length;p++){var d=sand[p],vx=(d.v*wind*2.4+.25)*U*(.6+d.z);if(!reduce){d.x+=vx;d.y+=Math.sin(t*1.3+p)*.25-d.z*.05}if(d.x>W+10){d.x=-10;d.y=H*(.46+R()*.54)}
   ctx.strokeStyle=rgba(sc,sa*(.35+.65*d.z));ctx.lineWidth=d.r;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-vx*(3+4*wind),d.y+.4);ctx.stroke()}
  LV.grain(ctx,W,H,L);
  /* caravanes : déplacement, apparition aléatoire */
  if(!reduce){for(var m=cars.length-1;m>=0;m--){var c2=cars[m];c2.x+=c2.dir*c2.sp/30;if((c2.dir>0&&c2.x-c2.span>W+40)||(c2.dir<0&&c2.x+c2.span<-40))cars.splice(m,1)}
   nextCar-=1/30;if(nextCar<0&&cars.length<(calm?1:(lite?2:3))){spawn(false);nextCar=calm?5:lite?12+R()*20:(R()<.2?2+R()*3:7+R()*15)}}
 }
 function oasis(t,night,wind,ink,L,S,mn,moonL){var X0=W*(W>900?.3:.36),px=X0-OX[2],py=crest(2,X0)+H*.028,rx=Math.min(W*.15,210*U+40),ry=H*.013;
  ctx.fillStyle=L?'rgba(96,122,156,.75)':'rgba(120,146,176,.55)';ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,7);ctx.fill();
  ctx.strokeStyle=rgba([232,244,255],.15+.1*Math.sin(t*1.2));ctx.lineWidth=.8;for(var i=0;i<3;i++){ctx.beginPath();ctx.ellipse(px+Math.sin(t*.5+i)*rx*.2,py+(i-1)*ry*.5,rx*(.5-i*.1),ry*.3,0,0,Math.PI);ctx.stroke()}
  if(mn&&moonL>.05){var mx=clamp(mn.x,px-rx*.7,px+rx*.7),mg=ctx.createLinearGradient(0,py-ry,0,py+ry);mg.addColorStop(0,'rgba(236,244,255,'+.7*moonL+')');mg.addColorStop(1,'rgba(236,244,255,0)');ctx.fillStyle=mg;for(var r2=0;r2<4;r2++){ctx.fillRect(mx-rx*(.1-r2*.02)+Math.sin(t*1.7+r2)*3,py-ry*.6+r2*ry*.35,rx*(.2-r2*.04),1.4)}}
  var pc=rgba(ink,1),P=[[-.9,.95,-.2,1.0],[-.62,1.15,.12,1.1],[-.3,.8,-.1,1.4],[.35,1.05,.16,2.2],[.62,.9,-.14,2.6],[.92,1.2,.2,3.1]];
  for(var j=0;j<P.length;j++){var q=P[j],bx=px+q[0]*rx,by=py-ry*.1;palm(ctx,bx,by,q[1]*H*.135,q[2],t,q[3],wind,pc);ctx.globalAlpha=.25;ctx.save();ctx.translate(bx,by+ry*.3);ctx.scale(1,-.22);palm(ctx,0,0,q[1]*H*.135,q[2],t,q[3],wind,pc);ctx.restore();ctx.globalAlpha=1}
}
 function camp(t,night,ink){var X0=W*(W>900?.09:.12),cx=X0-OX[2],gy=crest(2,X0)+H*.012,s=30*U,pc=rgba(ink,1);
  var fl=night>.1?clamp(night*1.2,0,1)*(.75+.25*Math.sin(t*9)*Math.sin(t*5.3)):0,fx=cx+s*1.25,fy=gy+s*.06;
  if(fl>0){LV.wash(ctx,fx,fy-4*U,80*U,50*U,.3,[226,160,80],.28*fl,62,{rim:false,rough:1.3})}
  /* chameau au repos */
  camel(ctx,cx-s*1.55,gy+2,s*.85,0,pc,true);
  /* tente bédouine */
  ctx.fillStyle=pc;ctx.beginPath();ctx.moveTo(cx-s*.95,gy+1);ctx.lineTo(cx-s*.62,gy-s*.72);ctx.quadraticCurveTo(cx-s*.1,gy-s*.5,cx+s*.4,gy-s*.6);ctx.lineTo(cx+s*.92,gy+1);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(201,164,92,.7)';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(cx-s*.62,gy-s*.72);ctx.quadraticCurveTo(cx-s*.1,gy-s*.5,cx+s*.4,gy-s*.6);ctx.stroke();
  ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-s*.62,gy-s*.72);ctx.lineTo(cx-s*.62,gy-s*.95);ctx.moveTo(cx+s*.4,gy-s*.6);ctx.lineTo(cx+s*.4,gy-s*.82);ctx.stroke();
  if(fl>0){var og=ctx.createLinearGradient(0,gy-s*.5,0,gy);og.addColorStop(0,'rgba(255,196,110,'+.55*fl+')');og.addColorStop(1,'rgba(255,150,70,'+.9*fl+')');ctx.fillStyle=og;ctx.beginPath();ctx.moveTo(cx+s*.12,gy);ctx.lineTo(cx+s*.2,gy-s*.42);ctx.lineTo(cx+s*.62,gy-s*.4);ctx.lineTo(cx+s*.72,gy);ctx.closePath();ctx.fill()}
  /* silhouettes assises près du feu */
  ctx.fillStyle=pc;[[-1,.9],[1.1,.8]].forEach(function(o){var sx=fx+o[0]*s*.42,ss=s*.36*o[1];ctx.beginPath();ctx.ellipse(sx,fy-ss*.5,ss*.55,ss*.5,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(sx+.04*ss,fy-ss*1.18,ss*.24,0,7);ctx.fill()});
  if(fl>0){/* flammes, braises */
   [[1,.0],[.7,.8],[.55,-.9]].forEach(function(f,i){var hh=(9+4*Math.sin(t*11+i*2))*U*f[0]*1.3,wd=3.4*U*f[0];ctx.fillStyle=i===0?'rgba(255,170,70,'+.95*fl+')':'rgba(255,214,120,'+.9*fl+')';ctx.beginPath();ctx.moveTo(fx+f[1]*U*2-wd,fy);ctx.quadraticCurveTo(fx+f[1]*U*2-wd*.3,fy-hh*.55,fx+f[1]*U*2+Math.sin(t*8+i)*U,fy-hh);ctx.quadraticCurveTo(fx+f[1]*U*2+wd*.4,fy-hh*.5,fx+f[1]*U*2+wd,fy);ctx.closePath();ctx.fill()});
   ctx.fillStyle='rgba(255,246,210,'+.9*fl+')';ctx.beginPath();ctx.ellipse(fx,fy-2*U,1.4*U,3*U,0,0,7);ctx.fill();
   for(var e=0;e<6;e++){var k=((t*.35+e*.17)%1),ex=fx+Math.sin(t*2+e*2)*5*U+k*(e%2?7:-7)*U,ey=fy-6*U-k*38*U;ctx.fillStyle='rgba(255,190,100,'+.9*(1-k)*fl+')';ctx.fillRect(ex,ey,1.4,1.4)}}
  ctx.strokeStyle=pc;ctx.lineWidth=Math.max(1.4,2*U);ctx.beginPath();ctx.moveTo(fx-5*U,fy+1);ctx.lineTo(fx+5*U,fy-1);ctx.moveTo(fx-5*U,fy-1);ctx.lineTo(fx+5*U,fy+1);ctx.stroke()}
 size();for(var z=0;z<(calm?1:2);z++)spawn(true);nextCar=3+R()*5;
 var lastRW=0,lastRH=0;var ro=window.ResizeObserver?new ResizeObserver(function(){var r=host.getBoundingClientRect();if(lastRW&&Math.round(r.width)===lastRW&&Math.abs(r.height-lastRH)<200)return;lastRW=Math.round(r.width);lastRH=r.height;size()}):null;if(ro)ro.observe(host);else addEventListener('resize',size);
 cv.__btDesert={draw:function(){frame(performance.now())},stop:function(){removeEventListener('scroll',onScroll);dead=true;ro&&ro.disconnect()}};
 LV.reveal(cv);
 if(reduce){frame(performance.now());return}
 var fn=function(now){if(!cv.isConnected){dead=true;return}frame(now)};
 if(window.__btAni)window.__btAni.add(cv,fn);else{var last=0,loop=function(n){if(dead||!cv.isConnected)return;requestAnimationFrame(loop);if(document.hidden||n-last<33)return;last=n;frame(n)};requestAnimationFrame(loop)}
}
window.btDesertInit=function(){[].forEach.call(document.querySelectorAll('canvas[data-desert]'),mount)};
window.BaytDesert={mount:mount,camel:camel,bedouin:bedouin,palm:palm};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btDesertInit);else window.btDesertInit();
})();
