{
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],B=document.body;
const stage=$('.stage'),track=$('.track'),views=$$('.view'),dots=$$('.rail a'),zs=$('.zslider'),zk=$('.zk'),ov=$('.ov');
const calm=matchMedia('(prefers-reduced-motion:reduce)'),N=views.length,GAPMAX=140;
let cur=0,stack=false,k=1,step=960,ready=false;          // deck
let zf=0,panY=0,anim=0;                                   // camera: 0 = one slide, 1 = whole deck
const at=h=>views.findIndex(v=>'#'+v.dataset.id===h),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---- camera ---- */
const sFit=Math.min(1440/1600,820/(N*900+(N-1)*GAPMAX));
const cam=()=>{const s=Math.pow(sFit,zf),g0=step-900,gap=g0+(GAPMAX-g0)*Math.min(1,zf*3);return{s,gap,H:N*900+(N-1)*gap,t:(1-s)/(1-sFit)}};
const cellY=(i,c)=>i*(900+c.gap)-(c.H-900)/2;
// keeps slide i dead center at 1x and the whole strip centered at full zoom out
const base=(i,c)=>cellY(i,c)*(sFit*c.t-c.s);
function clampPan(c){const half=Math.max(0,(c.H*c.s-Math.max(900,innerHeight/k))/2+120),b=base(cur,c);panY=clamp(panY,-half-b,half-b)}
function layout(){
  if(stack)return;
  if(zf>.001){const c=cam();clampPan(c);
    views.forEach((v,i)=>v.style.top=cellY(i,c)+'px');
    track.style.transform=`translateY(${base(cur,c)+panY}px) scale(${c.s})`;
    B.style.setProperty('--ring',1/(c.s*k)+'px');
  }else{panY=0;views.forEach((v,i)=>v.style.top=i*step+'px');track.style.transform=`translateY(${-cur*step}px)`}
  const z=zf>.005;
  if(z!==B.classList.contains('zoomed')){B.classList.toggle('zoomed',z);reach()}
  ov.setAttribute('aria-pressed',zf>.05);ov.setAttribute('aria-label',zf>.05?'Back to slide':'See all slides');
  zk.style.top=(1-zf)*76+'px';zs.setAttribute('aria-valuenow',Math.round(zf*100));
}
// swap between slide and strip coordinates without animating the swap
function hold(on){if(on)B.classList.add('dragging');else{void track.offsetHeight;B.classList.remove('dragging')}}
function setZoom(v){hold(true);zf=clamp(v,0,1);if(zf<.001)zf=0;layout()}
function stop(){cancelAnimationFrame(anim);anim=0}
function tween(ms,f){stop();hold(true);if(calm.matches){f(1);hold(false);return}
  const t0=performance.now(),tick=n=>{const p=clamp((n-t0)/ms,0,1);f(1-Math.pow(1-p,4));if(p<1)anim=requestAnimationFrame(tick);else{anim=0;hold(false)}};anim=requestAnimationFrame(tick)}
function zoomTo(target,ms=680){const z0=zf,p0=panY;tween(ms,e=>{if(target===0)panY=p0*(1-e);setZoom(z0+(target-z0)*e)})}
const mid=()=>Math.min(1,Math.log(.42)/Math.log(sFit));
const toggle=()=>{if(!stack)zoomTo(zf>.05?0:mid())};
function settle(){if(zf>0&&zf<.04)zoomTo(0,240);else hold(false)}

