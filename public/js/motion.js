// Motion layer: scroll reveals, photo slideshows, background videos, parallax and counters.
// Everything is skipped when the visitor asks the OS for reduced motion (accessibility).

// ---------- 1. Reveal elements as they scroll into view ----------
const REVEAL_SELECTOR = '.item-card, .feature, .section-head, .panel, .fact, .reel, .banner, .detail-img, .exp, .steps li, .partner';
const revealObserver = 'IntersectionObserver' in window && !reduceMotion
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
  : null;

function prepareReveals() {
  if (!revealObserver) return;
  document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
    if (el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    // Items in the same row appear one after another (staggered)
    const box = el.parentElement.classList.contains('row') ? el : el.parentElement.closest('[class*="col-"]') || el;
    const index = [...box.parentElement.children].indexOf(box);
    el.style.setProperty('--delay', `${Math.min(Math.max(index, 0), 5) * 70}ms`);
    revealObserver.observe(el);
  });
}

// ---------- 2. Cross-fading photo slideshows (hero background, collage) ----------
function buildSlides() {
  document.querySelectorAll('.slides[data-photos]').forEach((box) => {
    if (box.dataset.ready) return;
    box.dataset.ready = '1';
    box.dataset.photos.split(',').forEach((src, i) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.decoding = 'async';
      if (i > 0) img.loading = 'lazy';
      if (i === 0) img.classList.add('on');
      box.appendChild(img);
    });
  });
}

let tick = 0;
setInterval(() => {
  if (reduceMotion || document.hidden) return;
  tick += 1;
  document.querySelectorAll('.slides[data-auto]').forEach((box, k) => {
    if ((tick + k) % 3) return; // stagger: not every slideshow changes at the same moment
    const r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return; // only animate what is on screen
    const imgs = box.querySelectorAll('img');
    if (imgs.length < 2) return;
    const cur = [...imgs].findIndex((img) => img.classList.contains('on'));
    imgs[cur].classList.remove('on');
    const next = (cur + 1) % imgs.length;
    imgs[next].classList.add('on');
    box.dispatchEvent(new CustomEvent('slidechange', { detail: next })); // e.g. the hero caption listens
  });
}, 1600);

// ---------- 3. Videos: play only while visible ----------
const videoObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !reduceMotion) v.play().catch(() => {});
      else v.pause();
    }), { threshold: 0.35 })
  : null;

function watchVideos() {
  document.querySelectorAll('.banner video, .l-dark > video, .hero video').forEach((v) => {
    if (v.dataset.watched) return;
    v.dataset.watched = '1';
    const start = Number(v.dataset.start || 0);
    if (start) {
      // Skip the title card at the start of the clip, and loop from there
      v.addEventListener('loadedmetadata', () => { if (v.currentTime < start) v.currentTime = start; });
      v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime > v.duration - 0.4) v.currentTime = start; });
    }
    if (reduceMotion) { v.removeAttribute('autoplay'); v.pause(); }
    if (videoObserver) videoObserver.observe(v);
  });
  // Reels: autoplay when scrolled into view on touch screens, on hover with a mouse
  document.querySelectorAll('.reel video').forEach((v) => {
    if (v.dataset.watched) return;
    v.dataset.watched = '1';
    const card = v.closest('.reel');
    card.addEventListener('mouseenter', () => { if (!reduceMotion) v.play().catch(() => {}); });
    card.addEventListener('mouseleave', () => v.pause());
    if (window.matchMedia('(hover: none)').matches && videoObserver) videoObserver.observe(v);
  });
}

// ---------- 4. Numbers count up ----------
function countUp(el) {
  const target = Number(el.textContent);
  if (!target || reduceMotion) return;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / 900, 1);
    el.textContent = Math.round(target * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
document.querySelectorAll('[data-count]').forEach((el) => {
  new MutationObserver((_, obs) => { obs.disconnect(); countUp(el); }).observe(el, { childList: true });
});

// ---------- 5. Parallax on the hero and header state on scroll ----------
const heroBg = document.querySelector('.l-hero .slides, .hero video');
window.addEventListener('scroll', () => {
  document.body.classList.toggle('scrolled', window.scrollY > 10);
  if (heroBg && !reduceMotion && window.scrollY < window.innerHeight) {
    heroBg.style.transform = `translateY(${window.scrollY * 0.3}px)`;
  }
}, { passive: true });

// Run now, and again whenever the page adds content (cards loaded by fetch)
function refresh() { buildSlides(); prepareReveals(); watchVideos(); }
refresh();
new MutationObserver(refresh).observe(document.getElementById('main'), { childList: true, subtree: true });
