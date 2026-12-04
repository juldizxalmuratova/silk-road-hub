// Admin panel: overview numbers, partner approvals, users, content moderation, reviews, payments.

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const ROLE_LABEL = { traveller: 'Traveller', agency: 'Agency', seller: 'Seller', admin: 'Admin' };
const CONTENT_LABEL = { tours: 'Tours', stays: 'Stays', events: 'Events', products: 'Products' };
const CONTENT_LINK = { tours: '/tour.html?id=', stays: '/stay.html?id=', events: '/event.html?id=', products: null };

const userFilter = { q: '', role: '', page: 1 };
const contentFilter = { type: 'tours', q: '' };
let reviewSort = 'newest';

// Builds a query string and skips empty values
const qs = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null)).toString();

function empty(text) { return `<div class="empty">${esc(text)}</div>`; }
function setCount(id, n) { document.getElementById(id).textContent = n; }

// ---------- overview ----------
async function loadStats() {
  const { stats } = await api('/admin/stats');
  const tiles = [
    ['Users', stats.users], ['Hosts', stats.hosts], ['Approved agencies', stats.agencies], ['Approved shops', stats.sellers],
    ['Live tours', stats.tours], ['Active stays', stats.stays], ['Upcoming events', stats.events], ['Crafts listed', stats.products],
  ];
  document.getElementById('stat-grid').innerHTML = tiles.map(([label, value]) =>
    `<div class="col-6 col-md-3"><div class="stat-tile"><b>${value}</b><span>${esc(label)}</span></div></div>`).join('');

  document.getElementById('stat-revenue').textContent = money(stats.revenue);
  document.getElementById('stat-payments').textContent =
    `${stats.payments} successful · ${stats.declined} declined · ${stats.reviews} review${stats.reviews === 1 ? '' : 's'}`;
  setCount('count-pending', stats.pending);
  document.getElementById('count-pending').classList.toggle('text-bg-warning', stats.pending > 0);

  const max = Math.max(1, ...stats.revenueBySource.map((r) => r.total));
  const bars = document.getElementById('revenue-bars');
  bars.innerHTML = stats.revenueBySource.length
    ? stats.revenueBySource.map((r) => `<div class="rev-row">
        <span class="rev-label">${esc(r.source)}</span>
        <span class="rev-track"><span class="rev-fill" data-w="${(r.total / max) * 100}"></span></span>
        <span class="rev-value">${money(r.total)} <small class="text-muted-2">(${r.count})</small></span></div>`).join('')
    : '<p class="text-muted-2 mb-0">No payments yet.</p>';
  // CSP blocks inline style attributes, so bar widths are set through the CSSOM
  bars.querySelectorAll('.rev-fill').forEach((el) => el.style.setProperty('--w', `${el.dataset.w}%`));
}

// ---------- approvals ----------
function partnerRow(p) {
  const kind = p.type === 'seller' ? 'Shop' : 'Agency';
  const detail = [p.owner.email, p.phone, p.city, p.telegram].filter(Boolean).map(esc).join(' · ');
  const buttons = [];
  if (p.status !== 'approved') buttons.push(`<button class="btn btn-sm btn-primary" data-partner="${p.type}" data-id="${p.id}" data-status="approved">Approve</button>`);
  if (p.status !== 'rejected') buttons.push(`<button class="btn btn-sm btn-outline-danger" data-partner="${p.type}" data-id="${p.id}" data-status="rejected">Reject</button>`);
  return `<div class="row-card">
    <span class="partner-icon" aria-hidden="true">${p.type === 'seller' ? '🏺' : '🧭'}</span>
    <div class="grow">
      <h3>${esc(p.name)} <span class="small text-muted-2 fw-normal">${kind}</span></h3>
      <div class="small text-muted-2">${detail}</div>
      <div class="small text-muted-2">Joined ${fmtDate(p.createdAt)} · ${p.items} listing${p.items === 1 ? '' : 's'}</div>
    </div>
    <div class="text-end"><div class="mb-2">${statusBadge(p.status)}</div><div class="actions">${buttons.join('')}</div></div>
  </div>`;
}