/* ---- slides ---- */
function reach(){const z=zf>.005;views.forEach((v,i)=>{v.inert=!stack&&!z&&i!==cur;[...v.children].forEach(c=>c.inert=!stack&&z)})}
const vids=$$('video');
function media(){vids.forEach(v=>{(stack?v._in:views[cur].contains(v))&&!calm.matches&&!document.hidden?v.play().catch(()=>{}):v.pause()});if(demo)demo.sync();if(lang)lang.sync()}
function mark(){
  views.forEach((v,i)=>{v.classList.toggle('on',stack?!!v._seen:i===cur&&ready);v.classList.toggle('arm',stack&&!v._seen)});
  dots.forEach((d,i)=>i===cur?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));
  B.classList.toggle('is-amb',ready&&views[cur].classList.contains('has-amb'));if(!stack){clearTimeout(window.__mT);if(ready&&cur>0){if(!B.classList.contains('mono'))window.__mT=setTimeout(()=>B.classList.add('mono'),820)}else B.classList.remove('mono')}reach();media();
}
function go(i,push=true){
  i=clamp(i,0,N-1);
  if(stack){views[i].scrollIntoView({behavior:calm.matches?'auto':'smooth'});return}
  if(i===cur)return;
  if(zf>.001){stop();const c=cam();panY+=base(cur,c)-base(i,c)}   // the strip stays put when the active slide changes
  cur=i;if(push)try{history.replaceState(null,'','#'+views[i].dataset.id)}catch(e){}
  layout();mark();
}
const open=i=>{const z=zf>0;go(i);if(z&&!stack)zoomTo(0)};
function browse(d){go(cur+d);const c=cam(),p0=panY,p1=-cellY(cur,c)*sFit*c.t;tween(380,e=>{panY=p0+(p1-p0)*e;layout()})}
function fit(){
  stack=innerWidth<=1000;B.classList.toggle('stack',stack);stop();
  if(stack){zf=0;B.classList.remove('zoomed','dragging');stage.style.transform=''}
  else{scrollTo(0,0);k=Math.min(innerWidth/1600,innerHeight/900);stage.style.transform=`translate(-50%,-50%) scale(${k})`;step=Math.max(900,innerHeight/k)+60;hold(true);layout();hold(false)}
  if(demo)demo.size();if(lang)lang.size();document.querySelectorAll('.safe .yts,.ai3 .yts').forEach(x=>x.style.transform=`scale(${x.parentNode.clientWidth/412})`);mark();anchor();
}
// the preview card hangs from wherever the link lands in the paragraph
function anchor(){const lp=$('.lp'),l=$('.lnk');if(!lp)return;const s=(k,v)=>lp.style.setProperty(k,v+'px');s('--ty',l.offsetTop+l.offsetHeight+10);s('--lx',l.offsetLeft+l.offsetWidth*.5);s('--ly',l.offsetTop+l.offsetHeight*.45)}
if(document.fonts)document.fonts.ready.then(anchor);

