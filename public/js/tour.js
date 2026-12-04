// Tour detail page: details, reviews, and the booking form.

const tourId = Number(params().get('id'));
const main = document.getElementById('tour');

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function render(t, reviews, user) {
  document.title = `${t.title} | Silk Road Hub`;
  const canBook = user && user.role === 'traveller';
  main.innerHTML = `
    <nav aria-label="breadcrumb"><ol class="breadcrumb">
      <li class="breadcrumb-item"><a href="/tours.html">Tours</a></li>
      <li class="breadcrumb-item active" aria-current="page">${esc(t.title)}</li></ol></nav>
    <div class="row g-4">
      <div class="col-lg-8">
        <img class="detail-img mb-4" src="${safeImg(t.imageUrl)}" alt="${esc(t.title)}">
        <div class="d-flex gap-2 flex-wrap mb-2">
          <span class="tag">${esc(t.country)}</span>
          ${t.seasons.map((s) => `<span class="tag gold">${SEASON_ICON[s]} ${s}</span>`).join('')}
          ${t.isPublished ? '' : '<span class="tag pom">Draft, only you can see it</span>'}
        </div>
        <h1>${esc(t.title)}</h1>
        <p class="text-muted-2">Organised by <strong>${esc(t.agency.name)}</strong>
          ${t.rating ? ` · ${stars(t.rating)} ${t.rating} (${t.reviewCount} review${t.reviewCount === 1 ? '' : 's'})` : ''}</p>
        <div class="row g-3 my-3">
          <div class="col-6 col-md-3"><div class="fact"><small>Duration</small><strong>${t.days} day${t.days > 1 ? 's' : ''}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Climate</small><strong class="text-capitalize">${esc(t.climate)}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Suits</small><strong>${{ both: 'Everyone', family: 'Families', adults: 'Adults' }[t.familyPolicy]}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Price</small><strong>${money(t.priceUsd)} / person</strong></div></div>
        </div>
        <p class="lead"></p>
        <h2 class="h3 mt-5">Reviews</h2>
        <div id="reviews">${reviews.length ? reviews.map((r) => `
          <div class="panel mb-3"><div class="d-flex justify-content-between"><strong>${esc(r.author)}</strong>${stars(r.rating)}</div>
          <p class="mb-0 mt-2"></p></div>`).join('') : '<p class="text-muted-2">No reviews yet. Travellers can review after their trip.</p>'}</div>
      </div>
      <div class="col-lg-4">
        <div class="panel sticky-panel">
          <div class="d-flex justify-content-between align-items-baseline"><span class="h3 mb-0">${money(t.priceUsd)}</span><span class="text-muted-2">per person</span></div>
          <hr>
          ${canBook ? `
          <form id="book-form" novalidate>
            <div class="alert alert-danger d-none form-alert" role="alert"></div>
            <div class="mb-3"><label class="form-label" for="travelDate">Travel date</label>
              <input class="form-control" type="date" id="travelDate" name="travelDate" min="${tomorrow()}" required></div>
            <div class="mb-3"><label class="form-label" for="guests">Guests</label>
              <input class="form-control" type="number" id="guests" name="guests" min="1" max="8" value="1" required></div>
            <div class="d-flex justify-content-between mb-3"><span>Total</span><strong id="total">${money(t.priceUsd)}</strong></div>
            <button class="btn btn-primary w-100" type="submit">Book and pay</button>
            <p class="small text-muted-2 mt-2 mb-0">You pay on the next step. Payments are simulated.</p>
          </form>`
          : user
            ? `<p class="mb-0">Only traveller accounts can book tours. You are signed in as <strong>${esc(user.role)}</strong>.</p>`
            : `<p>Log in as a traveller to book this tour.</p>
               <a class="btn btn-primary w-100" href="/login.html?next=${encodeURIComponent(`/tour.html?id=${t.id}`)}">Log in to book</a>`}
        </div>
      </div>
    </div>`;

  // Free text is set with textContent, never as HTML (XSS protection)
  main.querySelector('.lead').textContent = t.description || 'A hand-picked trip by a local agency. Message the agency after booking for the full day-by-day plan.';
  main.querySelectorAll('#reviews .panel p').forEach((p, i) => { p.textContent = reviews[i].comment || ''; });

  if (canBook) setUpBooking(t);
}

function setUpBooking(t) {
  const form = document.getElementById('book-form');
  const guests = form.elements.guests;
  guests.addEventListener('input', () => {
    const n = Math.min(Math.max(Number(guests.value) || 1, 1), 8);
    document.getElementById('total').textContent = money(t.priceUsd * n);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const { booking } = await api('/bookings', {
        method: 'POST',
        body: { tourId: t.id, travelDate: form.elements.travelDate.value, guests: Number(guests.value) },
      });
      window.location.href = `/checkout.html?type=booking&id=${booking.id}`;
    } catch (err) {
      showFormErrors(form, err);
      button.disabled = false;
    }
  });
}

async function load() {
  if (!tourId) { main.innerHTML = '<div class="empty"><h1 class="h3">Tour not found</h1></div>'; return; }
  try {
    const [{ tour }, { reviews }, user] = await Promise.all([
      api(`/tours/${tourId}`), api(`/tours/${tourId}/reviews`), currentUser,
    ]);
    render(tour, reviews, user);
  } catch (err) {
    main.innerHTML = `<div class="empty"><h1 class="h3">${err.status === 404 ? 'Tour not found' : 'Something went wrong'}</h1>
      <a class="btn btn-primary" href="/tours.html">Browse tours</a></div>`;
  }
}

load();
