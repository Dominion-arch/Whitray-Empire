/* ============================================================
   WHITRAY EMPIRE — admin.js  (v3 · Supabase)
   ============================================================ */

let adminUser    = null;
let adminProfile = null;

/* ══════════════════════════════════════════════
   AUTH
══════════════════════════════════════════════ */
async function doAdminLogin() {
  const email    = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPass').value;
  const errEl    = document.getElementById('loginError');
  errEl.style.display = 'none';
  if (!email || !password) { errEl.textContent = 'Please enter email and password.'; errEl.style.display = 'block'; return; }

  const btn = document.getElementById('loginBtn');
  btn.textContent = 'Signing in…'; btn.disabled = true;

  const result = await DB.auth.login({ email, password });
  btn.textContent = 'Sign In to Dashboard'; btn.disabled = false;

  if (!result.ok) { errEl.textContent = result.error; errEl.style.display = 'block'; return; }

  const profile = await DB.profiles.getOwn(result.user.id);
  if (!profile || !profile.isAdmin) {
    await DB.auth.logout();
    errEl.textContent = 'Your account does not have admin access.'; errEl.style.display = 'block'; return;
  }
  adminUser    = result.user;
  adminProfile = profile;
  showApp();
}

async function doAdminLogout() {
  await DB.auth.logout();
  adminUser = null; adminProfile = null;
  document.getElementById('app').style.display       = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('loginPass').value          = '';
}

function showApp() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('app').style.display         = 'block';
  document.getElementById('adminName').textContent     = adminProfile.name || 'Admin';
  initApp();
}

/* ── Check session on load ── */
(async function checkSession() {
  const user = await DB.auth.getUser();
  if (!user) return;
  const profile = await DB.profiles.getOwn(user.id);
  if (profile?.isAdmin) {
    adminUser = user; adminProfile = profile; showApp();
  }
})();

document.getElementById('loginBtn').addEventListener('click', doAdminLogin);
document.getElementById('loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') doAdminLogin(); });
document.getElementById('logoutBtn').addEventListener('click', doAdminLogout);

/* ══════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════ */
let currentPage = 'dashboard';

function navigateTo(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.getElementById('topbarTitle').textContent =
    { dashboard:'Dashboard', products:'Products', orders:'Orders', customers:'Customers' }[page] || page;
  renderPage(page);
  document.getElementById('sidebar').classList.remove('open');
}

document.querySelectorAll('.nav-item[data-page]').forEach(item =>
  item.addEventListener('click', () => navigateTo(item.dataset.page)));
document.getElementById('menuToggle').addEventListener('click', () =>
  document.getElementById('sidebar').classList.toggle('open'));