/* ---- carousel ---- */
// One timeline drives every part, so nothing is handed from one animation to another.
//   0 to .40   gather: side phones slide in behind the center one and come to rest
// .32 to .57   dissolve: the center screen melts into the next; the side screens change at .44, fully hidden
// .46 to 1     reveal: the same phones fan back out and settle
const IN='cubic-bezier(.55,0,.35,1)',OUT='cubic-bezier(.42,0,.12,1)',SOFT='cubic-bezier(.45,0,.55,1)',MS=1320;
const caros=$$('.caro').map(el=>{
  const q=s=>[...el.querySelectorAll(s)],L=q('.fan-left')[0],M=q('.mid')[0],R=q('.fan-right')[0],count=q('.caps span').length;
  let n=0,run=[],next=0;
  const set=i=>q('[data-s]').forEach(e=>{const on=+e.dataset.s===i;e.classList.toggle('now',on);on?e.removeAttribute('aria-hidden'):e.setAttribute('aria-hidden','true')});
  q('img').forEach(i=>i.decode&&i.decode().catch(()=>{}));
  const to=(i,d)=>{
    i=(i+count)%count;
    if(run.length){next=d;run.forEach(a=>a.updatePlaybackRate(1.7));return}     // a quick second click hurries this pass, then runs the next
    const from=n;n=i;
    if(calm.matches||!L.animate){set(n);return}
    const go=(e,k)=>{const a=e.animate(k,{duration:MS,fill:'both'});run.push(a);return a};
    const side=(e,tilt,lag)=>{const x=-parseFloat(getComputedStyle(e).left),rest=`translateX(0px) rotate(${tilt}deg) scale(1)`,tuck=`translateX(${x}px) rotate(0deg) scale(.97)`;
      go(e,[{transform:rest,offset:0},{transform:rest,offset:lag,easing:IN},{transform:tuck,offset:.4+lag/2},{transform:tuck,offset:.46+lag/2,easing:OUT},{transform:rest,offset:1}])};
    side(L,-4,d>0?.035:0);side(R,4,d>0?0:.035);                                   // the side you are heading toward leads by a beat
    go(M,[{transform:'scale(1)',offset:0,easing:SOFT},{transform:'scale(.965)',offset:.44},{transform:'scale(.965)',offset:.47,easing:OUT},{transform:'scale(1)',offset:1}]);
    const pick=(p,s)=>p.querySelector(`img[data-s="${s}"]`);
    // center: the new screen fades in over the old one, which stays solid underneath, so the phone never goes see-through
    const a=pick(M,from),z=pick(M,n);z.style.zIndex=1;
    go(a,[{opacity:1},{opacity:1}]);go(z,[{opacity:0,offset:0},{opacity:0,offset:.32,easing:SOFT},{opacity:1,offset:.57},{opacity:1,offset:1}]);
    [L,R].forEach(p=>{go(pick(p,from),[{opacity:1,offset:0},{opacity:1,offset:.44},{opacity:0,offset:.44},{opacity:0,offset:1}]);go(pick(p,n),[{opacity:0,offset:0},{opacity:0,offset:.44},{opacity:1,offset:.44},{opacity:1,offset:1}])});
    const c0=q(`.caps [data-s="${from}"]`)[0],c1=q(`.caps [data-s="${n}"]`)[0];
    go(c0,[{opacity:1,offset:0,easing:SOFT},{opacity:0,offset:.3},{opacity:0,offset:1}]);
    const last=go(c1,[{opacity:0,offset:0},{opacity:0,offset:.5,easing:SOFT},{opacity:1,offset:.78},{opacity:1,offset:1}]);
    last.onfinish=()=>{set(n);z.style.zIndex='';run.forEach(a=>a.cancel());run=[];if(next){const d2=next;next=0;to(n+d2,d2)}};
  };
  q('.arr').forEach(b=>b.onclick=()=>to(n+ +b.dataset.d,+b.dataset.d));
  const box=q('.tri')[0];let x=null,y=0;box.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  box.addEventListener('touchend',e=>{if(x===null)return;const dx=x-e.changedTouches[0].clientX,dy=y-e.changedTouches[0].clientY;x=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5)to(n+Math.sign(dx),Math.sign(dx))});
  return{el,step:d=>{const i=n+d;if(i<0||i>=count)return false;to(i,d);return true}};
});

