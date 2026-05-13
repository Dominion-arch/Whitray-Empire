/* ============================================================
   WHITRAY EMPIRE — store.js  (v3 · Supabase)
   ============================================================ */

/* ── WHATSAPP ── */
const WHATSAPP_NUMBER = 'YOUR_WHATSAPP_NUMBER'; // e.g. 2348012345678

/* ══════════════════════════════════════════════
   CURRENCY
══════════════════════════════════════════════ */
const CURRENCIES = {
  NGN: { symbol:'₦', label:'NGN', flag:'🇳🇬', name:'Naira',  rate:1       },
  USD: { symbol:'$', label:'USD', flag:'🇺🇸', name:'Dollar', rate:0.00062 },
  GBP: { symbol:'£', label:'GBP', flag:'🇬🇧', name:'Pound',  rate:0.00049 },
  EUR: { symbol:'€', label:'EUR', flag:'🇪🇺', name:'Euro',   rate:0.00057 },
  GHS: { symbol:'₵', label:'GHS', flag:'🇬🇭', name:'Cedi',   rate:0.0095  },
};
let currentCurrency = localStorage.getItem('we_currency') || 'NGN';

function fmt(naira) {
  const c   = CURRENCIES[currentCurrency];
  const val = naira * c.rate;
  const dec = currentCurrency === 'NGN' ? 0 : 2;
  return c.symbol + val.toLocaleString('en', { minimumFractionDigits:dec, maximumFractionDigits:dec });
}

function setCurrency(code) {
  currentCurrency = code;
  localStorage.setItem('we_currency', code);
  updateCurrencyBtn();
  renderProducts();
  renderCartItems();
  if (document.getElementById('checkoutModalOverlay').classList.contains('active')) buildCheckoutSummary();
}

function updateCurrencyBtn() {
  const c   = CURRENCIES[currentCurrency];
  const btn = document.getElementById('currencyBtn');
  if (!btn) return;
  btn.innerHTML = `${c.flag} <span class="cur-label">${c.label}</span>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>`;
  document.querySelectorAll('.currency-option').forEach(o =>
    o.classList.toggle('active', o.dataset.code === currentCurrency));
}

function toggleCurrencyDropdown() {
  const dd  = document.getElementById('currencyDropdown');
  const btn = document.getElementById('currencyBtn');
  const open = dd.classList.toggle('open');
  btn.classList.toggle('open', open);
  if (open) setTimeout(() => document.addEventListener('click', closeCurrencyOutside, { once:true }), 10);
}
function closeCurrencyOutside(e) {
  if (!document.querySelector('.currency-switcher').contains(e.target)) {
    document.getElementById('currencyDropdown').classList.remove('open');
    document.getElementById('currencyBtn').classList.remove('open');
  }
}

/* ══════════════════════════════════════════════
   AUTH STATE
══════════════════════════════════════════════ */
let currentUser    = null;  // Supabase User object
let currentProfile = null;  // DB profile row

async function refreshProfile() {
  if (!currentUser) { currentProfile = null; return; }
  currentProfile = await DB.profiles.getOwn(currentUser.id);
}

async function onUserChanged(user) {
  currentUser = user;
  await refreshProfile();
  updateAccountUI();
}

/* ── Account Panel ── */
function updateAccountUI() {
  const btn   = document.getElementById('accountBtn');
  const panel = document.getElementById('accountPanel');
  if (!btn) return;
  if (currentUser && currentProfile) {
    const first = currentProfile.name.split(' ')[0] || 'Account';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg><span class="acc-label">${first}</span>`;
    btn.classList.add('logged-in');
    panel.innerHTML = `
      <div class="account-panel-header">
        <div class="account-panel-name">${currentProfile.name}</div>
        <div class="account-panel-email">${currentProfile.email}</div>
      </div>
      <button class="account-panel-item" onclick="openHistoryModal();closeAccountPanel()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="6" height="4" x="9" y="3" rx="1"/><path d="m9 12 2 2 4-4"/></svg>
        My Orders
      </button>
      <button class="account-panel-item danger" onclick="doLogout()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Sign Out
      </button>`;
  } else {
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg><span class="acc-label">Sign In</span>`;
    btn.classList.remove('logged-in');
    panel.innerHTML = '';
  }
}

