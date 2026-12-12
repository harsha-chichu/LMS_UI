-- BeePrep: a free trial without an account, free sessions after sign-up, and
-- paid passes (Razorpay). Run after 0019, BEFORE deploying the code that uses it.
--
-- 1. Trial users are Supabase anonymous users (auth.users.is_anonymous). They
--    get no lms_profiles row until they sign up, so admin user counts, the
--    sign-up funnel and email audiences (all based on lms_profiles) leave them
--    out. Signing up converts the same auth user, so the trial session, its
--    report and progress stay theirs; the profile is created at that moment.
-- 2. lms_payments / lms_passes: Razorpay orders and the passes they buy
--    (unlimited sessions until ends_at). Written only by the server.
-- 3. lms_billing_usage, lms_create_session_guarded, lms_add_pass,
--    lms_activate_pass, lms_payment_failed: server-only (service role)
--    functions behind the paywall.
-- 4. lms_admin_billing: trials, conversions and revenue for /admin.
--
-- Free-session counts and plan prices live in lms_app_settings
-- (free_sessions, plans), with defaults in src/lib/billing/plans.ts.

-- ---------------------------------------------------------------------------
-- Profiles: none for anonymous users; created when they sign up
-- ---------------------------------------------------------------------------
create or replace function public.lms_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.is_anonymous, false) then
    return new;
  end if;
  insert into public.lms_profiles (id, name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(new.email, '@', 1),
      ''
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- An anonymous user who links an email or Google account becomes permanent.
-- Also fills an empty name once the email or metadata arrives in a later update.
create or replace function public.lms_handle_user_upgraded()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lms_profiles (id, name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(new.email, '@', 1), ''),
      ''
    )
  )
  on conflict (id) do update set name = excluded.name
    where public.lms_profiles.name = '' and excluded.name <> '';
  return new;
end;
$$;

drop trigger if exists lms_on_auth_user_upgraded on auth.users;
create trigger lms_on_auth_user_upgraded
  after update on auth.users
  for each row
  when (
    not coalesce(new.is_anonymous, false)
    and (
      coalesce(old.is_anonymous, false)
      or old.email is distinct from new.email
      or old.raw_user_meta_data is distinct from new.raw_user_meta_data
    )
  )
  execute function public.lms_handle_user_upgraded();

-- The "insert own" policy would let a trial user create a profile from the
-- browser (e.g. saving preferences). Skip such rows instead of failing.
create or replace function public.lms_skip_anonymous_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users u where u.id = new.id and coalesce(u.is_anonymous, false)) then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists lms_profiles_skip_anonymous on public.lms_profiles;
create trigger lms_profiles_skip_anonymous
  before insert on public.lms_profiles
  for each row execute function public.lms_skip_anonymous_profile();

-- Friends are for accounts only: no profile, no friend requests.
create or replace function public.lms_friendships_members_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.lms_profiles p where p.id = new.requester)
     or not exists (select 1 from public.lms_profiles p where p.id = new.addressee) then
    raise exception 'sign up to add friends';
  end if;
  return new;
end;
$$;

drop trigger if exists lms_friendships_members_only on public.lms_friendships;
create trigger lms_friendships_members_only
  before insert on public.lms_friendships
  for each row execute function public.lms_friendships_members_only();

-- Sessions started during the free trial (before signing up), for /admin.
alter table public.lms_sessions add column if not exists trial boolean not null default false;

-- ---------------------------------------------------------------------------
-- Payments and passes
-- ---------------------------------------------------------------------------
create table if not exists public.lms_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null,
  -- What the order was for, copied from the plan when it was created, so
  -- changing prices later doesn't change what a buyer gets.
  days integer not null check (days > 0),
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists lms_payments_user_idx on public.lms_payments (user_id, created_at desc);
create index if not exists lms_payments_paid_idx on public.lms_payments (paid_at) where status = 'paid';

