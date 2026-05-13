/* ============================================================
   WHITRAY EMPIRE — supabase-config.js
   Fill in YOUR Supabase project URL and anon key below.
   Find them at: https://supabase.com/dashboard → Settings → API
   ============================================================ */

const SUPABASE_URL      = "https://isoaolbetgtvgusbovkp.supabase.co";       // e.g. https://xyzabc.supabase.co
const SUPABASE_ANON_KEY = "sb_publishable_VpGbxYS3MuYKzn4YZ319iQ_nC947LXz";  // starts with "eyJ..."

/* ── Create client ── */
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken:  true,
    persistSession:    true,
    detectSessionInUrl: true,
  }
});

/* ── Guard: warn if not configured ── */
if (SUPABASE_URL === "https://isoaolbetgtvgusbovkp.supabase.co") {
  console.warn(
    '%c⚠ Whitray Empire: Supabase not configured.\n' +
    'Open js/supabase-config.js and add your project URL and anon key.',
    'color: #9B1B4B; font-size: 14px; font-weight: bold;'
  );
}
