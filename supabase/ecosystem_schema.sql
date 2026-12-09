-- SUPABASE STRICT RLS ECOSYSTEM SCHEMA (GHANI SUPER SUITE /OWNER)
create extension if not exists pgcrypto;

create table if not exists public.projects_registry (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  visibility text not null check (visibility in ('PUBLIC', 'PRIVATE')),
  platform text not null,
  live_url text not null,
  github_repo text not null,
  status_code integer default 200,
  updated_at timestamptz not null default now()
);

create table if not exists public.owner_audit_logs (
  id bigint generated always as identity primary key,
  actor text not null default 'owner',
  action text not null,
  target_slug text,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.projects_registry enable row level security;
alter table public.owner_audit_logs enable row level security;

drop policy if exists "public_read_public_projects" on public.projects_registry;
create policy "public_read_public_projects"
  on public.projects_registry for select
  using (visibility = 'PUBLIC');

drop policy if exists "owner_all_projects" on public.projects_registry;
create policy "owner_all_projects"
  on public.projects_registry for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

drop policy if exists "owner_append_audit" on public.owner_audit_logs;
create policy "owner_append_audit"
  on public.owner_audit_logs for select
  using (auth.role() = 'service_role');

insert into public.projects_registry (slug, visibility, platform, live_url, github_repo)
values
  ('absen-ghani', 'PUBLIC', 'Cloudflare Pages', 'https://absen-ghani.pages.dev/', 'https://github.com/ghani24ep10007-spec/absen-ghani.git'),
  ('barcode-instansi-pro', 'PUBLIC', 'Cloudflare Pages', 'https://barcode-instansi-pro.pages.dev/', 'https://github.com/ghani24ep10007-spec/barcode-instansi-pro.git'),
  ('buku-pms', 'PUBLIC', 'Cloudflare Pages', 'https://buku-pms.pages.dev/', 'https://github.com/ghani24ep10007-spec/buku-pms.git'),
  ('catat-keuangan', 'PUBLIC', 'Cloudflare Pages', 'https://catat-keuangan.pages.dev/', 'https://github.com/ghani24ep10007-spec/catat-keuangan.git'),
  ('corp-data-processor', 'PRIVATE', 'Vercel', 'https://corp-data-processor.pages.dev/', 'https://github.com/ghani24ep10007-spec/corp-data-processor.git'),
  ('corp-intel-hub', 'PRIVATE', 'Vercel', 'https://corp-intel-hub.pages.dev/', 'https://github.com/ghani24ep10007-spec/corp-intel-hub.git'),
  ('demo-baru', 'PUBLIC', 'Vercel', 'https://demo-baru.pages.dev/', 'https://github.com/ghani24ep10007-spec/demo-baru.git'),
  ('dev-tools', 'PUBLIC', 'Cloudflare Pages', 'https://tools.ghanisyifa.my.id/', 'https://github.com/ghani24ep10007-spec/dev-tools.git'),
  ('ds-kaggle', 'PUBLIC', 'Cloudflare Pages', 'https://ds-kaggle.pages.dev/', 'https://github.com/ghani24ep10007-spec/ds-kaggle.git'),
  ('faqih-gateway-hub', 'PRIVATE', 'Vercel', 'https://faqih-gateway-hub.pages.dev/', 'https://github.com/ghani24ep10007-spec/faqih-gateway-hub.git'),
  ('ghani-enterprise-hub', 'PUBLIC', 'Vercel', 'https://ghani-enterprise-hub.pages.dev/', 'https://github.com/ghani24ep10007-spec/ghani-enterprise-hub.git'),
  ('ghani-jasa-secsion', 'PUBLIC', 'Vercel', 'https://ghani-jasa-secsion.vercel.app/', 'https://github.com/ghani24ep10007-spec/ghani-jasa-secsion.git'),
  ('ghani-portal-dinamis', 'PUBLIC', 'Cloudflare Pages', 'https://ghani-portal-dinamis.pages.dev/', 'https://github.com/ghani24ep10007-spec/ghani-portal-dinamis.git'),
  ('ghani-super-suite', 'PUBLIC', 'Vercel', 'https://ghani-super-suite.vercel.app/owner', 'https://github.com/ghani24ep10007-spec/ghani-super-suite.git'),
  ('global-intel-webapp', 'PRIVATE', 'Vercel', 'https://global-intel-webapp.pages.dev/', 'https://github.com/ghani24ep10007-spec/global-intel-webapp.git'),
  ('hub-link', 'PUBLIC', 'Vercel', 'https://hub-link.pages.dev/', 'https://github.com/ghani24ep10007-spec/hub-link.git'),
  ('invoice-pro', 'PUBLIC', 'Cloudflare Pages', 'https://invoice.syifanur.my.id/', 'https://github.com/ghani24ep10007-spec/invoice-pro.git'),
  ('kasir-umkm', 'PUBLIC', 'Cloudflare Pages', 'https://kasir.syifanur.my.id/', 'https://github.com/ghani24ep10007-spec/kasir-umkm.git'),
  ('msft-exec-pmbok-hub', 'PRIVATE', 'Vercel', 'https://msft-exec-pmbok-hub.pages.dev/', 'https://github.com/ghani24ep10007-spec/msft-exec-pmbok-hub.git'),
  ('notebook-history-auditor', 'PRIVATE', 'Cloudflare Pages', 'https://notebook-history-auditor.pages.dev/', 'https://github.com/ghani24ep10007-spec/notebook-history-auditor.git'),
  ('promo-industri', 'PUBLIC', 'Cloudflare Pages', 'https://promo-industri.pages.dev/', 'https://github.com/ghani24ep10007-spec/promo-industri.git'),
  ('prompt-engineer-hub', 'PRIVATE', 'Vercel', 'https://prompt-engineer-hub.vercel.app/', 'https://github.com/ghani24ep10007-spec/prompt-engineer-hub.git'),
  ('riset-sinta', 'PUBLIC', 'Cloudflare Pages', 'https://riset-sinta.pages.dev/', 'https://github.com/ghani24ep10007-spec/riset-sinta.git'),
  ('rizqighaniadinata.my.id', 'PUBLIC', 'Cloudflare Pages', 'https://rizqighaniadinata.my.id/', 'https://github.com/ghani24ep10007-spec/rizqighaniadinata.my.id.git'),
  ('ruangapi-client', 'PRIVATE', 'Cloudflare Pages', 'https://ruangapi-client.pages.dev/', 'https://github.com/ghani24ep10007-spec/ruangapi-client.git'),
  ('sim-aset-unugha', 'PUBLIC', 'Vercel', 'https://app.syifanur.my.id/', 'https://github.com/ghani24ep10007-spec/sim-aset-unugha.git'),
  ('sistem-informasi-lab', 'PUBLIC', 'Cloudflare Pages', 'https://sistem-informasi-lab.pages.dev/', 'https://github.com/ghani24ep10007-spec/sistem-informasi-lab.git'),
  ('smkype-webapp', 'PUBLIC', 'Vercel', 'https://smkype-webapp.pages.dev/', 'https://github.com/ghani24ep10007-spec/smkype-webapp.git'),
  ('untuk-syifa', 'PUBLIC', 'Vercel', 'https://selamanya.syifanur.my.id/', 'https://github.com/ghani24ep10007-spec/untuk-syifa.git'),
  ('viz101-webapp', 'PUBLIC', 'Cloudflare Pages', 'https://viz101-webapp.pages.dev/', 'https://github.com/ghani24ep10007-spec/viz101-webapp.git'),
  ('wa-ai-super-hub', 'PRIVATE', 'Vercel', 'https://wa-ai-super-hub.pages.dev/', 'https://github.com/ghani24ep10007-spec/wa-ai-super-hub.git'),
  ('web-pertama', 'PUBLIC', 'Vercel', 'https://web-pertama.pages.dev/', 'https://github.com/ghani24ep10007-spec/web-pertama.git'),
  ('wifi-guard', 'PRIVATE', 'Cloudflare Pages', 'https://wifi.ghanisyifa.my.id/', 'https://github.com/ghani24ep10007-spec/wifi-guard.git'),
  ('wifi-netralizer-webapp', 'PRIVATE', 'Vercel', 'https://wifi-netralizer-webapp.pages.dev/', 'https://github.com/ghani24ep10007-spec/ghani-wifi-netralizer.git')
on conflict (slug) do update set
  visibility = excluded.visibility,
  platform = excluded.platform,
  live_url = excluded.live_url,
  github_repo = excluded.github_repo,
  updated_at = now();