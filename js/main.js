/* Clean n Easy — georg-imp: site behaviour (header, menu, marquee,
   GSAP scroll motion, the working detail scan, before/after slider). */
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0); /* scan/animations track wall-clock even if frames are scarce */

/* Lenis smooth scrolling, driven by GSAP's ticker */
const lenis = new Lenis({ duration: 0.85, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const el = document.querySelector(a.getAttribute('href'));
  if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); }
}));

/* header + mobile menu */
const head = document.getElementById('siteHead');
addEventListener('scroll', () => head.classList.toggle('scrolled', scrollY > 40), { passive: true });
const menu = document.getElementById('mobileMenu');
document.getElementById('burger').addEventListener('click', () => menu.classList.toggle('open'));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));

/* marquee */
const MQ = ['HAND WASH & DETAIL', 'PAINT CORRECTION', 'CERAMIC COATING', 'INTERIOR DETAILING', 'TIRE & WHEEL CLEANING', 'SPRAY WAX & SHINE'];
const group = MQ.map(t => `<span>${t} ✦</span>`).join('');
document.getElementById('marqueeTrack').innerHTML = group + group;

/* scroll motion */
gsap.utils.toArray('.reveal').forEach(el => {
  gsap.fromTo(el, { y: 38, opacity: 0 }, {
    y: 0, opacity: 1, duration: 0.95, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 86%' }
  });
});
gsap.utils.toArray('.reveal-scale').forEach(el => {
  gsap.fromTo(el, { y: 48, opacity: 0.2, scale: 0.985 }, {
    y: 0, opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%' }
  });
});
gsap.utils.toArray('.gal-row figure').forEach((el, i) => {
  const lift = i % 2 ? (innerWidth <= 760 ? 30 : 64) : 0;
  gsap.fromTo(el, { y: lift + 60, opacity: 0 }, {
    y: lift, opacity: 1, duration: 0.9, ease: 'power3.out', delay: i * 0.1,
    scrollTrigger: { trigger: el, start: 'top 92%' }
  });
});

/* gallery photos parallax continuously as the page scrolls */
gsap.utils.toArray('.gal-row figure img').forEach(img => {
  gsap.fromTo(img, { yPercent: -4.5 }, {
    yPercent: 4.5, ease: 'none',
    scrollTrigger: { trigger: img.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: 0.35 }
  });
});

/* ============ HERO — pinned scroll transformation ============ */
gsap.timeline({
  scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=75%', scrub: 0.3, pin: true, anticipatePin: 1 }
})
  .to('.hero-word--top', { yPercent: -38, opacity: 0.2, ease: 'none' }, 0)
  .to('.hero-word--bottom', { yPercent: 38, opacity: 0.2, ease: 'none' }, 0)
  .to('#heroStage', { scale: 1.08, yPercent: 3, ease: 'none' }, 0)
  .to('.hero-side, .hero-arrow', { opacity: 0, ease: 'none' }, 0)
  .to('.hero-meta', { yPercent: 40, opacity: 0, ease: 'none' }, 0)
  .to('.hero-strip', { yPercent: 70, opacity: 0, ease: 'none' }, 0);

/* scan panel: the title lines rise as it arrives (static panel, as the reference) */
const scanPanelEl = document.querySelector('.scan-panel');
new IntersectionObserver((en, ob) => {
  if (en[0].isIntersecting) { scanPanelEl.classList.add('in'); ob.disconnect(); }
}, { threshold: 0.25 }).observe(scanPanelEl);

/* Carithom panel: the giant word drifts against the scroll */
gsap.fromTo('.ca-word', { xPercent: -1.8 }, {
  xPercent: 1.8, ease: 'none',
  scrollTrigger: { trigger: '.ba-sec', start: 'top bottom', end: 'bottom top', scrub: 0.4 }
});
gsap.fromTo('.ca-car', { scale: 0.965 }, {
  scale: 1.02, ease: 'none',
  scrollTrigger: { trigger: '.ba-sec', start: 'top bottom', end: 'bottom top', scrub: 0.4 }
});