create table if not exists public.lms_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null,
  -- Null when an admin granted it.
  payment_id uuid unique references public.lms_payments (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  granted_by uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists lms_passes_user_idx on public.lms_passes (user_id, ends_at desc);

alter table public.lms_payments enable row level security;
alter table public.lms_passes enable row level security;
revoke insert, update, delete on public.lms_payments from anon, authenticated;
revoke insert, update, delete on public.lms_passes from anon, authenticated;

drop policy if exists "lms_payments: read own" on public.lms_payments;
create policy "lms_payments: read own" on public.lms_payments
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "lms_passes: read own" on public.lms_passes;
create policy "lms_passes: read own" on public.lms_passes
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Paywall functions (service role only)
-- ---------------------------------------------------------------------------

-- Sessions that count against the free allowance: every session the user
-- started, except one closed without a single answer or skip.
-- pass_ends_at: when their passes run out (null without an active pass).
-- Passes are always chained end to start, so a future end means one is active.
create or replace function public.lms_billing_usage(p_user uuid)
returns table (used integer, pass_ends_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select
    (
      select count(*)::integer
      from public.lms_sessions s
      where s.user_id = p_user
        and not (s.status = 'abandoned' and jsonb_array_length(s.results) = 0)
    ),
    (
      select max(p.ends_at)
      from public.lms_passes p
      where p.user_id = p_user and p.ends_at > now()
    );
$$;

-- Inserts a new in-progress session if the user may start one: an active pass,
-- or fewer counted sessions than p_free_limit (null = no limit, for admins).
-- Returns the new id, or null when the free sessions are used up.
-- One start at a time per user, so two tabs can't both take the last free one.
create or replace function public.lms_create_session_guarded(
  p_user uuid,
  p_free_limit integer,
  p_trial boolean,
  p_config jsonb,
  p_questions jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  usage record;
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('lms_session_start:' || p_user::text));

  if p_free_limit is not null then
    select * into usage from public.lms_billing_usage(p_user);
    if usage.pass_ends_at is null and usage.used >= p_free_limit then
      return null;
    end if;
  end if;

  insert into public.lms_sessions (user_id, config, questions, results, trial)
  values (p_user, p_config, p_questions, '[]'::jsonb, coalesce(p_trial, false))
  returning id into new_id;
  return new_id;
end;
$$;

-- Adds p_days of pass for the user, starting when their current pass ends
-- (or now). Returns the new end.
create or replace function public.lms_add_pass(
  p_user uuid,
  p_plan text,
  p_days integer,
  p_payment uuid,
  p_granted_by uuid,
  p_note text
)
returns timestamptz
language plpgsql
set search_path = ''
as $$
declare
  start_at timestamptz;
  end_at timestamptz;
begin
  if p_days is null or p_days < 1 then
    raise exception 'days must be at least 1';
  end if;
  perform pg_advisory_xact_lock(hashtext('lms_pass:' || p_user::text));
  select greatest(now(), coalesce(max(p.ends_at), now())) into start_at
  from public.lms_passes p where p.user_id = p_user;
  end_at := start_at + make_interval(days => p_days);
  insert into public.lms_passes (user_id, plan_id, payment_id, starts_at, ends_at, granted_by, note)
  values (p_user, p_plan, p_payment, start_at, end_at, p_granted_by, p_note);
  return end_at;
end;
$$;

-- Marks a Razorpay order paid and adds its pass. Safe to call more than once
-- (the checkout's verify call and the webhook both do): only the first call
-- adds a pass. Returns the user and when their pass now ends, or no row if
-- the order is unknown.
create or replace function public.lms_activate_pass(p_order_id text, p_payment_id text)
returns table (user_id uuid, ends_at timestamptz, activated boolean)
language plpgsql
set search_path = ''
as $$
declare
  pay public.lms_payments;
  end_at timestamptz;
begin
  select * into pay from public.lms_payments p where p.razorpay_order_id = p_order_id for update;
  if not found then
    return;
  end if;

  if pay.status = 'paid' then
    return query
      select pay.user_id, (select max(x.ends_at) from public.lms_passes x where x.user_id = pay.user_id), false;
    return;
  end if;

  -- A failed attempt can be followed by a successful one on the same order.
  update public.lms_payments p
  set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now(), error = null
  where p.id = pay.id;

  end_at := public.lms_add_pass(pay.user_id, pay.plan_id, pay.days, pay.id, null, null);
  return query select pay.user_id, end_at, true;
end;
$$;

-- Records a failed attempt, unless the order has already been paid.
create or replace function public.lms_payment_failed(p_order_id text, p_payment_id text, p_error text)
returns void
language sql
set search_path = ''
as $$
  update public.lms_payments p
  set status = 'failed', error = left(p_error, 500)
  where p.razorpay_order_id = p_order_id and p.status <> 'paid';
$$;

-- Trials, conversions and revenue between two times, for the admin overview.
create or replace function public.lms_admin_billing(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with trials as (
    select s.user_id, bool_or(pr.id is not null) as converted
    from public.lms_sessions s
    left join public.lms_profiles pr on pr.id = s.user_id
    where s.trial and s.created_at >= p_from and s.created_at < p_to
    group by s.user_id
  ),
  paid as (
    select * from public.lms_payments p
    where p.status = 'paid' and p.paid_at >= p_from and p.paid_at < p_to
  )
  select jsonb_build_object(
    'trials_started', (select count(*) from trials),
    'trials_converted', (select count(*) from trials where converted),
    'payments', (select count(*) from paid),
    'paying_users', (select count(distinct user_id) from paid),
    'revenue_paise', (select coalesce(sum(amount_paise), 0) from paid),
    'active_passes', (select count(distinct x.user_id) from public.lms_passes x where x.starts_at <= now() and x.ends_at > now())
  );
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'lms_billing_usage(uuid)',
    'lms_create_session_guarded(uuid, integer, boolean, jsonb, jsonb)',
    'lms_add_pass(uuid, text, integer, uuid, uuid, text)',
    'lms_activate_pass(text, text)',
    'lms_payment_failed(text, text, text)',
    'lms_admin_billing(timestamptz, timestamptz)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', fn);
    execute format('grant execute on function public.%s to service_role', fn);
  end loop;
end;
$$;