/* ══════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════ */
async function renderDashboard() {
  document.getElementById('statsGrid').innerHTML = Array(4).fill(
    `<div class="stat-card"><div style="height:44px;background:var(--border);border-radius:10px;margin-bottom:1rem" class="skeleton"></div><div style="height:1.9rem;width:60%;background:var(--border);border-radius:3px;margin-bottom:.4rem" class="skeleton"></div><div style="height:.8rem;width:40%;background:var(--border);border-radius:3px" class="skeleton"></div></div>`
  ).join('');

  const [stats, productCount, customerCount, orders, products] = await Promise.all([
    DB.orders.getStats(),
    DB.products.count(),
    DB.profiles.count(),
    DB.orders.getAll(),
    DB.products.getAll(),
  ]);

  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card">
      <div class="stat-card-icon" style="background:#fef3c7;color:#d97706">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
      </div>
      <div class="stat-card-val">₦${stats.revenue.toLocaleString('en-NG')}</div>
      <div class="stat-card-label">Total Revenue</div>
      <div class="stat-card-change up">↑ All completed orders</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-icon" style="background:#dbeafe;color:#1e40af">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="6" height="4" x="9" y="3" rx="1"/></svg>
      </div>
      <div class="stat-card-val">${stats.total}</div>
      <div class="stat-card-label">Total Orders</div>
      <div class="stat-card-change ${stats.pending > 0 ? 'up' : 'neutral'}">${stats.pending} pending</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-icon" style="background:#dcfce7;color:#16a34a">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
      </div>
      <div class="stat-card-val">${customerCount}</div>
      <div class="stat-card-label">Customers</div>
      <div class="stat-card-change neutral">Registered accounts</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-icon" style="background:#fae8ff;color:#7c3aed">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
      </div>
      <div class="stat-card-val">${productCount}</div>
      <div class="stat-card-label">Products</div>
      <div class="stat-card-change neutral">${products.filter(p => p.stock === 0).length} out of stock</div>
    </div>`;

  // Category revenue bar chart
  const catColors = { 'mens-kaftan':'#9B1B4B', 'ladies-wear':'#C8446C', 'luxury-hair':'#E8A0B4', 'perfume':'#6B0F33' };
  const catRev    = {};
  orders.filter(o => o.status !== 'cancelled').forEach(o =>
    o.items.forEach(i => {
      const p = products.find(x => x.id === i.id);
      const c = p?.category || 'other';
      catRev[c] = (catRev[c] || 0) + i.price * i.qty;
    }));
  const maxRev = Math.max(...Object.values(catRev), 1);
  document.getElementById('categoryChart').innerHTML =
    Object.entries({ 'mens-kaftan':'Kaftan', 'ladies-wear':'Ladies', 'luxury-hair':'Hair', 'perfume':'Perfume' })
      .map(([cat, label]) => {
        const rev = catRev[cat] || 0;
        const pct = Math.round((rev / maxRev) * 100);
        return `<div class="bar-wrap">
          <div class="bar-val">${rev > 0 ? '₦' + Math.round(rev/1000) + 'k' : '—'}</div>
          <div class="bar-fill-wrap"><div class="bar-fill" style="height:${pct}%;background:${catColors[cat]}"></div></div>
          <div class="bar-label">${label}</div>
        </div>`;
      }).join('');

  // Donut
  const sc  = { pending:0, processing:0, shipped:0, delivered:0, cancelled:0 };
  const col = { pending:'#f59e0b', processing:'#3b82f6', shipped:'#6366f1', delivered:'#22c55e', cancelled:'#ef4444' };
  orders.forEach(o => { if (sc.hasOwnProperty(o.status)) sc[o.status]++; });
  const tot  = orders.length || 1;
  const circ = 2 * Math.PI * 35;
  let off = 0;
  const segs = Object.entries(sc).filter(([,v]) => v > 0).map(([s,v]) => {
    const pct = (v/tot)*100; const seg = { s, v, pct, off }; off += pct; return seg;
  });
  document.getElementById('donutChart').innerHTML =
    `<circle cx="50" cy="50" r="35" fill="none" stroke="${segs.length===0?'#e5e5e5':'transparent'}" stroke-width="18"/>` +
    segs.map(s => `<circle cx="50" cy="50" r="35" fill="none" stroke="${col[s.s]}" stroke-width="18" stroke-dasharray="${s.pct/100*circ} ${circ}" stroke-dashoffset="${-s.off/100*circ}" transform="rotate(-90 50 50)"/>`).join('') +
    `<text x="50" y="46" text-anchor="middle" fill="#1C1C1E" font-size="13" font-weight="700" font-family="Syne,sans-serif">${tot}</text>
     <text x="50" y="58" text-anchor="middle" fill="#6B6B6B" font-size="7" font-family="DM Sans,sans-serif" letter-spacing="1">ORDERS</text>`;
  document.getElementById('donutLegend').innerHTML =
    Object.entries(sc).filter(([,v]) => v > 0).map(([s, v]) =>
      `<div class="legend-item"><div class="legend-dot" style="background:${col[s]}"></div><span class="legend-name">${cap(s)}</span><span class="legend-pct">${v}</span></div>`
    ).join('');

  // Recent orders table
  document.getElementById('recentOrdersBody').innerHTML = orders.slice(0, 8).map(o => `
    <tr>
      <td><strong style="color:var(--crimson)">${o.id}</strong></td>
      <td><div class="td-name">${o.customerName}</div><div class="td-muted">${o.customerPhone}</div></td>
      <td>${o.items.length} item${o.items.length !== 1 ? 's' : ''}</td>
      <td><strong>₦${o.total.toLocaleString('en-NG')}</strong></td>
      <td>${statusBadge(o.status)}</td>
      <td class="td-muted">${fmtDate(o.date)}</td>
    </tr>`).join('');

  // Pending badge
  const b = document.getElementById('pendingBadge');
  if (sc.pending > 0) { b.textContent = sc.pending; b.style.display = 'inline'; }
  else b.style.display = 'none';
}

const cap     = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = d => { try { return new Date(d).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric' }); } catch(e) { return d; } };
const fmt     = n => '₦' + Number(n).toLocaleString('en-NG');
const catLabel = c => ({ 'mens-kaftan':"Men's Kaftan", 'ladies-wear':'Ladies Wear', 'luxury-hair':'Luxury Hair', 'perfume':'Perfume' }[c] || c);
const statusBadge = s => `<span class="badge badge-${s}">${cap(s)}</span>`;

/* ══════════════════════════════════════════════
   IMAGE UPLOADER (Supabase Storage)
══════════════════════════════════════════════ */
let uploadedImageUrl = '';

function switchImgTab(tab, btn) {
  document.querySelectorAll('.img-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('imgTabUpload').style.display = tab === 'upload' ? 'block' : 'none';
  document.getElementById('imgTabUrl').style.display    = tab === 'url'    ? 'block' : 'none';
}

async function handleImageFile(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 4 * 1024 * 1024) { showAdminToast('Image must be under 4MB', 'error'); return; }
  const label = document.getElementById('imgUploadName');
  const clear  = document.getElementById('imgClearBtn');
  label.textContent = 'Uploading…'; label.style.display = 'block';
  clear.style.display = 'none';
  try {
    uploadedImageUrl = await DB.storage.uploadProductImage(file);
    document.getElementById('pImage').value = uploadedImageUrl;
    showDropzonePreview(uploadedImageUrl);
    label.textContent = file.name;
    clear.style.display = 'inline-flex';
    showAdminToast('Image uploaded!', 'success');
  } catch(e) {
    label.textContent = ''; label.style.display = 'none';
    showAdminToast('Upload failed: ' + e.message, 'error');
  }
}

function showDropzonePreview(src) {
  const prev = document.getElementById('imgPreview');
  const dz   = document.getElementById('imgDropzone');
  prev.src = src; prev.style.display = 'block';
  dz.classList.add('has-image');
}

function clearImage() {
  uploadedImageUrl = '';
  document.getElementById('pImage').value               = '';
  document.getElementById('pImageFile').value           = '';
  document.getElementById('imgPreview').src             = '';
  document.getElementById('imgPreview').style.display   = 'none';
  document.getElementById('imgDropzone').classList.remove('has-image');
  document.getElementById('imgUploadName').style.display = 'none';
  document.getElementById('imgClearBtn').style.display   = 'none';
}

function previewFromUrl(url) {
  const prev = document.getElementById('imgUrlPreview');
  if (url.startsWith('http')) {
    prev.src = url; prev.style.display = 'block';
    document.getElementById('pImage').value = url;
  } else {
    prev.style.display = 'none';
    document.getElementById('pImage').value = '';
  }
}

function onDragOver(e)  { e.preventDefault(); document.getElementById('imgDropzone').classList.add('drag-over'); }
function onDragLeave()  { document.getElementById('imgDropzone').classList.remove('drag-over'); }
function onDrop(e) {
  e.preventDefault();
  document.getElementById('imgDropzone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    const dt = new DataTransfer(); dt.items.add(file);
    const fi = document.getElementById('pImageFile');
    fi.files = dt.files; handleImageFile(fi);
  }
}

function resetImageUploader(existingImage = '') {
  clearImage();
  document.getElementById('pImageUrl').value             = '';
  document.getElementById('imgUrlPreview').style.display = 'none';
  switchImgTab('upload', document.querySelector('.img-tab[data-tab="upload"]'));
  if (existingImage) {
    document.getElementById('pImage').value = existingImage;
    if (existingImage.startsWith('https://') || existingImage.startsWith('http://')) {
      // Could be Storage URL or external URL — show in URL tab
      switchImgTab('url', document.querySelector('.img-tab[data-tab="url"]'));
      document.getElementById('pImageUrl').value      = existingImage;
      const prev = document.getElementById('imgUrlPreview');
      prev.src = existingImage; prev.style.display = 'block';
    }
  }
}

/* ══════════════════════════════════════════════
   PRODUCTS
══════════════════════════════════════════════ */
let deleteProductId = null;

async function renderProducts() {
  const search = document.getElementById('productSearch').value.toLowerCase();
  const cat    = document.getElementById('productCatFilter').value;
  document.getElementById('productsTableBody').innerHTML =
    `<tr><td colspan="7" style="text-align:center;padding:1.5rem;color:var(--muted)">Loading…</td></tr>`;
  let products = await DB.products.getAll();
  if (search) products = products.filter(p => p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search));
  if (cat !== 'all') products = products.filter(p => p.category === cat);
  document.getElementById('productsTableBody').innerHTML = products.length === 0
    ? `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--muted)">No products found</td></tr>`
    : products.map(p => `
      <tr>
        <td><div class="td-img"><img src="${p.image}" alt="${p.name}" loading="lazy"/></div></td>
        <td><div class="td-name">${p.name}</div>${p.featured ? '<span class="badge" style="background:#fae8ff;color:#7c3aed;margin-top:.2rem">Featured</span>' : ''}</td>
        <td class="td-muted">${catLabel(p.category)}</td>
        <td><strong>${fmt(p.price)}</strong></td>
        <td>${p.stock}</td>
        <td>${p.stock === 0 ? '<span class="badge badge-out">Out of Stock</span>' : p.stock <= 5 ? '<span class="badge badge-low">Low Stock</span>' : '<span class="badge badge-active">In Stock</span>'}</td>
        <td><div class="td-actions">
          <button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDelete('${p.id}')">Delete</button>
        </div></td>
      </tr>`).join('');
}

