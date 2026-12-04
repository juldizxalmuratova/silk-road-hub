// Agency panel, Events tab: create and manage events, see ticket sales.
// Loaded after agency.js on agency.html.

let myEvents = [];
let eventModal;

function eventRow(e) {
  const when = new Date(e.startsAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const sold = e.capacity - e.ticketsLeft;
  return `<div class="row-card">
    <img src="${safeImg(e.imageUrl)}" alt="">
    <div class="grow">
      <h3><a href="/event.html?id=${e.id}">${esc(e.title)}</a></h3>
      <div class="small text-muted-2">${esc(e.category)} · ${esc(e.city)} · ${when} · ${money(e.priceUsd)} · ${sold}/${e.capacity} seats taken</div>
    </div>
    <div class="text-end">
      <div class="mb-2"><span class="status ${e.isPublished ? 'status-approved' : 'status-pending'}">${e.isPublished ? 'Published' : 'Draft'}</span></div>
      <div class="actions">
        <button class="btn btn-sm btn-outline-primary" data-edit-event="${e.id}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete-event="${e.id}">Delete</button>
      </div>
    </div>
  </div>`;
}

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in local time
function toLocalInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function loadEvents() {
  const pane = document.getElementById('pane-events-list');
  try {
    const [{ events, agencyStatus }, tickets] = await Promise.all([
      api('/events/mine'), api('/events/bookings/agency').then((d) => d.bookings),
    ]);
    myEvents = events;
    const sales = tickets.filter((t) => t.status === 'paid').reduce((s, t) => s + t.totalUsd, 0);
    pane.className = '';
    pane.innerHTML = `
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <p class="mb-0 text-muted-2">${events.length} event${events.length === 1 ? '' : 's'} · ${tickets.filter((t) => t.status !== 'cancelled').length} ticket bookings · ${money(sales)} paid</p>
        <button class="btn btn-primary btn-sm" id="new-event" type="button" ${agencyStatus === 'approved' ? '' : 'disabled'}>+ New event</button>
      </div>
      ${events.length ? events.map(eventRow).join('') : '<div class="empty">No events yet. Cooking classes, craft workshops and festivals sell out fast.</div>'}`;
    document.getElementById('new-event').addEventListener('click', () => openEventForm(null));
  } catch (err) {
    pane.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }
}

function openEventForm(ev) {
  const f = document.getElementById('event-form');
  f.reset();
  f.classList.remove('was-validated');
  clearFormErrors(f);
  document.getElementById('event-heading').textContent = ev ? 'Edit event' : 'New event';
  f.elements.id.value = ev ? ev.id : '';
  f.elements.isPublished.checked = ev ? ev.isPublished : true;
  if (ev) {
    ['title', 'category', 'city', 'hours', 'priceUsd', 'capacity', 'description', 'imageUrl'].forEach((k) => { f.elements[k].value = ev[k] ?? ''; });
    f.elements.startsAt.value = toLocalInput(ev.startsAt);
  }
  eventModal.show();
}

document.getElementById('event-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  clearFormErrors(f);
  if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
  const body = {
    title: f.elements.title.value, category: f.elements.category.value, city: f.elements.city.value,
    startsAt: new Date(f.elements.startsAt.value).toISOString(), // local time -> UTC with time zone
    hours: Number(f.elements.hours.value), priceUsd: Number(f.elements.priceUsd.value), capacity: Number(f.elements.capacity.value),
    description: f.elements.description.value.trim() || null, imageUrl: f.elements.imageUrl.value.trim() || null,
    isPublished: f.elements.isPublished.checked,
  };
  const id = f.elements.id.value;
  try {
    await api(id ? `/events/${id}` : '/events', { method: id ? 'PUT' : 'POST', body });
    eventModal.hide();
    toast(id ? 'Event updated' : 'Event created');
    loadEvents();
  } catch (err) {
    showFormErrors(f, err);
  }
});

document.getElementById('pane-events').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.editEvent) openEventForm(myEvents.find((x) => x.id === Number(b.dataset.editEvent)));
  if (b.dataset.deleteEvent) {
    const ev = myEvents.find((x) => x.id === Number(b.dataset.deleteEvent));
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    try { await api(`/events/${ev.id}`, { method: 'DELETE' }); toast('Event deleted'); loadEvents(); } catch (err) { toast(err.message, 'error'); }
  }
});

eventModal = new bootstrap.Modal(document.getElementById('event-modal'));
currentUser.then((u) => { if (u && u.role === 'agency') loadEvents(); });