/* ---- docs commenting demo ---- */
// Every frame is a pure function of time, so it can start, stop and loop from anywhere without drifting.
const bez=(x1,y1,x2,y2)=>x=>{let a=0,b=1,u=.5;for(let i=0;i<18;i++){u=(a+b)/2;(3*(1-u)**2*u*x1+3*(1-u)*u*u*x2+u**3<x)?a=u:b=u}return 3*(1-u)**2*u*y1+3*(1-u)*u*u*y2+u**3};
const E=bez(.3,0,.1,1),pr=(t,a,d)=>{const x=(t-a)/d;return x<=0?0:x>=1?1:E(x)},mix=(a,b,p)=>a+(b-a)*p,key=(t,s)=>s.slice(1).reduce((v,[a,to,d])=>mix(v,to,pr(t,a,d)),s[0]);
const demo=(()=>{
  const el=$('.dc');if(!el)return null;
  const K={},art=el.firstElementChild,DUR=8.7;el.querySelectorAll('[data-k]').forEach(e=>K[e.dataset.k]=e);
  const op=(i,o)=>{K[i].style.opacity=o;K[i].style.display=o<=.003?'none':'block'},ty=(i,y)=>K[i].style.transform=`translateY(${y}px)`;
  const TX='Love this idea! @',R=[191,211,229,248,258,269,288,297,316,326,334,354,375,394,403,413,445];
  let acc=2.15;const at=[0,.1,.08,.07,.11,.1,.07,.07,.08,.11,.1,.07,.08,.08,.13,.1,.2].map(g=>acc+=g),T=at[16];
  const rows=[['QWERTYUIOP',48,94.4,1388],['ASDFGHJKL',95,94.7,1524],['ZXCVBNM',189,95,1660]];
  const pos=c=>{if(c===' ')return[242,1743,459,106];for(const[r,x,d,y]of rows){const i=r.indexOf(c.toUpperCase());if(i>=0)return[x+d*i-40,y-54,80,106]}return null};
  const seek=t=>{
    const y=key(t,[1043,[1.02,0,.62],[7.9,1043,.6]]),r=24*Math.min(1,y/200);ty('sh',y);K.sh.style.borderRadius=`${r}px ${r}px 0 0`;
    op('pa',key(t,[1,[1,0,.18],[8.06,1,.28]]));op('di',key(t,[0,[1.1,1,.3],[7.88,0,.2]]));ty('in',key(t,[920,[1.06,0,.6],[7.86,920,.5]]));
    ty('ms',-166*pr(t,5.62,.5));op('nw',pr(t,5.74,.4));
    const n=at.filter(a=>a<=t).length,sent=t>=5.58,pick=t>=4.62&&!sent,typed=n>0&&!sent,w=pr(t,4.62,.22);
    op('fl',typed?1:0);K.c1.style.width=(typed&&!pick?R[n-1]-168:0)+'px';K.c2.style.width=(pick?mix(445,746,w)-168:0)+'px';
    K.cr.style.left=(pick?mix(449,749,w):typed?R[n-1]+4:165)+'px';op('cr',t>1.5&&t<7.86&&(t<T&&t>2.15||(t*1.9)%1<.6)?1:0);op('sd',typed?1:0);
    const p=key(t,[0,[T+.06,1,.24],[4.6,0,.16]]);op('pp',p);K.pp.style.transform=`translateY(${14*(1-p)}px) scale(${mix(.97,1,p)})`;op('xx',t>=T&&t<4.62?1:0);
    let k=null;at.forEach((a,i)=>{if(t>=a-.03&&t<a+.06)k=pos(TX[i])});if(k)['left','top','width','height'].forEach((s,i)=>K.kk.style[s]=k[i]+'px');op('kk',k?1:0);
    let o=0;for(const[x,X,Y]of[[.9,473,1907],[4.5,620,1094],[5.45,843,1233]])if(t>x-.3&&t<x+.34){const i=pr(t,x-.3,.26),u=pr(t,x+.06,.28);o=i*(1-u);K.tp.style.left=X+'px';K.tp.style.top=Y+'px';K.tp.style.transform=`scale(${mix(1.4,.86,i)+.4*u})`}op('tp',o);
  };
  let t=0,raf=0,prev=0,live=false;
  const tick=n=>{t=(t+Math.min(50,n-prev)/1000)%DUR;prev=n;seek(t);raf=requestAnimationFrame(tick)};
  const sync=()=>{const on=live&&!document.hidden&&!calm.matches&&(stack?el._in:ready&&views[cur].contains(el));
    if(calm.matches)seek(7);if(on&&!raf){prev=performance.now();raf=requestAnimationFrame(tick)}else if(!on&&raf){cancelAnimationFrame(raf);raf=0}};
  seek(0);
  return{el,seek,sync,size:()=>art.style.transform=`scale(${el.clientWidth/940}) translate(-3px,-3px)`,show:v=>{live=v;if(v){t=0;seek(0)}sync()}};
})();

