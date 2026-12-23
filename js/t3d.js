/* Rondônia em relevo 3D: cena navegável (WebGL) */
(function(){
const root=document.getElementById('t3');if(!root)return;
const cv=root.querySelector('#t3gl'),ov=root.querySelector('#t3ov'),stage=root.querySelector('.t3stage');
const G=window.ROGEO;
const gl=cv.getContext('webgl',{antialias:true,premultipliedAlpha:false,alpha:true});
if(!gl||!G){root.classList.add('t3fb');return}
const ctx=ov.getContext('2d');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const MW=740,MH=620,NX=240,NY=201,HS=.095;
/* ---------- utilidades de matriz ---------- */
const M4={
 per(f,a,n,fa){const t=1/Math.tan(f/2),r=1/(n-fa);return[t/a,0,0,0,0,t,0,0,0,0,(n+fa)*r,-1,0,0,2*n*fa*r,0]},
 look(e,c,u){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);
  let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);
  const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1]},
 mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
};
/* ---------- shaders ---------- */
const VS=`attribute vec3 p;attribute vec2 uv;attribute vec3 n;uniform mat4 mvp;varying vec2 vU;varying vec3 vN;varying float vD;
void main(){vU=uv;vN=n;gl_Position=mvp*vec4(p,1.);vD=gl_Position.w;}`;
const FS=`precision mediump float;varying vec2 vU;varying vec3 vN;varying float vD;
uniform sampler2D tx,hm;uniform float wl,hz,tm,hl;uniform vec3 L;
void main(){vec3 c=texture2D(tx,vU).rgb;vec4 h=texture2D(hm,vU);float ins=h.b,e=h.r,pr=h.g;
float sh=clamp(dot(normalize(vN),L),0.,1.);c*=.62+.58*sh;
float lim=1.-wl*.78;float et=.03+wl*.16;float fl=smoothstep(lim,lim+.08,pr)*(1.-smoothstep(et*.7,et,e));
float rp=sin(tm*1.3+vU.x*90.+sin(vU.y*70.+tm)*2.)*.5+.5;
vec3 wc=mix(vec3(.09,.38,.58),vec3(.22,.60,.80),rp*.18+.2);
float sd=smoothstep(.62,.86,pr)*(1.-fl)*clamp(1.-wl*2.6,0.,1.);
c=mix(c,vec3(.88,.76,.52),sd*.8);
c=mix(c,wc,fl*.88);
float g=dot(c,vec3(.3,.59,.11));vec3 out_=vec3(g)*.36+vec3(.03,.07,.10);
c=mix(out_,c,ins);
c+=vec3(.35,.08,.06)*hl*ins;
float f=clamp(hz*(.38+.62*smoothstep(.9,3.4,vD)),0.,1.);
c=mix(c,vec3(.58,.45,.35),f*.72);
vec2 q=min(vU,1.-vU);float a=smoothstep(0.,.12,min(q.x,q.y));
gl_FragColor=vec4(c,a*mix(.5,1.,ins));}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
const pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pg);gl.useProgram(pg);
const U={};['mvp','tx','hm','wl','hz','tm','L','hl'].forEach(k=>U[k]=gl.getUniformLocation(pg,k));
/* ---------- estado ---------- */
const st={th:-.32,ph:.92,ds:2.05,tx:0,tz:.02,auto:!RM,wl:.5,hz:0,hl:0,W:{wl:.5,hz:0,hl:0},sc:'normal',ter:0,t0:performance.now(),lay:{riv:1,road:1,mun:1,rt:1}};
let HD=null,ready=false,dirty=true,vis=false;
const hAt=(x,y)=>{if(!HD)return 0;const fx=Math.max(0,Math.min(369,x/2)),fy=Math.max(0,Math.min(309,y/2)),i=fx|0,j=fy|0,a=fx-i,b=fy-j,i1=Math.min(369,i+1),j1=Math.min(309,j+1),R=(u,v)=>HD[(v*370+u)*4]/255;
 return(R(i,j)*(1-a)+R(i1,j)*a)*(1-b)+(R(i,j1)*(1-a)+R(i1,j1)*a)*b};
const W3=(x,y,lift)=>[(x-370)/370,hAt(x,y)*HS+(lift||0)+.004,(y-310)/370];
/* ---------- texturas ---------- */
const tex=c=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(c)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);return t};
const TC=document.createElement('canvas');TC.width=1480;TC.height=1240;const tcx=TC.getContext('2d');
const P2=s=>s.map(d=>new Path2D(d));
const PM=P2(G.mun),PR=P2(G.riv),PRd=P2(G.road);
let RELV=null,TT=null,TH=null;
function paint(){if(!RELV)return;const c=tcx;c.setTransform(1,0,0,1,0,0);c.drawImage(RELV,0,0,1480,1240);c.setTransform(2,0,0,2,0,0);
 if(st.lay.mun){c.strokeStyle='rgba(255,255,255,.30)';c.lineWidth=.55;PM.forEach(p=>c.stroke(p))}
 if(st.lay.road){c.strokeStyle='rgba(255,226,170,.85)';c.lineWidth=1.05;c.lineCap='round';PRd.forEach(p=>c.stroke(p))}
 if(st.lay.riv){const w=.9+st.W.wl*2.6;c.strokeStyle='rgba(90,190,235,.30)';c.lineWidth=w+3;PR.forEach(p=>c.stroke(p));c.strokeStyle=st.W.wl<.2?'rgba(205,215,200,.95)':'rgba(70,175,230,.95)';c.lineWidth=w;PR.forEach(p=>c.stroke(p))}
 gl.bindTexture(gl.TEXTURE_2D,TT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,TC);dirty=true}
/* ---------- malha ---------- */
let NI=0;
function mesh(){const N=NX*NY,pos=new Float32Array(N*3),uv=new Float32Array(N*2),nr=new Float32Array(N*3);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i,u=i/(NX-1),v=j/(NY-1),x=u*MW,y=v*MH;pos[k*3]=(x-370)/370;pos[k*3+1]=hAt(x,y)*HS;pos[k*3+2]=(y-310)/370;uv[k*2]=u;uv[k*2+1]=v}
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i,l=j*NX+Math.max(0,i-1),r=j*NX+Math.min(NX-1,i+1),d=Math.max(0,j-1)*NX+i,w=Math.min(NY-1,j+1)*NX+i;
  const dx=(pos[r*3+1]-pos[l*3+1])*2.2,dz=(pos[w*3+1]-pos[d*3+1])*2.2,sx=pos[r*3]-pos[l*3],sz=pos[w*3+2]-pos[d*3+2];let a=-dx/sx,b=1,c=-dz/sz;const L=Math.hypot(a,b,c);nr[k*3]=a/L;nr[k*3+1]=b/L;nr[k*3+2]=c/L}
 const id=new Uint16Array((NX-1)*(NY-1)*6);let q=0;for(let j=0;j<NY-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+1,c=a+NX,d=c+1;id[q++]=a;id[q++]=c;id[q++]=b;id[q++]=b;id[q++]=c;id[q++]=d}NI=q;
 const buf=(arr,name,sz)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);const l=gl.getAttribLocation(pg,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,0,0)};
 buf(pos,'p',3);buf(uv,'uv',2);buf(nr,'n',3);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW)}
/* ---------- carregamento ---------- */
const ld=s=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=s});
let started=false;
function start(){if(started)return;started=true;
 Promise.all([ld(root.dataset.hm),ld(root.dataset.rel)]).then(([h,r])=>{const c=document.createElement('canvas');c.width=370;c.height=310;const x=c.getContext('2d');x.drawImage(h,0,0);HD=x.getImageData(0,0,370,310).data;
  RELV=r;mkFoc();TH=tex(h);TT=tex(null);mesh();paint();routes();ready=true;root.classList.add('t3on');size();scen(st.sc,true)}).catch(()=>root.classList.add('t3fb'))}
/* ---------- câmera ---------- */
let MVP=null,CW=1,CH=1,DPR=1;
function size(){const r=stage.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);CW=r.width;CH=r.height;[cv,ov].forEach(c=>{c.width=Math.round(CW*DPR);c.height=Math.round(CH*DPR)});gl.viewport(0,0,cv.width,cv.height);dirty=true}
addEventListener('resize',()=>{if(ready)size()});
function cam(){const D=st.ds*Math.max(1,1.25/(CW/CH));const e=[st.tx+D*Math.sin(st.th)*Math.cos(st.ph),D*Math.sin(st.ph),st.tz+D*Math.cos(st.th)*Math.cos(st.ph)];
 const P=M4.per(.68,CW/CH,.05,20),V=M4.look(e,[st.tx,.02,st.tz],[0,1,0]);MVP=M4.mul(P,V)}
const proj=p=>{const m=MVP,x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(x/w*.5+.5)*CW,(1-(y/w*.5+.5))*CH,w]};
/* ---------- interação ---------- */
let drag=null;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,th:st.th,ph:st.ph,id:e.pointerId,t:e.pointerType};st.auto=false;syncAuto()});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.t==='touch'&&Math.abs(dy)>Math.abs(dx)*1.2&&Math.abs(dx)<8)return;st.th=drag.th-dx*.006;st.ph=Math.max(.32,Math.min(1.45,drag.ph+dy*.004));dirty=true});
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
stage.addEventListener('wheel',e=>{if(!e.ctrlKey&&!stage.matches(':hover'))return;e.preventDefault();st.ds=Math.max(.9,Math.min(3.2,st.ds*(1+Math.sign(e.deltaY)*.08)));dirty=true},{passive:false});
const $q=s=>root.querySelector(s);
const bA=$q('#t3auto');function syncAuto(){if(bA){bA.setAttribute('aria-pressed',st.auto);bA.textContent=st.auto?'❚❚ Pausar giro':'▶ Girar'}}
bA&&bA.addEventListener('click',()=>{st.auto=!st.auto;syncAuto()});
const tw=(to,ms)=>{const fr={th:st.th,ph:st.ph,ds:st.ds},t0=performance.now();const f=n=>{const e=Math.min(1,(n-t0)/ms),k=e<.5?2*e*e:1-Math.pow(-2*e+2,2)/2;for(const q in to)st[q]=fr[q]+(to[q]-fr[q])*k;dirty=true;if(e<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
$q('#t3top')&&$q('#t3top').addEventListener('click',()=>{st.auto=false;syncAuto();tw({th:0,ph:1.42,ds:2.1},900)});
$q('#t3obl')&&$q('#t3obl').addEventListener('click',()=>{st.auto=false;syncAuto();tw({th:-.32,ph:.92,ds:2.05},900)});
$q('#t3low')&&$q('#t3low').addEventListener('click',()=>{st.auto=false;syncAuto();tw({th:st.th,ph:.42,ds:1.55},900)});
root.querySelectorAll('[data-ly]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.ly;st.lay[k]=st.lay[k]?0:1;b.setAttribute('aria-pressed',!!st.lay[k]);if(k!=='rt')paint();dirty=true}));
/* ---------- rotas ---------- */
const CO={t:'#ffb45e',f:'#5cd2ff',a:'#ff6fb8'},NM={t:'Terrestre',f:'Fluvial',a:'Aéreo'};
let RT=[];
const parse=d=>{const o=[];(d.match(/-?[\d.]+,-?[\d.]+/g)||[]).forEach(s=>{const[a,b]=s.split(',').map(Number);o.push([a,b])});return o};
const dens=(pts,lift)=>{const o=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4));for(let k=0;k<n;k++){const t=k/n;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}o.push(pts[pts.length-1]);return o.map(p=>W3(p[0],p[1],lift))};
function routes(){RT=G.ter.map(T=>{const r={O:T.O,D:T.D,fb:T.fb,m:{}};if(T.t)r.m.t=dens(parse(T.t),.003);if(T.f)r.m.f=dens(parse(T.f),.002);
 const O=T.O,D=T.D,dx=D[0]-O[0],dy=D[1]-O[1],L=Math.hypot(dx,dy),mx=(O[0]+D[0])/2+dy*.22,my=(O[1]+D[1])/2-dx*.22,a=[];
 for(let i=0;i<=60;i++){const t=i/60,x=(1-t)*(1-t)*O[0]+2*(1-t)*t*mx+t*t*D[0],y=(1-t)*(1-t)*O[1]+2*(1-t)*t*my+t*t*D[1];const w=W3(x,y,0);w[1]=Math.max(w[1],(1-t)*W3(O[0],O[1])[1]+t*W3(D[0],D[1])[1])+Math.sin(Math.PI*t)*(.05+L/740*.5);a.push(w)}r.m.a=a;return r})}
/* ---------- cenários ---------- */
const SC={
 normal:{wl:.5,hz:0,hl:0,rio:2,ar:0,blk:[],t:'Tempo normal',x:'Rios em nível habitual e céu limpo: as três vias estão abertas, e a escolha segue a rotina.'},
 vaz:{wl:.06,hz:.12,hl:0,rio:0,ar:1,blk:['f'],t:'Vazante severa',x:'O rio recua e expõe bancos de areia. A via fluvial deixa de ser confiável e o acesso precisa ser redesenhado.'},
 fum:{wl:.32,hz:.92,hl:.18,rio:1,ar:3,blk:['a'],t:'Fumaça densa',x:'Os focos de queimada encobrem o céu. Voos são suspensos e o deslocamento volta para a estrada e o rio.'},
 cheia:{wl:.97,hz:0,hl:0,rio:4,ar:0,blk:['t'],t:'Cheia',x:'As várzeas transbordam. Trechos de estrada alagam, e o rio volta a ser a principal via.'},
 comp:{wl:.06,hz:.88,hl:.18,rio:0,ar:3,blk:['f','a'],t:'Vazante e fumaça',x:'Dois eventos ao mesmo tempo: rio sem calado e céu fechado. É aqui que a antecipação faz diferença.'}};
const RIO=['Vazante extrema','Baixo','Habitual','Elevado','Cheia'],AR=['Boa','Moderada','Ruim','Muito ruim'];
function plan(){const S=SC[st.sc],r=RT[st.ter];if(!r)return{};const o={};for(const k in r.m){if(k==='f'&&r.fb)o[k]='x';else o[k]=S.blk.includes(k)?'x':'ok'}
 const pref=['f','t','a'].filter(k=>o[k]==='ok');const best=st.sc==='cheia'?(o.f==='ok'?'f':pref[0]):st.sc==='fum'?(o.t==='ok'?'t':pref[0]):(o.t==='ok'?'t':pref[0]);if(best)o[best]='best';return o}
function scen(k,inst){st.sc=k;const S=SC[k];root.querySelectorAll('[data-sc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sc===k));
 const to={wl:S.wl,hz:S.hz,hl:S.hl},fr={...st.W},t0=performance.now();const f=n=>{const e=inst?1:Math.min(1,(n-t0)/1400),q=e*e*(3-2*e);for(const z in to)st.W[z]=fr[z]+(to[z]-fr[z])*q;paint();if(e<1)requestAnimationFrame(f)};requestAnimationFrame(f);
 const g1=$q('#t3rio'),g2=$q('#t3ar');if(g1){g1.style.setProperty('--v',S.rio/4);g1.querySelector('b').textContent=RIO[S.rio]}if(g2){g2.style.setProperty('--v',S.ar/3);g2.querySelector('b').textContent=AR[S.ar]}
 const c=$q('#t3cap');if(c){c.classList.remove('in');void c.offsetWidth;c.querySelector('b').textContent=S.t;c.querySelector('span').textContent=S.x;c.classList.add('in')}
 legend();prog=0}
function legend(){const o=plan(),lg=$q('#t3leg');if(!lg)return;const n=Object.keys(o);
 lg.innerHTML=['f','t','a'].map(k=>{const v=o[k];if(!v)return`<span class="na"><i style="background:${CO[k]}"></i>${NM[k]}<em>sem via</em></span>`;return`<span class="${v}"><i style="background:${CO[k]}"></i>${NM[k]}<em>${v==='best'?'via indicada':v==='x'?'interrompida':'disponível'}</em></span>`}).join('')+(n.length&&!Object.values(o).includes('best')?'<span class="alert">Território isolado: aciona-se o plano de exceção</span>':'')}
root.querySelectorAll('[data-sc]').forEach(b=>b.addEventListener('click',()=>scen(b.dataset.sc)));
root.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',()=>{st.ter=+b.dataset.tr;root.querySelectorAll('[data-tr]').forEach(x=>x.setAttribute('aria-pressed',x===b));legend();prog=0;focusTer()}));
function focusTer(){const r=RT[st.ter];if(!r)return;const cx=(r.O[0]+r.D[0])/2,cy=(r.O[1]+r.D[1])/2,to={tx:(cx-370)/370*.55,tz:(cy-310)/370*.55},fr={tx:st.tx,tz:st.tz},t0=performance.now();const f=n=>{const e=Math.min(1,(n-t0)/900),q=e*e*(3-2*e);st.tx=fr.tx+(to.tx-fr.tx)*q;st.tz=fr.tz+(to.tz-fr.tz)*q;dirty=true;if(e<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
/* ---------- desenho ---------- */
let prog=0,last=performance.now();
const SMK=Array.from({length:34},(_,i)=>({x:Math.random(),y:Math.random()*.8,r:.08+Math.random()*.16,v:.004+Math.random()*.01}));
const FOC=[];function mkFoc(){let s=7,g=0;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;while(FOC.length<30&&g++<4000){const x=rnd()*740,y=rnd()*620;if(HD[((y/2|0)*370+(x/2|0))*4+2]>200)FOC.push([x,y,rnd()*6.28])}}
const LBL=[['Serra dos Pacaás Novos',338,312,'geo'],['Chapada dos Parecis',640,470,'geo'],['Rio Madeira',372,46,'riv'],['Rio Mamoré',168,300,'riv'],['Rio Guaporé',430,566,'riv'],['Rio Machado',548,262,'riv'],['Porto Velho',309,101,'cap']];
function polyl(pts,frac){const n=Math.max(2,Math.round(pts.length*frac));ctx.beginPath();for(let i=0;i<n;i++){const s=proj(pts[i]);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])}ctx.stroke();return proj(pts[n-1])}
function veh(x,y,k){ctx.save();ctx.translate(x,y);ctx.fillStyle=CO[k];ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#0a2228';ctx.font='700 11px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(k==='t'?'🚑':k==='f'?'⛵':'✈',0,1);ctx.restore()}
function pin(p,col,txt,pulse){const s=proj(p);ctx.save();if(pulse){const r=10+((performance.now()/600)%1)*18;ctx.strokeStyle=col;ctx.globalAlpha=1-((performance.now()/600)%1);ctx.lineWidth=2;ctx.beginPath();ctx.arc(s[0],s[1],r,0,7);ctx.stroke();ctx.globalAlpha=1}
 ctx.fillStyle=col;ctx.strokeStyle='#08202a';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(s[0],s[1],7,0,7);ctx.fill();ctx.stroke();lab(s[0],s[1]-16,txt,'#fff','rgba(8,24,32,.82)');ctx.restore()}
function lab(x,y,t,c,bg,f){ctx.font=f||'600 12px Overpass,system-ui,sans-serif';const w=ctx.measureText(t).width+12;ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w/2,y-10,w,19,9):ctx.rect(x-w/2,y-10,w,19);ctx.fill();ctx.fillStyle=c;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)}
function draw(n){const dt=Math.min(.05,(n-last)/1000);last=n;
 if(st.auto&&!drag){st.th+=dt*.07;dirty=true}
 cam();
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.uniformMatrix4fv(U.mvp,false,new Float32Array(MVP));gl.uniform1f(U.wl,st.W.wl);gl.uniform1f(U.hz,st.W.hz);gl.uniform1f(U.hl,st.W.hl);gl.uniform1f(U.tm,(n-st.t0)/1000);gl.uniform3f(U.L,-.45,.75,-.35);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TT);gl.uniform1i(U.tx,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,TH);gl.uniform1i(U.hm,1);
 gl.drawElements(gl.TRIANGLES,NI,gl.UNSIGNED_SHORT,0);
 /* sobreposição */
 ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,CW,CH);
 stage.style.setProperty('--hz',st.W.hz.toFixed(3));
 if(st.W.hz>.05){ctx.save();FOC.forEach(f=>{const s=proj(W3(f[0],f[1])),a=st.W.hz*(.55+.45*Math.sin(n/180+f[2]));ctx.fillStyle=`rgba(255,${110+Math.random()*60|0},40,${a})`;ctx.beginPath();ctx.arc(s[0],s[1],2.2+Math.random()*1.4,0,7);ctx.fill()});ctx.restore()}
 LBL.forEach(l=>{const s=proj(W3(l[1],l[2],.01));if(l[3]==='riv'){if(!st.lay.riv)return;ctx.font='italic 600 11.5px Overpass,system-ui,sans-serif';ctx.fillStyle='rgba(200,240,255,.92)';ctx.textAlign='center';ctx.shadowColor='rgba(0,20,30,.9)';ctx.shadowBlur=4;ctx.fillText(l[0],s[0],s[1]);ctx.shadowBlur=0}
  else if(l[3]==='geo'){ctx.font='700 11px Overpass,system-ui,sans-serif';ctx.fillStyle='rgba(255,236,200,.95)';ctx.textAlign='center';ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=5;ctx.fillText(l[0].toUpperCase(),s[0],s[1]);ctx.shadowBlur=0}
  else{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s[0],s[1],3.2,0,7);ctx.fill();ctx.font='700 12px Overpass,system-ui,sans-serif';ctx.textAlign='left';ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=4;ctx.fillText(l[0],s[0]+6,s[1]-4);ctx.shadowBlur=0}});
 if(st.lay.rt&&RT[st.ter]){const r=RT[st.ter],o=plan();prog=Math.min(1.25,prog+dt/4.2);if(prog>=1.25)prog=0;const fr=Math.min(1,prog);
  ['f','t','a'].forEach(k=>{const pts=r.m[k];if(!pts||!o[k])return;ctx.lineCap='round';ctx.lineJoin='round';
   if(o[k]==='x'){ctx.setLineDash([5,7]);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;polyl(pts,1);ctx.setLineDash([]);const m=proj(pts[pts.length>>1]);ctx.fillStyle='#c62828';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(m[0],m[1],10,0,7);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(m[0]-4,m[1]-4);ctx.lineTo(m[0]+4,m[1]+4);ctx.moveTo(m[0]+4,m[1]-4);ctx.lineTo(m[0]-4,m[1]+4);ctx.stroke();return}
   const best=o[k]==='best';ctx.strokeStyle='rgba(5,20,28,.55)';ctx.lineWidth=best?7:4.5;polyl(pts,1);ctx.strokeStyle=CO[k];ctx.globalAlpha=best?.35:.55;ctx.lineWidth=best?4:2.4;polyl(pts,1);ctx.globalAlpha=1;
   if(best){ctx.shadowColor=CO[k];ctx.shadowBlur=12;ctx.lineWidth=4.4;const e=polyl(pts,fr);ctx.shadowBlur=0;if(prog<1.02)veh(e[0],e[1],k)}});
  pin(W3(r.D[0],r.D[1]),'#ffffff','Unidade de referência',false);pin(W3(r.O[0],r.O[1]),'#ffd24a','Território',true)}
 if(st.W.hz>.05){ctx.save();SMK.forEach(p=>{p.x+=p.v*dt;if(p.x>1.2)p.x=-.2;const x=p.x*CW,y=p.y*CH,R=p.r*Math.max(CW,CH);const g=ctx.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(150,120,95,${.22*st.W.hz})`);g.addColorStop(1,'rgba(150,120,95,0)');ctx.fillStyle=g;ctx.fillRect(x-R,y-R,2*R,2*R)});ctx.restore()}
 dirty=false}
function loop(n){if(vis&&ready)draw(n);else last=n;requestAnimationFrame(loop)}
requestAnimationFrame(loop);
new IntersectionObserver(es=>{es.forEach(e=>{vis=e.isIntersecting;if(vis)start()})},{rootMargin:'300px'}).observe(root);
window.T3={scen,st,draw:n=>{cam();draw(n||performance.now())}};
})();
