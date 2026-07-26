create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type public.studio_status as enum ('active', 'inactive');
create type public.booking_status as enum ('draft', 'pending', 'confirmed', 'completed', 'rejected', 'cancelled');
create type public.block_status as enum ('maintenance', 'blocked');

create table public.studios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  price_per_hour numeric(12, 2) not null default 0 check (price_per_hour >= 0),
  status public.studio_status not null default 'active',
  capacity integer not null default 1 check (capacity > 0),
  facilities jsonb not null default '[]'::jsonb,
  accent text not null default 'violet',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete restrict,
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  phone text not null check (char_length(phone) between 8 and 20),
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_hours numeric(6, 2) generated always as (extract(epoch from (end_at - start_at)) / 3600) stored,
  notes text not null default '',
  status public.booking_status not null default 'pending',
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_time_valid check (end_at > start_at),
  constraint booking_minimum_duration check (end_at >= start_at + interval '1 hour')
);

alter table public.bookings
  add constraint no_overlapping_active_bookings
  exclude using gist (
    studio_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'));

create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text not null default '',
  status public.block_status not null default 'blocked',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint block_time_valid check (end_at > start_at)
);

alter table public.availability_blocks
  add constraint no_overlapping_blocks
  exclude using gist (
    studio_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  );

create table public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  old_status public.booking_status,
  new_status public.booking_status not null,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.admin_notification_targets (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admins(id) on delete cascade,
  phone text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_studios_updated_at
before update on public.studios
for each row execute function public.set_updated_at();

create trigger set_bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where user_id = auth.uid() and active = true
  );
$$;

create or replace function public.validate_booking_against_blocks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('pending', 'confirmed') and exists (
    select 1
    from public.availability_blocks b
    where b.studio_id = new.studio_id
      and tstzrange(b.start_at, b.end_at, '[)') && tstzrange(new.start_at, new.end_at, '[)')
  ) then
    raise exception 'Slot diblokir untuk maintenance atau kebutuhan internal';
  end if;
  return new;
end;
$$;

create trigger validate_booking_block_conflict
before insert or update of studio_id, start_at, end_at, status on public.bookings
for each row execute function public.validate_booking_against_blocks();

create or replace function public.validate_block_against_bookings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.bookings b
    where b.studio_id = new.studio_id
      and b.status in ('pending', 'confirmed')
      and tstzrange(b.start_at, b.end_at, '[)') && tstzrange(new.start_at, new.end_at, '[)')
  ) then
    raise exception 'Blok jadwal bertabrakan dengan booking aktif';
  end if;
  return new;
end;
$$;

create trigger validate_block_booking_conflict
before insert or update of studio_id, start_at, end_at on public.availability_blocks
for each row execute function public.validate_block_against_bookings();

create or replace function public.log_booking_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by)
    values (new.id, case when tg_op = 'INSERT' then null else old.status end, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger log_booking_status
  after insert or update of status on public.bookings
  for each row execute function public.log_booking_status_change();

create or replace function public.create_public_booking(
  p_studio_id uuid,
  p_customer_name text,
  p_phone text,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_notes text default ''
)
returns table (
  id uuid,
  studio_id uuid,
  customer_name text,
  phone text,
  start_at timestamptz,
  end_at timestamptz,
  duration_hours numeric,
  notes text,
  status public.booking_status,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  insert into public.bookings (
    studio_id, customer_name, phone, start_at, end_at, notes, status, source
  ) values (
    p_studio_id, trim(p_customer_name), trim(p_phone), p_start_at, p_end_at, coalesce(p_notes, ''), 'pending', 'website'
  )
  returning bookings.id, bookings.studio_id, bookings.customer_name, bookings.phone,
    bookings.start_at, bookings.end_at, bookings.duration_hours, bookings.notes,
    bookings.status, bookings.created_at;
end;
$$;

create or replace function public.get_booking_calendar()
returns table (
  id uuid,
  studio_id uuid,
  start_at timestamptz,
  end_at timestamptz,
  duration_hours numeric,
  status public.booking_status,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.studio_id, b.start_at, b.end_at, b.duration_hours, b.status, b.created_at
  from public.bookings b
  where b.status in ('pending', 'confirmed')
    and b.end_at >= now() - interval '45 days';
$$;

alter table public.studios enable row level security;
alter table public.admins enable row level security;
alter table public.bookings enable row level security;
alter table public.availability_blocks enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.admin_notification_targets enable row level security;

create policy "Public reads active studios"
on public.studios for select
to anon, authenticated
using (status = 'active' or public.is_admin());

create policy "Admins manage studios"
on public.studios for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Public creates pending bookings"
on public.bookings for insert
to anon, authenticated
with check (status = 'pending');

create policy "Admins manage bookings"
on public.bookings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Public reads availability blocks"
on public.availability_blocks for select
to anon, authenticated
using (true);

create policy "Admins manage availability blocks"
on public.availability_blocks for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Admins read admins"
on public.admins for select
to authenticated
using (public.is_admin());

create policy "Admins manage notification targets"
on public.admin_notification_targets for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Admins read status history"
on public.booking_status_history for select
to authenticated
using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.studios, public.availability_blocks to anon, authenticated;
grant insert on public.bookings to anon, authenticated;
grant select, insert, update, delete on public.studios, public.bookings, public.availability_blocks, public.admin_notification_targets to authenticated;
grant select on public.admins, public.booking_status_history to authenticated;
grant execute on function public.get_booking_calendar() to anon, authenticated;
grant execute on function public.create_public_booking(uuid, text, text, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

insert into public.studios (id, name, slug, description, price_per_hour, status, capacity, facilities, accent)
values
  ('11111111-1111-4111-8111-111111111111', 'Studio A', 'studio-a', 'Ruang utama untuk foto produk, campaign, dan produksi konten.', 250000, 'active', 12, '["Backdrop system", "2 studio light", "Makeup corner", "AC"]', 'violet'),
  ('22222222-2222-4222-8222-222222222222', 'Studio B', 'studio-b', 'Studio compact untuk podcast, interview, dan live streaming.', 180000, 'active', 6, '["Acoustic panel", "3 microphone", "Mixer audio", "AC"]', 'amber'),
  ('33333333-3333-4333-8333-333333333333', 'Studio C', 'studio-c', 'Ruang fleksibel untuk workshop kecil, casting, dan meeting kreatif.', 150000, 'active', 16, '["Projector", "Whiteboard", "20 chairs", "Pantry access"]', 'cyan')
on conflict (id) do nothing;
