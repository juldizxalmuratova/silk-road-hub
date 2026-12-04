// Checkout: card payment for a booking, stay request, event booking or order (no real money moves).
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

// Same rules as the server (src/utils/card.js): catches mistakes before anything is sent
function luhnOk(digits) {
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

const BRANDS = [
  { brand: 'UzCard', re: /^8600/, lengths: [16], cvc: 3 },
  { brand: 'Humo', re: /^9860/, lengths: [16], cvc: 3 },
  { brand: 'Mir', re: /^220[0-4]/, lengths: [16], cvc: 3 },
  { brand: 'Amex', re: /^3[47]/, lengths: [15], cvc: 4 },
  { brand: 'JCB', re: /^35(2[89]|[3-8]\d)/, lengths: [16], cvc: 3 },
  { brand: 'Mastercard', re: /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/, lengths: [16], cvc: 3 },
  { brand: 'Discover', re: /^(6011|65)/, lengths: [16], cvc: 3 },
  { brand: 'UnionPay', re: /^62/, lengths: [16, 17, 18, 19], cvc: 3 },
  { brand: 'Visa', re: /^4/, lengths: [13, 16, 19], cvc: 3 },
];
const detectBrand = (digits) => BRANDS.find((b) => b.re.test(digits)) || null;

function isWeakNumber(digits) {
  if (/^(\d)\1+$/.test(digits)) return true;
  let up = true;
  let down = true;
  for (let i = 1; i < digits.length; i += 1) {
    if (Number(digits[i]) !== (Number(digits[i - 1]) + 1) % 10) up = false;
    if (Number(digits[i]) !== (Number(digits[i - 1]) + 9) % 10) down = false;
  }
  return up || down;
}

// Returns '' when the number looks right, otherwise the message to show under the field
function cardProblem(digits) {
  if (!digits) return 'Enter your card number.';
  const info = detectBrand(digits);
  if (digits.length >= 12 && isWeakNumber(digits)) return 'This is not a real card number (repeated or sequential digits).';
  if (digits.length >= 4 && !info) return 'This card type is not supported.';
  if (!info || !info.lengths.includes(digits.length)) return `Enter all ${info ? info.lengths[0] : 16} digits of your card.`;
  if (!luhnOk(digits)) return 'This card number is not valid. Please check it.';
  return '';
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
    <p class="text-muted-2 small mb-3">We accept Visa, Mastercard, UzCard, Humo, UnionPay, Mir, Amex and JCB.</p>
    <form id="pay-form" novalidate autocomplete="off">
      <div class="alert alert-danger d-none form-alert" role="alert"></div>
      <div class="mb-3"><label class="form-label" for="cardholder">Name on card</label>
        <input class="form-control" id="cardholder" name="cardholder" minlength="2" maxlength="100" required autocomplete="cc-name">
        <div class="invalid-feedback">Enter the cardholder name.</div></div>
      <div class="mb-3"><label class="form-label" for="cardNumber">Card number</label>
        <div class="card-field">
          <input class="form-control" id="cardNumber" name="cardNumber" inputmode="numeric" maxlength="23" required
                 placeholder="0000 0000 0000 0000" autocomplete="cc-number" aria-describedby="card-brand">
          <span class="card-brand" id="card-brand" aria-live="polite"></span>
          <div class="invalid-feedback" id="card-error">This card number is not valid.</div>
        </div></div>
      <div class="row g-3 mb-4">
        <div class="col"><label class="form-label" for="expiry">Expiry</label>
          <input class="form-control" id="expiry" name="expiry" placeholder="MM/YY" maxlength="5" required
                 pattern="(0[1-9]|1[0-2])/[0-9]{2}" inputmode="numeric" autocomplete="cc-exp">
          <div class="invalid-feedback">Use MM/YY.</div></div>
        <div class="col"><label class="form-label" for="cvc">CVC</label>
          <input class="form-control" id="cvc" name="cvc" maxlength="4" required pattern="[0-9]{3,4}" inputmode="numeric" autocomplete="cc-csc">
          <div class="invalid-feedback" id="cvc-error">3 digits from the back of the card.</div></div>
      </div>
      <button class="btn btn-gold btn-lg w-100" type="submit">Pay ${money(item.amount)}</button>
      <p class="small text-muted-2 mt-3 mb-0">🔒 Sent over HTTPS. Only the last 4 digits are stored; the CVC is never stored.</p>
    </form>
  </div>`;
}

const fmtWhen = (iso) => (iso && iso.length > 10
  ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' })
  : iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { dateStyle: 'full' }) : '');

// What the traveller should expect after paying, per kind of purchase
function nextSteps(type, c) {
  const who = c.kind === 'host' ? 'Your host' : c.kind === 'shop' ? 'The shop' : 'The agency';
  const steps = {
    booking: [
      `${who} will contact you within 24 hours to confirm the meeting point and pick-up time.`,
      `Your trip starts on <strong>${esc(fmtWhen(c.starts))}</strong>. Bring your passport.`,
      'Questions or changes? Contact the agency directly using the details below.',
      'After the trip you can leave a review in My trips.',
    ],
    event_booking: [
      `The event starts <strong>${esc(fmtWhen(c.starts))}</strong> in ${esc(c.city || '')}.`,
      'Show your payment reference at the entrance. Please arrive 15 minutes early.',
      'The organiser will message you if anything changes.',
    ],
    stay_request: [
      `You arrive on <strong>${esc(fmtWhen(c.starts))}</strong> in ${esc(c.city || '')}.`,
      'Send your host a message with your arrival time.',
      'The exact address and check-in details come from your host.',
    ],
    order: c.delivery === 'hotel' ? [
      'The shop is preparing your order now.',
      'When the status in My trips changes to <strong>Ready</strong>, it is delivered to your hotel.',
      'The shop will contact you to agree on the delivery time.',
    ] : [
      'The shop is preparing your order now.',
      'When the status in My trips changes to <strong>Ready</strong>, you can pick it up.',
      'Show your payment reference at the shop.',
    ],
  };
  return steps[type] || [];
}

function contactCard(c) {
  const title = c.kind === 'host' ? 'Your host' : c.kind === 'shop' ? 'The shop' : 'Your agency';
  const telegram = c.telegram ? c.telegram.replace(/^@/, '') : '';
  const rows = [
    c.phone && `<li><span>📞</span><a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a></li>`,
    c.email && `<li><span>✉️</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>`,
    telegram && `<li><span>💬</span><a href="https://t.me/${esc(telegram)}" target="_blank" rel="noopener">@${esc(telegram)}</a> (Telegram)</li>`,
    c.city && `<li><span>📍</span>${esc(c.city)}</li>`,
  ].filter(Boolean).join('');
  return `<div class="contact-card text-start">
    <p class="small text-muted-2 mb-1">${title}</p>
    <h2 class="h5 mb-2">${esc(c.name)}</h2>
    <ul class="list-unstyled mb-0">${rows}</ul>
  </div>`;
}

function renderAfterPayment(type, payment, contact, src) {
  const steps = contact ? nextSteps(type, contact) : [];
  box.innerHTML = `<div class="col-lg-8 mx-auto"><div class="panel py-4 px-md-5">
    <div class="text-center">
      <div class="display-5 mb-2">✅</div>
      <h1 class="h3">Payment successful</h1>
      ${payment ? `<p class="text-muted-2 mb-1">${money(payment.amountUsd)} paid${payment.cardBrand ? ` with ${esc(payment.cardBrand)}` : ''} card ending ${esc(payment.cardLast4)}</p>
      <p class="small text-muted-2">Reference <code>${esc(payment.transactionRef)}</code></p>` : ''}
    </div>
    ${contact ? `<div class="row g-4 mt-1">
      <div class="col-md-7"><h2 class="h6 text-uppercase text-muted-2">What happens next</h2>
        <ol class="next-steps">${steps.map((t) => `<li>${t}</li>`).join('')}</ol></div>
      <div class="col-md-5">${contactCard(contact)}</div>
    </div>` : ''}
    <div class="text-center mt-3"><a class="btn btn-primary" href="${src.back}">Go to my trips</a></div>
  </div></div>`;
}

function setUpForm(src) {
  const form = document.getElementById('pay-form');
  const number = form.elements.cardNumber;
  const expiry = form.elements.expiry;

  // Format as the user types: "4242424242424242" -> "4242 4242 4242 4242", "1229" -> "12/29"
  const brandBox = document.getElementById('card-brand');
  const cardError = document.getElementById('card-error');
  const cvc = form.elements.cvc;

  function checkNumber() {
    const digits = number.value.replace(/\D/g, '');
    const info = detectBrand(digits);
    brandBox.textContent = info ? info.brand : '';
    brandBox.dataset.brand = info ? info.brand.toLowerCase() : '';
    const max = info ? Math.max(...info.lengths) : 19;
    cvc.maxLength = info ? info.cvc : 4;
    cvc.placeholder = info && info.cvc === 4 ? '4 digits' : '3 digits';
    document.getElementById('cvc-error').textContent = info && info.cvc === 4
      ? '4 digits from the front of the card.' : '3 digits from the back of the card.';
    cvc.pattern = info ? `[0-9]{${info.cvc}}` : '[0-9]{3,4}';
    const problem = cardProblem(digits.slice(0, max));
    number.setCustomValidity(problem);
    cardError.textContent = problem || 'This card number is not valid.';
    return max;
  }

  // Format as the user types: "4242424242424242" -> "4242 4242 4242 4242" (Amex: 4-6-5)
  number.addEventListener('input', () => {
    let digits = number.value.replace(/\D/g, '');
    const max = checkNumber();
    digits = digits.slice(0, max);
    number.value = /^3[47]/.test(digits)
      ? [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10)].filter(Boolean).join(' ')
      : digits.replace(/(.{4})/g, '$1 ').trim();
    checkNumber();
    // judge only this field, and only once the number is complete (not on every key)
    const complete = digits.length >= (detectBrand(digits) || { lengths: [16] }).lengths[0];
    const bad = complete && !number.checkValidity();
    number.classList.toggle('is-invalid', bad);
    number.classList.toggle('is-valid', complete && !bad);
  });
  cvc.addEventListener('input', () => { cvc.value = cvc.value.replace(/\D/g, ''); });
  expiry.addEventListener('input', () => {
    const d = expiry.value.replace(/\D/g, '').slice(0, 4);
    expiry.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    checkNumber();
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    const button = form.querySelector('button');
    button.disabled = true;
    button.textContent = 'Processing…';
    try {
      const { payment, contact } = await api('/payments', {
        method: 'POST',
        body: {
          targetType: TYPE, targetId: ID, cardNumber: number.value, expiry: expiry.value,
          cvc: form.elements.cvc.value, cardholder: form.elements.cardholder.value,
        },
      });
      renderAfterPayment(TYPE, payment, contact, src);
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
      // Already paid (or a free stay that was accepted): show the contact details and next steps again
      const info = await api(`/payments/contact?targetType=${encodeURIComponent(TYPE)}&targetId=${ID}`).catch(() => null);
      if (info) { renderAfterPayment(TYPE, info.payment, info.contact, src); return; }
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
