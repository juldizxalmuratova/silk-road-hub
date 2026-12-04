// Agency panel: manage own tours (CRUD), see bookings, mark paid trips as completed.

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
let tours = [];
let tourModal;

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function tourRow(t) {
  return `<div class="row-card">
    <img src="${safeImg(t.imageUrl)}" alt="">
    <div class="grow">
      <h3><a href="/tour.html?id=${t.id}">${esc(t.title)}</a></h3>
      <div class="small text-muted-2">${esc(t.country)} · ${t.days} day${t.days > 1 ? 's' : ''} · ${money(t.priceUsd)} ·
        ${t.seasons.map((s) => SEASON_ICON[s]).join(' ') || 'no season'} ${t.rating ? `· ${stars(t.rating)} (${t.reviewCount})` : ''}</div>
    </div>
    <div class="text-end">
      <div class="mb-2"><span class="status ${t.isPublished ? 'status-approved' : 'status-pending'}">${t.isPublished ? 'Published' : 'Draft'}</span></div>
      <div class="actions">
        <button class="btn btn-sm btn-outline-primary" data-edit="${t.id}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete="${t.id}">Delete</button>
      </div>
    </div>
  </div>`;
}

function bookingRow(b) {
  return `<div class="row-card">
    <img src="${safeImg(b.tour.imageUrl)}" alt="">
    <div class="grow">
      <h3>${esc(b.tour.title)}</h3>
      <div class="small text-muted-2">${esc(b.traveller.name)} · ${esc(b.traveller.email)} · ${fmtDate(b.travelDate)} ·
        ${b.guests} guest${b.guests > 1 ? 's' : ''} · ${money(b.totalUsd)}</div>
    </div>
    <div class="text-end">
      <div class="mb-2">${statusBadge(b.status)}</div>
      <div class="actions">${b.status === 'paid'
        ? `<button class="btn btn-sm btn-primary" data-complete="${b.id}">Mark trip completed</button>` : ''}</div>
    </div>
  </div>`;
}

async function load() {
  const user = await requireLogin(['agency']);
  if (!user) return;

  let mine;
  try {
    mine = await api('/tours/mine');
  } catch (err) {
    document.getElementById('main').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    return;
  }
  tours = mine.tours;
  const bookings = await api('/bookings/agency').then((d) => d.bookings).catch(() => []);

  const approved = mine.agencyStatus === 'approved';
  const notice = document.getElementById('agency-status');
  notice.className = `alert ${approved ? 'd-none' : mine.agencyStatus === 'rejected' ? 'alert-danger' : 'alert-warning'}`;
  notice.textContent = mine.agencyStatus === 'rejected'
    ? 'Your agency was not approved. Contact the Silk Road Hub team for details.'
    : 'Your agency is waiting for admin approval. You can publish tours once it is approved.';
  document.getElementById('new-tour').disabled = !approved;

  const earned = bookings.filter((b) => ['paid', 'completed'].includes(b.status)).reduce((s, b) => s + b.totalUsd, 0);
  document.getElementById('stat-tours').textContent = tours.length;
  document.getElementById('stat-published').textContent = tours.filter((t) => t.isPublished).length;
  document.getElementById('stat-bookings').textContent = bookings.filter((b) => b.status !== 'cancelled').length;
  document.getElementById('stat-revenue').textContent = money(earned);
  document.getElementById('count-tours').textContent = tours.length;
  document.getElementById('count-bookings').textContent = bookings.length;

  document.getElementById('pane-tours-list').innerHTML = tours.length
    ? tours.map(tourRow).join('')
    : '<div class="empty">No tours yet. Click "New tour" to publish your first one.</div>';
  document.getElementById('pane-bookings').innerHTML = bookings.length
    ? bookings.map(bookingRow).join('')
    : '<div class="empty">No bookings yet. They appear here as soon as a traveller books.</div>';
}

function openForm(tour) {
  const form = document.getElementById('tour-form');
  form.reset();
  form.classList.remove('was-validated');
  clearFormErrors(form);
  document.getElementById('tour-heading').textContent = tour ? 'Edit tour' : 'New tour';
  form.elements.id.value = tour ? tour.id : '';
  if (tour) {
    ['title', 'country', 'days', 'climate', 'description', 'imageUrl'].forEach((f) => { form.elements[f].value = tour[f] ?? ''; });
    form.elements.priceUsd.value = tour.priceUsd;
    form.elements.familyPolicy.value = tour.familyPolicy;
    form.elements.isPublished.checked = tour.isPublished;
    SEASONS.forEach((s) => { form.elements[`season-${s}`].checked = tour.seasons.includes(s); });
  }
  updatePreview();
  tourModal.show();
}

function updatePreview() {
  const url = document.getElementById('imageUrl').value.trim();
  document.getElementById('image-preview').src = /^(\/|https:\/\/)/.test(url) ? url : '/img/soon.svg';
}

document.getElementById('imageUrl').addEventListener('input', updatePreview);
document.getElementById('new-tour').addEventListener('click', () => openForm(null));

document.getElementById('tour-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearFormErrors(form);
  if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
  const f = form.elements;
  const body = {
    title: f.title.value, country: f.country.value, days: Number(f.days.value), priceUsd: Number(f.priceUsd.value),
    climate: f.climate.value, familyPolicy: f.familyPolicy.value,
    seasons: SEASONS.filter((s) => f[`season-${s}`].checked),
    description: f.description.value.trim() || null, imageUrl: f.imageUrl.value.trim() || null,
    isPublished: f.isPublished.checked,
  };
  const id = f.id.value;
  try {
    await api(id ? `/tours/${id}` : '/tours', { method: id ? 'PUT' : 'POST', body });
    tourModal.hide();
    toast(id ? 'Tour updated' : 'Tour created');
    load();
  } catch (err) {
    showFormErrors(form, err);
  }
});

document.getElementById('main').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.edit) openForm(tours.find((t) => t.id === Number(b.dataset.edit)));
  if (b.dataset.delete) {
    const t = tours.find((x) => x.id === Number(b.dataset.delete));
    if (!window.confirm(`Delete "${t.title}"? This cannot be undone.`)) return;
    try { await api(`/tours/${t.id}`, { method: 'DELETE' }); toast('Tour deleted'); load(); } catch (err) { toast(err.message, 'error'); }
  }
  if (b.dataset.complete) {
    try { await api(`/bookings/${b.dataset.complete}/complete`, { method: 'PATCH' }); toast('Trip marked as completed'); load(); } catch (err) { toast(err.message, 'error'); }
  }
});

tourModal = new bootstrap.Modal(document.getElementById('tour-modal'));
load();