function toggleAccountPanel() {
  if (!currentUser) { openAuthModal('login'); return; }
  const panel = document.getElementById('accountPanel');
  const open  = panel.classList.toggle('open');
  if (open) setTimeout(() => document.addEventListener('click', closeAccOutside, { once:true }), 10);
}
function closeAccountPanel() { document.getElementById('accountPanel').classList.remove('open'); }
function closeAccOutside(e) {
  if (!document.querySelector('.account-btn-wrap').contains(e.target)) closeAccountPanel();
}

/* ══════════════════════════════════════════════
   AUTH MODAL
══════════════════════════════════════════════ */
function openAuthModal(tab = 'login') {
  switchAuthTab(tab);
  clearAuthForms();
  document.getElementById('authModalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeAuthModal() {
  document.getElementById('authModalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}
function clearAuthForms() {
  ['loginEmail','loginPassword','regName','regEmail','regPhone','regPassword','regConfirm']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.querySelectorAll('.auth-error').forEach(e => e.style.display = 'none');
}
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('loginForm').style.display   = tab === 'login'    ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
}

async function doLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginError');
  errEl.style.display = 'none';
  if (!email || !password) { errEl.textContent = 'Please fill in all fields.'; errEl.style.display = 'block'; return; }
  setAuthLoading(true);
  const result = await DB.auth.login({ email, password });
  setAuthLoading(false);
  if (!result.ok) { errEl.textContent = result.error; errEl.style.display = 'block'; return; }
  closeAuthModal();
  showToast(`Welcome back! 👋`);
}

async function doRegister() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const phone    = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirm  = document.getElementById('regConfirm').value;
  const errEl    = document.getElementById('registerError');
  errEl.style.display = 'none';
  if (!name || !email || !phone || !password) { errEl.textContent = 'Please fill in all fields.'; errEl.style.display = 'block'; return; }
  if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; errEl.style.display = 'block'; return; }
  if (password !== confirm) { errEl.textContent = 'Passwords do not match.'; errEl.style.display = 'block'; return; }
  setAuthLoading(true);
  const result = await DB.auth.register({ name, email, phone, password });
  setAuthLoading(false);
  if (!result.ok) { errEl.textContent = result.error; errEl.style.display = 'block'; return; }
  closeAuthModal();
  showToast(`Welcome to Whitray Empire! 🎉 Check your email to confirm.`);
}

async function doLogout() {
  closeAccountPanel();
  await DB.auth.logout();
  showToast('You have been signed out.');
}

function setAuthLoading(on) {
  const btns = document.querySelectorAll('#doLoginBtn, #doRegisterBtn');
  btns.forEach(b => { b.disabled = on; b.style.opacity = on ? '.6' : '1'; });
}