document.getElementById('addProductBtn').addEventListener('click', () => {
  document.getElementById('productModalTitle').textContent = 'Add Product';
  document.getElementById('editProductId').value = '';
  ['pName','pPrice','pStock','pSizes','pDesc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('pCategory').value   = 'mens-kaftan';
  document.getElementById('pFeatured').checked = false;
  resetImageUploader('');
  openModal('productModal');
});

async function editProduct(id) {
  const p = await DB.products.getById(id);
  if (!p) return;
  document.getElementById('productModalTitle').textContent = 'Edit Product';
  document.getElementById('editProductId').value = p.id;
  document.getElementById('pName').value         = p.name;
  document.getElementById('pCategory').value     = p.category;
  document.getElementById('pPrice').value        = p.price;
  document.getElementById('pStock').value        = p.stock;
  document.getElementById('pSizes').value        = (p.sizes || []).join(', ');
  document.getElementById('pDesc').value         = p.description;
  document.getElementById('pFeatured').checked   = p.featured;
  resetImageUploader(p.image || '');
  openModal('productModal');
}

document.getElementById('saveProductBtn').addEventListener('click', async () => {
  const name  = document.getElementById('pName').value.trim();
  const price = parseFloat(document.getElementById('pPrice').value);
  const stock = parseInt(document.getElementById('pStock').value);
  const image = document.getElementById('pImage').value.trim();
  if (!name || isNaN(price) || isNaN(stock) || !image) {
    showAdminToast('Please fill in all required fields and add an image', 'error'); return;
  }
  const sizesRaw = document.getElementById('pSizes').value.trim();
  const product  = {
    name, price, stock, image,
    category:    document.getElementById('pCategory').value,
    description: document.getElementById('pDesc').value.trim(),
    sizes:       sizesRaw ? sizesRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
    featured:    document.getElementById('pFeatured').checked,
  };
  const saveBtn = document.getElementById('saveProductBtn');
  saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
  try {
    const existingId = document.getElementById('editProductId').value;
    if (existingId) await DB.products.update(existingId, product);
    else            await DB.products.create(product);
    closeModal('productModal');
    renderProducts();
    showAdminToast(existingId ? 'Product updated!' : 'Product added!', 'success');
  } catch(e) {
    showAdminToast('Error: ' + e.message, 'error');
  } finally {
    saveBtn.disabled = false; saveBtn.textContent = 'Save Product';
  }
});

function confirmDelete(id) { deleteProductId = id; openModal('confirmModal'); }

document.getElementById('confirmDeleteBtn').addEventListener('click', async () => {
  if (!deleteProductId) return;
  try {
    await DB.products.delete(deleteProductId);
    deleteProductId = null;
    closeModal('confirmModal');
    renderProducts();
    showAdminToast('Product deleted', 'success');
  } catch(e) { showAdminToast('Delete failed: ' + e.message, 'error'); }
});

document.getElementById('productSearch').addEventListener('input', renderProducts);
document.getElementById('productCatFilter').addEventListener('change', renderProducts);

/* ══════════════════════════════════════════════
   ORDERS
══════════════════════════════════════════════ */
let currentOrderId = null;

async function renderOrders() {
  const search = document.getElementById('orderSearch').value.toLowerCase();
  const status = document.getElementById('orderStatusFilter').value;
  document.getElementById('ordersTableBody').innerHTML =
    `<tr><td colspan="9" style="text-align:center;padding:1.5rem;color:var(--muted)">Loading…</td></tr>`;
  let orders = await DB.orders.getAll();
  if (search) orders = orders.filter(o =>
    o.id.toLowerCase().includes(search) || o.customerName.toLowerCase().includes(search) || o.customerPhone.includes(search));
  if (status !== 'all') orders = orders.filter(o => o.status === status);
  document.getElementById('ordersTotalBadge').textContent = `${orders.length} order${orders.length !== 1 ? 's' : ''}`;
  document.getElementById('ordersTableBody').innerHTML = orders.length === 0
    ? `<tr><td colspan="9" style="text-align:center;padding:2rem;color:var(--muted)">No orders found</td></tr>`
    : orders.map(o => `
      <tr>
        <td><strong style="color:var(--crimson)">${o.id}</strong></td>
        <td><div class="td-name">${o.customerName}</div></td>
        <td class="td-muted">${o.customerPhone}</td>
        <td>${o.items.length} item${o.items.length !== 1 ? 's' : ''}</td>
        <td><strong>${fmt(o.total)}</strong></td>
        <td class="td-muted" style="text-transform:capitalize">${o.paymentMethod}</td>
        <td>${statusBadge(o.status)}</td>
        <td class="td-muted">${fmtDate(o.date)}</td>
        <td><button class="btn btn-ghost btn-sm" onclick="viewOrder('${o.id}')">View</button></td>
      </tr>`).join('');
}

async function viewOrder(id) {
  const orders = await DB.orders.getAll();
  const o = orders.find(x => x.id === id);
  if (!o) return;
  currentOrderId = id;
  document.getElementById('orderModalTitle').textContent = `Order ${o.id}`;
  document.getElementById('orderModalBody').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.2rem">
      <div><div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.2rem">Customer</div>
        <div style="font-weight:500">${o.customerName}</div>
        <div style="font-size:.83rem;color:var(--muted)">${o.customerPhone}</div>
        <div style="font-size:.83rem;color:var(--muted)">${o.customerEmail || '—'}</div></div>
      <div><div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.2rem">Delivery</div>
        <div style="font-size:.85rem">${o.address}</div></div>
      <div><div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.2rem">Payment</div>
        <div style="font-size:.85rem;text-transform:capitalize">${o.paymentMethod}</div></div>
      <div><div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.2rem">Date</div>
        <div style="font-size:.85rem">${fmtDate(o.date)}</div></div>
    </div>
    <div style="margin-bottom:1.2rem">
      <div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.6rem">Items</div>
      ${o.items.map(i => `
        <div style="display:flex;align-items:center;gap:.8rem;padding:.5rem 0;border-bottom:1px solid var(--border)">
          <div style="width:40px;height:48px;overflow:hidden;border-radius:2px;flex-shrink:0"><img src="${i.image}" style="width:40px;height:48px;object-fit:cover" alt="${i.name}" loading="lazy"/></div>
          <div style="flex:1"><div style="font-weight:500;font-size:.88rem">${i.name}${i.size ? ' — ' + i.size : ''}</div><div style="font-size:.8rem;color:var(--muted)">${fmt(i.price)} × ${i.qty}</div></div>
          <div style="font-weight:600">${fmt(i.price * i.qty)}</div>
        </div>`).join('')}
      <div style="display:flex;justify-content:space-between;font-weight:700;padding:.8rem 0;font-size:1rem"><span>Total</span><span style="color:var(--crimson)">${fmt(o.total)}</span></div>
    </div>
    ${o.notes ? `<div style="margin-bottom:1.2rem"><div style="font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:.3rem">Notes</div><div style="font-size:.85rem;background:var(--bg);padding:.6rem .9rem;border-radius:3px">${o.notes}</div></div>` : ''}
    <div class="form-group"><label>Update Status</label>
      <select id="orderStatusUpdate">
        ${['pending','processing','shipped','delivered','cancelled'].map(s =>
          `<option value="${s}" ${o.status === s ? 'selected' : ''}>${cap(s)}</option>`
        ).join('')}
      </select>
    </div>`;
  openModal('orderModal');
}

document.getElementById('saveOrderBtn').addEventListener('click', async () => {
  if (!currentOrderId) return;
  const newStatus = document.getElementById('orderStatusUpdate').value;
  try {
    await DB.orders.updateStatus(currentOrderId, newStatus);
    closeModal('orderModal');
    renderOrders();
    renderDashboard();
    showAdminToast('Order status updated!', 'success');
  } catch(e) { showAdminToast('Update failed: ' + e.message, 'error'); }
});

document.getElementById('orderSearch').addEventListener('input', renderOrders);
document.getElementById('orderStatusFilter').addEventListener('change', renderOrders);

/* ══════════════════════════════════════════════
   CUSTOMERS
══════════════════════════════════════════════ */
async function renderCustomers() {
  const search = document.getElementById('customerSearch').value.toLowerCase();
  document.getElementById('customersTableBody').innerHTML =
    `<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--muted)">Loading…</td></tr>`;
  let customers = await DB.profiles.getAll();
  if (search) customers = customers.filter(c =>
    c.name.toLowerCase().includes(search) || c.email.toLowerCase().includes(search) || c.phone.includes(search));
  document.getElementById('customersTotalBadge').textContent = `${customers.length} customer${customers.length !== 1 ? 's' : ''}`;
  document.getElementById('customersTableBody').innerHTML = customers.length === 0
    ? `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--muted)">No customers found</td></tr>`
    : customers.map(c => `
      <tr>
        <td><div class="td-name">${c.name || '—'}</div></td>
        <td class="td-muted">${c.email || '—'}</td>
        <td class="td-muted">${c.phone || '—'}</td>
        <td class="td-muted">${c.address || '—'}</td>
        <td class="td-muted">${fmtDate(c.createdAt)}</td>
      </tr>`).join('');
}

document.getElementById('customerSearch').addEventListener('input', renderCustomers);

/* ══════════════════════════════════════════════
   MODAL UTILS
══════════════════════════════════════════════ */
function openModal(id)  { document.getElementById(id).classList.add('active');    document.body.style.overflow = 'hidden'; }
function closeModal(id) { document.getElementById(id).classList.remove('active'); document.body.style.overflow = ''; }

document.querySelectorAll('.modal-overlay').forEach(m =>
  m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); }));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(m => closeModal(m.id));
});

/* ══════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════ */
let adminToastTimer;
function showAdminToast(msg, type = '') {
  const t = document.getElementById('adminToast');
  t.textContent = msg; t.className = 'toast show ' + (type || '');
  clearTimeout(adminToastTimer);
  adminToastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ══════════════════════════════════════════════
   PAGE ROUTER
══════════════════════════════════════════════ */
function renderPage(page) {
  if      (page === 'dashboard') renderDashboard();
  else if (page === 'products')  renderProducts();
  else if (page === 'orders')    renderOrders();
  else if (page === 'customers') renderCustomers();
}

function initApp() { renderDashboard(); }