/* ---- language: preferred languages, then the audio track ---- */
// The two phones share one clock and take turns, so there is only ever one thing to follow.
const lang=(()=>{
  const el=$('.lang');if(!el)return null;
  const arts=[...el.querySelectorAll('.yts')],K={},duo=arts.length>1,H0=4.94,H1=duo?10.9:H0+.35,DUR=H1+(duo?2.5:3);el.querySelectorAll('[data-k]').forEach(e=>K[e.dataset.k]=e);
  const op=(i,o)=>{K[i].style.opacity=o;K[i].style.visibility=o<=.003?'hidden':'inherit'},ty=(i,y)=>K[i].style.transform=`translateY(${y}px)`;
  const taps=(k,t,list)=>{let o=0;for(const[x,X,Y]of list)if(t>x-.3&&t<x+.34){const i=pr(t,x-.3,.26),u=pr(t,x+.06,.28);o=i*(1-u);K[k].style.left=X+'px';K[k].style.top=Y+'px';K[k].style.transform=`scale(${mix(1.35,.88,i)+.35*u})`}op(k,o)};
  const press=(k,t,x)=>op(k,t>x-.05?pr(t,x-.05,.1)*(1-pr(t,x+.12,.18)):0);
  const a=t=>{
    press('apr',t,.9);const s=key(t,[0,[1.1,1,.5],[5.42,0,.42]]);op('asc',.36*s);ty('ash',590*(1-s));op('anw',s);
    const chk={4:2.45,5:3.05,10:4.6};for(let i=0;i<12;i++){const c=chk[i];if(c){const p=pr(t,c,.16)*(t<7.1?1:0);op('ac'+i,p);K['ac'+i].style.transform=`scale(${mix(.7,1,p)})`;press('ah'+i,t,c)}else{op('ac'+i,0);op('ah'+i,0)}}
    op('aok',t<7.1?pr(t,2.48,.2):0);K.aok.style.transform=`scale(${1-.025*pr(t,5.2,.1)*(1-pr(t,5.34,.16))})`;
    ty('al',t<7.1?-130*pr(t,3.5,.72):0);
    const o=key(t,[0,[5.8,1,.26],[6.85,0,.24]]);op('ato',o);ty('ato',8*(1-o));
    taps('atp',t,[[.9,178,214],[2.4,116,572],[3,124,624],[4.55,150,754],[5.25,300,834]]);
  };
  const b=(t,run)=>{if(!duo)return;
    const c=key(t,[0,[.72,1,.2],[1.6,0,.26]]);op('bct',c);
    const s=key(t,[0,[1.62,1,.46],[4.72,0,.42]]),m=pr(t,2.72,.42);op('bsc',.36*s);op('bnw',s);
    const h=mix(346,556,m);K.bsh.style.height=h+'px';ty('bsh',(h+40)*(1-s));
    op('b1',1-pr(t,2.68,.14));op('b2',pr(t,2.82,.24));press('b1h',t,2.55);press('b2h',t,4.2);
    const k=pr(t,4.22,.16);op('bk0',1-k);op('bk1',k);
    taps('btp',t,[[.65,300,120],[1.5,384,62],[2.55,170,726],[4.2,118,654]]);
    const sec=134+Math.floor(run);K.btm.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');K.bpg.style.transform=`scaleX(${(134+run)/768})`;
  };
  // settings pauses with its list open while the video plays its part, then confirms
  const seek=t=>{a(t<H0?t:t<H1?H0:H0+t-H1);b(Math.max(0,t-5.1),t)},rest=()=>{a(H0);b(3.7,9)};
  let t=0,raf=0,prev=0;
  const tick=n=>{t=(t+Math.min(50,n-prev)/1000)%DUR;prev=n;seek(t);raf=requestAnimationFrame(tick)};
  const sync=()=>{const here=stack?el._in:ready&&views[cur].contains(el),on=here&&!document.hidden&&!calm.matches;
    if(on&&!raf){if(!el._p){t=0;el._p=true}seek(t);prev=performance.now();raf=requestAnimationFrame(tick)}
    else if(!on){if(raf){cancelAnimationFrame(raf);raf=0}if(!here||calm.matches){el._p=false;rest()}}};
  rest();
  return{el,seek,sync,size:()=>arts.forEach(x=>x.style.transform=`scale(${x.parentNode.clientWidth/412})`)};
})();

