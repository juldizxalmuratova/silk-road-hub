// Craft market: product grid, quick view, and a cart that becomes an order.
// The cart is kept in localStorage (per browser) only as a convenience; prices and stock
// are always checked again by the server when the order is placed.

const CAT_ICON = { Ceramics: '🏺', Textiles: '🧵', Jewelry: '💍', Food: '🍯', Other: '🎁' };
const CART_KEY = 'srh-cart';
const grid = document.getElementById('results');
const form = document.getElementById('filters');
let products = [];
let quickModal;
let cartPanel;

function readCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (err) { return []; }
}
function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (err) { /* storage blocked: cart lives until reload */ }
  renderCart(cart);
}
let memoryCart = readCart();
const getCart = () => memoryCart;
const setCart = (cart) => { memoryCart = cart; saveCart(cart); };

function productCard(p) {
  return `<div class="col-6 col-lg-3">
    <button type="button" class="item-card w-100 text-start border-0 p-0" data-quick="${p.id}">
      <div class="media"><img src="${safeImg(p.imageUrl)}" alt="" loading="lazy">
        <span class="badge-price price-pill">${money(p.priceUsd)}</span></div>
      <div class="body">
        <span class="tag gold">${CAT_ICON[p.category] || ''} ${esc(p.category)}</span>
        <h3 class="h6">${esc(p.title)}</h3>
        <div class="small text-muted-2 mt-auto">${esc(p.seller.shopName)}${p.seller.city ? `, ${esc(p.seller.city)}` : ''}</div>
        <div class="small ${p.stock ? (p.stock <= 5 ? 'text-danger' : 'text-muted-2') : 'text-danger fw-semibold'}">${p.stock ? `${p.stock} in stock` : 'Sold out'}</div>
      </div>
    </button></div>`;
}

function renderChips() {
  const current = params().get('category') || '';
  const chips = [['', 'All'], ...Object.keys(CAT_ICON).map((c) => [c, `${CAT_ICON[c]} ${c}`])];
  document.getElementById('cat-chips').innerHTML = chips.map(([value, label]) => {
    const p = params();
    if (value) p.set('category', value); else p.delete('category');
    return `<a class="map-chip text-decoration-none" href="?${p.toString()}" aria-pressed="${value === current}">${label}</a>`;
  }).join('');
}

async function load() {
  const p = params();
  form.elements.q.value = p.get('q') || '';
  form.elements.sort.value = p.get('sort') || 'newest';
  renderChips();
  p.set('limit', '24');
  grid.innerHTML = '<div class="col-12"><div class="skeleton"></div></div>';
  try {
    const data = await api(`/products?${p.toString()}`);
    products = data.products;
    document.getElementById('count').textContent = `${data.total} handmade item${data.total === 1 ? '' : 's'}`;
    grid.innerHTML = products.length ? products.map(productCard).join('')
      : '<div class="col-12 empty"><h2 class="h4">Nothing here yet</h2><a href="/market.html">See all crafts</a></div>';
  } catch (err) {
    grid.innerHTML = `<div class="col-12 empty">${esc(err.message)}</div>`;
  }
}

function openQuick(p) {
  const body = document.getElementById('quick-body');
  body.innerHTML = `<div class="row g-4">
    <div class="col-md-6"><img class="detail-img" src="${safeImg(p.imageUrl)}" alt="${esc(p.title)}"></div>
    <div class="col-md-6">
      <span class="tag gold">${esc(p.category)}</span>
      <h2 class="h3 mt-2" id="quick-title">${esc(p.title)}</h2>
      <p class="text-muted-2">by ${esc(p.seller.shopName)}${p.seller.city ? `, ${esc(p.seller.city)}` : ''}</p>
      <p id="quick-desc"></p>
      <div class="h4">${money(p.priceUsd)}</div>
      <p class="small ${p.stock ? 'text-muted-2' : 'text-danger'}">${p.stock ? `${p.stock} in stock` : 'Sold out'}</p>
      ${p.stock ? `<div class="d-flex gap-2"><label class="visually-hidden" for="quick-qty">Quantity</label>
        <input class="form-control w-auto" type="number" id="quick-qty" min="1" max="${Math.min(p.stock, 20)}" value="1">
        <button class="btn btn-gold" type="button" id="quick-add">Add to cart</button></div>` : ''}
    </div></div>`;
  document.getElementById('quick-desc').textContent = p.description || '';
  const add = document.getElementById('quick-add');
  if (add) {
    add.addEventListener('click', () => {
      const qty = Math.min(Math.max(Number(document.getElementById('quick-qty').value) || 1, 1), Math.min(p.stock, 20));
      const cart = getCart();
      const line = cart.find((l) => l.productId === p.id);
      if (line) line.quantity = Math.min(line.quantity + qty, Math.min(p.stock, 20));
      else cart.push({ productId: p.id, title: p.title, priceUsd: p.priceUsd, imageUrl: p.imageUrl, quantity: qty, stock: p.stock });
      setCart(cart);
      quickModal.hide();
      toast(`Added to cart: ${p.title}`);
    });
  }
  quickModal.show();
}

