// Events list: category chips, search and city filter, kept in the URL.

const CAT_ICON = { Food: '🍲', Craft: '🧵', Culture: '🎶', Festival: '🎉', Adventure: '🐎' };
const grid = document.getElementById('results');
const form = document.getElementById('filters');

function eventCard(e) {
  const d = new Date(e.startsAt);
  const day = d.toLocaleDateString('en-GB', { day: 'numeric' });
  const mon = d.toLocaleDateString('en-GB', { month: 'short' });
  const left = e.ticketsLeft;
  return `<div class="col-sm-6 col-lg-4">
    <a class="item-card" href="/event.html?id=${e.id}">
      <div class="media"><img src="${safeImg(e.imageUrl)}" alt="" loading="lazy">
        <span class="date-badge"><b>${day}</b>${mon}</span>
        <span class="badge-price price-pill">${money(e.priceUsd)}</span></div>
      <div class="body">
        <div class="d-flex gap-2 flex-wrap"><span class="tag gold">${CAT_ICON[e.category] || ''} ${esc(e.category)}</span><span class="tag lapis">${esc(e.city)}</span></div>
        <h3>${esc(e.title)}</h3>
        <div class="small text-muted-2 mt-auto pt-2 d-flex justify-content-between">
          <span>${e.hours} h · ${esc(e.agency.name)}</span>
          <span class="${left <= 3 ? 'text-danger fw-semibold' : ''}">${left ? `${left} left` : 'Sold out'}</span>
        </div>
      </div>
    </a></div>`;
}

function renderChips() {
  const current = params().get('category') || '';
  const chips = [['', 'All'], ...Object.keys(CAT_ICON).map((c) => [c, `${CAT_ICON[c]} ${c}`])];
  document.getElementById('cat-chips').innerHTML = chips.map(([value, label]) => {
    const p = params();
    if (value) p.set('category', value); else p.delete('category');
    p.delete('page');
    return `<a class="map-chip text-decoration-none" href="?${p.toString()}" aria-pressed="${value === current}">${label}</a>`;
  }).join('');
}

async function load() {
  const p = params();
  form.elements.q.value = p.get('q') || '';
  form.elements.city.value = p.get('city') || '';
  form.elements.sort.value = p.get('sort') || 'soonest';
  renderChips();
  grid.innerHTML = '<div class="col-12"><div class="skeleton"></div></div>';
  p.set('limit', '12');
  try {
    const data = await api(`/events?${p.toString()}`);
    document.getElementById('count').textContent = `${data.total} upcoming event${data.total === 1 ? '' : 's'}`;
    grid.innerHTML = data.events.length ? data.events.map(eventCard).join('')
      : '<div class="col-12 empty"><h2 class="h4">No events match</h2><a href="/events.html">See all events</a></div>';
  } catch (err) {
    grid.innerHTML = `<div class="col-12 empty">${esc(err.message)}</div>`;
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const p = new URLSearchParams();
  if (params().get('category')) p.set('category', params().get('category'));
  ['q', 'city', 'sort'].forEach((f) => { const v = form.elements[f].value.trim(); if (v) p.set(f, v); });
  window.location.search = p.toString();
});

load();
