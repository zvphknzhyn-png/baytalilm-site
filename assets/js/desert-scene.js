/* Scène du désert « Encre de nuit » : dunes, oasis, caravanes de chameaux menées par des bédouins en silhouette (aucun visage),
   cycle jour/nuit selon l'heure locale, vraie phase de lune, étoiles, vent et grains de sable.
   Montage : <canvas class="desert" data-desert></canvas>. Passe par le planificateur partagé window.__btAni (30 i/s, pause hors écran).
   Essais : ?h=21.5 (heure) ?lune=0.5 (phase) ?vitesse=600 (temps accéléré). */
(function(){
var Q=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))},mixn=function(a,b,t){return a+(b-a)*t},sstep=function(a,b,v){var t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
var mixc=function(a,b,t){return[mixn(a[0],b[0],t),mixn(a[1],b[1],t),mixn(a[2],b[2],t)]};
var rgba=function(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')'};
function moonPhase(){if(Q.has('lune'))return parseFloat(Q.get('lune'));var jd=Date.now()/864e5+2440587.5;return(((jd-2451550.1)/29.530588853)%1+1)%1}
function sunTimes(){var d=new Date(),doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),decl=23.44*Math.sin(2*Math.PI*(doy-81)/365)*Math.PI/180,lat=34*Math.PI/180;
 var dl=24/Math.PI*Math.acos(clamp(-Math.tan(lat)*Math.tan(decl),-1,1));return[12.4-dl/2,12.4+dl/2]}
var PAL={night:[[4,10,24],[8,22,46],[20,40,72]],dawn:[[22,38,78],[104,86,122],[238,152,100]],rise:[[64,112,172],[222,172,150],[255,204,124]],day:[[70,140,205],[140,190,230],[218,234,246]],gold:[[58,98,160],[236,172,122],[255,172,82]],dusk:[[24,34,76],[122,72,100],[236,112,72]]};
function skyAt(h,SR,SS,L){var K=[[SR-1.6,'night'],[SR-.6,'dawn'],[SR+.2,'rise'],[SR+2.6,'day'],[SS-2.4,'day'],[SS-.8,'gold'],[SS+.05,'dusk'],[SS+1.3,'night']],a,b;
 if(h<K[0][0]){a=K[K.length-1];b=K[0];h+=24;var a0=a[0]-24;return mixP(PAL[a[1]],PAL[b[1]],clamp((h-24-a0)/(b[0]-a0),0,1),L,a0)}
 for(var i=0;i<K.length-1;i++){if(h>=K[i][0]&&h<K[i+1][0]){a=K[i];b=K[i+1];return mixP(PAL[a[1]],PAL[b[1]],(h-a[0])/(b[0]-a[0]),L)}}
 return mixP(PAL.night,PAL.night,0,L)}
function mixP(A,B,t,L){t=t*t*(3-2*t);var o=[];for(var i=0;i<3;i++){var c=mixc(A[i],B[i],t);if(L)c=mixc(c,[168,190,214],.2);o.push(c)}return o}
function dayness(h,SR,SS){var p=(h-SR)/(SS-SR);if(p<0||p>1)return-.3;return Math.sin(Math.PI*p)}
function drawMoon(c,x,y,r,phi,glow,lit,dark){
 var g=c.createRadialGradient(x,y,r*.6,x,y,r*4.2);g.addColorStop(0,rgba(lit,.3*glow));g.addColorStop(1,rgba(lit,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*4.2,0,7);c.fill();
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(dark,.5);c.fill();
 var ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);for(var i=0;i<=30;i++){var t=i/30*Math.PI;c.lineTo(k*r*Math.sin(t),r*Math.cos(t))}
 c.closePath();c.fillStyle=rgba(lit,1);c.fill();c.restore()}
