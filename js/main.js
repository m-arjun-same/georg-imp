/* Clean n Easy — georg-imp: site behaviour (header, menu, marquee,
   GSAP scroll motion, the working detail scan, before/after slider). */
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0); /* scan/animations track wall-clock even if frames are scarce */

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
  else scanStatus.textContent = 'In progress…';
}
function playScan() {
  if (scanTween) scanTween.kill();
  rows.forEach(li => li.classList.remove('done', 'scan'));
  scanFinal.style.display = 'none';
  scanState.p = 0; scanRender();
  scanTween = gsap.to(scanState, {
    p: 100, duration: 7.5, ease: 'power1.inOut', onUpdate: scanRender,
    onComplete: () => gsap.delayedCall(3.6, () => { if (scanInView) playScan(); })
  });
}
const scanPanel = document.querySelector('.scan-panel');
function scanEnter() {
  scanPanel.classList.add('in');
  scanInView = true;
  if (scanTween && scanTween.isActive()) return;
  if (scanTween && scanState.p < 100) { scanTween.resume(); return; }
  playScan();
}
function scanLeave() { scanInView = false; if (scanTween) scanTween.pause(); }
new IntersectionObserver(en => { en[0].isIntersecting ? scanEnter() : scanLeave(); }, { threshold: 0.18 }).observe(scanPanel);
setInterval(() => { /* fallback if IO is shy */
  const r = scanPanel.getBoundingClientRect();
  const vis = r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.15;
  if (vis && !scanInView) scanEnter();
  if (!vis && scanInView) scanLeave();
}, 700);

/* ============ before / after slider ============ */
const baCard = document.getElementById('baCard');
let baPos = 62, baDrag = false;
function baSet(p) {
  baPos = Math.min(97, Math.max(3, p));
  baCard.style.setProperty('--pos', baPos + '%');
}
function baFromEvent(e) {
  const r = baCard.getBoundingClientRect();
  baSet((e.clientX - r.left) / r.width * 100);
}
baCard.addEventListener('pointerdown', e => { baDrag = true; baCard.setPointerCapture(e.pointerId); baFromEvent(e); });
baCard.addEventListener('pointermove', e => { if (baDrag) baFromEvent(e); });
addEventListener('pointerup', () => baDrag = false);
new IntersectionObserver((en, ob) => {
  if (!en[0].isIntersecting) return;
  ob.disconnect();
  const o = { p: 88 };
  gsap.to(o, {
    p: 62, duration: 1.8, ease: 'power3.inOut', delay: 0.3,
    onUpdate: () => { if (!baDrag) baSet(o.p); }
  });
}, { threshold: 0.35 }).observe(baCard);
