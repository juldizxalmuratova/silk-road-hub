// Checkout: simulated card payment for a booking, stay request, event booking or order.
// The card number never leaves the browser except to our own API, and the API stores only the last 4 digits.

const TYPE = params().get('type');
const ID = Number(params().get('id'));
const box = document.getElementById('checkout');

// Where to find the item in the user's own lists, and how to describe it
const SOURCES = {
  booking: {
    load: async () => (await api('/bookings/mine')).bookings.find((b) => b.id === ID),
    describe: (b) => ({
      title: b.tour.title, image: b.tour.imageUrl, amount: b.totalUsd, payable: b.status === 'pending', status: b.status,
      lines: [`${b.guests} guest${b.guests > 1 ? 's' : ''} · ${b.tour.days} day${b.tour.days > 1 ? 's' : ''}`, `Travel date: ${b.travelDate}`, `Agency: ${b.tour.agencyName}`],
    }),
    back: '/dashboard.html?tab=tours',
  },
  stay_request: {
    load: async () => (await api('/stays/requests/mine')).requests.find((r) => r.id === ID),
    describe: (r) => ({
      title: r.stay.title, image: r.stay.imageUrl, amount: r.totalUsd,
      payable: r.status === 'accepted' && !r.isPaid && r.totalUsd > 0, status: r.isPaid ? 'paid' : r.status,
      lines: [`${r.nights} night${r.nights > 1 ? 's' : ''} · ${r.guests} guest${r.guests > 1 ? 's' : ''}`, `Arrival: ${r.arrivalDate}`, `Host: ${r.host.name}`],
    }),
    back: '/dashboard.html?tab=stays',
  },
  event_booking: {
    load: async () => (await api('/events/bookings/mine')).bookings.find((b) => b.id === ID),
    describe: (b) => ({
      title: b.event.title, image: b.event.imageUrl, amount: b.totalUsd, payable: b.status === 'pending', status: b.status,
      lines: [`${b.tickets} ticket${b.tickets > 1 ? 's' : ''}`, `When: ${new Date(b.event.startsAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`, `Where: ${b.event.city}`],
    }),
    back: '/dashboard.html?tab=events',
  },
  order: {
    load: async () => (await api('/orders/mine')).orders.find((o) => o.id === ID),
    describe: (o) => ({
      title: `Market order #${o.id}`, image: o.items[0] && o.items[0].imageUrl, amount: o.totalUsd, payable: o.status === 'pending', status: o.status,
      lines: [...o.items.map((i) => `${i.quantity} × ${i.title}`), `Delivery: ${o.deliveryMethod === 'hotel' ? 'to your hotel' : 'pick up at the shop'}`],
    }),
    back: '/dashboard.html?tab=orders',
  },
};

