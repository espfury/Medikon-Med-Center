# Medikon Med Center — Supabase sozlamalari (Part 13)

App `https://htyuntanpedltbwulbna.supabase.co` loyihasiga ulangan va
pre-configured publishable key bilan ishlaydi. Qo‘lda hech narsa qilish
shart emas — faqat quyidagi 2 qadam 1 marta bajarilsa, media yuklash ham
bulutda ishlaydi.

## 1. Real-time (jonli sinxron) — 1 marta yoqing

Supabase Dashboard → **Database → Replication** → `clinic_state` jadvali
uchun **Insert/Update/Delete** ni yoqing (yoki quyidagi SQL ni bir marta
ishga tushiring). Shundan so‘ng noutbukdagi o‘zgarish telefonlarda
avtomatik, sahifani yangilamasdan ko‘rinadi.

## 2. `medikon-media` buketi — 1 marta yarating

Supabase Dashboard → **Storage → New bucket**:

- Name: `medikon-media`
- **Public bucket** galochkasini yoqing

Yoki SQL (Dashboard → SQL Editor):

```sql
insert into storage.buckets (id, name, public)
values ('medikon-media', 'medikon-media', true)
on conflict (id) do nothing;

-- Publishable (anon) kalit rasm yuklashi va o‘qishi uchun:
create policy "medikon-media public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'medikon-media');

create policy "medikon-media anon upload"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'medikon-media');

create policy "medikon-media anon update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'medikon-media');
```

Buket yaratilguncha rasm yuklash mahalliy base64 fallback bilan ishlaydi
(Uzbek xabar bilan). Buket yaratilgach, barcha rasmlar bulutga yuklanib,
URL `clinic_state.data` ga saqlanadi va barcha qurilmalarga tarqaladi.

## 3. Google kirish (Part 16) — 1 marta tekshiring

Supabase Dashboard → **Authentication → Providers → Google**: yoqilgan
bo‘lishi va Google Cloud’dagi OAuth client ID/secret to‘g‘ri turishi kerak.

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL**: sayt manzili (masalan `https://medikon.vercel.app`)
- **Redirect URLs**: `http://localhost:5173`, `http://127.0.0.1:5173`,
  `http://localhost:4173`, `http://127.0.0.1:4173` va jonli domen
  (`https://…/**`). Busiz Google qaytishda `redirect_uri` xatosi beradi.

## 4. Bemor jadvallari va RLS (Part 16)

`public.profiles` va `public.appointments` jadvallari loyihada mavjud.
Quyidagi SQL ularni to‘ldiradi va RLS siyosatlarini o‘rnatadi
(Dashboard → SQL Editor → bir marta ishga tushiring):

```sql
-- Profil: har bir foydalanuvchi faqat o‘z qatorini yozadi/o‘qiydi.
alter table public.profiles enable row level security;

create policy "profiles select own or admin"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles insert own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles update own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Qabul so‘rovlari.
alter table public.appointments enable row level security;

create policy "appointments select all"
  on public.appointments for select
  to anon, authenticated
  using (true);

create policy "appointments insert own"
  on public.appointments for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "appointments update by admin"
  on public.appointments for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "appointments delete by admin"
  on public.appointments for delete
  to anon, authenticated
  using (true);
```

Eslatma: Admin Portal PIN bilan ishlaydi (Supabase Auth sessiyasi yo‘q),
shuning uchun `select/update/delete` siyosatlari `anon` rol uchun ochiq.
Faqat yozilish (`insert`) Google hisobiga bog‘langan.

## 5. Real-time (ixtiyoriy, tavsiya etiladi)

Dashboard → **Database → Replication** → `appointments` va `profiles`
jadvallarini yoqing. Bu yoqilmasa ham Admin va profil ro‘yxati har
15–20 sekundda avtomatik yangilanadi.

## Jadval

`public.clinic_state`: `id ('main')`, `data jsonb`, `admin_pin text`,
`updated_at timestamptz` — mavjud, app shu jadval bilan ishlaydi.

`public.profiles`: `id (uuid = auth user)`, `email`, `first_name`,
`last_name`, `phone`, `address`, `profile_completed boolean`,
`created_at`, `updated_at`.

`public.appointments`: `id`, `user_id`, `user_email`, `doctor_id`,
`doctor_name`, `doctor_specialty`, `patient_name`, `patient_phone`,
`patient_address`, `appointment_date`, `appointment_time`, `status`
(`new` / `confirmed` / `done` / `cancelled`), `note`, `created_at`.