async function loadPartners() {
  const [agencies, sellers] = await Promise.all([api('/admin/partners?type=agency'), api('/admin/partners?type=seller')]);
  const all = [...agencies.partners, ...sellers.partners];
  const pending = all.filter((p) => p.status === 'pending');
  const others = all.filter((p) => p.status !== 'pending');
  document.getElementById('pane-approvals').innerHTML = `
    <h2 class="h5 mb-3">Waiting for review (${pending.length})</h2>
    ${pending.length ? pending.map(partnerRow).join('') : empty('Nothing to review. New agencies and shops appear here after they register.')}
    <h2 class="h5 mt-4 mb-3">All agencies and shops (${others.length})</h2>
    ${others.map(partnerRow).join('')}`;
}

// ---------- users ----------
function userRow(u) {
  const role = `${ROLE_LABEL[u.role]}${u.isHost ? ' · Host' : ''}`;
  return `<tr>
    <td><strong>${esc(u.name)}</strong><div class="small text-muted-2">${esc(u.email)}</div></td>
    <td>${esc(role)}</td>
    <td>${u.activity}</td>
    <td>${fmtDate(u.createdAt)}</td>
    <td class="text-end">${u.role === 'admin' ? ''
      : `<button class="btn btn-sm btn-outline-danger" data-delete-user="${u.id}" data-name="${esc(u.name)}">Delete</button>`}</td>
  </tr>`;
}

async function loadUsers() {
  const data = await api(`/admin/users?${qs({ ...userFilter, limit: 15 })}`);
  const pages = Math.max(1, Math.ceil(data.total / data.limit));
  document.getElementById('users-count').textContent = `${data.total} user${data.total === 1 ? '' : 's'}`;
  document.getElementById('users-body').innerHTML = data.users.length
    ? data.users.map(userRow).join('')
    : '<tr><td colspan="5" class="text-center text-muted-2 py-4">No users match.</td></tr>';
  document.getElementById('users-pages').innerHTML = pages < 2 ? '' : `
    <button class="btn btn-sm btn-outline-primary" data-page="${userFilter.page - 1}" ${userFilter.page <= 1 ? 'disabled' : ''}>← Previous</button>
    <span class="small text-muted-2">Page ${userFilter.page} of ${pages}</span>
    <button class="btn btn-sm btn-outline-primary" data-page="${userFilter.page + 1}" ${userFilter.page >= pages ? 'disabled' : ''}>Next →</button>`;
}

// ---------- content ----------
function contentRow(item) {
  const link = CONTENT_LINK[contentFilter.type];
  const title = link && item.visible ? `<a href="${link}${item.id}">${esc(item.title)}</a>` : esc(item.title);
  const price = contentFilter.type === 'stays' ? (item.price === 0 ? 'Free' : `${money(item.price)}/night`) : money(item.price);
  return `<div class="row-card">
    <img src="${safeImg(item.imageUrl)}" alt="">
    <div class="grow">
      <h3>${title}</h3>
      <div class="small text-muted-2">${esc(item.owner)} · ${esc(item.place)} · ${price}</div>
    </div>
    <div class="form-check form-switch m-0">
      <input class="form-check-input" type="checkbox" role="switch" id="vis-${item.id}" data-visible="${item.id}" ${item.visible ? 'checked' : ''}>
      <label class="form-check-label small" for="vis-${item.id}">${item.visible ? 'Visible' : 'Hidden'}</label>
    </div>
  </div>`;
}

async function loadContent() {
  const { items } = await api(`/admin/content/${contentFilter.type}?${qs({ q: contentFilter.q })}`);
  const hidden = items.filter((i) => !i.visible).length;
  document.getElementById('content-count').textContent =
    `${items.length} ${CONTENT_LABEL[contentFilter.type].toLowerCase()} · ${hidden} hidden`;
  document.getElementById('content-list').innerHTML = items.length ? items.map(contentRow).join('') : empty('Nothing found.');
}

// ---------- reviews ----------
async function loadReviews() {
  const { reviews } = await api(`/admin/reviews?sort=${reviewSort}`);
  setCount('count-reviews', reviews.length);
  document.getElementById('reviews-list').innerHTML = reviews.length ? reviews.map((r) => `<div class="row-card">
      <div class="grow">
        <h3>${stars(r.rating)} <a href="/tour.html?id=${r.tour.id}">${esc(r.tour.title)}</a></h3>
        <p class="mb-1">${r.comment ? esc(r.comment) : '<em class="text-muted-2">No comment</em>'}</p>
        <div class="small text-muted-2">${esc(r.author.name)} · ${esc(r.author.email)} · ${fmtDate(r.createdAt)}</div>
      </div>
      <button class="btn btn-sm btn-outline-danger" data-delete-review="${r.id}">Remove</button>
    </div>`).join('') : empty('No reviews yet.');
}

