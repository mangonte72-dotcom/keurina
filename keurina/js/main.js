/* Keurina — animations & interactions (GSAP + ScrollTrigger + Lenis) */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const $ = (s,c=document)=>c.querySelector(s), $$ = (s,c=document)=>[...c.querySelectorAll(s)];
const page = document.body.dataset.page || 'accueil';
const store = { get(k){try{return sessionStorage.getItem(k)}catch(e){return null}}, set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}} };

/* Active nav link */
$$('[data-nav]').forEach(a=>{const on=a.dataset.nav===page;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});

/* Image fallback: wax pattern if an image fails */
/* Photos : img/<nom>.jpg (photos du restaurant) → sinon photo provisoire → sinon motif */
$$('.ph img').forEach(img=>{
  const fail=()=>{
    if(img.dataset.fallback && !img.dataset.tried){ img.dataset.tried='1'; img.src=img.dataset.fallback; return; }
    img.closest('.ph').classList.add('noimg');
  };
  img.addEventListener('error',fail);
  if(img.complete && img.naturalWidth===0) fail();
});

/* Today's row in hours table */
const day=(new Date().getDay()+6)%7;
$$('.hours tr[data-d]').forEach(tr=>tr.classList.toggle('today',+tr.dataset.d===day));

/* ---------- Contact form (works with Netlify Forms) ---------- */
const form=$('#contactForm');
if(form){
  const box=form.closest('.form'), err=$('.formerr',box);
  const params=new URLSearchParams(location.search);
  const subj=params.get('sujet'); if(subj){const r=form.querySelector(`input[name="sujet"][value="${CSS.escape(subj)}"]`); if(r) r.checked=true;}
  const check=f=>{
    const el=f.querySelector('input,textarea,select'); if(!el) return true;
    let m='';
    if(el.required && !el.value.trim()) m='Ce champ est requis.';
    else if(el.type==='email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) m='Adresse email invalide.';
    f.classList.toggle('err',!!m); const o=$('.msg',f); if(o) o.textContent=m; return !m;
  };
  $$('.field',form).forEach(f=>f.addEventListener('focusout',()=>check(f)));
  form.addEventListener('submit',async e=>{
    e.preventDefault(); err.classList.remove('show');
    const ok=$$('.field',form).map(check).every(Boolean);
    if(!ok){const first=$('.field.err input,.field.err textarea',form); first&&first.focus(); return;}
    const btn=$('button[type=submit]',form); btn.disabled=true; btn.firstChild.textContent='Envoi… ';
    try{
      const ep=form.dataset.endpoint, fd=new FormData(form);
      fd.delete('bot-field'); fd.delete('form-name');
      const data=Object.fromEntries(fd); data._subject='Keurina — nouvelle demande : '+(data.sujet||'contact'); data._template='table';
      const res=ep
        ? await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        : await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()});
      if(!res.ok) throw 0;
      box.classList.add('done');
      window.gsap && gsap.from('.sent > *',{y:30,opacity:0,stagger:.1,duration:.9,ease:'expo.out'});
      window.gsap && gsap.fromTo('.sent path',{strokeDashoffset:120},{strokeDashoffset:0,duration:1.2,ease:'expo.out',delay:.2});
    }catch(_){ err.classList.add('show'); }
    btn.disabled=false; btn.firstChild.textContent='Envoyer ';
  });
}

/* ---------- FAQ accordion ---------- */
$$('.qa').forEach(q=>{
  const b=$('button',q), a=$('.ans',q);
  b.addEventListener('click',()=>{
    const open=!q.classList.contains('open');
    q.classList.toggle('open',open); b.setAttribute('aria-expanded',open);
    if(window.gsap) gsap.to(a,{height:open?'auto':0,duration:.7,ease:'expo.inOut',onComplete:()=>window.ScrollTrigger&&ScrollTrigger.refresh()});
    else a.style.height=open?'auto':0;
  });
});

/* ---------- Menu tabs + preview ---------- */
const tabs=$$('.tab');
if(tabs.length){
  const show=cat=>{
    tabs.forEach(t=>t.setAttribute('aria-selected',t.dataset.cat===cat));
    const items=$$('.mitem');
    items.forEach(i=>i.hidden=i.dataset.cat!==cat);
    const vis=items.filter(i=>!i.hidden);
    if(window.gsap && !reduce) gsap.fromTo(vis,{y:30,opacity:0},{y:0,opacity:1,stagger:.06,duration:.8,ease:'expo.out'});
    if(vis[0]) setPrev(vis[0].dataset.img);
    window.ScrollTrigger && ScrollTrigger.refresh();
  };
  const prevs=$$('.menu__preview .ph');
  const setPrev=i=>prevs.forEach((p,k)=>p.classList.toggle('on',k==i));
  tabs.forEach(t=>t.addEventListener('click',()=>show(t.dataset.cat)));
  tabs.forEach((t,k)=>t.addEventListener('keydown',e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft') return;
    const n=tabs[(k+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length]; n.focus(); n.click();
  }));
  $$('.mitem').forEach(i=>i.addEventListener('mouseenter',()=>setPrev(i.dataset.img)));
  show(tabs[0].dataset.cat);
}

