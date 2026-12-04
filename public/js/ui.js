// Shared page furniture: header, footer, toasts, cards and the logged-in user.

// True when the visitor asked the OS for less animation (used by every page script)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const LOGO = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
  <path d="M16 3a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8z" fill="none" stroke="#2F7D5B" stroke-width="2"/>
  <path d="M6 27c6-8 14 2 20-6" fill="none" stroke="#F2B66D" stroke-width="2" stroke-linecap="round"/>
  <path d="M16 7l3 4-3 4-3-4z" fill="#1F6B4B"/></svg>`;

const NAV = [
  ['/', 'Home'],
  ['/tours.html', 'Tours'],
  ['/stays.html', 'Stays'],
  ['/events.html', 'Events'],
  ['/market.html', 'Market'],
];

// Where each role's own panel lives
const PANELS = {
  traveller: [['/dashboard.html', 'My trips'], ['/host.html', 'Host your place']],
  agency: [['/agency.html', 'Agency panel']],
  seller: [['/shop.html', 'Shop panel']],
  admin: [['/admin.html', 'Admin panel']],
};

// Loads the current user once per page (null when logged out)
const currentUser = api('/auth/me').then((d) => d.user).catch(() => null);

function renderHeader(user) {
  const here = window.location.pathname === '/index.html' ? '/' : window.location.pathname;
  const links = NAV.map(([href, label]) =>
    `<li class="nav-item"><a class="nav-link${href === here ? ' active' : ''}" href="${href}"${href === here ? ' aria-current="page"' : ''}>${label}</a></li>`
  ).join('');

  const account = user
    ? `<div class="dropdown">
         <button class="btn btn-outline-primary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
           ${esc(user.fullName.split(' ')[0])}
         </button>
         <ul class="dropdown-menu dropdown-menu-end">
           <li><span class="dropdown-item-text small text-muted-2">Signed in as ${esc(user.role)}</span></li>
           ${(PANELS[user.role] || []).map(([href, label]) => `<li><a class="dropdown-item" href="${href}">${label}</a></li>`).join('')}
           <li><hr class="dropdown-divider"></li>
           <li><button class="dropdown-item" type="button" id="logout-btn">Log out</button></li>
         </ul>
       </div>`
    : `<a class="btn btn-outline-primary" href="/login.html">Log in</a>
       <a class="btn btn-primary" href="/register.html">Sign up</a>`;

  document.getElementById('site-header').innerHTML = `
    <header class="site-header">
      <nav class="navbar navbar-expand-lg container py-2" aria-label="Main">
        <a class="brand" href="/">${LOGO}Silk Road Hub</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav-main"
                aria-controls="nav-main" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="nav-main">
          <ul class="navbar-nav mx-lg-auto gap-1 my-2 my-lg-0">${links}</ul>
          <div class="d-flex gap-2">${account}</div>
        </div>
      </nav>
    </header>`;

  const logout = document.getElementById('logout-btn');
  if (logout) {
    logout.addEventListener('click', async () => {
      await api('/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }
}

function renderFooter() {
  document.getElementById('site-footer').innerHTML = `
    <footer class="site-footer py-5">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-5">
            <a class="brand text-white mb-2" href="/">${LOGO}Silk Road Hub</a>
            <p class="mb-0">Tours, local stays, events and crafts along the Silk Road, in one place.</p>
          </div>
          <div class="col-6 col-md-3">
            <h3 class="h6 text-white">Explore</h3>
            <ul class="list-unstyled mb-0">${NAV.slice(1).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul>
          </div>
          <div class="col-6 col-md-4">
            <h3 class="h6 text-white">Join</h3>
            <ul class="list-unstyled mb-0">
              <li><a href="/register.html">Create a traveller account</a></li>
              <li><a href="/register.html?role=agency">List your travel agency</a></li>
              <li><a href="/register.html?role=seller">Open a craft shop</a></li>
            </ul>
          </div>
        </div>
        <hr class="border-secondary my-4">
        <p class="demo-note mb-0">Student project for UDE5007CM Web Development. Payments are simulated: no real money is taken.</p>
      </div>
    </footer>`;
}

// Small pop-up message in the corner
function toast(message, type = 'success') {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    box.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${type === 'error' ? 'danger' : 'success'} border-0`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="d-flex"><div class="toast-body"></div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  el.querySelector('.toast-body').textContent = message;
  box.appendChild(el);
  new bootstrap.Toast(el, { delay: 4000 }).show();
}

