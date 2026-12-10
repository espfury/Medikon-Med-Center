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

## Jadval

`public.clinic_state`: `id ('main')`, `data jsonb`, `admin_pin text`,
`updated_at timestamptz` — mavjud, app shu jadval bilan ishlaydi.