/* ---------- Mobile menu (needed even without GSAP) ---------- */
const burger=$('.burger'), mmenu=$('.mmenu');
let mtl=null, lenis=null;
function closeMenu(){
  if(!document.body.classList.contains('menu-open')) return;
  document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded','false'); mmenu.setAttribute('aria-hidden','true');
  mtl?mtl.reverse():(mmenu.style.visibility='hidden'); lenis&&lenis.start();
}
burger && burger.addEventListener('click',()=>{
  if(document.body.classList.contains('menu-open')) return closeMenu();
  document.body.classList.add('menu-open'); burger.setAttribute('aria-expanded','true'); mmenu.setAttribute('aria-hidden','false');
  mtl?mtl.play():(mmenu.style.visibility='visible',mmenu.style.clipPath='none'); lenis&&lenis.stop();
});
addEventListener('keydown',e=>{if(e.key==='Escape') closeMenu();});

/* =========================================================
   GSAP
   ========================================================= */
if(!window.gsap || !window.ScrollTrigger){
  document.body.classList.remove('loading');
  $('.loader')?.remove(); $('.curtain')?.remove();
} else {
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ignoreMobileResize:true,limitCallbacks:true});
gsap.config({force3D:true});
const isMobile=matchMedia('(max-width: 760px)').matches;

/* Smooth scroll */
if(window.Lenis && !reduce){
  lenis=new Lenis({duration:1.15,smoothWheel:true});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

/* Anchor links */
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href'); const t=id==='#top'?0:(id.length>1?$(id):null); if(t===null) return;
  e.preventDefault(); closeMenu();
  lenis?lenis.scrollTo(t,{duration:1.4}):(t===0?scrollTo({top:0,behavior:'smooth'}):t.scrollIntoView({behavior:'smooth'}));
}));

/* Page transitions: curtain down, then navigate */
const curtain=$('.curtain');
$$('a[href*=".html"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||a.target==='_blank'||!curtain||reduce) return;
  e.preventDefault(); const href=a.href; closeMenu();
  $('.curtain__word span',curtain).textContent=a.dataset.label||a.textContent.trim()||'Keurina';
  gsap.timeline({onComplete:()=>location.href=href})
    .set(curtain,{yPercent:100,display:'grid'})
    .to(curtain,{yPercent:0,duration:.8,ease:'expo.inOut'})
    .fromTo('.curtain__word span',{yPercent:110},{yPercent:0,duration:.6,ease:'expo.out'},'-=.3');
}));
addEventListener('pageshow',e=>{ if(e.persisted && curtain) gsap.set(curtain,{yPercent:-100}); });

/* Split headings into masked word groups */
$$('.split').forEach(h=>{
  h.innerHTML=h.innerHTML.trim().replace(/(<em>.*?<\/em>)|([^\s<]+)/g,m=>`<span class="line" style="display:inline-block"><span>${m}</span></span> `);
});
const man=$('#manifesto');
if(man) man.innerHTML=man.innerHTML.replace(/(<em>)|(<\/em>)|([^\s<>]+)/g,(m,o,c,w)=>o||c||`<span class="w">${w}</span>`);

/* ---------- Intro ---------- */
const heroIn=()=>{
  const tl=gsap.timeline({defaults:{ease:'expo.out'}});
  if($('.hero__media .ph')){
    tl.fromTo('.hero__media .ph',{clipPath:'inset(18% 22% 18% 22% round 4px)'},{clipPath:'inset(0% 0% 0% 0% round 0px)',duration:1.8,ease:'expo.inOut'})
      .fromTo('.hero__media img',{scale:1.5},{scale:1.08,duration:2.4},'<');
  }
  tl.from('.hero__title span',{yPercent:110,rotate:6,duration:1.4,stagger:.05},'-=1.3')
    .from('.kick',{yPercent:120,duration:1,stagger:.1},'-=1.1')
    .from('.fade',{y:30,opacity:0,duration:1,stagger:.1},'-=1')
    .fromTo('.nav',{y:-40,opacity:0},{y:0,opacity:1,duration:1,clearProps:'transform'},'-=1');
  if($('.hero__badge')) tl.from('.hero__badge',{scale:0,rotate:-120,duration:1.4,ease:'back.out(1.6)'},'-=1');
  if($('.plate')) tl.from('.plate',{rotateY:-180,rotateZ:-40,scale:.3,opacity:0,transformPerspective:900,duration:1.8,ease:'expo.out'},'-=1.6');
  if($('.hero-tag')) tl.from('.hero-tag',{y:30,rotateX:-60,opacity:0,transformPerspective:800,duration:1.2,ease:'expo.out'},'-=1.2');
  if($('.arch-ring')) tl.from('.arch-ring',{scale:.9,opacity:0,duration:1.6,ease:'expo.out'},'-=1.6');
  return tl;
};
const ready=()=>{document.body.classList.remove('loading');lenis&&lenis.start();ScrollTrigger.refresh();};
const loader=$('.loader');
const master=gsap.timeline();
if(loader && !store.get('keurina-intro')){
  store.set('keurina-intro','1');
  if(curtain) gsap.set(curtain,{display:'none'});
  const c={v:0};
  master.to('.loader__word span',{y:0,duration:1.2,stagger:.06,ease:'expo.out'})
    .to('.loader__line i',{scaleX:1,duration:1.6,ease:'power2.inOut'},0)
    .to(c,{v:100,duration:1.6,ease:'power2.inOut',onUpdate:()=>$('.loader__count').textContent=Math.round(c.v)},0)
    .to('.loader__word span',{y:'-110%',duration:.8,stagger:.04,ease:'expo.in'},'+=.1')
    .to(loader,{clipPath:'inset(0 0 100% 0)',duration:1.1,ease:'expo.inOut'},'-=.25')
    .set(loader,{display:'none'})
    .add(heroIn(),'-=1.1');
} else {
  loader && gsap.set(loader,{display:'none'});
  if(curtain) master.to(curtain,{yPercent:-100,duration:1,ease:'expo.inOut',delay:.1}).set(curtain,{display:'none'});
  master.add(heroIn(),'-=.55');
}
master.add(ready);
if(reduce) master.progress(1);

