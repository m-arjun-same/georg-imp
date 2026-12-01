/* Clean n Easy — georg-imp: site behaviour (header, menu, marquee,
   GSAP scroll motion, the working detail scan, before/after slider). */
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0); /* scan/animations track wall-clock even if frames are scarce */

/* Lenis smooth scrolling, driven by GSAP's ticker */
const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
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
    scrollTrigger: { trigger: img.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: 0.6 }
  });
});

/* ============ HERO — pinned scroll transformation ============ */
gsap.timeline({
  scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', scrub: 0.6, pin: true, anticipatePin: 1 }
})
  .to('.hero-word--top', { yPercent: -38, opacity: 0.2, ease: 'none' }, 0)
  .to('.hero-word--bottom', { yPercent: 38, opacity: 0.2, ease: 'none' }, 0)
  .to('#heroStage', { scale: 1.08, yPercent: 3, ease: 'none' }, 0)
  .to('.hero-side, .hero-arrow', { opacity: 0, ease: 'none' }, 0)
  .to('.hero-meta', { yPercent: 40, opacity: 0, ease: 'none' }, 0)
  .to('.hero-strip', { yPercent: 70, opacity: 0, ease: 'none' }, 0);

/* ============ the working detail scan ============ */
const ZONES = [
  { at: 6,  zone: 'Paint',      find: 'Swirl marks & dull finish found',    need: 'Paint Correction' },
  { at: 27, zone: 'Wheels',     find: 'Brake-dust build-up on all wheels',  need: 'Tire & Wheel Cleaning' },
  { at: 48, zone: 'Body',       find: 'Road film & water spots on panels',  need: 'Hand Wash & Detail' },
  { at: 69, zone: 'Interior',   find: 'Dust in vents, seats need care',     need: 'Interior Detailing' },
  { at: 87, zone: 'Protection', find: 'No coating — paint is unprotected',  need: 'Ceramic Coating + Spray Wax' }
];
const resultsEl = document.getElementById('scanResults');
resultsEl.innerHTML = ZONES.map(z =>
  `<li><span class="dot"></span><span class="z">${z.zone.toUpperCase()}</span><span class="f">${z.find}</span><span class="n">${z.need}</span><span class="tick">✓</span></li>`).join('');
const rows = [...resultsEl.children];
const scanState = { p: 0 };
let scanTween = null, scanInView = false;
const scanBar = document.getElementById('scanBar');
const scanPct = document.getElementById('scanPct');
const scanMeter = document.getElementById('scanMeter');
const scanStatus = document.getElementById('scanStatus');
const scanFinal = document.getElementById('scanFinal');
window.CNE = { scanP: 0 };

function scanRender() {
  const p = scanState.p;
  window.CNE.scanP = p;
  scanPct.textContent = Math.round(p) + '%';
  scanMeter.style.width = p + '%';
  scanBar.style.left = `calc(${p}% - 40px)`;
  scanBar.style.opacity = p > 0 && p < 100 ? 1 : 0;
  rows.forEach((li, i) => {
    li.classList.toggle('done', p >= ZONES[i].at + 11);
    li.classList.toggle('scan', p >= ZONES[i].at && p < ZONES[i].at + 11);
  });
  if (p >= 100) { scanStatus.textContent = 'Complete'; scanFinal.style.display = 'flex'; }
  else { scanStatus.textContent = 'In progress\u2026'; scanFinal.style.display = 'none'; }
}
scanRender();
/* the scan is scroll-driven: the panel pins and your scroll runs the scan */
const scanPanel = document.querySelector('.scan-panel');
ScrollTrigger.create({
  trigger: '.scan-sec', start: 'top top',
  end: () => '+=' + Math.round(innerHeight * (innerWidth < 760 ? 1.15 : 1.5)),
  pin: true, scrub: 0.4, anticipatePin: 1,
  onToggle: self => scanPanel.classList.toggle('in', self.isActive || self.progress > 0),
  onUpdate: self => { scanState.p = self.progress * 100; scanRender(); }
});

/* Carithom panel: the giant word drifts against the scroll */
gsap.fromTo('.ca-word', { xPercent: -1.8 }, {
  xPercent: 1.8, ease: 'none',
  scrollTrigger: { trigger: '.ba-sec', start: 'top bottom', end: 'bottom top', scrub: 0.7 }
});
gsap.fromTo('.ca-car', { scale: 0.965 }, {
  scale: 1.02, ease: 'none',
  scrollTrigger: { trigger: '.ba-sec', start: 'top bottom', end: 'bottom top', scrub: 0.7 }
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