function camel(c,x,y,s,ph,col,load){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 var sw=Math.sin(ph)*.075*s,sw2=Math.sin(ph+Math.PI)*.075*s;c.lineWidth=Math.max(1,s*.06);
 c.beginPath();c.moveTo(.22*s,-.5*s);c.lineTo(.22*s+sw,0);c.moveTo(.14*s,-.5*s);c.lineTo(.14*s+sw2,0);c.moveTo(-.24*s,-.5*s);c.lineTo(-.24*s+sw2,0);c.moveTo(-.32*s,-.5*s);c.lineTo(-.32*s+sw,0);c.stroke();
 c.beginPath();c.ellipse(-.02*s,-.58*s,.4*s,.15*s,0,0,7);c.fill();c.beginPath();c.ellipse(-.08*s,-.76*s,.13*s,.1*s,0,0,7);c.fill();
 if(load){c.beginPath();c.moveTo(-.28*s,-.7*s);c.lineTo(.12*s,-.7*s);c.lineTo(.1*s,-.92*s);c.lineTo(-.24*s,-.9*s);c.closePath();c.fill()}
 c.lineWidth=Math.max(1.4,s*.1);c.beginPath();c.moveTo(.3*s,-.62*s);c.quadraticCurveTo(.46*s,-.74*s,.5*s,-.98*s);c.stroke();
 c.beginPath();c.ellipse(.55*s,-1*s,.1*s,.05*s,.35,0,7);c.fill();
 c.lineWidth=Math.max(.8,s*.04);c.beginPath();c.moveTo(-.4*s,-.62*s);c.quadraticCurveTo(.46*-s,-.5*s,-.43*s,-.38*s);c.stroke();c.restore()}