if($('.hero__badge')) gsap.to('.hero__badge svg',{rotate:360,duration:18,repeat:-1,ease:'none'});

/* Hero on scroll */
if($('.hero')){
  gsap.timeline({scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}})
    .to('.hero__media',{yPercent:18,ease:'none'},0)
    .to('.hero__title',{yPercent:-40,scale:.92,opacity:.2,ease:'none'},0)
    .to('.hero__foot,.hero__kicker',{y:-80,opacity:0,ease:'none'},0)
    .to('.hero__badge',{y:-160,ease:'none'},0);
  if($('.plate')) gsap.to('.plate',{rotate:140,y:-60,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  if($('.hero-tag')) gsap.to('.hero-tag',{y:-120,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
}

/* Nav state */
let lastY=0;
ScrollTrigger.create({start:0,end:'max',onUpdate:s=>{
  const y=s.scroll(), nav=$('#nav');
  nav.classList.toggle('solid',y>innerHeight*.6);
  nav.classList.toggle('hide',y>innerHeight && y>lastY && !document.body.classList.contains('menu-open'));
  lastY=y;
}});

/* ---------- Reveals ---------- */
$$('.split').forEach(h=>gsap.from($$('.line > span',h),{yPercent:110,rotate:3,duration:1.3,ease:'expo.out',stagger:.07,scrollTrigger:{trigger:h,start:'top 85%'}}));
$$('.reveal').forEach(el=>gsap.from(el,{y:50,opacity:0,duration:1.2,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 88%'}}));
/* Photos : dévoilement 3D (bascule en profondeur + rideau), regroupé par lots pour la fluidité */
gsap.set('.clip',{clipPath:'inset(100% 0% 0% 0%)',rotateX:isMobile?10:22,y:isMobile?40:90,transformPerspective:1200});
ScrollTrigger.batch('.clip',{start:'top 88%',once:true,onEnter:b=>gsap.to(b,{clipPath:'inset(0% 0% 0% 0%)',rotateX:0,y:0,duration:1.6,ease:'expo.out',stagger:.12,clearProps:'transform'})});
$$('[data-speed]').forEach(img=>gsap.fromTo(img,{yPercent:-(+img.dataset.speed)},{yPercent:+img.dataset.speed,ease:'none',scrollTrigger:{trigger:img.closest('.ph'),start:'top bottom',end:'bottom top',scrub:true}}));
$$('.stagger').forEach(g=>gsap.from(g.children,{y:80,opacity:0,duration:1.2,stagger:.12,ease:'expo.out',scrollTrigger:{trigger:g,start:'top 82%'}}));

if(man) gsap.to('#manifesto .w',{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:man,start:'top 75%',end:'bottom 40%',scrub:true}});
if($('.wax-orb')) gsap.to('.wax-orb',{rotate:180,y:120,ease:'none',scrollTrigger:{trigger:'.wax-orb',start:'top bottom',end:'bottom top',scrub:true}});
if($('.about__media')) gsap.from('.about__media',{y:120,ease:'none',scrollTrigger:{trigger:'.about',start:'top bottom',end:'center center',scrub:true}});

/* Meaning — words drift apart then settle */
if($('.meaning__big')){
  gsap.fromTo('.meaning__big > span',{x:i=>i%2?160:-160,opacity:0},{x:0,opacity:1,ease:'none',stagger:.05,scrollTrigger:{trigger:'.meaning',start:'top 85%',end:'center center',scrub:true}});
  gsap.to('.meaning .wax',{rotate:120,ease:'none',scrollTrigger:{trigger:'.meaning',start:'top bottom',end:'bottom top',scrub:true}});
}

const mm=gsap.matchMedia();
mm.add('(min-width: 761px)',()=>{
  /* Horizontal menu */
  const track=$('#track');
  if(track){
    const dist=()=>track.scrollWidth-innerWidth;
    const tween=gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'#trackWrap',start:'center center',end:()=>'+='+dist(),pin:true,scrub:1,invalidateOnRefresh:true,anticipatePin:1,onUpdate:s=>gsap.set('#prog',{scaleX:s.progress})}});
    $$('.dish .ph img').forEach(img=>gsap.to(img,{scale:1,ease:'none',scrollTrigger:{trigger:img.closest('.dish'),containerAnimation:tween,start:'left right',end:'center center',scrub:true}}));
    /* Coverflow 3D : chaque plat pivote en entrant puis en sortant */
    $$('.dish').forEach(d=>{
      gsap.fromTo(d,{rotateY:-38,z:-260,opacity:.4},{rotateY:0,z:0,opacity:1,ease:'none',immediateRender:false,scrollTrigger:{trigger:d,containerAnimation:tween,start:'left right',end:'center 55%',scrub:true}});
      gsap.fromTo(d,{rotateY:0,z:0},{rotateY:32,z:-200,ease:'none',immediateRender:false,scrollTrigger:{trigger:d,containerAnimation:tween,start:'center 45%',end:'right left',scrub:true}});
    });
  }
  /* Tea floats */
  if($('.tea')){
    gsap.timeline({scrollTrigger:{trigger:'.tea',start:'top top',end:'+=120%',pin:true,scrub:1}})
      .from('.f1',{x:-300,y:200,rotate:-30,rotateY:-180,z:-400,scale:.4,transformPerspective:1000},0).from('.f2',{x:300,y:-150,rotate:40,rotateX:160,z:-400,scale:.4,transformPerspective:1000},0)
      .from('.f3',{x:-200,y:300,rotate:20,rotateY:140,z:-400,scale:.4,transformPerspective:1000},0).from('.f4',{x:300,y:250,rotate:-40,rotateX:-150,z:-400,scale:.4,transformPerspective:1000},0)
      .from('.tea .h2',{scale:.7},0)
      .to('.f1',{y:-120,rotate:12},.6).to('.f2',{y:-200,rotate:-10},.6).to('.f3',{y:-80},.6).to('.f4',{y:-160,rotate:8},.6);
  }
  /* Story: sticky images wipe in per step */
  const imgs=$$('.story__sticky .ph');
  $$('.step').forEach((s,i)=>{
    if(!imgs[i]||i===0) return;
    gsap.fromTo(imgs[i],{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)',ease:'none',scrollTrigger:{trigger:s,start:'top 85%',end:'top 35%',scrub:true}});
    gsap.fromTo($('img',imgs[i]),{scale:1.3},{scale:1,ease:'none',scrollTrigger:{trigger:s,start:'top 85%',end:'top 35%',scrub:true}});
  });
  $$('.step').forEach(s=>gsap.fromTo(s,{opacity:.25},{opacity:1,ease:'none',scrollTrigger:{trigger:s,start:'top 75%',end:'top 45%',scrub:true}}));
  /* Service blocks: media tilt-in */
  $$('.sb__media').forEach(m=>gsap.from(m,{rotate:m.closest('.sb--rev')?3:-3,scale:.9,ease:'none',scrollTrigger:{trigger:m,start:'top bottom',end:'center center',scrub:true}}));
});
mm.add('(max-width: 760px)',()=>{
  $$('.float').forEach((f,i)=>gsap.to(f,{y:i%2?-60:-110,rotate:i%2?10:-10,ease:'none',scrollTrigger:{trigger:'.tea',start:'top bottom',end:'bottom top',scrub:true}}));
});

/* Marquee with scroll velocity */
if($('#marq')){
  const marq=gsap.to('#marq',{xPercent:-50,duration:22,ease:'none',repeat:-1});
  ScrollTrigger.create({trigger:'.marquee',start:'top bottom',end:'bottom top',onToggle:s=>s.isActive?marq.play():marq.pause()});
  ScrollTrigger.create({trigger:'.marquee',start:'top bottom',end:'bottom top',onUpdate:s=>{
    const v=gsap.utils.clamp(-6,6,s.getVelocity()/300);
    gsap.to(marq,{timeScale:1+Math.abs(v),duration:.3,overwrite:true});
    gsap.to('#marq',{skewX:-v,duration:.4,overwrite:'auto'});
    gsap.to(marq,{timeScale:1,duration:1.2,delay:.3});
  }});
}

/* ---------- Carrousel 3D de la galerie ---------- */
const ringSec=$('.ring-sec');
if(ringSec){
  const ring=$('.ring',ringSec), cards=$$('.card',ring), n=cards.length, step=360/n;
  const state={rot:0};
  let R=0;
  const layout=()=>{
    const w=innerWidth, h=ringSec.clientHeight;
    const cw=Math.round(Math.min(w<761?w*.5:w*.21, h*.42, 360));
    const r=Math.round((cw/2)/Math.tan(Math.PI/n)*1.18);
    R=r;
    ringSec.style.setProperty('--cw',cw+'px');
    ringSec.style.setProperty('--persp',Math.round(Math.max(r*2.6,1100))+'px');
    cards.forEach((c,i)=>c.style.transform=`rotateY(${i*step}deg) translateZ(${r}px)`);
    paint();
  };
  const ops=cards.map(c=>gsap.quickSetter(c,'opacity'));
  let front=-1;
  const paint=()=>{
    gsap.set(ring,{rotateY:state.rot,rotateX:-6,z:-R});
    let best=-1,bestCos=-2;
    cards.forEach((c,i)=>{
      const a=(i*step+state.rot)*Math.PI/180, cos=Math.cos(a);
      ops[i](.3+.7*Math.max(0,(cos+1)/2)**1.4);
      if(cos>bestCos){bestCos=cos;best=i;}
    });
    if(best!==front){ if(front>-1) cards[front].classList.remove('front'); cards[best].classList.add('front'); front=best; }
  };
  layout();
  addEventListener('resize',()=>{clearTimeout(layout.t);layout.t=setTimeout(layout,150);});
  if(reduce){ paint(); }
  else{
    gsap.timeline({scrollTrigger:{trigger:ringSec,start:'top top',end:()=>'+='+Math.round(innerHeight*(isMobile?1.6:2.4)),pin:true,scrub:1,anticipatePin:1,invalidateOnRefresh:true}})
      .to(state,{rot:-(360-step),ease:'none',onUpdate:paint});
    /* entrée : l'anneau monte du fond */
    gsap.from(ring,{opacity:0,duration:1.4,ease:'expo.out',scrollTrigger:{trigger:ringSec,start:'top 70%'}});
    /* glisser au doigt / à la souris pour tourner aussi */
    let sx=null, base=0;
    const stage=$('.ring-stage',ringSec);
    stage.addEventListener('pointerdown',e=>{sx=e.clientX;base=state.rot;});
    addEventListener('pointerup',()=>{ if(sx===null) return; sx=null; const snap=Math.round(state.rot/step)*step; gsap.to(state,{rot:snap,duration:.8,ease:'expo.out',onUpdate:paint}); });
    addEventListener('pointermove',e=>{ if(sx===null||e.pointerType==='touch') return; state.rot=base+(e.clientX-sx)*.25; paint(); });
  }
}

/* Map */
$$('.route').forEach(r=>gsap.fromTo(r,{strokeDashoffset:400},{strokeDashoffset:0,ease:'none',scrollTrigger:{trigger:r.closest('.mapcard'),start:'top bottom',end:'bottom top',scrub:true}}));
$$('.pin').forEach(p=>gsap.from(p,{y:-60,opacity:0,duration:1.2,ease:'bounce.out',scrollTrigger:{trigger:p.closest('.mapcard'),start:'top 70%'}}));

/* Footer */
gsap.from('.foot__big span',{yPercent:100,stagger:.05,ease:'expo.out',duration:1.4,scrollTrigger:{trigger:'.foot',start:'top 85%'}});

/* ---------- Micro-interactions ---------- */
if(fine && !reduce){
  const cur=$('.cursor'),lab=$('.cursor__label');
  if(cur){
    const xTo=gsap.quickTo(cur,'x',{duration:.35,ease:'power3'}),yTo=gsap.quickTo(cur,'y',{duration:.35,ease:'power3'});
    const lx=gsap.quickTo(lab,'x',{duration:.35,ease:'power3'}),ly=gsap.quickTo(lab,'y',{duration:.35,ease:'power3'});
    addEventListener('mousemove',e=>{xTo(e.clientX);yTo(e.clientY);lx(e.clientX);ly(e.clientY);});
    $$('[data-cursor],.dish .ph').forEach(el=>{
      el.addEventListener('mouseenter',()=>{cur.classList.add('big');lab.textContent=el.dataset.cursor||'Voir';gsap.to(lab,{opacity:1,duration:.3});});
      el.addEventListener('mouseleave',()=>{cur.classList.remove('big');gsap.to(lab,{opacity:0,duration:.3});});
    });
  }
  $$('.magnetic').forEach(b=>{
    b.addEventListener('mousemove',e=>{const r=b.getBoundingClientRect();gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.3,y:(e.clientY-r.top-r.height/2)*.4,duration:.4,ease:'power3'});});
    b.addEventListener('mouseleave',()=>gsap.to(b,{x:0,y:0,duration:.8,ease:'elastic.out(1,.4)'}));
  });
  const svc=$('#svc'), box=$('.svc-img');
  if(svc && box){
    const imgs=$$('.ph',box);
    const bx=gsap.quickTo(box,'x',{duration:.6,ease:'power3'}),by=gsap.quickTo(box,'y',{duration:.6,ease:'power3'});
    let lastX=0;
    const br=gsap.quickTo(box,'rotate',{duration:.5,ease:'power3'});
    svc.addEventListener('mousemove',e=>{bx(e.clientX-150);by(e.clientY-190);br(gsap.utils.clamp(-12,12,(e.clientX-lastX)*.6));lastX=e.clientX;});
    $$('li',svc).forEach(li=>li.addEventListener('mouseenter',()=>imgs.forEach((p,i)=>p.classList.toggle('on',i==li.dataset.i))));
    svc.addEventListener('mouseenter',()=>gsap.to(box,{opacity:1,scale:1,duration:.5,ease:'expo.out'}));
    svc.addEventListener('mouseleave',()=>gsap.to(box,{opacity:0,scale:.6,duration:.4}));
  }
  const hero=$('.hero');
  if(hero){
    const himg=$('.hero__media img'), hb=$('.hero__badge');
    const hx=gsap.quickTo(himg,'x',{duration:1.2,ease:'power3'}), hy=gsap.quickTo(himg,'y',{duration:1.2,ease:'power3'});
    const hrx=gsap.quickTo('.hero__title','rotateY',{duration:1.2,ease:'power3'}), hry=gsap.quickTo('.hero__title','rotateX',{duration:1.2,ease:'power3'});
    const bx2=hb?gsap.quickTo(hb,'x',{duration:1.2,ease:'power3'}):null;
    gsap.set('.hero__title',{transformPerspective:1200});
    hero.addEventListener('mousemove',e=>{
      const dx=e.clientX/innerWidth-.5,dy=e.clientY/innerHeight-.5;
      hx(dx*-30); hy(dy*-20); hrx(dx*10); hry(dy*-8); bx2&&bx2(dx*40);
    });
  }
  $$('.val').forEach(v=>{
    v.addEventListener('mousemove',e=>{const r=v.getBoundingClientRect();gsap.to(v,{rotateY:((e.clientX-r.left)/r.width-.5)*10,rotateX:-((e.clientY-r.top)/r.height-.5)*10,transformPerspective:800,duration:.5});});
    v.addEventListener('mouseleave',()=>gsap.to(v,{rotateX:0,rotateY:0,duration:.8,ease:'elastic.out(1,.5)'}));
  });
}

/* Mobile menu timeline */
if(mmenu){
  mtl=gsap.timeline({paused:true})
    .set(mmenu,{visibility:'visible'})
    .to(mmenu,{clipPath:'circle(150% at calc(100% - 44px) 44px)',duration:.9,ease:'expo.inOut'})
    .from('.mmenu a span',{yPercent:110,stagger:.06,duration:.8,ease:'expo.out'},'-=.4')
    .from('.mmenu p',{opacity:0,y:20,duration:.6},'-=.5');
}

addEventListener('load',()=>ScrollTrigger.refresh());
}
}