/* ---- workspace: link previews and commenting share one spot ---- */
// Same idea as the phones: gather, dissolve, reveal in reverse, all on one timeline.
const swap=$('.swap');
if(swap){
  const q=s=>[...swap.querySelectorAll(s)],sets=q('.set'),L=swap.querySelector('.lp-l'),R=swap.querySelector('.lp-r'),lp=sets[0];let n=0,run=[],again=false;
  const set=()=>q('[data-s]').forEach(e=>{const on=+e.dataset.s===n;e.classList.toggle('now',on);on?e.removeAttribute('aria-hidden'):e.setAttribute('aria-hidden','true')});
  const to=()=>{
    if(run.length){again=!again;run.forEach(a=>a.updatePlaybackRate(1.7));return}
    const a=sets[n],ca=q('.caps span')[n];n=1-n;const z=sets[n],cz=q('.caps span')[n];
    if(calm.matches||!a.animate){set();demo.show(n===1);return}
    const intro=lp.getAnimations({subtree:true}).some(x=>x.animationName&&x.animationName!=='sp'&&x.playState==='running');
    const go=(e,k)=>{const x=e.animate(k,{duration:1200,fill:'both'});run.push(x);return x};
    sets.forEach(s=>s.classList.add('mv'));if(n===1)demo.show(false),demo.seek(0);
    const tuck='translate(0px,.6em) rotate(0deg) scale(.95)';
    [[L,n?0:.03],[R,n?.03:0]].forEach(([e,lag])=>{const ox=`calc(var(--ox)*${e===L?-1:1})`,rest=`translate(${ox},2.9em) rotate(${e===L?-7:7}deg) scale(1)`;
      if(n===1&&!intro)go(e,[{transform:rest,offset:0},{transform:rest,offset:lag,easing:IN},{transform:tuck,offset:.4+lag/2},{transform:tuck,offset:1}]);
      if(n===0)go(e,[{transform:tuck,offset:0},{transform:tuck,offset:.42+lag,easing:OUT},{transform:rest,offset:1}])});
    const s=n===1?.3:0,e=s+.24,i=n===1?.44:.2;                                     // the phone has nothing to gather, so it leaves sooner
    go(a,[{opacity:1,transform:'scale(1)',offset:0},{opacity:1,transform:'scale(1)',offset:s,easing:SOFT},{opacity:0,transform:'scale(.96)',offset:e},{opacity:0,transform:'scale(.96)',offset:1}]);
    const lo=n===1?'translateY(16px) scale(.95)':'scale(.975)';
    go(z,[{opacity:0,offset:0},{opacity:0,offset:i,easing:SOFT},{opacity:1,offset:i+.26},{opacity:1,offset:1}]);
    go(z,[{transform:lo,offset:0},{transform:lo,offset:i,easing:OUT},{transform:'none',offset:1}]);
    go(ca,[{opacity:1,offset:0,easing:SOFT},{opacity:0,offset:.3},{opacity:0,offset:1}]);
    go(cz,[{opacity:0,offset:0},{opacity:0,offset:.45,easing:SOFT},{opacity:1,offset:.75},{opacity:1,offset:1}]).onfinish=()=>{
      set();sets.forEach(x=>x.classList.remove('mv'));run.forEach(x=>x.cancel());run=[];demo.show(n===1);if(again){again=false;to()}};
  };
  q('.arr').forEach(b=>b.onclick=to);q('img').forEach(i=>i.decode&&i.decode().catch(()=>{}));
  const box=swap.querySelector('.sets');let x=null,y=0;box.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  box.addEventListener('touchend',e=>{if(x===null)return;const dx=x-e.changedTouches[0].clientX,dy=y-e.changedTouches[0].clientY;x=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5)to()});
  caros.push({el:swap,step:d=>{if(n+d<0||n+d>1)return false;to();return true}});
}

