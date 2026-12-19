-- ============================================================================
-- Sistem Pencatatan Keuangan Dashboard - PostgreSQL Schema (Supabase Ready)
-- ============================================================================
-- Jalankan script ini di Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- atau melalui Supabase CLI migration.
-- ============================================================================

-- Extension untuk UUID (sudah aktif secara default di Supabase, aman di-declare ulang)
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper Trigger: Auto-update kolom updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Tabel Pemasukan
-- ----------------------------------------------------------------------------
create table if not exists public.pemasukan (
  id uuid primary key default gen_random_uuid(),
  konsumen text not null check (char_length(trim(konsumen)) > 0),
  jumlah bigint not null check (jumlah > 0),
  tanggal date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pemasukan_tanggal on public.pemasukan (tanggal desc);

drop trigger if exists trg_pemasukan_updated_at on public.pemasukan;
create trigger trg_pemasukan_updated_at
  before update on public.pemasukan
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Tabel Pengeluaran
-- ----------------------------------------------------------------------------
create table if not exists public.pengeluaran (
  id uuid primary key default gen_random_uuid(),
  nama_pengeluaran text not null check (char_length(trim(nama_pengeluaran)) > 0),
  jumlah bigint not null check (jumlah > 0),
  tanggal date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pengeluaran_tanggal on public.pengeluaran (tanggal desc);

drop trigger if exists trg_pengeluaran_updated_at on public.pengeluaran;
create trigger trg_pengeluaran_updated_at
  before update on public.pengeluaran
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Tabel Hitung Tagihan (Per Konsumen & Multi-Item per Input)
-- ----------------------------------------------------------------------------
-- batch_id menandai item-item yang diinput bersamaan dalam 1 kali submit
-- (misal: Joko -> P 3, S2 2, W 1 dalam 1 kesatuan).
-- konsumen_key dipakai untuk pengelompokan per konsumen (case-insensitive).
create table if not exists public.tagihan (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null default gen_random_uuid(),
  konsumen text not null check (char_length(trim(konsumen)) > 0),
  konsumen_key text generated always as (lower(trim(konsumen))) stored,
  kode text not null check (kode in ('P', 'PL', 'S1', 'S2', 'SC', 'W')),
  nama_barang text not null check (char_length(trim(nama_barang)) > 0),
  harga bigint not null check (harga > 0),
  jumlah numeric(12, 2) not null check (jumlah > 0),
  total numeric(14, 2) generated always as (harga * jumlah) stored,
  tanggal date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tagihan_tanggal on public.tagihan (tanggal desc);
create index if not exists idx_tagihan_konsumen_tanggal on public.tagihan (konsumen_key, tanggal);
create index if not exists idx_tagihan_batch_id on public.tagihan (batch_id);

drop trigger if exists trg_tagihan_updated_at on public.tagihan;
create trigger trg_tagihan_updated_at
  before update on public.tagihan
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Tabel Sambungan
-- ----------------------------------------------------------------------------
create table if not exists public.sambungan (
  id uuid primary key default gen_random_uuid(),
  konsumen text not null check (char_length(trim(konsumen)) > 0),
  kode_sambungan text not null check (kode_sambungan in ('1', '2', 'C')),
  jumlah numeric(12, 2) not null check (jumlah > 0),
  harga bigint not null check (harga > 0),
  total numeric(14, 2) generated always as (jumlah * harga) stored,
  total_70 numeric(14, 2) generated always as (round(jumlah * harga * 0.70, 2)) stored,
  tanggal date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi aman untuk database lama agar kolom total_70 ikut ditambahkan
alter table public.sambungan
  add column if not exists total_70 numeric(14, 2)
  generated always as (round(jumlah * harga * 0.70, 2)) stored;

create index if not exists idx_sambungan_tanggal on public.sambungan (tanggal desc);

drop trigger if exists trg_sambungan_updated_at on public.sambungan;
create trigger trg_sambungan_updated_at
  before update on public.sambungan
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Tabel Print Warna
-- ----------------------------------------------------------------------------
create table if not exists public.print_warna (
  id uuid primary key default gen_random_uuid(),
  jumlah_print_warna numeric(12, 2) not null check (jumlah_print_warna > 0),
  harga_satuan bigint not null default 3000 check (harga_satuan > 0),
  total numeric(14, 2) generated always as (jumlah_print_warna * harga_satuan) stored,
  tanggal date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_print_warna_tanggal on public.print_warna (tanggal desc);

drop trigger if exists trg_print_warna_updated_at on public.print_warna;
create trigger trg_print_warna_updated_at
  before update on public.print_warna
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- View: Rekap Tagihan Mingguan Per Konsumen (Senin - Minggu)
-- ----------------------------------------------------------------------------
-- date_trunc('week', tanggal) di PostgreSQL otomatis dimulai hari Senin,
-- sesuai dengan logika getWeekRangeISO() di frontend.
create or replace view public.v_tagihan_mingguan_konsumen as
select
  date_trunc('week', tanggal)::date as minggu_mulai,
  (date_trunc('week', tanggal)::date + interval '6 days')::date as minggu_selesai,
  konsumen_key,
  min(trim(konsumen)) as konsumen,
  count(*) as jumlah_item,
  sum(total) as total_tagihan
from public.tagihan
group by
  date_trunc('week', tanggal)::date,
  konsumen_key
order by
  minggu_mulai desc,
  konsumen asc;

-- ----------------------------------------------------------------------------
-- View: Rekap Sambungan Harian (Termasuk 70% dari Total Sambungan)
-- ----------------------------------------------------------------------------
create or replace view public.v_sambungan_harian as
select
  tanggal,
  count(*) as jumlah_transaksi,
  sum(jumlah) as total_jumlah,
  sum(total) as total_sambungan,
  sum(total_70) as total_sambungan_70
from public.sambungan
group by tanggal
order by tanggal desc;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) untuk Supabase
-- ----------------------------------------------------------------------------
alter table public.pemasukan enable row level security;
alter table public.pengeluaran enable row level security;
alter table public.tagihan enable row level security;
alter table public.sambungan enable row level security;
alter table public.print_warna enable row level security;

-- Policy default: mengizinkan akses via Supabase client (anon & authenticated).
-- Jika nanti menambahkan Supabase Auth, ubah `to anon, authenticated` menjadi `to authenticated`.
create policy "Full access pemasukan"
  on public.pemasukan for all
  to anon, authenticated
  using (true)
  with check (true);

create policy "Full access pengeluaran"
  on public.pengeluaran for all
  to anon, authenticated
  using (true)
  with check (true);

create policy "Full access tagihan"
  on public.tagihan for all
  to anon, authenticated
  using (true)
  with check (true);

create policy "Full access sambungan"
  on public.sambungan for all
  to anon, authenticated
  using (true)
  with check (true);

create policy "Full access print_warna"
  on public.print_warna for all
  to anon, authenticated
  using (true)
  with check (true);