/* ---------- Charte afro-européenne : frises, fallbacks, page charte ---------- */
{
const $ = (s,c=document)=>c.querySelector(s), $$ = (s,c=document)=>[...c.querySelectorAll(s)];
const G = window.gsap && window.ScrollTrigger;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Alternate image fallbacks between wax and bogolan */
$$('.ph').forEach((p,i)=>{ if(i%2) p.classList.add('alt'); });

/* Frises glide sideways with the scroll */
if(G && !reduce) $$('.frise').forEach((f,i)=>gsap.fromTo(f,{backgroundPositionX:0},{backgroundPositionX:(i%2?-1:1)*360,ease:'none',scrollTrigger:{trigger:f,start:'top bottom',end:'bottom top',scrub:true}}));

/* Swatches: copy hex */
const toast=$('.toast');
const say=t=>{ if(!toast) return; toast.textContent=t; toast.classList.add('show'); clearTimeout(say.t); say.t=setTimeout(()=>toast.classList.remove('show'),1800); };
$$('.sw').forEach(b=>b.addEventListener('click',async()=>{
  const hex=b.dataset.hex;
  try{ await navigator.clipboard.writeText(hex); say(hex+' copié'); }catch(e){ say(hex); }
  b.classList.add('copied'); setTimeout(()=>b.classList.remove('copied'),1500);
}));

/* Charte sub-nav active state */
const sgl=$$('.sg-nav a');
if(sgl.length && G) sgl.forEach(a=>{ const t=$(a.getAttribute('href')); t && ScrollTrigger.create({trigger:t,start:'top 40%',end:'bottom 40%',onToggle:s=>s.isActive&&(sgl.forEach(x=>x.classList.remove('on')),a.classList.add('on'))}); });

/* Spacing bars + ratio bar */
if(G){
  $$('.space i').forEach(i=>gsap.from(i,{scaleX:0,duration:1.2,ease:'expo.out',scrollTrigger:{trigger:i,start:'top 90%'}}));
  $$('.ratio div').forEach((d,k)=>gsap.from(d,{flexGrow:0,width:0,duration:1.4,delay:k*.08,ease:'expo.inOut',scrollTrigger:{trigger:'.ratio',start:'top 85%'}}));
}

/* Motion demos: replay on click / hover */
const demos={
  ease:m=>gsap.fromTo($('.mo__dot',m),{x:0},{x:()=>$('.mo__stage',m).clientWidth-40,duration:1.4,ease:'expo.inOut',yoyo:true,repeat:1}),
  mask:m=>gsap.fromTo($('.mo__mask span',m),{yPercent:110},{yPercent:0,duration:1.2,ease:'expo.out'}),
  clip:m=>gsap.fromTo($('.mo__clip',m),{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)',duration:1.4,ease:'expo.inOut'}),
};
if(G) $$('.mo').forEach(m=>{
  const run=()=>demos[m.dataset.demo](m);
  m.addEventListener('click',run); m.addEventListener('mouseenter',run);
  ScrollTrigger.create({trigger:m,start:'top 80%',once:true,onEnter:run});
});
}

/* ---------- Table 3D : carrousel des assiettes qui tourne tout seul ---------- */
{
const root=document.querySelector('.table3d');
if(root){
  const stage=root.querySelector('.t3-stage'), ring=root.querySelector('.t3-ring');
  const cards=[...ring.querySelectorAll('.t3-card')], n=cards.length, step=360/n;
  const nameBox=root.querySelector('.t3-name');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G=window.gsap;
  let rot=0, vel=0, R=0, hover=false, drag=null, active=false, front=-1, snapTw=null;
  const AUTO=-9; /* degrés par seconde */

  const layout=()=>{
    const w=innerWidth, h=stage.clientHeight;
    const cw=Math.round(Math.max(150,Math.min(w<601?w*.46:w*.17, h*.5, 290)));
    R=Math.round((cw/2)/Math.tan(Math.PI/n)*1.14);
    root.style.setProperty('--cw',cw+'px');
    stage.style.setProperty('--p',Math.round(Math.max(R*3,1200))+'px');
    cards.forEach((c,i)=>c.style.transform=`rotateY(${i*step}deg) translateZ(${R}px)`);
    paint();
  };
  const setName=i=>{
    const c=cards[i], html=`<div class="t3-in"><span class="t3-tag">${c.dataset.tag}</span><b>${c.dataset.name}</b></div>`;
    const old=nameBox.querySelector('.t3-in');
    nameBox.insertAdjacentHTML('beforeend',html);
    const nw=nameBox.lastElementChild;
    if(G && !reduce){
      G.fromTo(nw,{yPercent:100,opacity:0},{yPercent:0,opacity:1,duration:.7,ease:'expo.out'});
      old && G.to(old,{yPercent:-100,opacity:0,duration:.5,ease:'expo.in',onComplete:()=>old.remove()});
    } else old && old.remove();
  };
  const paint=()=>{
    ring.style.transform=`translateZ(${-R}px) rotateX(-7deg) rotateY(${rot}deg)`;
    let best=0,bc=-2;
    for(let i=0;i<n;i++){
      const a=(i*step+rot)*Math.PI/180, c=Math.cos(a);
      cards[i].style.opacity=(.18+.82*Math.pow((c+1)/2,1.6)).toFixed(3);
      cards[i].style.zIndex=Math.round(c*100)+100;
      if(c>bc){bc=c;best=i;}
    }
    if(best!==front){front=best;setName(best);}
  };
  const goTo=delta=>{
    const target=Math.round(rot/step)*step - delta*step;
    vel=0;
    if(G){ snapTw&&snapTw.kill(); const o={r:rot}; snapTw=G.to(o,{r:target,duration:reduce?0:.9,ease:'expo.out',onUpdate:()=>{rot=o.r;paint();},onComplete:()=>snapTw=null}); }
    else { rot=target; paint(); }
  };
  const toCard=i=>{ let d=((-(i*step)-rot)%360+540)%360-180; goTo(-Math.round(d/step)); };

  /* animation continue, seulement quand le carrousel est visible */
  if(G){
    G.ticker.add((t,dt)=>{
      if(!active||drag||snapTw) return;
      const s=dt/1000;
      const auto=(reduce||hover)?0:AUTO;
      vel*=Math.pow(.05,s);                 /* inertie qui s'amortit */
      rot+= (auto + vel)*s;
      paint();
    });
  }
  new IntersectionObserver(es=>es.forEach(e=>active=e.isIntersecting),{rootMargin:'100px'}).observe(stage);

  /* glisser (souris et doigt) */
  stage.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY,r:rot,t:performance.now(),lx:e.clientX,moved:false,id:e.pointerId}; snapTw&&snapTw.kill(); snapTw=null; });
  addEventListener('pointermove',e=>{
    if(!drag) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.moved){ if(Math.abs(dx)<6) return; if(Math.abs(dy)>Math.abs(dx)) { drag=null; return; } drag.moved=true; try{stage.setPointerCapture(drag.id)}catch(_){} }
    const now=performance.now(), k=.22;
    vel=((e.clientX-drag.lx)*k)/Math.max(1,(now-drag.t))*1000; drag.t=now; drag.lx=e.clientX;
    rot=drag.r+dx*k; paint();
  });
  addEventListener('pointerup',e=>{ if(!drag) return; const moved=drag.moved; drag=null; if(!moved){ const c=e.target.closest&&e.target.closest('.t3-card'); if(c) toCard(cards.indexOf(c)); } vel=Math.max(-400,Math.min(400,vel)); });
  addEventListener('pointercancel',()=>drag=null);

  if(matchMedia('(hover:hover)').matches){ stage.addEventListener('mouseenter',()=>hover=true); stage.addEventListener('mouseleave',()=>hover=false); }
  root.querySelector('.t3-prev').addEventListener('click',()=>goTo(-1));
  root.querySelector('.t3-next').addEventListener('click',()=>goTo(1));
  stage.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft'){e.preventDefault();goTo(-1);} if(e.key==='ArrowRight'){e.preventDefault();goTo(1);} });

  /* le scroll donne un élan au carrousel */
  if(window.ScrollTrigger && !reduce) ScrollTrigger.create({trigger:root,start:'top bottom',end:'bottom top',onUpdate:s=>{ if(!drag) vel+=gsap.utils.clamp(-60,60,s.getVelocity()/40); }});

  /* entrée : l'anneau se déploie */
  if(G && !reduce){
    G.set(cards,{scale:.6});
    G.to(cards,{scale:1,duration:1.6,ease:'expo.out',stagger:.04,scrollTrigger:{trigger:stage,start:'top 80%'}});
    G.from(ring,{rotateZ:0,duration:0});
  }
  layout();
  addEventListener('resize',()=>{clearTimeout(layout.t);layout.t=setTimeout(layout,150);});
}
}


