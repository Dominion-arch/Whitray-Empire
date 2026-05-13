# Whitray Empire — v3 (Supabase Edition)

A fully responsive ecommerce platform with a **real PostgreSQL database** powered by [Supabase](https://supabase.com).  
Customers can register, log in, shop, and view their full purchase history.  
The admin manages products (with image uploads), orders, and customers — all from a secure dashboard.

---

## 📁 File Structure

```
whitray-empire/
├── index.html                ← Customer storefront
├── admin.html                ← Admin dashboard (Supabase auth)
├── setup.sql                 ← Run once in Supabase SQL Editor
├── css/
│   ├── store.css             ← Storefront styles
│   └── admin.css             ← Admin dashboard styles
├── js/
│   ├── supabase-config.js    ← ⚠ Add your Supabase URL & key here
│   ├── db.js                 ← All database calls (single layer)
│   ├── store.js              ← Storefront logic
│   └── admin.js              ← Admin dashboard logic
├── images/
│   └── logo.png
└── README.md
```

---

## 🚀 Setup (5 steps)

### Step 1 — Create a free Supabase project
1. Go to [supabase.com](https://supabase.com) and sign up free.
2. Click **New Project**, give it a name (e.g. `whitray-empire`), choose a region close to Nigeria (e.g. `eu-west-2`).
3. Wait ~2 minutes for the project to be ready.

### Step 2 — Run the database setup
1. In your Supabase project, click **SQL Editor** in the left sidebar.
2. Open the file `setup.sql` from this folder, copy its entire contents, paste into the editor, and click **Run**.
3. This creates all tables, security policies, the product image storage bucket, and seeds 12 starter products.

### Step 3 — Add your Supabase credentials
Open `js/supabase-config.js` and replace the two placeholder values:

```js
const SUPABASE_URL      = 'https://YOUR_PROJECT_REF.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOi...';  // starts with eyJ
```

Find both values in Supabase: **Settings → API → Project URL / anon public key**.

### Step 4 — Create your admin account
1. Open `index.html` in your browser (or deploy first — see below).
2. Click **Sign In → Create Account** and register with your admin email.
3. Back in Supabase → **SQL Editor**, run this one line (replace the email):
   ```sql
   UPDATE public.profiles SET is_admin = true WHERE email = 'your-admin-email@example.com';
   ```
4. Now open `admin.html` and sign in with that email and password.

### Step 5 — Customise
Open `index.html` and replace:
- `YOUR_WHATSAPP_NUMBER` → your number without `+` or spaces, e.g. `2348012345678`
- `YOUR_HANDLE` → Instagram username
- `YOUR_PAGE` → Facebook page name

Open `js/store.js` line 4 and replace `YOUR_WHATSAPP_NUMBER` with the same number.

---

## 🌍 Deploying Online

Upload the entire unzipped folder to any static host:

| Platform | How |
|---|---|
| **Netlify** (free) | Drag & drop folder at [netlify.com/drop](https://netlify.com/drop) |
| **GitHub Pages** (free) | Push to repo → Settings → Pages → Deploy from `main` |
| **cPanel** | Upload via File Manager to `public_html/` |

> Make sure `index.html`, `admin.html`, `js/`, `css/`, and `images/` are all in the **same root folder**.

---

## ✨ Features

### Customer Store
- **Real database** — products live in Supabase PostgreSQL
- **Register & login** — Supabase Auth with email/password
- **Purchase history** — customers see all their past orders after logging in
- **Currency switcher** — NGN, USD, GBP, EUR, GHS with live conversion
- **Cart** — add, remove, adjust quantities
- **Checkout** — pre-fills details for logged-in customers
- **WhatsApp confirmation** — order confirmation button

### Admin Dashboard
- **Supabase Auth** — only accounts flagged `is_admin = true` can access
- **Products CRUD** — add, edit, delete with drag-and-drop image upload to Supabase Storage
- **Orders** — view all orders with full details, update status (Pending → Delivered)
- **Customers** — view all registered customer accounts
- **Dashboard analytics** — revenue KPIs, category bar chart, order status donut chart

---

## 🔐 Security Notes

- Row Level Security (RLS) is enabled on all tables — customers can only see their own orders.
- The `is_admin` flag is set directly in the database, not from the frontend.
- The Supabase `anon` key is safe to include in frontend code — it only grants access allowed by your RLS policies.
- For production, enable **email confirmation** in Supabase: **Authentication → Settings → Enable email confirmations**.

---

Built with ♥ for Whitray Empire — 2026
