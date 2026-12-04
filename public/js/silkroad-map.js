// Interactive Silk Road map, drawn as SVG from data (no map images or tiles).
// The caravan routes draw themselves when the map scrolls into view, a camel walks
// the main route, and each city opens a card with live counts from /api/destinations.

const COUNTRIES = {
  'China':        { photo: '/img/tour-12.jpg', blurb: 'Where the road began: the Great Wall, Dunhuang and Kashgar.' },
  'Kazakhstan':   { photo: '/img/tour-18.jpg', blurb: 'Steppe, canyons and the green foothills of Almaty.' },
  'Kyrgyzstan':   { photo: '/img/tour-17.jpg', blurb: 'Yurts by mountain lakes, horses and nomad hospitality.' },
  'Tajikistan':   { photo: '/img/tour-08.jpg', blurb: 'Turquoise lakes of the Fann mountains and the Pamir road.' },
  'Uzbekistan':   { photo: '/img/g/samarkand-1.jpg', blurb: 'Samarkand, Bukhara and Khiva: the heart of the Silk Road.' },
  'Turkmenistan': { photo: '/img/tour-19.jpg', blurb: 'Ancient Merv, white-marble Ashgabat and the Darvaza crater.' },
  'Iran':         { photo: null, blurb: 'The Persian road to the west. No listings yet.' },
  'Azerbaijan':   { photo: '/img/tour-14.jpg', blurb: 'Caspian Baku and the caravanserais of Sheki.' },
  'Georgia':      { photo: '/img/tour-05.jpg', blurb: 'Old Tbilisi, Kakheti wine and the Kazbegi peaks.' },
  'Armenia':      { photo: '/img/host-26.jpg', blurb: 'Yerevan and the forests of Dilijan.' },
  'Türkiye':      { photo: '/img/tour-01.jpg', blurb: 'Balloons over Cappadocia and the bazaars of Istanbul.' },
};

// [name, longitude, latitude, country, label dx, label dy]
const CITIES = [
  ['Istanbul', 28.98, 41.01, 'Türkiye', 0, -14],
  ['Cappadocia', 34.83, 38.64, 'Türkiye', 0, 22],
  ['Tbilisi', 44.79, 41.72, 'Georgia', -6, -14],
  ['Yerevan', 44.51, 40.18, 'Armenia', -34, 18],
  ['Baku', 49.87, 40.41, 'Azerbaijan', 26, -10],
  ['Tabriz', 46.29, 38.08, 'Iran', -10, 22],
  ['Tehran', 51.39, 35.69, 'Iran', 0, 22],
  ['Ashgabat', 58.38, 37.96, 'Turkmenistan', -8, 22],
  ['Merv', 61.83, 37.6, 'Turkmenistan', 12, 24],
  ['Khiva', 60.36, 41.38, 'Uzbekistan', -6, -14],
  ['Bukhara', 64.42, 39.77, 'Uzbekistan', -14, -14],
  ['Samarkand', 66.97, 39.65, 'Uzbekistan', 8, 22],
  ['Tashkent', 69.24, 41.3, 'Uzbekistan', -4, -14],
  ['Dushanbe', 68.78, 38.56, 'Tajikistan', 14, 22],
  ['Bishkek', 74.59, 42.87, 'Kyrgyzstan', -16, -14],
  ['Almaty', 76.89, 43.24, 'Kazakhstan', 22, -12],
  ['Kashgar', 75.99, 39.47, 'China', 6, 24],
  ['Dunhuang', 94.66, 40.14, 'China', 0, -14],
  ["Xi'an", 108.94, 34.34, 'China', 0, 22],
];

// Routes as lists of city names. The first one is the main caravan route.
const ROUTES = [
  ["Xi'an", 'Dunhuang', 'Kashgar', 'Samarkand', 'Bukhara', 'Merv', 'Tehran', 'Tabriz', 'Cappadocia', 'Istanbul'],
  ['Dunhuang', 'Almaty', 'Bishkek', 'Tashkent', 'Samarkand'],
  ['Merv', 'Ashgabat', 'Baku', 'Tbilisi', 'Istanbul'],
  ['Bukhara', 'Khiva'],
  ['Samarkand', 'Dushanbe'],
  ['Tbilisi', 'Yerevan', 'Tabriz'],
];

// Simple equirectangular projection, stretched vertically so the region reads well
const project = (lon, lat) => [40 + (lon - 26) * 11.2, 30 + (47 - lat) * 24];
const point = Object.fromEntries(CITIES.map(([name, lon, lat]) => [name, project(lon, lat)]));

