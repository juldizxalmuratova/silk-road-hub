// Home page: featured tours and stays are loaded from the REST API.

const REELS = [
  ['samarkand-1', 'Samarkand at dusk'], ['bukhara-1', 'Old Bukhara'], ['cuisine-1', 'Plov by the kazan'],
  ['ceramics-1', 'Rishtan ceramics'], ['non-1', 'Tandir bread'], ['sumalak-1', 'Sumalak for Navruz'],
];

function renderReels() {
  document.getElementById('reels').innerHTML = REELS.map(([file, caption]) => `
    <div class="reel">
      <video src="/media/${file}.mp4" poster="/media/${file}.jpg" muted loop playsinline preload="none"
             aria-label="${esc(caption)} video"></video>
      <div class="caption">${esc(caption)}</div>
    </div>`).join('');

  // Videos play only while hovered or in view, to save data and battery
  document.querySelectorAll('.reel video').forEach((v) => {
    v.parentElement.addEventListener('mouseenter', () => v.play().catch(() => {}));
    v.parentElement.addEventListener('mouseleave', () => v.pause());
  });
  if ('IntersectionObserver' in window && window.matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.6 });
    document.querySelectorAll('.reel video').forEach((v) => io.observe(v));
  }
}

async function loadFeatured() {
  try {
    const [tours, stays, allTours] = await Promise.all([
      api('/tours?country=Uzbekistan&limit=6'),
      api('/stays?limit=6'),
      api('/tours?limit=1'), // only needed for the total count
    ]);
    document.getElementById('featured-tours').innerHTML = tours.tours.map(tourCard).join('');
    document.getElementById('featured-stays').innerHTML = stays.stays.map(stayCard).join('');
    document.getElementById('stat-tours').textContent = allTours.total;
    document.getElementById('stat-stays').textContent = stays.total;
  } catch (err) {
    document.getElementById('featured-tours').innerHTML = '<p class="empty">Could not load tours right now. Please refresh.</p>';
  }
}

// Search box sends the visitor to the tours page with the query
document.getElementById('hero-search').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = new FormData(e.target).get('q').trim();
  window.location.href = `/tours.html${q ? `?q=${encodeURIComponent(q)}` : ''}`;
});

renderReels();
loadFeatured();