// Same checksum as the server (utils/luhn.js): catches typos before sending
function luhnOk(number) {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

function renderSummary(item, src) {
  return `<div class="panel">
    <img class="checkout-img mb-3" src="${safeImg(item.image)}" alt="">
    <h2 class="h5 mb-2">${esc(item.title)}</h2>
    <ul class="list-unstyled small text-muted-2 mb-3">${item.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <div class="d-flex justify-content-between align-items-center border-top pt-3">
      <span>Total</span><span class="h4 mb-0">${money(item.amount)}</span></div>
    <a class="small d-inline-block mt-3" href="${src.back}">Back to my dashboard</a>
  </div>`;
}

function renderForm(item) {
  return `<div class="panel">
    <h1 class="h3">Payment</h1>
    <div class="alert alert-warning small" role="note">
      <strong>Demo checkout.</strong> No real money is taken. Use test card <code>4242 4242 4242 4242</code> (success)
      or <code>4000 0000 0000 0002</code> (declined), any future expiry and any CVC.
    </div>
    <form id="pay-form" novalidate autocomplete="off">
      <div class="alert alert-danger d-none form-alert" role="alert"></div>
      <div class="mb-3"><label class="form-label" for="cardholder">Name on card</label>
        <input class="form-control" id="cardholder" name="cardholder" minlength="2" maxlength="100" required autocomplete="cc-name">
        <div class="invalid-feedback">Enter the cardholder name.</div></div>
      <div class="mb-3"><label class="form-label" for="cardNumber">Card number</label>
        <input class="form-control" id="cardNumber" name="cardNumber" inputmode="numeric" maxlength="23" required
               placeholder="1234 5678 9012 3456" autocomplete="cc-number">
        <div class="invalid-feedback">This card number is not valid.</div></div>
      <div class="row g-3 mb-4">
        <div class="col"><label class="form-label" for="expiry">Expiry</label>
          <input class="form-control" id="expiry" name="expiry" placeholder="MM/YY" maxlength="5" required
                 pattern="(0[1-9]|1[0-2])/[0-9]{2}" inputmode="numeric" autocomplete="cc-exp">
          <div class="invalid-feedback">Use MM/YY.</div></div>
        <div class="col"><label class="form-label" for="cvc">CVC</label>
          <input class="form-control" id="cvc" name="cvc" maxlength="4" required pattern="[0-9]{3,4}" inputmode="numeric" autocomplete="cc-csc">
          <div class="invalid-feedback">3 or 4 digits.</div></div>
      </div>
      <button class="btn btn-gold btn-lg w-100" type="submit">Pay ${money(item.amount)}</button>
      <p class="small text-muted-2 mt-3 mb-0">🔒 Sent over HTTPS. Only the last 4 digits are stored; the CVC is never stored.</p>
    </form>
  </div>`;
}

function renderDone(payment, src) {
  box.innerHTML = `<div class="col-lg-7 mx-auto"><div class="panel text-center py-5">
    <div class="display-5 mb-2">✅</div>
    <h1 class="h3">Payment successful</h1>
    <p class="text-muted-2 mb-1">${money(payment.amountUsd)} paid with card ending ${esc(payment.cardLast4)}</p>
    <p class="small text-muted-2">Reference <code>${esc(payment.transactionRef)}</code></p>
    <a class="btn btn-primary mt-2" href="${src.back}">Go to my dashboard</a>
  </div></div>`;
}

function setUpForm(src) {
  const form = document.getElementById('pay-form');
  const number = form.elements.cardNumber;
  const expiry = form.elements.expiry;

  // Format as the user types: "4242424242424242" -> "4242 4242 4242 4242", "1229" -> "12/29"
  number.addEventListener('input', () => {
    number.value = number.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
    number.setCustomValidity(luhnOk(number.value) ? '' : 'Invalid card number');
  });
  expiry.addEventListener('input', () => {
    const d = expiry.value.replace(/\D/g, '').slice(0, 4);
    expiry.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    number.setCustomValidity(luhnOk(number.value) ? '' : 'Invalid card number');
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    const button = form.querySelector('button');
    button.disabled = true;
    button.textContent = 'Processing…';
    try {
      const { payment } = await api('/payments', {
        method: 'POST',
        body: {
          targetType: TYPE, targetId: ID, cardNumber: number.value, expiry: expiry.value,
          cvc: form.elements.cvc.value, cardholder: form.elements.cardholder.value,
        },
      });
      renderDone(payment, src);
    } catch (err) {
      showFormErrors(form, err.status === 402 ? new Error('Your bank declined this card. Try another card.') : err);
      button.disabled = false;
      button.textContent = 'Try again';
    }
  });
}

async function load() {
  const src = SOURCES[TYPE];
  const user = await requireLogin();
  if (!user) return;
  if (!src || !ID) { box.innerHTML = '<div class="empty"><h1 class="h3">Nothing to pay</h1></div>'; return; }
  try {
    const raw = await src.load();
    if (!raw) { box.innerHTML = '<div class="empty"><h1 class="h3">We could not find this item in your account</h1></div>'; return; }
    const item = src.describe(raw);
    if (!item.payable) {
      box.innerHTML = `<div class="col-lg-7 mx-auto"><div class="panel text-center py-5">
        <h1 class="h4">This item does not need payment</h1>
        <p class="text-muted-2">Current status: ${statusBadge(item.status)}</p>
        <a class="btn btn-primary" href="${src.back}">Back to my dashboard</a></div></div>`;
      return;
    }
    box.innerHTML = `<div class="col-lg-7">${renderForm(item)}</div><div class="col-lg-5">${renderSummary(item, src)}</div>`;
    setUpForm(src);
  } catch (err) {
    box.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }
}

load();