// Smooth curve through the points (Catmull-Rom spline converted to cubic Béziers)
function smoothPath(names) {
  const pts = names.map((n) => point[n]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1.map((v) => v.toFixed(1))} ${c2.map((v) => v.toFixed(1))} ${p2.map((v) => v.toFixed(1))}`;
  }
  return d;
}

function buildSvg() {
  const routes = ROUTES.map((r, i) => `
    <path class="route-glow" d="${smoothPath(r)}"/>
    <path class="route${i === 0 ? ' main' : ''}" id="${i === 0 ? 'route-main' : `route-${i}`}" d="${smoothPath(r)}"
          pathLength="1" data-i="${i}"/>`).join('');

  const cities = CITIES.map(([name, , , country, dx, dy]) => {
    const [x, y] = point[name];
    return `<a class="city" href="/tours.html?country=${encodeURIComponent(country)}" data-country="${esc(country)}"
               data-city="${esc(name)}" aria-label="${esc(name)}, ${esc(country)}">
      <circle class="pulse" cx="${x}" cy="${y}" r="6"/>
      <circle class="dot" cx="${x}" cy="${y}" r="5.5"/>
      <text x="${x + dx}" y="${y + dy}" text-anchor="middle">${esc(name)}</text>
    </a>`;
  }).join('');

  // Seas and mountain ranges, from real coordinates (simplified outlines)
  const shape = (pts) => `M${pts.map(([lon, lat]) => project(lon, lat).map((v) => v.toFixed(1)).join(',')).join(' L')} Z`;
  const ridge = (lon1, lon2, lat, peaks) => {
    const [x1, y] = project(lon1, lat);
    const [x2] = project(lon2, lat);
    const step = (x2 - x1) / peaks;
    let d = `M${x1.toFixed(1)},${y.toFixed(1)}`;
    for (let i = 0; i < peaks; i += 1) d += ` l${(step / 2).toFixed(1)},-12 l${(step / 2).toFixed(1)},12`;
    return d;
  };
  const label = (lon, lat, text, cls, rotate = 0) => {
    const [x, y] = project(lon, lat);
    return `<text class="${cls}" x="${x.toFixed(0)}" y="${y.toFixed(0)}"${rotate ? ` transform="rotate(${rotate} ${x.toFixed(0)} ${y.toFixed(0)})"` : ''}>${text}</text>`;
  };
  const BLACK_SEA = [[28.0, 41.4], [28.6, 43.6], [29.9, 45.4], [31.8, 46.5], [33.4, 45.9], [33.0, 44.6], [35.4, 45.1], [37.2, 45.2], [38.3, 44.4], [40.2, 43.3], [41.6, 42.4], [41.5, 41.4], [39.5, 41.0], [37.0, 41.2], [35.0, 42.0], [33.0, 42.0], [30.5, 41.2]];
  const CASPIAN = [[47.0, 44.6], [48.6, 46.6], [51.0, 47.0], [53.1, 46.8], [53.2, 45.4], [51.4, 44.6], [51.0, 43.3], [52.6, 42.3], [53.0, 41.1], [53.9, 40.1], [54.0, 38.6], [53.9, 37.1], [51.6, 36.7], [49.2, 37.5], [48.8, 38.6], [49.3, 39.8], [50.3, 40.3], [49.5, 40.8], [48.4, 41.9], [47.5, 43.0]];
  const ARAL = [[58.4, 44.6], [59.0, 46.0], [60.2, 46.7], [61.6, 46.0], [61.7, 44.8], [60.6, 43.6], [59.2, 43.5]];
  return `
  <svg viewBox="0 0 1000 380" role="img" aria-labelledby="map-title map-desc">
    <title id="map-title">Map of the Silk Road</title>
    <desc id="map-desc">Caravan routes from Xi'an in China to Istanbul in Türkiye, through Central Asia, Iran and the Caucasus.</desc>
    <defs>
      <pattern id="dunes" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill="#C9B48A" opacity=".35"/>
      </pattern>
    </defs>
    <rect width="1000" height="380" fill="url(#dunes)"/>
    <path class="sea" d="${shape(BLACK_SEA)}"/>
    <path class="sea" d="${shape(CASPIAN)}"/>
    <path class="sea" d="${shape(ARAL)}"/>
    ${label(34.6, 43.4, 'Black Sea', 'sea-label')}
    ${label(51.6, 44.6, 'Caspian', 'sea-label', -70)}
    ${label(60.1, 45.2, 'Aral', 'sea-label small')}
    <path class="mountains" d="${ridge(40.5, 47.5, 43.0, 7)} ${ridge(50.0, 54.5, 36.4, 4)} ${ridge(71.5, 75.0, 38.0, 4)} ${ridge(77.5, 81.5, 41.6, 4)} ${ridge(85.0, 91.0, 43.0, 5)}"/>
    ${label(84.0, 38.6, 'TAKLAMAKAN', 'region')}
    ${label(64.0, 42.4, 'KYZYLKUM', 'region')}
    ${label(59.5, 39.2, 'KARAKUM', 'region')}
    ${label(66.0, 46.0, 'KAZAKH STEPPE', 'region')}
    ${routes}
    <text class="camel" font-size="22" aria-hidden="true">🐫
      <animateMotion id="camel-walk" dur="40s" repeatCount="indefinite" begin="indefinite" rotate="0">
        <mpath href="#route-main"/>
      </animateMotion>
    </text>
    ${cities}
  </svg>`;
}

function cardHtml(country, stats) {
  const info = COUNTRIES[country] || {};
  const s = stats[country] || { tours: 0, stays: 0, fromPrice: null };
  const cities = CITIES.filter((c) => c[3] === country).map((c) => c[0]).join(' · ');
  const photo = info.photo
    ? `<img src="${info.photo}" alt="">`
    : '<div class="map-card-ph" aria-hidden="true">🏜️</div>';
  return `${photo}
    <div class="p-3">
      <h3 class="h5 mb-1">${esc(country)}</h3>
      <div class="small text-muted-2 mb-2">${esc(cities)}</div>
      <p class="small mb-2">${esc(info.blurb || '')}</p>
      <div class="d-flex gap-2 flex-wrap mb-3">
        <span class="tag">${s.tours} tour${s.tours === 1 ? '' : 's'}</span>
        <span class="tag lapis">${s.stays} stay${s.stays === 1 ? '' : 's'}</span>
        ${s.fromPrice ? `<span class="tag gold">from ${money(s.fromPrice)}</span>` : ''}
      </div>
      <div class="d-flex gap-2">
        ${s.tours ? `<a class="btn btn-sm btn-primary" href="/tours.html?country=${encodeURIComponent(country)}">Tours</a>` : ''}
        ${s.stays ? `<a class="btn btn-sm btn-outline-primary" href="/stays.html?country=${encodeURIComponent(country)}">Stays</a>` : ''}
        ${!s.tours && !s.stays ? '<span class="small text-muted-2">Coming soon</span>' : ''}
      </div>
    </div>`;
}

async function initSilkRoadMap() {
  const wrap = document.getElementById('silk-map');
  if (!wrap) return;
  wrap.insertAdjacentHTML('afterbegin', buildSvg());
  const svg = wrap.querySelector('svg');
  const card = document.getElementById('map-card');
  // Each route starts drawing a little after the previous one (set through the CSSOM, CSP-safe)
  svg.querySelectorAll('.route').forEach((r) => r.style.setProperty('--i', r.dataset.i));

  let stats = {};
  try {
    const { destinations } = await api('/destinations');
    stats = Object.fromEntries(destinations.map((d) => [d.country, d]));
  } catch (err) { /* the map still works without counts */ }

  // Country chips under the map
  const chips = document.getElementById('map-chips');
  chips.innerHTML = Object.keys(COUNTRIES).map((c) => {
    const s = stats[c] || { tours: 0, stays: 0 };
    return `<button type="button" class="map-chip" data-country="${esc(c)}">${esc(c)}
      <small>${s.tours + s.stays}</small></button>`;
  }).join('');

  let shown = null;
  function show(country, anchorCity) {
    shown = country;
    card.innerHTML = cardHtml(country, stats);
    card.hidden = false;
    svg.querySelectorAll('.city').forEach((a) => a.classList.toggle('active', a.dataset.country === country));
    chips.querySelectorAll('.map-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.country === country)));
    // Place the card beside the city (left or right), kept inside the map box
    if (window.matchMedia('(max-width: 767px)').matches) return; // on phones the card sits under the map
    const name = anchorCity || CITIES.find((c) => c[3] === country)[0];
    const [x, y] = point[name];
    const box = wrap.getBoundingClientRect();
    const px = (x / 1000) * box.width;
    const py = (y / 380) * box.height;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    const left = px > box.width / 2 ? px - w - 22 : px + 22;
    const top = Math.min(Math.max(py - h / 2, 10), box.height - h - 10);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }
  function hide() {
    shown = null;
    card.hidden = true;
    svg.querySelectorAll('.city.active').forEach((a) => a.classList.remove('active'));
    chips.querySelectorAll('.map-chip').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }

  svg.querySelectorAll('.city').forEach((a) => {
    const open = () => show(a.dataset.country, a.dataset.city);
    a.addEventListener('mouseenter', open);
    a.addEventListener('focus', open);
    // On touch screens the first tap opens the card instead of following the link
    a.addEventListener('click', (e) => {
      if (shown !== a.dataset.country) { e.preventDefault(); open(); }
    });
  });
  chips.querySelectorAll('.map-chip').forEach((b) => b.addEventListener('click', () => {
    if (shown === b.dataset.country) hide(); else show(b.dataset.country);
  }));
  wrap.addEventListener('mouseleave', () => { if (!wrap.contains(document.activeElement)) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });

  // Draw the routes and start the camel when the map scrolls into view
  const start = () => {
    wrap.classList.add('drawn');
    if (!reduceMotion) setTimeout(() => svg.getElementById('camel-walk').beginElement(), 2600);
  };
  if (reduceMotion || !('IntersectionObserver' in window)) { start(); return; }
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { start(); io.disconnect(); }
  }, { threshold: 0.3 });
  io.observe(wrap);
}

initSilkRoadMap();
