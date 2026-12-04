// Host stays list: filters live in the URL, like the tours page.

const form = document.getElementById('filters');
const grid = document.getElementById('results');
const FIELDS = ['q', 'country', 'roomType', 'guests', 'maxPrice', 'sort'];

function fillFormFromUrl() {
  const p = params();
  FIELDS.forEach((f) => { if (p.has(f)) form.elements[f].value = p.get(f); });
  form.elements.free.checked = p.get('free') === 'true';
}

function renderPager(page, totalPages) {
  const pager = document.getElementById('pager');
  if (totalPages <= 1) { pager.innerHTML = ''; return; }
  const p = params();
  const link = (n, label, disabled) => {
    p.set('page', n);
    return `<li class="page-item${disabled ? ' disabled' : ''}${n === page && !label ? ' active' : ''}">
      <a class="page-link" href="?${p.toString()}">${label || n}</a></li>`;
  };
  let html = link(page - 1, 'Previous', page === 1);
  for (let n = 1; n <= totalPages; n += 1) html += link(n);
  html += link(page + 1, 'Next', page === totalPages);
  pager.innerHTML = `<ul class="pagination justify-content-center">${html}</ul>`;
}

async function load() {
  grid.innerHTML = '<div class="col-12"><div class="skeleton"></div></div>';
  const query = params();
  query.set('limit', '9');
  try {
    const data = await api(`/stays?${query.toString()}`);
    document.getElementById('count').textContent = `${data.total} stay${data.total === 1 ? '' : 's'} found`;
    grid.innerHTML = data.stays.length
      ? data.stays.map(stayCard).join('')
      : '<div class="col-12 empty"><h2 class="h4">No stays match these filters</h2><a href="/stays.html">Clear all filters</a></div>';
    renderPager(data.page, data.totalPages);
  } catch (err) {
    grid.innerHTML = `<div class="col-12 empty">${esc(err.message)}</div>`;
  }
}

async function loadCountries() {
  try {
    const { destinations } = await api('/destinations');
    const select = form.elements.country;
    destinations.filter((d) => d.stays > 0).forEach((d) => {
      const opt = document.createElement('option');
      opt.value = d.country;
      opt.textContent = `${d.country} (${d.stays})`;
      select.appendChild(opt);
    });
  } catch (err) { /* filter still works without the list */ }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const p = new URLSearchParams();
  FIELDS.forEach((f) => { const v = form.elements[f].value.trim(); if (v) p.set(f, v); });
  if (form.elements.free.checked) p.set('free', 'true');
  window.location.search = p.toString();
});

loadCountries().then(fillFormFromUrl);
load();
