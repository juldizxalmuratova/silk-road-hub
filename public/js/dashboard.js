// Traveller dashboard: tour bookings, stay requests, event tickets, market orders and payments.

const panes = document.getElementById('dash-panes');
let reviewModal;

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const today = new Date().toISOString().slice(0, 10);

function rowCard({ img, title, href, meta, status, extra = '', actions = '' }) {
  return `<div class="row-card">
    <img src="${safeImg(img)}" alt="">
    <div class="grow">
      <h3>${href ? `<a href="${href}">${esc(title)}</a>` : esc(title)}</h3>
      <div class="small text-muted-2">${meta}</div>${extra}
    </div>
    <div class="text-end">
      <div class="mb-2">${statusBadge(status)}</div>
      <div class="actions">${actions}</div>
    </div>
  </div>`;
}

// After payment: link to the provider's contact details and next steps (shown on the checkout page)
const contactLink = (type, id) => `<a class="btn btn-sm btn-outline-primary" href="/checkout.html?type=${type}&id=${id}">📞 Contacts &amp; next steps</a>`;

const empty = (text, href, label) => `<div class="empty"><p>${text}</p><a class="btn btn-primary" href="${href}">${label}</a></div>`;

function toursPane(bookings) {
  if (!bookings.length) return empty('You have not booked any tours yet.', '/tours.html', 'Find a tour');
  return bookings.map((b) => {
    const canReview = !b.review && (b.status === 'completed' || (b.status === 'paid' && b.travelDate <= today));
    const actions = [
      b.status === 'pending' ? `<a class="btn btn-sm btn-gold" href="/checkout.html?type=booking&id=${b.id}">Pay ${money(b.totalUsd)}</a>` : '',
      b.status === 'pending' ? `<button class="btn btn-sm btn-outline-danger" data-cancel="${b.id}">Cancel</button>` : '',
      canReview ? `<button class="btn btn-sm btn-primary" data-review="${b.id}" data-title="${esc(b.tour.title)}">Write a review</button>` : '',
      ['paid', 'completed'].includes(b.status) ? contactLink('booking', b.id) : '',
      b.review ? `<span class="small">${stars(b.review.rating)}</span>` : '',
    ].join('');
    return rowCard({
      img: b.tour.imageUrl, title: b.tour.title, href: `/tour.html?id=${b.tour.id}`, status: b.status, actions,
      meta: `${fmtDate(b.travelDate)} · ${b.guests} guest${b.guests > 1 ? 's' : ''} · ${money(b.totalUsd)} · ${esc(b.tour.agencyName)}`,
    });
  }).join('');
}

function staysPane(requests) {
  if (!requests.length) return empty('You have not requested any stays yet.', '/stays.html', 'Find a host');
  return requests.map((r) => {
    const needsPay = r.status === 'accepted' && r.totalUsd > 0 && !r.isPaid;
    const actions = [
      needsPay ? `<a class="btn btn-sm btn-gold" href="/checkout.html?type=stay_request&id=${r.id}">Pay ${money(r.totalUsd)}</a>` : '',
      r.status === 'accepted' && (r.isPaid || r.totalUsd === 0) ? contactLink('stay_request', r.id) : '',
      ['pending', 'accepted'].includes(r.status) ? `<button class="btn btn-sm btn-outline-danger" data-cancel-stay="${r.id}">Cancel</button>` : '',
    ].join('');
    return rowCard({
      img: r.stay.imageUrl, title: r.stay.title, href: `/stay.html?id=${r.stay.id}`,
      status: r.isPaid ? 'paid' : r.status, actions,
      meta: `Arrive ${fmtDate(r.arrivalDate)} · ${r.nights} night${r.nights > 1 ? 's' : ''} · ${r.totalUsd > 0 ? money(r.totalUsd) : 'Free'} · host ${esc(r.host.name)}`,
      extra: r.hostReply ? `<div class="host-reply" data-reply="${r.id}"></div>` : '',
    });
  }).join('');
}

function eventsPane(bookings) {
  if (!bookings.length) return empty('You have no event tickets yet.', '/events.html', 'Browse events');
  return bookings.map((b) => rowCard({
    img: b.event.imageUrl, title: b.event.title, href: `/event.html?id=${b.event.id}`, status: b.status,
    meta: `${new Date(b.event.startsAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · ${esc(b.event.city)} · ${b.tickets} ticket${b.tickets > 1 ? 's' : ''} · ${money(b.totalUsd)}`,
    actions: b.status === 'pending'
      ? `<a class="btn btn-sm btn-gold" href="/checkout.html?type=event_booking&id=${b.id}">Pay ${money(b.totalUsd)}</a>
         <button class="btn btn-sm btn-outline-danger" data-cancel-event="${b.id}">Cancel</button>`
      : b.status === 'paid' ? contactLink('event_booking', b.id) : '',
  })).join('');
}

function ordersPane(orders) {
  if (!orders.length) return empty('You have not ordered any crafts yet.', '/market.html', 'Visit the market');
  return orders.map((o) => rowCard({
    img: o.items[0] && o.items[0].imageUrl, title: `Order #${o.id}`, status: o.status,
    meta: `${o.items.map((i) => `${i.quantity} × ${esc(i.title)}`).join(', ')} · ${money(o.totalUsd)} · ${o.deliveryMethod === 'hotel' ? 'Hotel delivery' : 'Pick up'}`,
    actions: o.status === 'pending'
      ? `<a class="btn btn-sm btn-gold" href="/checkout.html?type=order&id=${o.id}">Pay ${money(o.totalUsd)}</a>
         <button class="btn btn-sm btn-outline-danger" data-cancel-order="${o.id}">Cancel</button>`
      : ['paid', 'ready', 'completed'].includes(o.status) ? contactLink('order', o.id) : '',
  })).join('');
}