function renderCart(cart) {
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  document.getElementById('cart-count').textContent = count;
  const list = document.getElementById('cart-lines');
  const total = cart.reduce((s, l) => s + l.priceUsd * l.quantity, 0);
  document.getElementById('cart-total').textContent = money(total);
  document.getElementById('order-btn').disabled = !cart.length;
  list.innerHTML = cart.length ? cart.map((l) => `
    <div class="d-flex gap-2 align-items-center mb-3">
      <img src="${safeImg(l.imageUrl)}" alt="" class="cart-thumb">
      <div class="flex-grow-1"><div class="fw-semibold small">${esc(l.title)}</div><div class="small text-muted-2">${money(l.priceUsd)}</div></div>
      <label class="visually-hidden" for="qty-${l.productId}">Quantity</label>
      <input class="form-control form-control-sm w-auto" type="number" min="1" max="${Math.min(l.stock || 20, 20)}" value="${l.quantity}" id="qty-${l.productId}" data-qty="${l.productId}">
      <button class="btn btn-sm btn-link text-danger" type="button" data-remove="${l.productId}" aria-label="Remove ${esc(l.title)}">✕</button>
    </div>`).join('') : '<p class="text-muted-2">Your cart is empty.</p>';
}

document.getElementById('cart-lines').addEventListener('input', (e) => {
  if (!e.target.dataset.qty) return;
  const cart = getCart();
  const line = cart.find((l) => l.productId === Number(e.target.dataset.qty));
  line.quantity = Math.min(Math.max(Number(e.target.value) || 1, 1), 20);
  memoryCart = cart;
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (err) { /* ignore */ }
  document.getElementById('cart-total').textContent = money(cart.reduce((s, l) => s + l.priceUsd * l.quantity, 0));
  document.getElementById('cart-count').textContent = cart.reduce((n, l) => n + l.quantity, 0);
});
document.getElementById('cart-lines').addEventListener('click', (e) => {
  const b = e.target.closest('[data-remove]');
  if (b) setCart(getCart().filter((l) => l.productId !== Number(b.dataset.remove)));
});

document.getElementById('order-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  clearFormErrors(f);
  const user = await currentUser;
  if (!user) { window.location.href = `/login.html?next=${encodeURIComponent('/market.html')}`; return; }
  if (user.role !== 'traveller') { showFormErrors(f, new Error('Only traveller accounts can place orders')); return; }
  f.querySelector('button[type=submit]').disabled = true;
  try {
    const { order } = await api('/orders', {
      method: 'POST',
      body: {
        items: getCart().map((l) => ({ productId: l.productId, quantity: l.quantity })),
        deliveryMethod: f.elements.deliveryMethod.value,
        deliveryNote: f.elements.deliveryNote.value.trim() || null,
      },
    });
    setCart([]);
    window.location.href = `/checkout.html?type=order&id=${order.id}`;
  } catch (err) {
    showFormErrors(f, err);
    f.querySelector('button[type=submit]').disabled = false;
  }
});

grid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-quick]');
  if (card) openQuick(products.find((p) => p.id === Number(card.dataset.quick)));
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const p = new URLSearchParams();
  if (params().get('category')) p.set('category', params().get('category'));
  ['q', 'sort'].forEach((f) => { const v = form.elements[f].value.trim(); if (v) p.set(f, v); });
  if (form.elements.inStock.checked) p.set('inStock', 'true');
  window.location.search = p.toString();
});
form.elements.inStock.checked = params().get('inStock') === 'true';

quickModal = new bootstrap.Modal(document.getElementById('quick-modal'));
cartPanel = new bootstrap.Offcanvas(document.getElementById('cart-panel'));
renderCart(getCart());
load();
