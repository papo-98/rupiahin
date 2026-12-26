const SUPABASE_CONFIG = {
  url: 'https://xigmaqlxlvpvpwcqozba.supabase.co/rest/v1/',
  anonKey: 'sb_publishable_zc7nunO6XTinOJVzXxj8IQ_UjabuKkj'
};

function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG &&
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.url.startsWith('http') &&
    SUPABASE_CONFIG.anonKey &&
    !SUPABASE_CONFIG.anonKey.includes('GANTI_')
  );
}

async function syncPushToSupabase(accountId, data) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase belum dikonfigurasi di assets/js/supabase.js');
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
      data_json: data,
      updated_at: new Date().toISOString()
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal Push (${res.status}): ${errText}`);
  }
  return true;
}

async function syncPullFromSupabase(accountId) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase belum dikonfigurasi di assets/js/supabase.js');
  }
  const res = await fetch(
    `${SUPABASE_CONFIG.url}/rest/v1/rupiahin_accounts?account_id=eq.${encodeURIComponent(accountId)}&select=data_json`,
    {
      headers: {
        'apikey': SUPABASE_CONFIG.anonKey,
        'Authorization': `Bearer ${SUPABASE_CONFIG.anonKey}`
      }
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal Pull (${res.status}): ${errText}`);
  }
  const rows = await res.json();
  return rows.length ? rows[0].data_json : null;
}