function paymentsPane(payments) {
  if (!payments.length) return '<div class="empty">No payments yet.</div>';
  const label = { booking: 'Tour', stay_request: 'Stay', event_booking: 'Event', order: 'Market' };
  return `<div class="table-responsive panel p-0"><table class="table align-middle mb-0">
    <thead><tr><th>Date</th><th>For</th><th>Card</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>
    <tbody>${payments.map((p) => `<tr>
      <td>${fmtDate(p.createdAt)}</td><td>${label[p.targetType]}</td><td>•••• ${esc(p.cardLast4)}</td>
      <td>${money(p.amountUsd)}</td><td>${statusBadge(p.status)}</td><td><code>${esc(p.transactionRef)}</code></td></tr>`).join('')}
    </tbody></table></div>`;
}

async function load() {
  const user = await requireLogin(['traveller']);
  if (!user) return;
  document.getElementById('hello').textContent = `Salaam, ${user.fullName.split(' ')[0]}!`;

  // Event and market lists may not exist yet in older deployments: fall back to empty lists
  const safe = (p, key) => api(p).then((d) => d[key]).catch(() => []);
  const [bookings, requests, events, orders, payments] = await Promise.all([
    safe('/bookings/mine', 'bookings'), safe('/stays/requests/mine', 'requests'),
    safe('/events/bookings/mine', 'bookings'), safe('/orders/mine', 'orders'), safe('/payments/mine', 'payments'),
  ]);

  const tabs = [
    ['tours', 'Tours', bookings.length, toursPane(bookings)],
    ['stays', 'Stays', requests.length, staysPane(requests)],
    ['events', 'Events', events.length, eventsPane(events)],
    ['orders', 'Market orders', orders.length, ordersPane(orders)],
    ['payments', 'Payments', payments.length, paymentsPane(payments)],
  ];
  const active = tabs.some((t) => t[0] === params().get('tab')) ? params().get('tab') : 'tours';

  document.getElementById('dash-tabs').innerHTML = tabs.map(([id, label, n]) => `
    <li class="nav-item" role="presentation">
      <button class="nav-link${id === active ? ' active' : ''}" data-bs-toggle="pill" data-bs-target="#pane-${id}" type="button"
              role="tab" aria-controls="pane-${id}" aria-selected="${id === active}">${label} <span class="badge rounded-pill">${n}</span></button>
    </li>`).join('');
  panes.innerHTML = tabs.map(([id, , , html]) => `
    <div class="tab-pane fade${id === active ? ' show active' : ''}" id="pane-${id}" role="tabpanel">${html}</div>`).join('');

  // Host replies are free text from another user: set with textContent (XSS protection)
  requests.forEach((r) => {
    const el = panes.querySelector(`[data-reply="${r.id}"]`);
    if (el) el.textContent = `Host: ${r.hostReply}`;
  });

  const paid = payments.filter((p) => p.status === 'succeeded');
  document.getElementById('stat-trips').textContent = bookings.filter((b) => b.status !== 'cancelled').length;
  document.getElementById('stat-stays').textContent = requests.filter((r) => ['accepted', 'pending'].includes(r.status)).length;
  document.getElementById('stat-spent').textContent = money(paid.reduce((sum, p) => sum + p.amountUsd, 0));
  document.getElementById('stat-reviews').textContent = bookings.filter((b) => b.review).length;

  if (params().get('sent')) toast('Request sent. The host will answer soon.');
}

// One click handler for every button in the panes
panes.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const act = async (path, body, msg) => {
    if (!window.confirm('Are you sure?')) return;
    try { await api(path, { method: 'PATCH', body }); toast(msg); load(); } catch (err) { toast(err.message, 'error'); }
  };
  if (b.dataset.cancel) act(`/bookings/${b.dataset.cancel}/cancel`, undefined, 'Booking cancelled');
  if (b.dataset.cancelStay) act(`/stays/requests/${b.dataset.cancelStay}`, { status: 'cancelled' }, 'Request cancelled');
  if (b.dataset.cancelEvent) act(`/events/bookings/${b.dataset.cancelEvent}/cancel`, undefined, 'Ticket cancelled');
  if (b.dataset.cancelOrder) act(`/orders/${b.dataset.cancelOrder}/cancel`, undefined, 'Order cancelled');
  if (b.dataset.review) {
    const form = document.getElementById('review-form');
    form.reset();
    clearFormErrors(form);
    form.elements.bookingId.value = b.dataset.review;
    document.getElementById('review-title').textContent = b.dataset.title;
    reviewModal.show();
  }
});

document.getElementById('review-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearFormErrors(form);
  const rating = form.querySelector('input[name="rating"]:checked');
  if (!rating) { showFormErrors(form, new Error('Choose a star rating')); return; }
  try {
    await api('/reviews', {
      method: 'POST',
      body: { bookingId: Number(form.elements.bookingId.value), rating: Number(rating.value), comment: form.elements.comment.value.trim() || null },
    });
    reviewModal.hide();
    toast('Thank you for your review!');
    load();
  } catch (err) {
    showFormErrors(form, err);
  }
});

reviewModal = new bootstrap.Modal(document.getElementById('review-modal'));
load();