// ---------- payments ----------
async function loadPayments() {
  const { payments } = await api('/admin/payments');
  document.getElementById('payments-body').innerHTML = payments.length ? payments.map((p) => `<tr>
      <td><code>${esc(p.reference)}</code></td>
      <td>${esc(p.payer || '—')}</td>
      <td>${esc(p.source)}</td>
      <td>•••• ${esc(p.cardLast4)}</td>
      <td>${statusBadge(p.status)}</td>
      <td class="text-end">${money(p.amountUsd)}</td>
      <td>${fmtDate(p.createdAt)}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="text-center text-muted-2 py-4">No payments yet.</td></tr>';
}

// ---------- actions ----------
async function run(action, successMessage, reload) {
  try {
    await action();
    toast(successMessage);
    await Promise.all([loadStats(), ...reload.map((fn) => fn())]);
  } catch (err) {
    toast(err.message, 'danger');
  }
}

function wireEvents() {
  const main = document.getElementById('main');

  main.addEventListener('click', (e) => {
    const partner = e.target.closest('[data-partner]');
    if (partner) {
      const { partner: type, id, status } = partner.dataset;
      const path = type === 'seller' ? 'sellers' : 'agencies';
      run(() => api(`/admin/${path}/${id}`, { method: 'PATCH', body: { status } }),
        `${type === 'seller' ? 'Shop' : 'Agency'} ${status}`, [loadPartners]);
      return;
    }
    const del = e.target.closest('[data-delete-user]');
    if (del) {
      if (!window.confirm(`Delete ${del.dataset.name}? This cannot be undone.`)) return;
      run(() => api(`/admin/users/${del.dataset.deleteUser}`, { method: 'DELETE' }), 'User deleted', [loadUsers, loadContent]);
      return;
    }
    const page = e.target.closest('[data-page]');
    if (page) { userFilter.page = Number(page.dataset.page); loadUsers(); return; }
    const rev = e.target.closest('[data-delete-review]');
    if (rev) {
      if (!window.confirm('Remove this review?')) return;
      run(() => api(`/admin/reviews/${rev.dataset.deleteReview}`, { method: 'DELETE' }), 'Review removed', [loadReviews]);
      return;
    }
    const chip = e.target.closest('[data-content-type]');
    if (chip) {
      contentFilter.type = chip.dataset.contentType;
      document.querySelectorAll('[data-content-type]').forEach((c) => {
        c.classList.toggle('active', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      loadContent();
    }
  });

  main.addEventListener('change', (e) => {
    const sw = e.target.closest('[data-visible]');
    if (sw) {
      run(() => api(`/admin/content/${contentFilter.type}/${sw.dataset.visible}`, { method: 'PATCH', body: { visible: sw.checked } }),
        sw.checked ? 'Now visible to everyone' : 'Hidden from the public site', [loadContent]);
    }
    if (e.target.id === 'review-sort') { reviewSort = e.target.value; loadReviews(); }
    if (e.target.id === 'user-role') { userFilter.role = e.target.value; userFilter.page = 1; loadUsers(); }
  });

  document.getElementById('user-search').addEventListener('submit', (e) => {
    e.preventDefault();
    userFilter.q = e.target.q.value.trim();
    userFilter.page = 1;
    loadUsers();
  });
  document.getElementById('content-search').addEventListener('submit', (e) => {
    e.preventDefault();
    contentFilter.q = e.target.q.value.trim();
    loadContent();
  });
}

async function init() {
  const user = await requireLogin(['admin']);
  if (!user) return;
  document.getElementById('admin-name').textContent = user.fullName.split(' ')[0];
  wireEvents();
  try {
    await Promise.all([loadStats(), loadPartners(), loadUsers(), loadContent(), loadReviews(), loadPayments()]);
  } catch (err) {
    toast(err.message, 'danger');
  }
  const tab = new URLSearchParams(window.location.search).get('tab');
  const btn = tab && document.querySelector(`[data-bs-target="#pane-${CSS.escape(tab)}"]`);
  if (btn) bootstrap.Tab.getOrCreateInstance(btn).show();
}

init();