/* ---- input ---- */
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const i=at(a.hash);if(i>=0){e.preventDefault();open(i)}}));
$('.cue').onclick=()=>go(1);ov.onclick=toggle;$('#seeAll').onclick=e=>{e.stopPropagation();toggle()};
let moved=false;
track.addEventListener('click',e=>{if(zf<=.005||stack||moved)return;const v=e.target.closest('.view');if(v)open(views.indexOf(v))});
addEventListener('hashchange',()=>{const i=at(location.hash);if(i>=0&&i!==cur)open(i)});
addEventListener('keydown',e=>{
  if(stack||e.altKey||e.metaKey||e.ctrlKey)return;
  const el=document.activeElement,key=e.key,z=zf>.005;
  if(el===zs&&/^(Arrow|Home|End)/.test(key)){e.preventDefault();stop();setZoom(key==='Home'?0:key==='End'?1:zf+(/Up|Right/.test(key)?.1:-.1));hold(false);return}
  if(key==='g'||key==='G'){toggle();return}
  if((key===' '||key==='Enter')&&/^(A|BUTTON)$/.test(el.tagName))return;
  if(z&&/^(Enter| |Escape)$/.test(key)){e.preventDefault();zoomTo(0);return}
  const d={ArrowDown:1,ArrowRight:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1,Home:-N,End:N}[key];
  // left and right step through a slide's sets first, then move on
  const c=!z&&/^Arrow(Left|Right)$/.test(key)&&caros.find(c=>views[cur].contains(c.el));
  if(c&&c.step(d)){e.preventDefault();return}
  if(d){e.preventDefault();z?browse(d):go(cur+d)}
});
let last=0,idle=0,wa=0,wl=false,wm=0,wq=-1e9,wt=0;
addEventListener('wheel',e=>{
  if(stack)return;e.preventDefault();
  const px=e.deltaY*(e.deltaMode===1?16:1);
  if(e.ctrlKey){stop();setZoom(zf+clamp(px,-25,25)*.008);clearTimeout(idle);idle=setTimeout(settle,140);last=Date.now();return}
  if(zf>.05){if(anim)return;panY-=px/k;layout();last=Date.now();return}
  if(zf>0||anim)return;
  // one swipe = one slide: add up small trackpad deltas (either direction), then hold until the swipe's glide dies out or a new swipe starts
  // times come from the event itself, so a busy moment during a slide change can't split one swipe in two
  const dx=e.deltaX*(e.deltaMode===1?16:1),d=Math.abs(dx)>Math.abs(px)?dx:px,m=Math.abs(d),t=e.timeStamp;
  if(t-wq>200&&!(wl&&t-wt<600&&m<=wm*1.6)){wl=false;wa=0}wq=t;
  if(wl){if(t-wt>450&&m>14&&m>wm*1.6){wl=false;wa=0}else{wm=m;return}}
  wm=m;wa+=d;if(Math.abs(wa)>=30){wl=true;wt=t;last=Date.now();wa=0;go(cur+Math.sign(d))}
},{passive:false});
let ty=null,y0=0;
addEventListener('touchstart',e=>{moved=false;ty=e.touches.length===1&&!e.target.closest('.zslider')?e.touches[0].clientY:null;y0=ty},{passive:true});
addEventListener('touchmove',e=>{if(stack||ty===null||zf<=.05||anim)return;const y=e.touches[0].clientY;panY+=(y-ty)/k;ty=y;if(Math.abs(y-y0)>8)moved=true;layout()},{passive:true});
addEventListener('touchend',e=>{if(stack||ty===null||zf>0)return;const d=y0-e.changedTouches[0].clientY;if(Math.abs(d)>45)go(cur+Math.sign(d))});
const drag=e=>{const r=zs.getBoundingClientRect();setZoom(1-(e.clientY-r.top-4)/(r.height-8))};
zs.onpointerdown=e=>{stop();zs.setPointerCapture(e.pointerId);drag(e);zs.onpointermove=drag};
zs.onpointerup=zs.onpointercancel=()=>{zs.onpointermove=null;settle()};

// reading layout: each set fans out once, when it scrolls into view
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting||!stack)return;const v=e.target.closest('.view');v._seen=true;v.classList.remove('arm');v.classList.add('on');seen.unobserve(e.target)}),{threshold:.3});$$('.spot').forEach(s=>seen.observe(s));
const vis=new IntersectionObserver(es=>{es.forEach(e=>e.target._in=e.isIntersecting);if(stack)media()},{threshold:.2});vids.forEach(v=>vis.observe(v));if(demo)vis.observe(demo.el);if(lang)vis.observe(lang.el);
document.addEventListener('visibilitychange',media);
addEventListener('resize',fit);
const s0=at(location.hash);if(s0>0)cur=s0;
fit();{let go=false;const start=()=>{if(go)return;go=true;fit();requestAnimationFrame(()=>requestAnimationFrame(()=>{ready=true;mark();if(stack&&s0>0)views[s0].scrollIntoView();requestAnimationFrame(()=>document.documentElement.classList.add('go'))}))};(document.fonts?Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]):Promise.resolve()).then(start)}
}

