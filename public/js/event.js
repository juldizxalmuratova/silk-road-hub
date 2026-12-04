// Event detail page with ticket booking.

const eventId = Number(params().get('id'));
const main = document.getElementById('event');

function render(e, user) {
  document.title = `${e.title} | Silk Road Hub`;
  const when = new Date(e.startsAt);
  const dateText = when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeText = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const canBook = user && user.role === 'traveller' && e.ticketsLeft > 0;
  const maxTickets = Math.min(8, e.ticketsLeft);

  let side;
  if (e.ticketsLeft === 0) side = '<p class="mb-0 fw-semibold text-danger">Sold out. Check other dates on the events page.</p>';
  else if (canBook) {
    side = `<form id="ticket-form" novalidate>
      <div class="alert alert-danger d-none form-alert" role="alert"></div>
      <label class="form-label" for="tickets">Tickets</label>
      <input class="form-control mb-3" type="number" id="tickets" name="tickets" min="1" max="${maxTickets}" value="1" required>
      <div class="d-flex justify-content-between mb-3"><span>Total</span><strong id="total">${money(e.priceUsd)}</strong></div>
      <button class="btn btn-primary w-100" type="submit">Get tickets</button>
      <p class="small text-muted-2 mt-2 mb-0">Seats are held while you pay (simulated payment).</p></form>`;
  } else if (user) side = `<p class="mb-0">Only traveller accounts can book. You are signed in as <strong>${esc(user.role)}</strong>.</p>`;
  else side = `<a class="btn btn-primary w-100" href="/login.html?next=${encodeURIComponent(`/event.html?id=${e.id}`)}">Log in to book</a>`;

  main.innerHTML = `
    <nav aria-label="breadcrumb"><ol class="breadcrumb">
      <li class="breadcrumb-item"><a href="/events.html">Events</a></li>
      <li class="breadcrumb-item active" aria-current="page">${esc(e.title)}</li></ol></nav>
    <div class="row g-4">
      <div class="col-lg-8">
        <img class="detail-img mb-4" src="${safeImg(e.imageUrl)}" alt="${esc(e.title)}">
        <div class="d-flex gap-2 flex-wrap mb-2"><span class="tag gold">${esc(e.category)}</span><span class="tag lapis">${esc(e.city)}</span>
          ${e.isPublished ? '' : '<span class="tag pom">Draft</span>'}</div>
        <h1>${esc(e.title)}</h1>
        <p class="text-muted-2">Hosted by <strong>${esc(e.agency.name)}</strong></p>
        <div class="row g-3 my-3">
          <div class="col-6 col-md-3"><div class="fact"><small>Date</small><strong>${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Starts</small><strong>${timeText}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Duration</small><strong>${e.hours} hours</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Seats left</small><strong>${e.ticketsLeft} / ${e.capacity}</strong></div></div>
        </div>
        <p class="text-muted-2 mb-1">${dateText}</p>
        <p class="lead" id="desc"></p>
      </div>
      <div class="col-lg-4"><div class="panel sticky-panel">
        <div class="d-flex justify-content-between align-items-baseline"><span class="h3 mb-0">${money(e.priceUsd)}</span><span class="text-muted-2">per ticket</span></div>
        <div class="progress my-3" role="progressbar" aria-label="Seats taken" aria-valuenow="${e.capacity - e.ticketsLeft}" aria-valuemin="0" aria-valuemax="${e.capacity}">
          <div class="progress-bar bg-warning" id="seat-bar"></div></div>
        ${side}
      </div></div>
    </div>`;
  document.getElementById('desc').textContent = e.description || '';
  // Width via the CSSOM (CSP-safe), not an inline style attribute
  document.getElementById('seat-bar').style.width = `${((e.capacity - e.ticketsLeft) / e.capacity) * 100}%`;

  if (canBook) {
    const f = document.getElementById('ticket-form');
    f.elements.tickets.addEventListener('input', () => {
      const n = Math.min(Math.max(Number(f.elements.tickets.value) || 1, 1), maxTickets);
      document.getElementById('total').textContent = money(e.priceUsd * n);
    });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      clearFormErrors(f);
      if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
      f.querySelector('button').disabled = true;
      try {
        const { booking } = await api(`/events/${e.id}/bookings`, { method: 'POST', body: { tickets: Number(f.elements.tickets.value) } });
        window.location.href = `/checkout.html?type=event_booking&id=${booking.id}`;
      } catch (err) {
        showFormErrors(f, err);
        f.querySelector('button').disabled = false;
      }
    });
  }
}

async function load() {
  if (!eventId) { main.innerHTML = '<div class="empty"><h1 class="h3">Event not found</h1></div>'; return; }
  try {
    const [{ event }, user] = await Promise.all([api(`/events/${eventId}`), currentUser]);
    render(event, user);
  } catch (err) {
    main.innerHTML = `<div class="empty"><h1 class="h3">${err.status === 404 ? 'Event not found' : 'Something went wrong'}</h1>
      <a class="btn btn-primary" href="/events.html">All events</a></div>`;
  }
}

load();