/* ══════════════════════════════════════════════
   PURCHASE HISTORY MODAL
══════════════════════════════════════════════ */
async function openHistoryModal() {
  if (!currentUser) { openAuthModal('login'); return; }
  const body  = document.getElementById('historyBody');
  const title = document.getElementById('historyCustomerName');
  if (title && currentProfile) title.textContent = `${currentProfile.name.split(' ')[0]}'s Orders`;
  body.innerHTML = '<div style="text-align:center;padding:3rem;color:var(--muted)">Loading orders…</div>';
  document.getElementById('historyModalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';

  const orders = await DB.orders.getMine(currentUser.id);
  if (orders.length === 0) {
    body.innerHTML = `<div class="history-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
      <p style="font-family:var(--ff-display);font-size:1.3rem;margin-bottom:.4rem">No orders yet</p>
      <p style="font-size:.88rem">Your purchase history will appear here after you place an order.</p>
      <a href="#shop" class="btn-primary" onclick="closeHistoryModal()" style="margin-top:1.2rem;font-size:.8rem;padding:.7rem 1.5rem">Browse Products</a>
    </div>`;
    return;
  }
  body.innerHTML = orders.map(o => `
    <div class="order-hist-card">
      <div class="order-hist-head">
        <span class="order-hist-id">${o.id}</span>
        <span class="order-hist-date">${fmtDate(o.date)}</span>
        <span class="order-hist-badge status-${o.status}">${cap(o.status)}</span>
      </div>
      <div class="order-hist-items">
        ${o.items.map(i => `
          <div class="order-hist-row">
            <div class="order-hist-img"><img src="${i.image}" alt="${i.name}" loading="lazy"/></div>
            <div class="order-hist-info">
              <div class="order-hist-name">${i.name}${i.size ? ' — ' + i.size : ''}</div>
              <div class="order-hist-sub">Qty: ${i.qty}</div>
            </div>
            <div class="order-hist-price">${fmt(i.price * i.qty)}</div>
          </div>`).join('')}
      </div>
      <div class="order-hist-foot">
        <span class="order-hist-total">Total: <strong>${fmt(o.total)}</strong></span>
        <span class="order-hist-payment">${o.paymentMethod}</span>
      </div>
    </div>`).join('');
}

function closeHistoryModal() {
  document.getElementById('historyModalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

const cap     = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = d => { try { return new Date(d).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric' }); } catch(e) { return d; } };

/* ══════════════════════════════════════════════
   CART  (session data — stays in localStorage)
══════════════════════════════════════════════ */
let cart = [];
try { const s = localStorage.getItem('we_cart'); if (s) cart = JSON.parse(s); } catch(e) {}

function saveCart()        { localStorage.setItem('we_cart', JSON.stringify(cart)); }
function getCartTotal()    { return cart.reduce((s, i) => s + i.price * i.qty, 0); }
function getCartCount()    { return cart.reduce((s, i) => s + i.qty, 0); }

function addToCart(product, size = '') {
  const existing = cart.find(i => i.id === product.id && i.size === size);
  if (existing) existing.qty = Math.min(existing.qty + 1, product.stock);
  else cart.push({ id:product.id, name:product.name, price:product.price, image:product.image, category:product.category, size, qty:1, stock:product.stock });
  saveCart(); updateCartBadge(); showToast(`${product.name} added to bag`);
}

function removeFromCart(id, size) {
  cart = cart.filter(i => !(i.id === id && i.size === size));
  saveCart(); updateCartBadge(); renderCartItems();
}

function updateQty(id, size, delta) {
  const item = cart.find(i => i.id === id && i.size === size);
  if (!item) return;
  item.qty = Math.max(1, Math.min(item.qty + delta, item.stock));
  saveCart(); updateCartBadge(); renderCartItems();
}

function updateCartBadge() {
  const n = getCartCount();
  const b = document.getElementById('cartBadge');
  b.textContent = n;
  b.classList.toggle('show', n > 0);
}

function renderCartItems() {
  const el     = document.getElementById('cartItems');
  const footer = document.getElementById('cartFooter');
  if (cart.length === 0) {
    el.innerHTML = `<div class="cart-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
      <p>Your bag is empty</p>
      <a href="#shop" class="btn-primary" onclick="closeCart()" style="margin-top:.5rem;font-size:.8rem;padding:.7rem 1.5rem">Browse Products</a>
    </div>`;
    footer.style.display = 'none'; return;
  }
  footer.style.display = 'flex';
  el.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img"><img src="${item.image}" alt="${item.name}" loading="lazy"/></div>
      <div>
        <div class="cart-item-name">${item.name}${item.size ? ' — ' + item.size : ''}</div>
        <div class="cart-item-price">${fmt(item.price)}</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="updateQty('${item.id}','${item.size}',-1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty('${item.id}','${item.size}',1)">+</button>
        </div>
      </div>
      <button class="cart-remove" onclick="removeFromCart('${item.id}','${item.size}')">✕</button>
    </div>`).join('');
  document.getElementById('cartTotal').textContent = fmt(getCartTotal());
}

function openCart()  {
  renderCartItems();
  document.getElementById('cartOverlay').classList.add('active');
  document.getElementById('cartSidebar').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  document.getElementById('cartOverlay').classList.remove('active');
  document.getElementById('cartSidebar').classList.remove('open');
  document.body.style.overflow = '';
}

/* ══════════════════════════════════════════════
   PRODUCTS
══════════════════════════════════════════════ */
let allProducts     = [];
let currentCategory = 'all';
let currentSort     = 'default';
let currentProduct  = null;
let selectedSize    = '';

function showSkeletons() {
  document.getElementById('productGrid').innerHTML = Array(6).fill(`
    <div class="product-skeleton">
      <div class="product-skeleton-img skeleton"></div>
      <div class="product-skeleton-info">
        <div class="product-skeleton-line skeleton" style="width:45%"></div>
        <div class="product-skeleton-line skeleton" style="width:80%"></div>
        <div class="product-skeleton-line skeleton" style="width:35%"></div>
      </div>
    </div>`).join('');
}

function renderProducts() {
  let products = [...allProducts];
  if (currentCategory !== 'all') products = products.filter(p => p.category === currentCategory);
  if (currentSort === 'price-asc')  products.sort((a, b) => a.price - b.price);
  else if (currentSort === 'price-desc') products.sort((a, b) => b.price - a.price);
  else if (currentSort === 'name')  products.sort((a, b) => a.name.localeCompare(b.name));

  const catLabel = c => ({'mens-kaftan':"Men's Kaftan",'ladies-wear':'Ladies Wear','luxury-hair':'Luxury Hair','perfume':'Perfume'}[c] || c);
  const grid     = document.getElementById('productGrid');
  const count    = document.getElementById('productCount');
  count.textContent = `Showing ${products.length} product${products.length !== 1 ? 's' : ''}`;

  if (products.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:4rem;color:var(--muted)"><p style="font-family:var(--ff-display);font-size:1.5rem">No products found</p></div>`;
    return;
  }
  grid.innerHTML = products.map(p => `
    <div class="product-card" onclick="openProductModal('${p.id}')">
      <div class="product-card-img">
        <img src="${p.image}" alt="${p.name}" loading="lazy"/>
        ${p.stock <= 5 && p.stock > 0 ? '<div class="product-card-badge">Low Stock</div>' : ''}
        ${p.stock === 0 ? '<div class="product-card-badge" style="background:#666">Out of Stock</div>' : ''}
        ${p.featured && p.stock > 0 ? '<div class="product-card-badge" style="background:var(--charcoal)">Featured</div>' : ''}
        <button class="card-quick-add" onclick="event.stopPropagation();quickAdd('${p.id}')">
          ${p.stock === 0 ? 'Out of Stock' : 'Add to Bag'}
        </button>
      </div>
      <div class="product-card-info">
        <p class="card-category">${catLabel(p.category)}</p>
        <h3 class="card-name">${p.name}</h3>
        <p class="card-price">${fmt(p.price)}</p>
      </div>
    </div>`).join('');
}

async function loadProducts() {
  showSkeletons();
  try {
    allProducts = await DB.products.getAll();
    renderProducts();
  } catch(e) {
    document.getElementById('productGrid').innerHTML =
      `<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--muted)">
        <p style="font-size:1.1rem;margin-bottom:.5rem">Could not load products.</p>
        <p style="font-size:.85rem">Check your Supabase configuration in js/supabase-config.js</p>
      </div>`;
  }
}

function quickAdd(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p || p.stock === 0) return;
  if (p.sizes && p.sizes.length > 0) { openProductModal(id); return; }
  addToCart(p, '');
}

function filterByCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));
  renderProducts();
}