/* ============ before / after — Carithom split drag ============ */
const caPanel = document.getElementById('caPanel');
let caPos = 58, caDrag = false;
function caSet(p) {
  caPos = Math.min(94, Math.max(6, p));
  caPanel.style.setProperty('--pos', caPos + '%');
}
function caFromEvent(e) {
  const r = caPanel.getBoundingClientRect();
  caSet((e.clientX - r.left) / r.width * 100);
}
caPanel.addEventListener('pointerdown', e => {
  if (e.target.closest('a')) return;
  caDrag = true; caPanel.setPointerCapture(e.pointerId); caFromEvent(e);
});
caPanel.addEventListener('pointermove', e => { if (caDrag) caFromEvent(e); });
addEventListener('pointerup', () => caDrag = false);
new IntersectionObserver((en, ob) => {
  if (!en[0].isIntersecting) return;
  ob.disconnect();
  const o = { p: 88 }; caSet(88);
  gsap.to(o, {
    p: 58, duration: 1.7, ease: 'power3.inOut', delay: 0.3,
    onUpdate: () => { if (!caDrag) caSet(o.p); }
  });
}, { threshold: 0.35 }).observe(caPanel);

addEventListener('load', () => ScrollTrigger.refresh());

/* ============ LOADER — brand counter, curtain lift ============ */
lenis.stop();
window.__siteLoaded = new Promise(res => { window.__resolveSiteLoaded = res; });
(() => {
  const loader = document.getElementById('loader');
  const pct = document.getElementById('loaderPct');
  const bar = document.getElementById('loaderBar');
  const o = { p: 0 };
  const done = () => {
    if (window.__resolveSiteLoaded) window.__resolveSiteLoaded();
    gsap.to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut', delay: 0.15,
      onComplete: () => { loader.style.display = 'none'; lenis.start(); ScrollTrigger.refresh(); } });
  };
  gsap.to(o, { p: 100, duration: 1.25, ease: 'power2.inOut',
    onUpdate: () => { pct.textContent = Math.round(o.p) + '%'; bar.style.width = o.p + '%'; },
    onComplete: done });
  loader.addEventListener('click', () => { gsap.killTweensOf(o); done(); });
})();

/* ============ PROCESS — pinned, image changes with scroll ============ */
(() => {
  const imgs = [...document.querySelectorAll('.proc-img')];
  const steps = [...document.querySelectorAll('.proc-step')];
  const num = document.getElementById('procNum');
  const prog = document.getElementById('procProg');
  let cur = -1;
  function setStep(i, p) {
    if (p != null) prog.style.height = p * 100 + '%';
    if (i === cur) return;
    cur = i;
    imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    steps.forEach((st, k) => st.classList.toggle('is-active', k === i));
    num.textContent = '0' + (i + 1);
  }
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    ScrollTrigger.create({
      trigger: '.process', start: 'top top', end: '+=170%', pin: true, scrub: 0.3, anticipatePin: 1,
      onUpdate: self => setStep(Math.min(3, Math.floor(self.progress * 4)), self.progress)
    });
  });
  mm.add('(max-width: 899px)', () => {
    steps.forEach((st, i) => ScrollTrigger.create({
      trigger: st, start: 'top 62%', end: 'bottom 40%',
      onToggle: self => { if (self.isActive) setStep(i, (i + 1) / 4); }
    }));
  });
})();

/* services photos drift inside their cards */
gsap.utils.toArray('.svc-card img').forEach(img => {
  gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none',
    scrollTrigger: { trigger: img.closest('.svc-card'), start: 'top bottom', end: 'bottom top', scrub: 0.35 } });
});

/* FAQ accordion */
document.querySelectorAll('.faq-item').forEach(item => {
  const q = item.querySelector('.faq-q'), a = item.querySelector('.faq-a');
  q.addEventListener('click', () => {
    const open = item.classList.toggle('open');
    a.style.maxHeight = open ? a.scrollHeight + 'px' : '0px';
  });
});

/* CTA headline sweeps in against the scroll */
gsap.fromTo('.cta-sec h2', { xPercent: -4, opacity: 0.3 }, {
  xPercent: 0, opacity: 1, ease: 'none',
  scrollTrigger: { trigger: '.cta-sec', start: 'top bottom', end: 'top 30%', scrub: 0.4 }
});
