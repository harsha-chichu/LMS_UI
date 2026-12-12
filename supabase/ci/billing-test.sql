-- Checks the paywall functions from migration 0020 (run by CI after the migrations).
-- Every check raises on failure, so psql -v ON_ERROR_STOP=1 fails the job.

create or replace function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'billing check failed: %', label; end if;
end;
$$;

do $$
declare
  trial_user uuid := 'b0000000-0000-0000-0000-00000000000a';
  other uuid := 'b0000000-0000-0000-0000-00000000000b';
  sid uuid;
  i int;
  ends timestamptz;
begin
  -- A trial user gets no profile, even from the browser's "insert own".
  insert into auth.users (id, email, is_anonymous) values (trial_user, null, true);
  perform pg_temp.expect('no profile for a trial user', not exists (select 1 from public.lms_profiles where id = trial_user));
  insert into public.lms_profiles (id, name) values (trial_user, 'x');
  perform pg_temp.expect('browser profile insert skipped', not exists (select 1 from public.lms_profiles where id = trial_user));

  -- One free session without an account.
  perform pg_temp.expect('trial session 1', public.lms_create_session_guarded(trial_user, 1, true, '{}', '[]') is not null);
  perform pg_temp.expect('trial session 2 refused', public.lms_create_session_guarded(trial_user, 1, true, '{}', '[]') is null);
  perform pg_temp.expect('trial flag', (select bool_and(s.trial) from public.lms_sessions s where s.user_id = trial_user));

  -- Signing up keeps the user and creates the profile.
  update auth.users set is_anonymous = false, email = 'sam@example.com', raw_user_meta_data = '{"name":"sam"}' where id = trial_user;
  perform pg_temp.expect('profile on sign-up', (select name from public.lms_profiles where id = trial_user) = 'sam');

  -- Six in total, the trial one included.
  for i in 1..5 loop
    perform pg_temp.expect('free session ' || i, public.lms_create_session_guarded(trial_user, 6, false, '{}', '[]') is not null);
  end loop;
  perform pg_temp.expect('seventh refused', public.lms_create_session_guarded(trial_user, 6, false, '{}', '[]') is null);

  -- Closed without an answer: given back.
  select id into sid from public.lms_sessions where user_id = trial_user order by created_at desc, id limit 1;
  update public.lms_sessions set status = 'abandoned' where id = sid;
  perform pg_temp.expect('give-back counted', (select used from public.lms_billing_usage(trial_user)) = 5);
  perform pg_temp.expect('session after give-back', public.lms_create_session_guarded(trial_user, 6, false, '{}', '[]') is not null);
  -- Closed after answering: still counts.
  update public.lms_sessions set status = 'abandoned', results = '[{"answer":"x"}]' where id = (
    select id from public.lms_sessions where user_id = trial_user and status = 'in_progress' limit 1);
  perform pg_temp.expect('answered abandon counts', (select used from public.lms_billing_usage(trial_user)) = 6);

  -- No limit for staff.
  perform pg_temp.expect('staff unlimited', public.lms_create_session_guarded(trial_user, null, false, '{}', '[]') is not null);

  -- Paying: once per order, extending an active pass.
  insert into public.lms_payments (user_id, plan_id, days, amount_paise, razorpay_order_id) values (trial_user, 'week', 7, 9900, 'order_ci_1');
  perform pg_temp.expect('activate', (select activated from public.lms_activate_pass('order_ci_1', 'pay_ci_1')));
  perform pg_temp.expect('activate again is a no-op', not (select activated from public.lms_activate_pass('order_ci_1', 'pay_ci_1')));
  perform pg_temp.expect('one pass', (select count(*) from public.lms_passes where user_id = trial_user) = 1);
  perform pg_temp.expect('pass allows more', public.lms_create_session_guarded(trial_user, 6, false, '{}', '[]') is not null);
  insert into public.lms_payments (user_id, plan_id, days, amount_paise, razorpay_order_id) values (trial_user, 'month', 30, 29900, 'order_ci_2');
  select x.ends_at into ends from public.lms_activate_pass('order_ci_2', 'pay_ci_2') x;
  perform pg_temp.expect('extends to 37 days', ends::date - now()::date = 37);
  perform public.lms_payment_failed('order_ci_2', 'pay_x', 'late failure');
  perform pg_temp.expect('paid stays paid', (select status from public.lms_payments where razorpay_order_id = 'order_ci_2') = 'paid');
  perform pg_temp.expect('unknown order', not exists (select 1 from public.lms_activate_pass('order_nope', 'pay_nope')));

  -- Friends are for accounts.
  insert into auth.users (id, is_anonymous) values (other, true);
  begin
    insert into public.lms_friendships (requester, addressee) values (other, trial_user);
    raise exception 'billing check failed: trial user sent a friend request';
  exception when raise_exception then
    if sqlerrm like 'billing check failed%' then raise; end if;
  end;
end;
$$;
