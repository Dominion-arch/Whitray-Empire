/* ============================================================
   WHITRAY EMPIRE — db.js
   Single database abstraction layer — all Supabase calls live here.
   store.js and admin.js only call DB.* functions.
   ============================================================ */

/* ── Normalizers: snake_case DB → camelCase JS ── */
function toProduct(r) {
  return {
    id:          r.id,
    name:        r.name,
    category:    r.category,
    price:       Number(r.price),
    stock:       Number(r.stock),
    sizes:       r.sizes || [],
    image:       r.image || '',
    description: r.description || '',
    featured:    Boolean(r.featured),
    createdAt:   r.created_at,
  };
}

function toProfile(r) {
  return {
    id:        r.id,
    name:      r.name || '',
    email:     r.email || '',
    phone:     r.phone || '',
    address:   r.address || '',
    isAdmin:   Boolean(r.is_admin),
    createdAt: r.created_at,
  };
}

function toOrder(r) {
  return {
    id:            r.id,
    customerId:    r.customer_id,
    customerName:  r.customer_name,
    customerEmail: r.customer_email || '',
    customerPhone: r.customer_phone,
    address:       r.address,
    items:         (r.order_items || []).map(toOrderItem),
    total:         Number(r.total),
    status:        r.status,
    paymentMethod: r.payment_method,
    currency:      r.currency || 'NGN',
    notes:         r.notes || '',
    date:          r.created_at,
  };
}

function toOrderItem(r) {
  return {
    id:    r.product_id || '',
    name:  r.name,
    price: Number(r.price),
    qty:   Number(r.qty),
    size:  r.size || '',
    image: r.image || '',
  };
}

/* ============================================================
   DB NAMESPACE
   ============================================================ */
const DB = {};

/* ── AUTH ──────────────────────────────────────────────────── */
DB.auth = {

  /* Register a new customer */
  async register({ name, email, phone, password }) {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name, phone } },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, user: data.user };
  },

  /* Sign in */
  async login({ email, password }) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, user: data.user };
  },

  /* Sign out */
  async logout() {
    await sb.auth.signOut();
  },

  /* Get current session user (sync from cache) */
  async getUser() {
    const { data: { user } } = await sb.auth.getUser();
    return user || null;
  },

  /* Listen for auth state changes */
  onAuthChange(callback) {
    return sb.auth.onAuthStateChange((_event, session) => {
      callback(session?.user || null);
    });
  },
};

/* ── PROFILES ──────────────────────────────────────────────── */
DB.profiles = {

  async getOwn(userId) {
    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) return null;
    return toProfile(data);
  },

  async update(userId, updates) {
    const { error } = await sb
      .from('profiles')
      .update({
        name:       updates.name,
        phone:      updates.phone,
        address:    updates.address,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
    return !error;
  },

  /* Admin: get all customer profiles */
  async getAll() {
    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .eq('is_admin', false)
      .order('created_at', { ascending: false });
    if (error) return [];
    return data.map(toProfile);
  },

  /* Admin: count customers */
  async count() {
    const { count } = await sb
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('is_admin', false);
    return count || 0;
  },
};

/* ── PRODUCTS ──────────────────────────────────────────────── */
DB.products = {

  async getAll() {
    const { data, error } = await sb
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data.map(toProduct);
  },

  async getById(id) {
    const { data, error } = await sb
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    if (error) return null;
    return toProduct(data);
  },

  /* Admin: create product */
  async create(product) {
    const { data, error } = await sb
      .from('products')
      .insert({
        name:        product.name,
        category:    product.category,
        price:       product.price,
        stock:       product.stock,
        sizes:       product.sizes || [],
        image:       product.image || '',
        description: product.description || '',
        featured:    product.featured || false,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return toProduct(data);
  },

  /* Admin: update product */
  async update(id, product) {
    const { data, error } = await sb
      .from('products')
      .update({
        name:        product.name,
        category:    product.category,
        price:       product.price,
        stock:       product.stock,
        sizes:       product.sizes || [],
        image:       product.image || '',
        description: product.description || '',
        featured:    product.featured || false,
        updated_at:  new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return toProduct(data);
  },

  /* Admin: delete product */
  async delete(id) {
    const { error } = await sb.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  },

  /* Admin: count products */
  async count() {
    const { count } = await sb
      .from('products')
      .select('*', { count: 'exact', head: true });
    return count || 0;
  },
};

/* ── STORAGE (product images) ──────────────────────────────── */
DB.storage = {

  async uploadProductImage(file) {
    const ext  = file.name.split('.').pop().toLowerCase();
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error: uploadError } = await sb.storage
      .from('product-images')
      .upload(path, file, { cacheControl: '3600', upsert: false });
    if (uploadError) throw new Error(uploadError.message);
    const { data } = sb.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  },

  async deleteProductImage(url) {
    // Extract path from full URL
    const path = url.split('/product-images/')[1];
    if (!path) return;
    await sb.storage.from('product-images').remove([path]);
  },
};

/* ── ORDERS ────────────────────────────────────────────────── */
DB.orders = {

  /* Place a new order — works for guests and logged-in users */
  async create({ order, items }) {
    // 1. Insert order row
    const { data: orderData, error: orderError } = await sb
      .from('orders')
      .insert({
        id:             order.id,
        customer_id:    order.customerId || null,
        customer_name:  order.customerName,
        customer_email: order.customerEmail || '',
        customer_phone: order.customerPhone,
        address:        order.address,
        total:          order.total,
        status:         'pending',
        payment_method: order.paymentMethod,
        currency:       order.currency,
        notes:          order.notes || '',
      })
      .select()
      .single();
    if (orderError) throw new Error(orderError.message);

    // 2. Insert order items
    const itemRows = items.map(i => ({
      order_id:   order.id,
      product_id: i.id,
      name:       i.name,
      price:      i.price,
      qty:        i.qty,
      size:       i.size || '',
      image:      i.image || '',
    }));
    const { error: itemsError } = await sb.from('order_items').insert(itemRows);
    if (itemsError) throw new Error(itemsError.message);

    return orderData.id;
  },

  /* Customer: get own orders with items */
  async getMine(customerId) {
    const { data, error } = await sb
      .from('orders')
      .select('*, order_items(*)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    if (error) return [];
    return data.map(toOrder);
  },

  /* Admin: get all orders with items */
  async getAll() {
    const { data, error } = await sb
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (error) return [];
    return data.map(toOrder);
  },

  /* Admin: update order status */
  async updateStatus(id, status) {
    const { error } = await sb
      .from('orders')
      .update({ status })
      .eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  },

  /* Admin: count & revenue aggregations */
  async getStats() {
    const { data } = await sb
      .from('orders')
      .select('total, status');
    if (!data) return { total: 0, pending: 0, revenue: 0 };
    return {
      total:   data.length,
      pending: data.filter(o => o.status === 'pending').length,
      revenue: data.filter(o => o.status !== 'cancelled')
                   .reduce((s, o) => s + Number(o.total), 0),
    };
  },

  /* Generate next order ID */
  async nextId() {
    const { count } = await sb
      .from('orders')
      .select('*', { count: 'exact', head: true });
    return `WE-${String((count || 0) + 1).padStart(3, '0')}`;
  },
};