/* ---------- Orbite 3D du haut de page : les assiettes tournent toutes seules autour de l'arche ---------- */
{
const art=document.querySelector('.hero2:not(.hero2--page) .hero-art'), orbit=art&&art.querySelector('.orbit');
if(orbit){
  const cards=[...orbit.querySelectorAll('.ob-card')], n=cards.length, step=Math.PI*2/n;
  const tag=art.querySelector('.hero-tag');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G=window.gsap;
  let rot=0, speed=0, target=.24, R=200, tilt=.2, active=true, front=-1, hover=false, intro=reduce?1:0;
  const layout=()=>{
    const w=art.clientWidth;
    R=Math.round(w*(innerWidth<561?.74:innerWidth<901?.72:.68));
    /* l'orbite ne doit jamais passer sur les textes ni sortir de l'écran */
    const ocGuess=Math.round(Math.max(64,Math.min(w*.3,150)));
    const ar=art.getBoundingClientRect(), txt=art.closest('.hero__inner').firstElementChild.getBoundingClientRect();
    const cx=ar.left+ar.width/2;
    let leftLimit = (innerWidth>1100) ? txt.right+16 : 8;
    const maxR=Math.max(w*.42, Math.min(cx-leftLimit, innerWidth-8-cx) - ocGuess/2);
    R=Math.min(R, Math.round(maxR));
    const oc=Math.round(Math.max(64,Math.min(w*.3,150)));
    art.style.setProperty('--oc',oc+'px');
    art.style.setProperty('--op',Math.round(R*4.2)+'px');
    paint();
  };
  const setTag=i=>{
    if(!tag) return;
    const c=cards[i], old=tag.querySelector('.ht-in');
    const nw=document.createElement('span'); nw.className='ht-in';
    const b=document.createElement('b'); b.textContent=c.dataset.name; nw.append(b, document.createTextNode(c.dataset.tag));
    if(G && !reduce && old){
      G.killTweensOf(tag.children);
      [...tag.children].forEach(x=>{ if(x!==old) x.remove(); });
      G.to(old,{y:-12,opacity:0,duration:.22,ease:'power2.in',onComplete:()=>{
        old.remove(); tag.append(nw);
        G.fromTo(nw,{y:14,opacity:0},{y:0,opacity:1,duration:.5,ease:'expo.out'});
      }});
    } else { old&&old.remove(); tag.append(nw); }
  };
  const paint=()=>{
    let best=0,bz=-1e9;
    for(let i=0;i<n;i++){
      const a=i*step+rot, x=Math.sin(a)*R*intro, z=Math.cos(a)*R*intro, y=Math.cos(a)*R*tilt*intro;
      const c=cards[i];
      c.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px)`;
      c.style.opacity=(z<0? .45+.55*(1+z/R) : 1).toFixed(3);
      if(z>bz){bz=z;best=i;}
    }
    if(best!==front){ front>-1&&cards[front].classList.remove('front'); cards[best].classList.add('front'); front=best; if(intro>.9) setTag(best); }
  };
  if(G){
    G.ticker.add((t,dt)=>{
      if(!active) return;
      const goal=(reduce||hover)?0:target;
      speed+= (goal-speed)*Math.min(1,dt/400);
      rot-= speed*dt/1000;
      paint();
    });
    if(!reduce){
      const o={v:0};
      G.to(o,{v:1,duration:2.2,ease:'expo.out',delay:document.querySelector('.loader')&&getComputedStyle(document.querySelector('.loader')).display!=='none'?3.6:1.1,onUpdate:()=>{intro=o.v;}});
      G.from(cards,{scale:0,duration:1.4,ease:'back.out(1.7)',stagger:.06,delay:1.2});
      /* le scroll accélère l'orbite */
      window.ScrollTrigger && ScrollTrigger.create({trigger:'.hero',start:'top top',end:'bottom top',onUpdate:s=>{speed+=Math.min(1.5,Math.abs(s.getVelocity())/4000);}});
    }
  }
  new IntersectionObserver(es=>es.forEach(e=>active=e.isIntersecting)).observe(art);
  if(matchMedia('(hover:hover)').matches){ orbit.addEventListener('mouseover',()=>hover=true); orbit.addEventListener('mouseout',()=>hover=false); }
  cards.forEach((c,i)=>c.addEventListener('click',()=>{
    /* amène l'assiette cliquée devant */
    const cur=((i*step+rot)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
    if(G){ const o={r:rot}; G.to(o,{r:rot-cur,duration:1,ease:'expo.out',onUpdate:()=>{rot=o.r;}}); } else { rot-=cur; paint(); }
  }));
  layout(); setTag(0);
  addEventListener('resize',()=>{clearTimeout(layout.t);layout.t=setTimeout(layout,150);});
  addEventListener('load',layout); document.fonts&&document.fonts.ready.then(layout);
}
}
