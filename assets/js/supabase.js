// Konfigurasi Opsional Supabase untuk Sinkronisasi Cloud
// Kosongkan jika hanya ingin memakai localStorage (offline/browser).
const SUPABASE_CONFIG = {
  url: '',      // Contoh: 'https://xxxxxxxxxxxx.supabase.co'
  anonKey: ''   // Anon public key dari Project Settings -> API
};

function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}

async function syncPushToSupabase(accountId, payload) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase belum dikonfigurasi. Isi URL & Anon Key di assets/js/supabase.js.');
  }
  const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rupiahin_accounts`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_CONFIG.anonKey,
      'Authorization': `Bearer ${SUPABASE_CONFIG.anonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify({
      account_id: accountId,
      data_json: payload,
      updated_at: new Date().toISOString()
    })
  });
  if (!res.ok) throw new Error('Gagal push ke Supabase (' + res.status + ')');
  return true;
}

async function syncPullFromSupabase(accountId) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase belum dikonfigurasi. Isi URL & Anon Key di assets/js/supabase.js.');
  }
  const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rupiahin_accounts?account_id=eq.${accountId}&select=data_json`, {
    headers: {
      'apikey': SUPABASE_CONFIG.anonKey,
      'Authorization': `Bearer ${SUPABASE_CONFIG.anonKey}`
    }
  });
  if (!res.ok) throw new Error('Gagal pull dari Supabase (' + res.status + ')');
  const rows = await res.json();
  return rows.length ? rows[0].data_json : null;
}