// Shows server validation errors next to the matching form fields
function showFormErrors(form, err) {
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('.invalid-feedback.server').forEach((el) => el.remove());
  const alert = form.querySelector('.form-alert');
  if (alert) { alert.textContent = err.message; alert.classList.remove('d-none'); }
  (err.details || []).forEach(({ field, message }) => {
    const input = form.querySelector(`[name="${field.split('[')[0]}"]`);
    if (!input) return;
    input.classList.add('is-invalid');
    const fb = document.createElement('div');
    fb.className = 'invalid-feedback server';
    fb.textContent = message;
    input.insertAdjacentElement('afterend', fb);
  });
}

function clearFormErrors(form) {
  const alert = form.querySelector('.form-alert');
  if (alert) alert.classList.add('d-none');
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
}

const stars = (rating) => (rating == null ? '' : `<span class="stars" aria-label="${rating} out of 5">${'★'.repeat(Math.round(rating))}${'☆'.repeat(5 - Math.round(rating))}</span>`);
const statusBadge = (s) => `<span class="status status-${esc(s)}">${esc(s.replace('_', ' '))}</span>`;
const SEASON_ICON = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };
const ROOM_LABEL = {
  private_room: 'Private room', apartment: 'Apartment', traditional_house: 'Traditional house',
  yurt: 'Yurt', cabin: 'Cabin', family_guest_room: 'Family guest room',
};

function tourCard(t) {
  return `<div class="col-sm-6 col-lg-4">
    <a class="item-card" href="/tour.html?id=${t.id}">
      <div class="media"><img src="${safeImg(t.imageUrl)}" alt="" loading="lazy">
        <span class="badge-price price-pill">${money(t.priceUsd)}</span></div>
      <div class="body">
        <div class="d-flex gap-2 flex-wrap"><span class="tag">${esc(t.country)}</span><span class="tag gold">${t.days} day${t.days > 1 ? 's' : ''}</span></div>
        <h3>${esc(t.title)}</h3>
        <div class="small text-muted-2">by ${esc(t.agency.name)}</div>
        <div class="mt-auto d-flex justify-content-between align-items-center pt-2">
          <span>${t.seasons.map((s) => SEASON_ICON[s]).join(' ')}</span>
          <span class="small">${t.rating ? `${stars(t.rating)} (${t.reviewCount})` : '<span class="text-muted-2">New</span>'}</span>
        </div>
      </div>
    </a></div>`;
}

function stayCard(s) {
  return `<div class="col-sm-6 col-lg-4">
    <a class="item-card" href="/stay.html?id=${s.id}">
      <div class="media"><img src="${safeImg(s.imageUrl)}" alt="" loading="lazy">
        <span class="badge-price price-pill">${s.pricePerNight > 0 ? `${money(s.pricePerNight)} / night` : 'Free stay'}</span></div>
      <div class="body">
        <div class="d-flex gap-2 flex-wrap"><span class="tag lapis">${esc(s.city)}, ${esc(s.country)}</span><span class="tag">${ROOM_LABEL[s.roomType] || esc(s.roomType)}</span></div>
        <h3>${esc(s.title)}</h3>
        <div class="small text-muted-2 mt-auto pt-2">Hosted by ${esc(s.host.name)} · up to ${s.maxGuests} guests</div>
      </div>
    </a></div>`;
}

// Redirects to the login page (and back afterwards) when nobody is logged in
async function requireLogin(roles) {
  const user = await currentUser;
  if (!user) {
    window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return null;
  }
  if (roles && !roles.includes(user.role)) {
    document.getElementById('main').innerHTML = `<div class="empty"><h1 class="h3">This page is not for your account type</h1>
      <p>You are signed in as <strong>${esc(user.role)}</strong>.</p><a class="btn btn-primary" href="/">Back home</a></div>`;
    return null;
  }
  return user;
}

// Eye button at the end of every password field: shows / hides the password
const EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17.94 17.94A10.1 10.1 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 7 11 7a18.6 18.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>';

function addPasswordToggles() {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    const wrap = document.createElement('div');
    wrap.className = 'pw-field';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    // keep the error message right after the input, so Bootstrap's validation styles still work
    const feedback = wrap.nextElementSibling;
    if (feedback && feedback.classList.contains('invalid-feedback')) wrap.appendChild(feedback);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-toggle';
    btn.setAttribute('aria-label', 'Show password');
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = EYE;
    input.insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = show ? EYE_OFF : EYE;
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.setAttribute('aria-pressed', String(show));
      input.focus();
    });
  });
}

addPasswordToggles();
currentUser.then(renderHeader);
renderFooter();