/* ── Product detail modal ── */
function openProductModal(id) {
  currentProduct = allProducts.find(p => p.id === id);
  if (!currentProduct) return;
  selectedSize = '';
  document.getElementById('modalImg').src            = currentProduct.image;
  document.getElementById('modalImg').alt            = currentProduct.name;
  document.getElementById('modalCat').textContent    = ({'mens-kaftan':"Men's Kaftan",'ladies-wear':'Ladies Wear','luxury-hair':'Luxury Hair','perfume':'Perfume'}[currentProduct.category] || currentProduct.category);
  document.getElementById('modalName').textContent   = currentProduct.name;
  document.getElementById('modalPrice').textContent  = fmt(currentProduct.price);
  document.getElementById('modalDesc').textContent   = currentProduct.description;
  const stockEl = document.getElementById('modalStock');
  if (currentProduct.stock > 5)      { stockEl.textContent = 'In Stock';                      stockEl.style.color = '#22c55e'; }
  else if (currentProduct.stock > 0) { stockEl.textContent = `Only ${currentProduct.stock} left!`; stockEl.style.color = '#f59e0b'; }
  else                                { stockEl.textContent = 'Out of Stock';                  stockEl.style.color = '#ef4444'; }
  const wrap = document.getElementById('modalSizesWrap');
  const sizesEl = document.getElementById('modalSizes');
  if (currentProduct.sizes && currentProduct.sizes.length > 0) {
    wrap.style.display = 'flex';
    sizesEl.innerHTML = currentProduct.sizes.map(s =>
      `<button class="size-opt" onclick="selectSize('${s}',this)">${s}</button>`).join('');
  } else { wrap.style.display = 'none'; }
  const addBtn = document.getElementById('modalAddToCart');
  addBtn.disabled    = currentProduct.stock === 0;
  addBtn.textContent = currentProduct.stock === 0 ? 'Out of Stock' : 'Add to Bag';
  document.getElementById('productModalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function selectSize(size, btn) {
  selectedSize = size;
  document.querySelectorAll('.size-opt').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
}
function closeProductModal() {
  document.getElementById('productModalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ══════════════════════════════════════════════
   CHECKOUT
══════════════════════════════════════════════ */
let selectedPayment = 'whatsapp';
let lastOrderId     = '';

function openCheckout() {
  if (cart.length === 0) { showToast('Your bag is empty!'); return; }
  closeCart();
  const notice = document.getElementById('prefilledNotice');
  if (currentUser && currentProfile) {
    const parts = currentProfile.name.split(' ');
    document.getElementById('ckFirstName').value = parts[0] || '';
    document.getElementById('ckLastName').value  = parts.slice(1).join(' ') || '';
    document.getElementById('ckEmail').value     = currentProfile.email || '';
    document.getElementById('ckPhone').value     = currentProfile.phone || '';
    document.getElementById('ckAddress').value   = currentProfile.address || '';
    if (notice) notice.style.display = 'block';
  } else {
    ['ckFirstName','ckLastName','ckEmail','ckPhone','ckAddress']
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    if (notice) notice.style.display = 'none';
  }
  buildCheckoutSummary();
  document.getElementById('checkoutModalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function buildCheckoutSummary() {
  const el = document.getElementById('checkoutSummary');
  if (!el) return;
  el.innerHTML = cart.map(i =>
    `<div class="checkout-summary-item"><span>${i.name}${i.size ? ' (' + i.size + ')' : ''} × ${i.qty}</span><span>${fmt(i.price * i.qty)}</span></div>`
  ).join('') + `<div class="checkout-total"><span>Total</span><span>${fmt(getCartTotal())}</span></div>`;
}

function closeCheckout() {
  document.getElementById('checkoutModalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

async function placeOrder() {
  const firstName = document.getElementById('ckFirstName').value.trim();
  const lastName  = document.getElementById('ckLastName').value.trim();
  const email     = document.getElementById('ckEmail').value.trim();
  const phone     = document.getElementById('ckPhone').value.trim();
  const address   = document.getElementById('ckAddress').value.trim();
  if (!firstName || !lastName || !phone || !address) { showToast('Please fill in all required fields'); return; }

  const btn = document.getElementById('placeOrderBtn');
  btn.disabled   = true;
  btn.textContent = 'Placing order…';

  try {
    const orderId = await DB.orders.nextId();
    lastOrderId   = orderId;
    await DB.orders.create({
      order: {
        id:            orderId,
        customerId:    currentUser?.id || null,
        customerName:  `${firstName} ${lastName}`,
        customerEmail: email,
        customerPhone: phone,
        address,
        total:         getCartTotal(),
        paymentMethod: selectedPayment,
        currency:      currentCurrency,
      },
      items: cart,
    });

    // Update profile address if logged in
    if (currentUser && address && currentProfile) {
      DB.profiles.update(currentUser.id, { ...currentProfile, address });
    }

    closeCheckout();
    document.getElementById('successOrderId').textContent = orderId;
    document.getElementById('successModalOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
    cart = []; saveCart(); updateCartBadge();
  } catch(e) {
    showToast('Order failed — please try again.');
    console.error(e);
  } finally {
    btn.disabled   = false;
    btn.textContent = 'Place Order';
  }
}

function closeSuccess() {
  document.getElementById('successModalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ══════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════ */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ══════════════════════════════════════════════
   NAV + SCROLL REVEAL
══════════════════════════════════════════════ */
window.addEventListener('scroll', () =>
  document.getElementById('mainNav').classList.toggle('scrolled', window.scrollY > 40));

new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.12 }).observe = (() => {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
  return obs.observe.bind(obs);
})();

const ham = document.getElementById('hamburger');
const mob = document.getElementById('mobileMenu');
ham.addEventListener('click', () => { mob.classList.add('open'); document.body.style.overflow = 'hidden'; });
document.getElementById('closeMenu').addEventListener('click', () => { mob.classList.remove('open'); document.body.style.overflow = ''; });
document.querySelectorAll('.mob-link').forEach(l => l.addEventListener('click', () => { mob.classList.remove('open'); document.body.style.overflow = ''; }));

/* ── Global ESC ── */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeProductModal(); closeCheckout(); closeSuccess(); closeCart();
  closeHistoryModal(); closeAuthModal(); closeAccountPanel();
  document.getElementById('currencyDropdown').classList.remove('open');
  document.getElementById('currencyBtn').classList.remove('open');
});

/* ── Cart events ── */
document.getElementById('cartBtn').addEventListener('click', openCart);
document.getElementById('cartClose').addEventListener('click', closeCart);
document.getElementById('cartOverlay').addEventListener('click', closeCart);
document.getElementById('checkoutBtn').addEventListener('click', openCheckout);
document.getElementById('checkoutClose').addEventListener('click', closeCheckout);
document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);
document.getElementById('modalClose').addEventListener('click', closeProductModal);
document.getElementById('productModalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('productModalOverlay')) closeProductModal(); });
document.getElementById('checkoutModalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('checkoutModalOverlay')) closeCheckout(); });
document.getElementById('successModalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('successModalOverlay')) closeSuccess(); });
document.getElementById('modalAddToCart').addEventListener('click', () => {
  if (!currentProduct || currentProduct.stock === 0) return;
  if (currentProduct.sizes?.length > 0 && !selectedSize) { showToast('Please select a size'); return; }
  addToCart(currentProduct, selectedSize); closeProductModal(); openCart();
});
document.getElementById('whatsappFollowUp').addEventListener('click', () => {
  const msg = encodeURIComponent(`Hello Whitray Empire! I just placed order ${lastOrderId}. Please confirm my order.`);
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank');
  closeSuccess();
});

/* ── Filters ── */
document.getElementById('filterTabs').addEventListener('click', e => {
  const tab = e.target.closest('.filter-tab');
  if (!tab) return;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  currentCategory = tab.dataset.cat;
  renderProducts();
});
document.getElementById('sortSelect').addEventListener('change', e => { currentSort = e.target.value; renderProducts(); });

/* ── Payment ── */
document.getElementById('paymentOptions').addEventListener('click', e => {
  const opt = e.target.closest('.pay-opt');
  if (!opt) return;
  document.querySelectorAll('.pay-opt').forEach(o => o.classList.remove('selected'));
  opt.classList.add('selected');
  selectedPayment = opt.dataset.method;
});

/* ── Auth events ── */
document.getElementById('accountBtn').addEventListener('click', toggleAccountPanel);
document.getElementById('authClose').addEventListener('click', closeAuthModal);
document.getElementById('authModalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('authModalOverlay')) closeAuthModal(); });
document.querySelectorAll('.auth-tab').forEach(t => t.addEventListener('click', () => switchAuthTab(t.dataset.tab)));
document.getElementById('doLoginBtn').addEventListener('click', doLogin);
document.getElementById('doRegisterBtn').addEventListener('click', doRegister);
document.getElementById('loginPassword').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('regConfirm').addEventListener('keydown', e => { if (e.key === 'Enter') doRegister(); });

/* ── History events ── */
document.getElementById('historyClose').addEventListener('click', closeHistoryModal);
document.getElementById('historyModalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('historyModalOverlay')) closeHistoryModal(); });

/* ── Currency events ── */
document.getElementById('currencyBtn').addEventListener('click', e => { e.stopPropagation(); toggleCurrencyDropdown(); });
document.querySelectorAll('.currency-option').forEach(opt => {
  opt.addEventListener('click', () => {
    setCurrency(opt.dataset.code);
    document.getElementById('currencyDropdown').classList.remove('open');
    document.getElementById('currencyBtn').classList.remove('open');
  });
});

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
(async function init() {
  updateCartBadge();
  updateCurrencyBtn();

  // Listen for Supabase auth state changes
  DB.auth.onAuthChange(async user => {
    await onUserChanged(user);
  });

  // Load products from database
  await loadProducts();
})();
