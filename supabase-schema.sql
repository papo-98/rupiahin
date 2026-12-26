-- Jalankan SQL ini di SQL Editor dashboard Supabase jika ingin sinkronisasi cloud
create table if not exists public.rupiahin_accounts (
  account_id text primary key,
  data_json jsonb not null,
  updated_at timestamptz not null default now()
);

-- Untuk penggunaan cepat pribadi (opsional: perketat RLS sesuai kebutuhan)
alter table public.rupiahin_accounts enable row level security;

create policy "Allow read write rupiahin"
on public.rupiahin_accounts
for all
using (true)
with check (true);
