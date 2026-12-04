// Seller shop panel: products CRUD and the orders that contain this shop's products.

let products = [];
let productModal;

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function productRow(p) {
  return `<div class="row-card">
    <img src="${safeImg(p.imageUrl)}" alt="">
    <div class="grow">
      <h3>${esc(p.title)}</h3>
      <div class="small text-muted-2">${esc(p.category)} · ${money(p.priceUsd)} ·
        <span class="${p.stock ? '' : 'text-danger fw-semibold'}">${p.stock ? `${p.stock} in stock` : 'Sold out'}</span></div>
    </div>
    <div class="text-end">
      <div class="mb-2"><span class="status ${p.isPublished ? 'status-approved' : 'status-pending'}">${p.isPublished ? 'Published' : 'Draft'}</span></div>
      <div class="actions">
        <button class="btn btn-sm btn-outline-primary" data-edit="${p.id}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete="${p.id}">Delete</button>
      </div>
    </div>
  </div>`;
}

function orderRow(o) {
  const mine = o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const next = { paid: ['ready', 'Mark ready'], ready: ['completed', 'Mark completed'] }[o.status];
  return `<div class="row-card">
    <img src="${safeImg(o.items[0] && o.items[0].imageUrl)}" alt="">
    <div class="grow">
      <h3>Order #${o.id} · ${esc(o.buyer.name)}</h3>
      <div class="small text-muted-2">${o.items.map((i) => `${i.quantity} × ${esc(i.title)}`).join(', ')} · your share ${money(mine)} ·
        ${o.deliveryMethod === 'hotel' ? 'Deliver to hotel' : 'Pick up at shop'} · ${fmtDate(o.createdAt)}</div>
      <div class="small fst-italic" data-note="${o.id}"></div>
    </div>
    <div class="text-end">
      <div class="mb-2">${statusBadge(o.status)}</div>
      <div class="actions">${next ? `<button class="btn btn-sm btn-primary" data-status="${next[0]}" data-order="${o.id}">${next[1]}</button>` : ''}</div>
    </div>
  </div>`;
}

async function load() {
  const user = await requireLogin(['seller']);
  if (!user) return;
  const mine = await api('/products/mine');
  products = mine.products;
  const orders = await api('/orders/shop').then((d) => d.orders).catch(() => []);

  const approved = mine.shopStatus === 'approved';
  const notice = document.getElementById('shop-status');
  notice.className = `alert ${approved ? 'd-none' : 'alert-warning'}`;
  notice.textContent = mine.shopStatus === 'rejected'
    ? 'Your shop was not approved. Contact the Silk Road Hub team.'
    : 'Your shop is waiting for admin approval. You can list products once it is approved.';
  document.getElementById('new-product').disabled = !approved;

  const sold = orders.filter((o) => ['paid', 'ready', 'completed'].includes(o.status));
  document.getElementById('stat-products').textContent = products.length;
  document.getElementById('stat-stock').textContent = products.reduce((s, p) => s + p.stock, 0);
  document.getElementById('stat-orders').textContent = orders.filter((o) => ['paid', 'ready'].includes(o.status)).length;
  document.getElementById('stat-sales').textContent = money(sold.reduce((s, o) => s + o.items.reduce((t, i) => t + i.unitPrice * i.quantity, 0), 0));
  document.getElementById('count-products').textContent = products.length;
  document.getElementById('count-orders').textContent = orders.length;

  document.getElementById('pane-products-list').innerHTML = products.length ? products.map(productRow).join('')
    : '<div class="empty">No products yet. Click "New product" to list your first craft.</div>';
  document.getElementById('pane-orders').innerHTML = orders.length ? orders.map(orderRow).join('')
    : '<div class="empty">No orders yet.</div>';
  orders.forEach((o) => {
    const el = document.querySelector(`[data-note="${o.id}"]`);
    if (el && o.deliveryNote) el.textContent = `Note: ${o.deliveryNote}`;
  });
}

function openForm(p) {
  const f = document.getElementById('product-form');
  f.reset();
  f.classList.remove('was-validated');
  clearFormErrors(f);
  document.getElementById('product-heading').textContent = p ? 'Edit product' : 'New product';
  f.elements.id.value = p ? p.id : '';
  f.elements.isPublished.checked = p ? p.isPublished : true;
  if (p) ['title', 'category', 'priceUsd', 'stock', 'description', 'imageUrl'].forEach((k) => { f.elements[k].value = p[k] ?? ''; });
  updatePreview();
  productModal.show();
}

function updatePreview() {
  const url = document.getElementById('imageUrl').value.trim();
  document.getElementById('image-preview').src = /^(\/|https:\/\/)/.test(url) ? url : '/img/soon.svg';
}

document.getElementById('imageUrl').addEventListener('input', updatePreview);
document.getElementById('new-product').addEventListener('click', () => openForm(null));

document.getElementById('product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  clearFormErrors(f);
  if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
  const body = {
    title: f.elements.title.value, category: f.elements.category.value, priceUsd: Number(f.elements.priceUsd.value),
    stock: Number(f.elements.stock.value), description: f.elements.description.value.trim() || null,
    imageUrl: f.elements.imageUrl.value.trim() || null, isPublished: f.elements.isPublished.checked,
  };
  const id = f.elements.id.value;
  try {
    await api(id ? `/products/${id}` : '/products', { method: id ? 'PUT' : 'POST', body });
    productModal.hide();
    toast(id ? 'Product updated' : 'Product listed');
    load();
  } catch (err) {
    showFormErrors(f, err);
  }
});

document.getElementById('main').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.edit) openForm(products.find((p) => p.id === Number(b.dataset.edit)));
  if (b.dataset.delete) {
    const p = products.find((x) => x.id === Number(b.dataset.delete));
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    try { await api(`/products/${p.id}`, { method: 'DELETE' }); toast('Product deleted'); load(); } catch (err) { toast(err.message, 'error'); }
  }
  if (b.dataset.order) {
    try {
      await api(`/orders/${b.dataset.order}/status`, { method: 'PATCH', body: { status: b.dataset.status } });
      toast(`Order marked as ${b.dataset.status}`);
      load();
    } catch (err) { toast(err.message, 'error'); }
  }
});

productModal = new bootstrap.Modal(document.getElementById('product-modal'));
load();