/* ---- name: past the first slide, "Max Kessler" folds into an M< monogram ---- */
(function(){
  const nm=document.querySelector('.top .mkn');if(!nm)return;
  const size=()=>{const m=nm.querySelector('.m').getBoundingClientRect(),k=nm.querySelector('.mkk').getBoundingClientRect(),z=new DOMMatrix(getComputedStyle(nm.querySelector('.mkk')).transform).m41;if(m.width&&k.width)nm.style.setProperty('--sh',Math.round((k.left-z-m.right)*100)/100+'px')};
  size();if(document.fonts)document.fonts.ready.then(size);
  const onScroll=()=>{if(document.body.classList.contains('stack'))document.body.classList.toggle('mono',scrollY>innerHeight*.5)};
  let lw=innerWidth;addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{if(innerWidth!==lw){lw=innerWidth;size()}onScroll()});onScroll();
  requestAnimationFrame(()=>nm.classList.add('ease'));
})();

/* ---- rail: let the years rest after a couple of seconds on a slide ---- */
(function(){
  const rail=document.querySelector('.rail');if(!rail)return;let t=0;
  const wake=()=>{document.body.classList.remove('rail-rest');clearTimeout(t);t=setTimeout(()=>document.body.classList.add('rail-rest'),2200)};
  new MutationObserver(wake).observe(rail,{subtree:true,attributes:true,attributeFilter:['aria-current']});wake();
})();

/* ---- phones: fit each slide to one screen so swiping moves one slide at a time ---- */
(function(){
  const html=document.documentElement,body=document.body,probe=document.createElement('i');probe.className='svh-probe';body.appendChild(probe);
  let raf=0;
  const fitScreens=()=>{
    const st=body.classList.contains('stack');html.classList.toggle('snap',st);
    const top=document.querySelector('.top'),hh=top?top.offsetHeight:49;html.style.setProperty('--hh',hh+'px');
    const spots=[...document.querySelectorAll('.view .spot')];spots.forEach(s=>{s.style.scale='';s.style.marginBottom=''});
    if(!st)return;
    const target=Math.min(probe.offsetHeight||innerHeight,innerHeight)-hh;
    document.querySelectorAll('.view').forEach(v=>{
      const main=v.querySelector('.main'),sp=v.querySelector('.spot');if(!main||!sp)return;
      const cs=getComputedStyle(v),need=main.offsetHeight+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom),over=need-target;
      if(over<=0)return;const h=sp.offsetHeight;if(!h)return;
      const s=Math.max(.6,Math.min(1,(h-over)/h));sp.style.scale=s;sp.style.marginBottom=(-h*(1-s))+'px';
    });
  };
  const later=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(fitScreens)};
  let fw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==fw){fw=innerWidth;later()}});addEventListener('orientationchange',later);addEventListener('load',later);
  if(document.fonts)document.fonts.ready.then(later);
  document.querySelectorAll('.view img').forEach(i=>{if(!i.complete)i.addEventListener('load',later,{once:true})});
  later();
})();

// how-to-move hint: goes away once they've pressed a key or moved two slides
{const kh=document.querySelector('.kh');if(kh){let n=0;const bye=()=>kh.classList.add('gone');
addEventListener('keydown',e=>{if(/^(Arrow|Page)|^ $/.test(e.key))bye()});
let p=-1;const at=()=>[...document.querySelectorAll('.rail a')].findIndex(a=>a.hasAttribute('aria-current'));new MutationObserver(()=>{const i=at();if(i<0||i===p)return;if(p>=0&&++n>=2)bye();p=i}).observe(document.querySelector('.rail'),{subtree:true,attributes:true,attributeFilter:['aria-current']})}}
