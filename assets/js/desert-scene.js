/* Scène du désert « Encre de nuit » : dunes, oasis, caravanes de chameaux menées par des bédouins en silhouette (aucun visage),
   cycle jour/nuit selon l'heure locale, vraie phase de lune, étoiles, vent et grains de sable.
   Montage : <canvas class="desert" data-desert></canvas>. Passe par le planificateur partagé window.__btAni (30 i/s, pause hors écran).
   Essais : ?h=21.5 (heure) ?lune=0.5 (phase) ?vitesse=600 (temps accéléré). */
(function(){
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
  var g=ctx.createLinearGradient(0,0,0,H);if(L){g.addColorStop(0,'#E8EEF3');g.addColorStop(1,'#D6E0EA')}else{g.addColorStop(0,'#071428');g.addColorStop(.6,'#0B1E36');g.addColorStop(1,'#10294a')}ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(var i=0;i<fstars.length;i++){var s=fstars[i],tw=.5+.5*Math.sin(t*s.s+s.p);ctx.fillStyle=L?'rgba(30,63,110,'+(.1+.22*tw)+')':(s.g?'rgba(232,196,120,'+(.25+.6*tw)+')':'rgba(232,238,242,'+(.2+.65*tw)+')');ctx.beginPath();ctx.arc(s.x,s.y-SY*.03*(.5+s.r),s.r,0,7);ctx.fill()}}
 function frame(now){
  if(dead||!cv.isConnected){dead=true;return}
  if(starsOnly&&MQ.matches){starsFrame(now);return}
  var t=(now-t0)/1000,h=nowH(t),L=document.documentElement.dataset.theme==='light',S=skyAt(h,SR[0],SR[1],L),alt=dayness(h,SR[0],SR[1]),night=1-sstep(-.12,.2,alt),day=1-night,hzS=H*.42;
  ctx.clearRect(0,0,W,H);
  var g=ctx.createLinearGradient(0,0,0,H*.55);g.addColorStop(0,rgba(S[0],1));g.addColorStop(.55,rgba(S[1],1));g.addColorStop(1,rgba(S[2],1));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  /* étoiles */
  if(night>.04){for(var i=0;i<stars.length;i++){var s=stars[i],tw=.55+.45*Math.sin(t*s.s+s.p);ctx.fillStyle=s.g?rgba([232,196,120],night*tw):rgba([232,238,242],night*.9*tw);ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();
    if(s.r>1.05){ctx.fillStyle=rgba([232,238,242],night*.22*tw);ctx.fillRect(s.x-3,s.y-.4,6,.8);ctx.fillRect(s.x-.4,s.y-3,.8,6)}}
   if(night>.7&&!reduce&&!calm){nextShoot-=1/30;if(!shoot&&nextShoot<0){shoot={x:W*(.15+R()*.6),y:H*(.05+R()*.2),t:0};nextShoot=18+R()*30}
    if(shoot){shoot.t+=1/30;var k=shoot.t/.9;if(k>1)shoot=null;else{var x=shoot.x+k*200*U,y=shoot.y+k*80*U,gr=ctx.createLinearGradient(x,y,x-100*U,y-40*U);gr.addColorStop(0,'rgba(255,248,225,'+.9*(1-k)+')');gr.addColorStop(1,'rgba(255,248,225,0)');ctx.strokeStyle=gr;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-100*U,y-40*U);ctx.stroke()}}}}
  /* lune (vraie phase) et soleil */
  var tm=(12+24*PH)%24;function body(rise,set){var p=(h-rise)/(set-rise);if(p<0)p=(h+24-rise)/(set-rise);if(p<0||p>1)return null;var a=Math.sin(Math.PI*p);return{a:a,x:W*(.12+.76*p),y:hzS-a*hzS*.82}}
  var mn=body(tm-6.2,tm+6.2)||body(tm+24-6.2,tm+24+6.2);
  if(mn){ctx.globalAlpha=sstep(0,.12,mn.a)*(.3+.7*night);drawMoon(ctx,mn.x,mn.y,clamp(30*U,20,36),PH,.4+night*.6,L?[250,246,230]:[246,238,214],[20,40,72]);ctx.globalAlpha=1}
  var sun=body(SR[0],SR[1]);
  if(sun){var low=1-sun.a,warm=mixc([255,238,186],[244,150,72],clamp(low*1.2,0,1)),r=clamp(26*U,18,32),ga=sstep(0,.05,sun.a);
   var gl=ctx.createRadialGradient(sun.x,sun.y,r*.5,sun.x,sun.y,r*8);gl.addColorStop(0,rgba(warm,.6*ga));gl.addColorStop(.35,rgba(warm,.16*ga));gl.addColorStop(1,rgba(warm,0));ctx.fillStyle=gl;ctx.beginPath();ctx.arc(sun.x,sun.y,r*8,0,7);ctx.fill();
   ctx.globalAlpha=ga;ctx.fillStyle=rgba(mixc(warm,[255,248,225],.35),1);ctx.beginPath();ctx.arc(sun.x,sun.y,r,0,7);ctx.fill();ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=1.2;ctx.stroke();ctx.globalAlpha=1;
   var hg=ctx.createRadialGradient(sun.x,H*.64,0,sun.x,H*.64,W*.6);hg.addColorStop(0,rgba(mixc(S[2],[255,190,110],.6),.35*Math.pow(low,1.4)));hg.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=hg;ctx.fillRect(0,H*.2,W,H*.5)}
  /* voiles de nuages minces */
  var cc=L?[255,255,255]:mixc(S[1],S[2],.5);for(var q=0;q<3;q++){var cx0=((q*.37+t*.004*(1+q*.4))%1.5-.25)*W,cy0=H*(.16+q*.1),rx=W*(.24+q*.05);ctx.save();ctx.translate(cx0,cy0);ctx.scale(1,.08);var cg=ctx.createRadialGradient(0,0,0,0,0,rx);cg.addColorStop(0,rgba(cc,(.1+.28*day)*(L?1.2:1)));cg.addColorStop(1,rgba(cc,0));ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,rx,0,7);ctx.fill();ctx.restore()}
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
  var hz=ctx.createLinearGradient(0,H*.26,0,H*.5);hz.addColorStop(0,'rgba(0,0,0,0)');hz.addColorStop(.7,rgba(rim,.2*lt));hz.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=hz;ctx.fillRect(0,H*.26,W,H*.24);
  var colC=L?rgba(mixc(S[2],[28,42,70],.88),.95):rgba(mixc(S[2],[2,6,14],.9),1);
  for(var li=0;li<4;li++){
   ctx.save();ctx.translate(0,-SY*PYF[li]);
   var step=6,N=Math.ceil(W/step)+2,ys=[],xs=[],miny=1e9;for(var xi=0;xi<N;xi++){var xx=xi*step;xs.push(xx);var yy0=crest(li,xx);ys.push(yy0);if(yy0<miny)miny=yy0}
   var dBase=L?mixc(S[2],[60,84,128],.25+li*.2):mixc(S[2],[5,14,30],.45+li*.18),dT=mixc(dBase,NT[li],night);
   var fg=ctx.createLinearGradient(0,miny,0,H);fg.addColorStop(0,rgba(dT,1));fg.addColorStop(.5,rgba(mixc(dT,[5,12,26],.55),1));fg.addColorStop(1,rgba(mixc(dT,[3,8,18],.8),1));
   ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(0,H+200);for(var a1=0;a1<N;a1++)ctx.lineTo(xs[a1],ys[a1]);ctx.lineTo(W+step,H+200);ctx.closePath();ctx.fill();
   ctx.save();ctx.clip();
   /* reflet de lumière sur le dessus des dunes */
   var bh=H*.11,sg=ctx.createRadialGradient(lx,miny,0,lx,miny,W*.85);sg.addColorStop(0,rgba(rim,.34*lt));sg.addColorStop(1,rgba(rim,0));
   ctx.fillStyle=sg;ctx.beginPath();for(var b1=0;b1<N;b1++)ctx.lineTo(xs[b1],ys[b1]);for(var b2=N-1;b2>=0;b2--)ctx.lineTo(xs[b2],ys[b2]+bh);ctx.closePath();ctx.fill();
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
  var vg=ctx.createLinearGradient(0,H*.55,0,H);vg.addColorStop(0,'rgba(8,18,36,0)');vg.addColorStop(1,'rgba(8,18,36,'+(L?.18:.4)+')');ctx.fillStyle=vg;ctx.fillRect(0,H*.55,W,H*.45);
  /* sable porté par le vent */
  var sc=L?[190,160,110]:[232,205,150],sa=(.12+.5*night)*(.5+.5*wind);ctx.lineCap='round';
  for(var p=0;p<sand.length;p++){var d=sand[p],vx=(d.v*wind*2.4+.25)*U*(.6+d.z);if(!reduce){d.x+=vx;d.y+=Math.sin(t*1.3+p)*.25-d.z*.05}if(d.x>W+10){d.x=-10;d.y=H*(.46+R()*.54)}
   ctx.strokeStyle=rgba(sc,sa*(.35+.65*d.z));ctx.lineWidth=d.r;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-vx*(3+4*wind),d.y+.4);ctx.stroke()}
  /* caravanes : déplacement, apparition aléatoire */
  if(!reduce){for(var m=cars.length-1;m>=0;m--){var c2=cars[m];c2.x+=c2.dir*c2.sp/30;if((c2.dir>0&&c2.x-c2.span>W+40)||(c2.dir<0&&c2.x+c2.span<-40))cars.splice(m,1)}
   nextCar-=1/30;if(nextCar<0&&cars.length<(calm?1:(lite?2:3))){spawn(false);nextCar=calm?5:lite?12+R()*20:(R()<.2?2+R()*3:7+R()*15)}}
 }
 function oasis(t,night,wind,ink,L,S,mn,moonL){var X0=W*(W>900?.3:.36),px=X0-OX[2],py=crest(2,X0)+H*.028,rx=Math.min(W*.15,210*U+40),ry=H*.013;
  var wg=ctx.createLinearGradient(0,py-ry,0,py+ry);wg.addColorStop(0,rgba(mixc(mixc(S[1],[200,225,240],L?.5:.25),[110,160,215],night*.55),.95));wg.addColorStop(1,rgba(mixc(S[0],[30,60,100],.5),.95));
  ctx.fillStyle=wg;ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,7);ctx.fill();
  ctx.strokeStyle=rgba([232,244,255],.15+.1*Math.sin(t*1.2));ctx.lineWidth=.8;for(var i=0;i<3;i++){ctx.beginPath();ctx.ellipse(px+Math.sin(t*.5+i)*rx*.2,py+(i-1)*ry*.5,rx*(.5-i*.1),ry*.3,0,0,Math.PI);ctx.stroke()}
  if(mn&&moonL>.05){var mx=clamp(mn.x,px-rx*.7,px+rx*.7),mg=ctx.createLinearGradient(0,py-ry,0,py+ry);mg.addColorStop(0,'rgba(236,244,255,'+.7*moonL+')');mg.addColorStop(1,'rgba(236,244,255,0)');ctx.fillStyle=mg;for(var r2=0;r2<4;r2++){ctx.fillRect(mx-rx*(.1-r2*.02)+Math.sin(t*1.7+r2)*3,py-ry*.6+r2*ry*.35,rx*(.2-r2*.04),1.4)}}
  var pc=rgba(ink,1),P=[[-.9,.95,-.2,1.0],[-.62,1.15,.12,1.1],[-.3,.8,-.1,1.4],[.35,1.05,.16,2.2],[.62,.9,-.14,2.6],[.92,1.2,.2,3.1]];
  for(var j=0;j<P.length;j++){var q=P[j],bx=px+q[0]*rx,by=py-ry*.1;palm(ctx,bx,by,q[1]*H*.135,q[2],t,q[3],wind,pc);ctx.globalAlpha=.25;ctx.save();ctx.translate(bx,by+ry*.3);ctx.scale(1,-.22);palm(ctx,0,0,q[1]*H*.135,q[2],t,q[3],wind,pc);ctx.restore();ctx.globalAlpha=1}
}
 function camp(t,night,ink){var X0=W*(W>900?.09:.12),cx=X0-OX[2],gy=crest(2,X0)+H*.012,s=30*U,pc=rgba(ink,1);
  var fl=night>.1?clamp(night*1.2,0,1)*(.75+.25*Math.sin(t*9)*Math.sin(t*5.3)):0,fx=cx+s*1.25,fy=gy+s*.06;
  if(fl>0){ctx.save();ctx.globalCompositeOperation='lighter';var g1=ctx.createRadialGradient(fx,fy-4*U,0,fx,fy-4*U,90*U);g1.addColorStop(0,'rgba(255,170,80,'+.55*fl+')');g1.addColorStop(.4,'rgba(255,140,60,'+.18*fl+')');g1.addColorStop(1,'rgba(255,140,60,0)');ctx.fillStyle=g1;ctx.beginPath();ctx.arc(fx,fy-4*U,90*U,0,7);ctx.fill();ctx.restore()}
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
 if(reduce){frame(performance.now());return}
 var fn=function(now){if(!cv.isConnected){dead=true;return}frame(now)};
 if(window.__btAni)window.__btAni.add(cv,fn);else{var last=0,loop=function(n){if(dead||!cv.isConnected)return;requestAnimationFrame(loop);if(document.hidden||n-last<33)return;last=n;frame(n)};requestAnimationFrame(loop)}
}
window.btDesertInit=function(){[].forEach.call(document.querySelectorAll('canvas[data-desert]'),mount)};
window.BaytDesert={mount:mount,camel:camel,bedouin:bedouin,palm:palm};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btDesertInit);else window.btDesertInit();
})();
