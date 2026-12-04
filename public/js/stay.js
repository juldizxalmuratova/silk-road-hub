// Stay detail page: listing details and the "request to stay" form.

const stayId = Number(params().get('id'));
const main = document.getElementById('stay');

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function render(s, user) {
  document.title = `${s.title} | Silk Road Hub`;
  const isOwner = user && user.id === s.host.id;
  const canRequest = user && user.role === 'traveller' && !isOwner;
  const price = s.pricePerNight > 0 ? `${money(s.pricePerNight)} / night` : 'Free stay';

  let side;
  if (isOwner) {
    side = `<p>This is your listing.</p><a class="btn btn-primary w-100" href="/host.html">Manage in host panel</a>`;
  } else if (canRequest) {
    side = `
      <form id="request-form" novalidate>
        <div class="alert alert-danger d-none form-alert" role="alert"></div>
        <div class="mb-3"><label class="form-label" for="arrivalDate">Arrival date</label>
          <input class="form-control" type="date" id="arrivalDate" name="arrivalDate" min="${tomorrow()}" required>
          <div class="invalid-feedback">Choose a date in the future.</div></div>
        <div class="row g-2 mb-3">
          <div class="col"><label class="form-label" for="nights">Nights</label>
            <input class="form-control" type="number" id="nights" name="nights" min="1" max="30" value="2" required></div>
          <div class="col"><label class="form-label" for="guests">Guests</label>
            <input class="form-control" type="number" id="guests" name="guests" min="1" max="${s.maxGuests}" value="1" required></div>
        </div>
        <div class="mb-3"><label class="form-label" for="message">Message to ${esc(s.host.name.split(' ')[0])}</label>
          <textarea class="form-control" id="message" name="message" rows="3" maxlength="1000"
                    placeholder="Introduce yourself and your plans"></textarea></div>
        <div class="d-flex justify-content-between mb-3"><span>Estimated total</span><strong id="total"></strong></div>
        <button class="btn btn-primary w-100" type="submit">Send request</button>
        <p class="small text-muted-2 mt-2 mb-0">${s.pricePerNight > 0 ? 'You pay only after the host accepts.' : 'This host welcomes guests for free.'}</p>
      </form>`;
  } else if (user) {
    side = `<p class="mb-0">Only traveller accounts can request stays. You are signed in as <strong>${esc(user.role)}</strong>.</p>`;
  } else {
    side = `<p>Log in as a traveller to request this stay.</p>
      <a class="btn btn-primary w-100" href="/login.html?next=${encodeURIComponent(`/stay.html?id=${s.id}`)}">Log in to request</a>`;
  }

  main.innerHTML = `
    <nav aria-label="breadcrumb"><ol class="breadcrumb">
      <li class="breadcrumb-item"><a href="/stays.html">Stays</a></li>
      <li class="breadcrumb-item active" aria-current="page">${esc(s.title)}</li></ol></nav>
    <div class="row g-4">
      <div class="col-lg-8">
        <img class="detail-img mb-4" src="${safeImg(s.imageUrl)}" alt="${esc(s.title)}">
        <div class="d-flex gap-2 flex-wrap mb-2">
          <span class="tag lapis">${esc(s.city)}, ${esc(s.country)}</span>
          <span class="tag">${ROOM_LABEL[s.roomType] || esc(s.roomType)}</span>
          ${s.pricePerNight === 0 ? '<span class="tag gold">Free stay</span>' : ''}
          ${s.isActive ? '' : '<span class="tag pom">Inactive, only you can see it</span>'}
        </div>
        <h1>${esc(s.title)}</h1>
        <p class="text-muted-2">Hosted by <strong>${esc(s.host.name)}</strong></p>
        <div class="row g-3 my-3">
          <div class="col-6 col-md-3"><div class="fact"><small>Price</small><strong>${price}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Guests</small><strong>Up to ${s.maxGuests}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Room</small><strong>${ROOM_LABEL[s.roomType] || esc(s.roomType)}</strong></div></div>
          <div class="col-6 col-md-3"><div class="fact"><small>Country</small><strong>${esc(s.country)}</strong></div></div>
        </div>
        <h2 class="h4 mt-4">About this place</h2>
        <p class="lead" id="desc"></p>
        <div class="panel mt-4">
          <h2 class="h5">How hosting works</h2>
          <ol class="mb-0">
            <li>Send a request with your dates and a short message.</li>
            <li>The host accepts or declines, usually with a reply.</li>
            <li>${s.pricePerNight > 0 ? 'If accepted, pay on Silk Road Hub (simulated payment).' : 'Free stays need no payment, just good company.'}</li>
          </ol>
        </div>
      </div>
      <div class="col-lg-4"><div class="panel sticky-panel">
        <div class="h3 mb-0">${price}</div><hr>${side}
      </div></div>
    </div>`;

  document.getElementById('desc').textContent = s.description || 'The host has not added a description yet.';
  if (canRequest) setUpRequest(s);
}

function setUpRequest(s) {
  const form = document.getElementById('request-form');
  const nights = form.elements.nights;
  const updateTotal = () => {
    const n = Math.min(Math.max(Number(nights.value) || 1, 1), 30);
    document.getElementById('total').textContent = s.pricePerNight > 0 ? money(s.pricePerNight * n) : 'Free';
  };
  nights.addEventListener('input', updateTotal);
  updateTotal();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api(`/stays/${s.id}/requests`, {
        method: 'POST',
        body: {
          arrivalDate: form.elements.arrivalDate.value,
          nights: Number(nights.value),
          guests: Number(form.elements.guests.value),
          message: form.elements.message.value.trim() || null,
        },
      });
      window.location.href = '/dashboard.html?tab=stays&sent=1';
    } catch (err) {
      showFormErrors(form, err);
      button.disabled = false;
    }
  });
}

async function load() {
  if (!stayId) { main.innerHTML = '<div class="empty"><h1 class="h3">Stay not found</h1></div>'; return; }
  try {
    const [{ stay }, user] = await Promise.all([api(`/stays/${stayId}`), currentUser]);
    render(stay, user);
  } catch (err) {
    main.innerHTML = `<div class="empty"><h1 class="h3">${err.status === 404 ? 'Stay not found' : 'Something went wrong'}</h1>
      <a class="btn btn-primary" href="/stays.html">Browse stays</a></div>`;
  }
}

load();
