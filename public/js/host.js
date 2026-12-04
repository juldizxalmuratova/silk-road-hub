// Host panel: any traveller can list places (CRUD) and answer stay requests.

let stays = [];
let requests = [];
let stayModal;
let answerModal;

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function stayRow(s) {
  return `<div class="row-card">
    <img src="${safeImg(s.imageUrl)}" alt="">
    <div class="grow">
      <h3><a href="/stay.html?id=${s.id}">${esc(s.title)}</a></h3>
      <div class="small text-muted-2">${esc(s.city)}, ${esc(s.country)} · ${ROOM_LABEL[s.roomType]} ·
        ${s.pricePerNight > 0 ? `${money(s.pricePerNight)} / night` : 'Free'} · up to ${s.maxGuests} guests</div>
    </div>
    <div class="text-end">
      <div class="mb-2"><span class="status ${s.isActive ? 'status-approved' : 'status-cancelled'}">${s.isActive ? 'Active' : 'Hidden'}</span></div>
      <div class="actions">
        <button class="btn btn-sm btn-outline-primary" data-edit="${s.id}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete="${s.id}">Delete</button>
      </div>
    </div>
  </div>`;
}

function requestRow(r) {
  return `<div class="row-card">
    <img src="${safeImg(r.stay.imageUrl)}" alt="">
    <div class="grow">
      <h3>${esc(r.traveller.name)} → ${esc(r.stay.title)}</h3>
      <div class="small text-muted-2">Arrives ${fmtDate(r.arrivalDate)} · ${r.nights} night${r.nights > 1 ? 's' : ''} ·
        ${r.guests} guest${r.guests > 1 ? 's' : ''} · ${r.totalUsd > 0 ? money(r.totalUsd) : 'Free'}${r.isPaid ? ' · paid' : ''}</div>
      <div class="small fst-italic mt-1" data-message="${r.id}"></div>
    </div>
    <div class="text-end">
      <div class="mb-2">${statusBadge(r.isPaid ? 'paid' : r.status)}</div>
      <div class="actions">${r.status === 'pending'
        ? `<button class="btn btn-sm btn-primary" data-answer="${r.id}" data-status="accepted">Accept</button>
           <button class="btn btn-sm btn-outline-danger" data-answer="${r.id}" data-status="declined">Decline</button>` : ''}</div>
    </div>
  </div>`;
}

async function load() {
  const user = await requireLogin(['traveller']);
  if (!user) return;
  [stays, requests] = await Promise.all([
    api('/stays/mine').then((d) => d.stays),
    api('/stays/requests/incoming').then((d) => d.requests),
  ]);

  const pending = requests.filter((r) => r.status === 'pending').length;
  const earned = requests.filter((r) => r.isPaid).reduce((sum, r) => sum + r.totalUsd, 0);
  document.getElementById('stat-places').textContent = stays.length;
  document.getElementById('stat-active').textContent = stays.filter((s) => s.isActive).length;
  document.getElementById('stat-pending').textContent = pending;
  document.getElementById('stat-earned').textContent = money(earned);
  document.getElementById('count-places').textContent = stays.length;
  document.getElementById('count-requests').textContent = pending;

  document.getElementById('pane-places-list').innerHTML = stays.length
    ? stays.map(stayRow).join('')
    : '<div class="empty">You are not hosting yet. Add your first place and travellers can ask to stay.</div>';
  document.getElementById('pane-requests').innerHTML = requests.length
    ? requests.map(requestRow).join('')
    : '<div class="empty">No requests yet.</div>';
  // Travellers' messages are user text: shown with textContent only
  requests.forEach((r) => {
    const el = document.querySelector(`[data-message="${r.id}"]`);
    if (el && r.message) el.textContent = `"${r.message}"`;
  });
}

function openForm(stay) {
  const form = document.getElementById('stay-form');
  form.reset();
  form.classList.remove('was-validated');
  clearFormErrors(form);
  document.getElementById('stay-heading').textContent = stay ? 'Edit place' : 'New place';
  form.elements.id.value = stay ? stay.id : '';
  form.elements.isActive.checked = stay ? stay.isActive : true;
  if (stay) {
    ['title', 'country', 'city', 'roomType', 'pricePerNight', 'maxGuests', 'description', 'imageUrl']
      .forEach((f) => { form.elements[f].value = stay[f] ?? ''; });
  }
  updatePreview();
  stayModal.show();
}

function updatePreview() {
  const url = document.getElementById('imageUrl').value.trim();
  document.getElementById('image-preview').src = /^(\/|https:\/\/)/.test(url) ? url : '/img/soon.svg';
}

document.getElementById('imageUrl').addEventListener('input', updatePreview);
document.getElementById('new-place').addEventListener('click', () => openForm(null));

document.getElementById('stay-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearFormErrors(form);
  if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
  const f = form.elements;
  const body = {
    title: f.title.value, country: f.country.value, city: f.city.value, roomType: f.roomType.value,
    pricePerNight: Number(f.pricePerNight.value || 0), maxGuests: Number(f.maxGuests.value),
    description: f.description.value.trim() || null, imageUrl: f.imageUrl.value.trim() || null,
    isActive: f.isActive.checked,
  };
  const id = f.id.value;
  try {
    await api(id ? `/stays/${id}` : '/stays', { method: id ? 'PUT' : 'POST', body });
    stayModal.hide();
    toast(id ? 'Place updated' : 'Your place is listed. Welcome, host!');
    load();
  } catch (err) {
    showFormErrors(form, err);
  }
});

document.getElementById('answer-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await api(`/stays/requests/${form.elements.id.value}`, {
      method: 'PATCH',
      body: { status: form.elements.status.value, hostReply: form.elements.hostReply.value.trim() || null },
    });
    answerModal.hide();
    toast(form.elements.status.value === 'accepted' ? 'Request accepted' : 'Request declined');
    load();
  } catch (err) {
    showFormErrors(form, err);
  }
});

document.getElementById('main').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.edit) openForm(stays.find((s) => s.id === Number(b.dataset.edit)));
  if (b.dataset.delete) {
    const s = stays.find((x) => x.id === Number(b.dataset.delete));
    if (!window.confirm(`Delete "${s.title}"? This cannot be undone.`)) return;
    try { await api(`/stays/${s.id}`, { method: 'DELETE' }); toast('Place deleted'); load(); } catch (err) { toast(err.message, 'error'); }
  }
  if (b.dataset.answer) {
    const form = document.getElementById('answer-form');
    form.reset();
    clearFormErrors(form);
    form.elements.id.value = b.dataset.answer;
    form.elements.status.value = b.dataset.status;
    const accept = b.dataset.status === 'accepted';
    document.getElementById('answer-heading').textContent = accept ? 'Accept this request' : 'Decline this request';
    form.querySelector('button[type=submit]').className = `btn ${accept ? 'btn-primary' : 'btn-danger'}`;
    form.querySelector('button[type=submit]').textContent = accept ? 'Accept' : 'Decline';
    form.elements.hostReply.placeholder = accept ? 'Welcome! Here is how to find us...' : 'Sorry, we are full on those dates.';
    answerModal.show();
  }
});

stayModal = new bootstrap.Modal(document.getElementById('stay-modal'));
answerModal = new bootstrap.Modal(document.getElementById('answer-modal'));
load();
