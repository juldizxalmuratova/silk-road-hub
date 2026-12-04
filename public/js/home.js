// Home page: photo collage, marquee, arch video, reels, plus live data from the REST API.

const G = (name) => `/img/g/${name}.jpg`;

// Photo collections. Each one links to matching content on the site.
const COLLECTIONS = [
  { tag: 'Tour', title: 'Registan, Samarkand', photos: ['samarkand-1', 'samarkand-2', 'samarkand-3'], href: '/tours.html?q=Samarkand' },
  { tag: 'Tour', title: 'Bukhara & Khiva', photos: ['bukhara-2', 'khiva-1', 'bukhara-1', 'bukhara-3'], href: '/tours.html?q=Bukhara' },
  { tag: 'Event', title: 'Uzbek cuisine', photos: ['cuisine-1', 'cuisine-2', 'cuisine-3', 'cuisine-4', 'cuisine-5', 'cuisine-6', 'feast-1'], href: '/events.html?category=Food' },
  { tag: 'Event', title: 'Sumalak cooking', photos: ['sumalak-1', 'sumalak-2', 'sumalak-3', 'sumalak-4', 'sumalak-5', 'sumalak-6'], href: '/events.html?q=Sumalak' },
  { tag: 'Event', title: 'Tandoor non bread', photos: ['non-1', 'non-2', 'non-3', 'non-4'], href: '/events.html?q=bread' },
  { tag: 'Market', title: 'Ceramics', photos: ['ceramics-1', 'ceramics-2', 'ceramics-3', 'ceramics-4'], href: '/market.html?category=Ceramics' },
  { tag: 'Market', title: 'Ikat textiles', photos: ['ikat-1', 'ikat-2', 'ikat-3', 'ikat-4', 'ikat-5'], href: '/market.html?category=Textiles' },
];

// Short portrait clips (also used in the arch frame in the hero)
const CLIPS = [
  { file: 'samarkand-1', tag: 'Tour', title: 'Shah-i-Zinda, Samarkand', href: '/tours.html?q=Samarkand' },
  { file: 'bukhara-1', tag: 'Tour', title: 'Minaret details, Bukhara', href: '/tours.html?q=Bukhara' },
  { file: 'non-1', tag: 'Event', title: 'Non in the tandoor', href: '/events.html?q=bread' },
  { file: 'cuisine-1', tag: 'Event', title: 'Plov in the kazan', href: '/events.html?category=Food' },
  { file: 'sumalak-1', tag: 'Event', title: 'Stirring sumalak', href: '/events.html?q=Sumalak' },
  { file: 'ceramics-1', tag: 'Market', title: 'Painting a plate', href: '/market.html?category=Ceramics' },
  { file: 'samarkand-2', tag: 'Tour', title: 'Scenes of Samarkand', href: '/tours.html?q=Samarkand' },
  { file: 'non-2', tag: 'Event', title: 'Flatbread in the tandoor', href: '/events.html?q=bread' },
  { file: 'bukhara-2', tag: 'Tour', title: 'Kalon Minaret', href: '/tours.html?q=Bukhara' },
  { file: 'cuisine-2', tag: 'Event', title: 'Cooking plov step by step', href: '/events.html?category=Food' },
];

function renderCollage() {
  document.getElementById('collage').innerHTML = COLLECTIONS.map((c, i) => `
    <a class="exp exp-${i}" href="${c.href}" aria-label="${esc(c.title)}">
      <div class="slides" data-auto data-photos="${c.photos.map(G).join(',')}"></div>
      <span class="exp-tx"><em>${c.tag}</em><strong>${esc(c.title)}</strong><small>${c.photos.length} photos</small></span>
    </a>`).join('');
}

function renderMarquee() {
  const items = ['cuisine-1', 'ikat-3', 'non-1', 'ceramics-1', 'sumalak-1', 'bukhara-3', 'cuisine-2', 'ikat-1',
    'samarkand-2', 'ceramics-2', 'non-3', 'cuisine-5'];
  const linkFor = (p) => (COLLECTIONS.find((c) => c.photos.includes(p)) || COLLECTIONS[0]).href;
  // The list is doubled so the strip can loop seamlessly (it slides by exactly half its width)
  document.getElementById('marquee').innerHTML = [...items, ...items].map((p, i) =>
    `<a href="${linkFor(p)}"${i >= items.length ? ' tabindex="-1" aria-hidden="true"' : ''}><img src="${G(p)}" alt="" loading="lazy"></a>`).join('');
}

function renderReels() {
  document.getElementById('reels').innerHTML = CLIPS.map((c) => `
    <a class="reel" href="${c.href}" aria-label="${esc(c.title)}">
      <video src="/media/${c.file}.mp4" poster="/media/${c.file}.jpg" muted loop playsinline preload="none" aria-hidden="true"></video>
      <span class="caption"><em>${c.tag}</em><br>${esc(c.title)}</span>
    </a>`).join('');
}

// Arch frame in the hero: cross-fades between clips every 9 seconds
function startArch() {
  const arch = document.getElementById('arch');
  if (!arch || reduceMotion || window.matchMedia('(max-width: 767px)').matches) return;
  const videos = arch.querySelectorAll('video');
  const label = arch.querySelector('.label');
  const heroClips = CLIPS.slice(0, 6);
  let n = 0;
  let active = 0;
  const show = () => {
    const clip = heroClips[n % heroClips.length];
    const v = videos[active];
    v.src = `/media/${clip.file}.mp4`;
    v.onplaying = () => {
      v.classList.add('on');
      videos[1 - active].classList.remove('on');
      const old = videos[1 - active];
      setTimeout(() => old.pause(), 1300); // stop the hidden clip after the cross-fade
      label.textContent = clip.title;
      arch.href = clip.href;
      arch.setAttribute('aria-label', `Watch: ${clip.title}`);
    };
    v.play().catch(() => {});
    setTimeout(() => { n += 1; active = 1 - active; show(); }, 9000);
  };
  show();
}

async function loadData() {
  const [tours, stays, allTours, events] = await Promise.all([
    api('/tours?country=Uzbekistan&limit=6').catch(() => null),
    api('/stays?limit=6').catch(() => null),
    api('/tours?limit=1').catch(() => null),
    api('/events?limit=1').catch(() => null),
  ]);
  if (tours) document.getElementById('featured-tours').innerHTML = tours.tours.map(tourCard).join('');
  else document.getElementById('featured-tours').innerHTML = '<p class="empty">Could not load tours right now. Please refresh.</p>';
  if (stays) {
    document.getElementById('featured-stays').innerHTML = stays.stays.map(stayCard).join('');
    document.getElementById('stat-stays').textContent = stays.total;
  }
  if (allTours) document.getElementById('stat-tours').textContent = allTours.total;
  if (events) document.getElementById('stat-events').textContent = events.total;
  document.getElementById('stat-countries').textContent = 11; // countries on the Silk Road map
}

// Hero caption follows the background photo ("Cappadocia · Türkiye")
const heroSlides = document.getElementById('hero-slides');
const heroPlace = document.getElementById('hero-place');
const captions = heroSlides.dataset.captions.split('|');
heroSlides.addEventListener('slidechange', (e) => {
  heroPlace.classList.add('fade');
  setTimeout(() => {
    heroPlace.textContent = `📍 ${captions[e.detail]}`;
    heroPlace.classList.remove('fade');
  }, 350);
});

// "Start your journey" goes to the tours page for visitors who are already logged in
currentUser.then((user) => {
  if (user) document.getElementById('start-btn').href = '/tours.html';
});

renderCollage();
renderMarquee();
renderReels();
startArch();
loadData();
