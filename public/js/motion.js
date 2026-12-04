// Motion layer: scroll reveals, hero video, parallax and counters.
// Everything is skipped when the visitor asks the OS for reduced motion (accessibility).

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 1. Reveal elements as they scroll into view ----------
const REVEAL_SELECTOR = '.item-card, .feature, .section-head, .panel, .fact, .reel, .banner, .detail-img';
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

function prepareReveals(root = document) {
  if (!revealObserver) return;
  root.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
    if (el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    // Cards in the same row appear one after another (staggered)
    const siblings = el.parentElement && el.parentElement.parentElement
      ? [...el.parentElement.parentElement.children].indexOf(el.parentElement) : 0;
    el.style.setProperty('--delay', `${Math.min(Math.max(siblings, 0), 5) * 70}ms`);
    revealObserver.observe(el);
  });
}

// Cards are added later by fetch(), so watch the page for new elements
if (revealObserver) {
  prepareReveals();
  new MutationObserver(() => prepareReveals()).observe(document.getElementById('main'), { childList: true, subtree: true });
}

// ---------- 2. Background travel video in the hero ----------
const heroVideo = document.querySelector('.hero video');
if (heroVideo) {
  if (reduceMotion) {
    heroVideo.removeAttribute('autoplay');
    heroVideo.pause();
  } else {
    // Skip the 4-second title card at the start of the clip, then loop the travel footage
    const START = 4;
    const begin = () => { if (heroVideo.currentTime < START) heroVideo.currentTime = START; };
    heroVideo.addEventListener('loadedmetadata', begin);
    heroVideo.addEventListener('timeupdate', () => {
      if (heroVideo.duration && heroVideo.currentTime > heroVideo.duration - 0.4) heroVideo.currentTime = START;
    });
    heroVideo.addEventListener('playing', () => heroVideo.classList.add('playing'));
    heroVideo.play().catch(() => { /* autoplay blocked: the poster image stays */ });

    // Pause the video when it is off screen (saves battery and data)
    new IntersectionObserver(([e]) => (e.isIntersecting ? heroVideo.play().catch(() => {}) : heroVideo.pause()))
      .observe(heroVideo);

    // Gentle parallax: the video moves slower than the page
    const hero = heroVideo.closest('.hero');
    window.addEventListener('scroll', () => {
      const y = Math.min(window.scrollY, hero.offsetHeight);
      heroVideo.style.transform = `translateY(${y * 0.25}px) scale(1.08)`;
    }, { passive: true });
  }
}

// ---------- 3. Banner videos (tours, stays pages) ----------
document.querySelectorAll('.banner video').forEach((v) => {
  if (reduceMotion) { v.pause(); return; }
  v.play().catch(() => {});
});

// ---------- 4. Numbers count up when they appear ----------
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

// ---------- 5. Header shadow after scrolling ----------
window.addEventListener('scroll', () => {
  document.body.classList.toggle('scrolled', window.scrollY > 10);
}, { passive: true });