function bedouin(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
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
 var dpr=Math.min(devicePixelRatio||1,1.5),W=0,H=0,U=1,t0=performance.now(),seed=17,stars=[],sand=[],cars=[],nextCar=0,shoot=null,nextShoot=12,dead=false;
 var rnd=function(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646},R=Math.random;
 var SR=sunTimes(),PH=moonPhase(),speed=Q.has('vitesse')?parseFloat(Q.get('vitesse')):1,startH=Q.has('h')?parseFloat(Q.get('h')):null;
 var ph1=[rnd()*6,rnd()*6,rnd()*6],ph2=[rnd()*6,rnd()*6,rnd()*6];
 function nowH(t){var d=new Date(),h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;if(startH!=null)h=startH;return((h+t*speed/3600)%24+24)%24}
 var LAY=[{b:.60,a:.045,k:[.0075,.019],s:.42},{b:.71,a:.07,k:[.0058,.014],s:.8},{b:.86,a:.085,k:[.0046,.011],s:1.3}];
 function crest(i,x){var L=LAY[i];return H*L.b-H*L.a*(.5+.32*Math.sin(x*L.k[0]/U+ph1[i])+.18*Math.sin(x*L.k[1]/U+ph2[i]))}
 function size(){var r=host.getBoundingClientRect();W=Math.max(2,Math.round(r.width));H=Math.max(2,Math.round(r.height));cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);U=clamp(Math.min(W,H*.85)/620,.55,1.25);
  seed=29;stars=[];var n=Math.round(clamp(W*H/5200,60,170));for(var i=0;i<n;i++)stars.push({x:rnd()*W,y:rnd()*H*.56,r:.4+rnd()*1.1,p:rnd()*6.3,s:.6+rnd()*1.8,g:rnd()<.14});
  sand=[];var m=Math.round(clamp(W*H/7000,34,90));for(var j=0;j<m;j++)sand.push({x:R()*W,y:H*(.5+R()*.5),v:.6+R()*1.2,r:.5+R()*1.1,z:R()});}
 function spawn(init){var lane=R()<.38?0:(R()<.72?1:2),n=3+((R()*4)|0),dir=R()<.5?-1:1,s=22*U*LAY[lane].s,gap=s*(.95+R()*.25),span=gap*(n+1);
  var sp=(6+R()*18)*U*LAY[lane].s*(.8+R()*.5);var x=init?W*(.12+R()*.6):(dir>0?-span-30:W+span+30);
  cars.push({lane:lane,dir:dir,n:n,s:s,gap:gap,span:span,sp:sp,x:x,ph:R()*6,load:R()<.6,t:0})}
 function frame(now){
  if(dead||!cv.isConnected){dead=true;return}
  var t=(now-t0)/1000,h=nowH(t),L=document.documentElement.dataset.theme==='light',S=skyAt(h,SR[0],SR[1],L),alt=dayness(h,SR[0],SR[1]),night=1-sstep(-.12,.2,alt),day=1-night,hzS=H*.62;
  ctx.clearRect(0,0,W,H);
  var g=ctx.createLinearGradient(0,0,0,H*.74);g.addColorStop(0,rgba(S[0],1));g.addColorStop(.55,rgba(S[1],1));g.addColorStop(1,rgba(S[2],1));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  /* étoiles */
  if(night>.04){for(var i=0;i<stars.length;i++){var s=stars[i],tw=.55+.45*Math.sin(t*s.s+s.p);ctx.fillStyle=s.g?rgba([232,196,120],night*tw):rgba([232,238,242],night*.9*tw);ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();
    if(s.r>1.05){ctx.fillStyle=rgba([232,238,242],night*.22*tw);ctx.fillRect(s.x-3,s.y-.4,6,.8);ctx.fillRect(s.x-.4,s.y-3,.8,6)}}
   if(night>.7&&!reduce){nextShoot-=1/30;if(!shoot&&nextShoot<0){shoot={x:W*(.15+R()*.6),y:H*(.05+R()*.2),t:0};nextShoot=18+R()*30}
    if(shoot){shoot.t+=1/30;var k=shoot.t/.9;if(k>1)shoot=null;else{var x=shoot.x+k*200*U,y=shoot.y+k*80*U,gr=ctx.createLinearGradient(x,y,x-100*U,y-40*U);gr.addColorStop(0,'rgba(255,248,225,'+.9*(1-k)+')');gr.addColorStop(1,'rgba(255,248,225,0)');ctx.strokeStyle=gr;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-100*U,y-40*U);ctx.stroke()}}}}
  /* lune (vraie phase) et soleil */
  var tm=(12+24*PH)%24;function body(rise,set){var p=(h-rise)/(set-rise);if(p<0)p=(h+24-rise)/(set-rise);if(p<0||p>1)return null;var a=Math.sin(Math.PI*p);return{a:a,x:W*(.12+.76*p),y:hzS-a*hzS*.82}}
  var mn=body(tm-6.2,tm+6.2)||body(tm+24-6.2,tm+24+6.2);
  if(mn){ctx.globalAlpha=sstep(0,.12,mn.a)*(.3+.7*night);drawMoon(ctx,mn.x,mn.y,clamp(22*U,16,28),PH,.4+night*.6,L?[250,246,230]:[246,238,214],[20,40,72]);ctx.globalAlpha=1}
  var sun=body(SR[0],SR[1]);
  if(sun){var low=1-sun.a,warm=mixc([255,238,186],[244,150,72],clamp(low*1.2,0,1)),r=clamp(26*U,18,32),ga=sstep(0,.05,sun.a);
   var gl=ctx.createRadialGradient(sun.x,sun.y,r*.5,sun.x,sun.y,r*8);gl.addColorStop(0,rgba(warm,.6*ga));gl.addColorStop(.35,rgba(warm,.16*ga));gl.addColorStop(1,rgba(warm,0));ctx.fillStyle=gl;ctx.beginPath();ctx.arc(sun.x,sun.y,r*8,0,7);ctx.fill();
   ctx.globalAlpha=ga;ctx.fillStyle=rgba(mixc(warm,[255,248,225],.35),1);ctx.beginPath();ctx.arc(sun.x,sun.y,r,0,7);ctx.fill();ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=1.2;ctx.stroke();ctx.globalAlpha=1;
   var hg=ctx.createRadialGradient(sun.x,H*.64,0,sun.x,H*.64,W*.6);hg.addColorStop(0,rgba(mixc(S[2],[255,190,110],.6),.35*Math.pow(low,1.4)));hg.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=hg;ctx.fillRect(0,H*.2,W,H*.5)}
  /* voiles de nuages minces */
  var cc=L?[255,255,255]:mixc(S[1],S[2],.5);for(var q=0;q<3;q++){var cx0=((q*.37+t*.004*(1+q*.4))%1.5-.25)*W,cy0=H*(.16+q*.1),rx=W*(.24+q*.05);ctx.save();ctx.translate(cx0,cy0);ctx.scale(1,.08);var cg=ctx.createRadialGradient(0,0,0,0,0,rx);cg.addColorStop(0,rgba(cc,(.1+.28*day)*(L?1.2:1)));cg.addColorStop(1,rgba(cc,0));ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,rx,0,7);ctx.fill();ctx.restore()}
  /* vent : rafales */
  var wind=.45+.35*Math.sin(t*.27)+.35*Math.max(0,Math.sin(t*.11+1.3)*Math.sin(t*.43));
  var ink=L?mixc(S[2],[40,56,92],.7):mixc(S[2],[3,8,18],.82),dune=function(i){return L?mixc(S[2],[60,84,128],.25+i*.2):mixc(S[2],[5,14,30],.45+i*.18)};
  /* couches : dunes + caravanes */
  for(var li=0;li<3;li++){
   var dc=dune(li);ctx.fillStyle=rgba(dc,1);ctx.beginPath();ctx.moveTo(0,H);for(var x=0;x<=W+8;x+=8)ctx.lineTo(x,crest(li,x));ctx.lineTo(W+8,H);ctx.closePath();ctx.fill();
   /* arête dorée gravée */
   ctx.beginPath();for(var x2=0;x2<=W+8;x2+=8){var yy=crest(li,x2);x2?ctx.lineTo(x2,yy):ctx.moveTo(x2,yy)}ctx.strokeStyle=rgba([201,164,92],(.14+.22*(night*.6+.4*Math.max(0,1-Math.abs(alt)*2)))*(1-li*.18));ctx.lineWidth=1;ctx.stroke();
   /* hachures d'encre sur la pente */
   ctx.strokeStyle=rgba(L?[40,66,110]:[180,204,230],.05+.03*li);ctx.lineWidth=.7;for(var hx=0;hx<W;hx+=11+li*3){var y0=crest(li,hx)+4+((hx*7)%9);ctx.beginPath();ctx.moveTo(hx,y0);ctx.lineTo(hx+14*U,y0+3*U);ctx.stroke()}
   if(li===1)oasis(t,night,wind,ink,L,S);
   var colC=L?rgba(mixc(S[2],[28,42,70],.88),.95):rgba(mixc(S[2],[2,6,14],.9),1);
   for(var ci=0;ci<cars.length;ci++){var cr=cars[ci];if(cr.lane!==li)continue;
    for(var k=0;k<cr.n+1;k++){var cxk=cr.x-cr.dir*k*cr.gap,idx=cxk;if(cxk<-cr.s||cxk>W+cr.s)continue;
     var yk=crest(li,cxk)+2*U,sl=Math.atan2(crest(li,cxk+5)-crest(li,cxk-5),10)*.7,phk=t*(2.6+cr.sp*.02)+k*.9+cr.ph;
     ctx.save();ctx.translate(cxk,yk);if(cr.dir<0)ctx.scale(-1,1);ctx.rotate(cr.dir<0?-sl:sl);
     if(k===0)bedouin(ctx,0,0,cr.s*.98,phk,colC);else if(k===cr.n&&cr.n>3&&cr.load)bedouin(ctx,0,0,cr.s*.98,phk,colC);else camel(ctx,0,0,cr.s,phk,colC,cr.load);ctx.restore()}}
  }
  /* lueur du soir sur l'avant-plan */
  var vg=ctx.createLinearGradient(0,H*.6,0,H);vg.addColorStop(0,'rgba(8,18,36,0)');vg.addColorStop(1,'rgba(8,18,36,'+(L?.18:.4)+')');ctx.fillStyle=vg;ctx.fillRect(0,H*.6,W,H*.4);
  /* sable porté par le vent */
  var sc=L?[190,160,110]:[232,205,150],sa=(.12+.5*night)*(.5+.5*wind);ctx.lineCap='round';
  for(var p=0;p<sand.length;p++){var d=sand[p],vx=(d.v*wind*2.4+.25)*U*(.6+d.z);if(!reduce){d.x+=vx;d.y+=Math.sin(t*1.3+p)*.25-d.z*.05}if(d.x>W+10){d.x=-10;d.y=H*(.46+R()*.54)}
   ctx.strokeStyle=rgba(sc,sa*(.35+.65*d.z));ctx.lineWidth=d.r;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-vx*(3+4*wind),d.y+.4);ctx.stroke()}
  /* caravanes : déplacement, apparition aléatoire */
  if(!reduce){for(var m=cars.length-1;m>=0;m--){var c2=cars[m];c2.x+=c2.dir*c2.sp/30;if((c2.dir>0&&c2.x-c2.span>W+40)||(c2.dir<0&&c2.x+c2.span<-40))cars.splice(m,1)}
   nextCar-=1/30;if(nextCar<0&&cars.length<3){spawn(false);nextCar=R()<.2?2+R()*3:7+R()*15}}
 }
 function oasis(t,night,wind,ink,L,S){var px=W*.74,py=crest(1,px)+H*.075,rx=W*.17,ry=H*.016;
  var wg=ctx.createLinearGradient(0,py-ry,0,py+ry);wg.addColorStop(0,rgba(mixc(S[1],[200,225,240],L?.5:.2),.95));wg.addColorStop(1,rgba(mixc(S[0],[30,60,100],.5),.95));
  ctx.fillStyle=wg;ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,7);ctx.fill();
  ctx.strokeStyle=rgba([232,244,255],.15+.1*Math.sin(t*1.2));ctx.lineWidth=.8;for(var i=0;i<3;i++){ctx.beginPath();ctx.ellipse(px+Math.sin(t*.5+i)*rx*.2,py+(i-1)*ry*.5,rx*(.5-i*.1),ry*.3,0,0,Math.PI);ctx.stroke()}
  var pc=rgba(ink,1),P=[[-.9,.95,-.2,1.0],[-.62,1.15,.12,1.1],[-.3,.8,-.1,1.4],[.35,1.05,.16,2.2],[.62,.9,-.14,2.6],[.92,1.2,.2,3.1]];
  for(var j=0;j<P.length;j++){var q=P[j],bx=px+q[0]*rx,by=py-ry*.2;palm(ctx,bx,by,q[1]*H*.17,q[2],t,q[3],wind,pc);ctx.globalAlpha=.25;ctx.save();ctx.translate(bx,by+ry*.3);ctx.scale(1,-.22);palm(ctx,0,0,q[1]*H*.17,q[2],t,q[3],wind,pc);ctx.restore();ctx.globalAlpha=1}
  if(night>.2){var fl=night*(.7+.3*Math.sin(t*9)*Math.sin(t*5.3));var fx=px-rx*.08,fy=py+ry*.8;var fg=ctx.createRadialGradient(fx,fy,0,fx,fy,50*U);fg.addColorStop(0,'rgba(255,196,110,'+.6*fl+')');fg.addColorStop(1,'rgba(255,196,110,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,50*U,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,226,150,'+.95*fl+')';ctx.beginPath();ctx.ellipse(fx,fy,2.4*U,3.4*U,0,0,7);ctx.fill();
   [[-.5,1],[.5,.8]].forEach(function(tt){var tx=fx+tt[0]*rx*.5,s=13*U*tt[1];ctx.fillStyle=pc;ctx.beginPath();ctx.moveTo(tx-s,fy);ctx.lineTo(tx,fy-s*1.05);ctx.lineTo(tx+s,fy);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,214,130,'+.8*fl+')';ctx.fillRect(tx-s*.15,fy-s*.5,s*.3,s*.5)})}}
 size();for(var z=0;z<2;z++)spawn(true);nextCar=3+R()*5;
 var ro=window.ResizeObserver?new ResizeObserver(function(){size()}):null;if(ro)ro.observe(host);else addEventListener('resize',size);
 cv.__btDesert={draw:function(){frame(performance.now())},stop:function(){dead=true;ro&&ro.disconnect()}};
 if(reduce){frame(performance.now());return}
 var fn=function(now){if(!cv.isConnected){dead=true;return}frame(now)};
 if(window.__btAni)window.__btAni.add(cv,fn);else{var last=0,loop=function(n){if(dead||!cv.isConnected)return;requestAnimationFrame(loop);if(document.hidden||n-last<33)return;last=n;frame(n)};requestAnimationFrame(loop)}
}
window.btDesertInit=function(){[].forEach.call(document.querySelectorAll('canvas[data-desert]'),mount)};
window.BaytDesert={mount:mount,camel:camel,bedouin:bedouin,palm:palm};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btDesertInit);else window.btDesertInit();
})();
