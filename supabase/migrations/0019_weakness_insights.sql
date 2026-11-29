-- LMS: weakness insights (habits, skill profile, evidence links on the focus tab).
-- Run once in the Supabase SQL editor, after 0018. Safe to re-run.
-- Deploy the eval agent that sends weakness categories and criterion scores first; the app reads
-- these columns but copes with them empty, so older attempts simply have no habits or skill scores.
--
-- Each attempt now keeps, copied from the session's evaluation when the session completes:
--   weaknesses     [{category, text}] when the scorer tagged them (evaluation.weaknessTags); null when it
--                  didn't (older scorers, skipped answers), so "no weaknesses" and "not analysed" differ
--   criteria       [{name, score}]: the eval agent's per-criterion scores (evaluation.criteria)
--   question_index the question's position in the session, for /report/{session}#q{n} links
--   question_text  the question as asked (users can't read lms_questions directly)

alter table public.lms_question_attempts
  add column if not exists weaknesses jsonb,
  add column if not exists criteria jsonb not null default '[]'::jsonb,
  add column if not exists question_index smallint,
  add column if not exists question_text text;

-- Same as 0005, plus the four columns above.
create or replace function public.lms_record_attempts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  with picked as (
    select
      bq.id, bq.domain, bq.difficulty, bq.topics,
      (q.i - 1)::smallint as question_index,
      q.value ->> 'text' as question_text,
      new.results -> (q.i - 1)::integer as r
    from jsonb_array_elements(new.questions) with ordinality as q(value, i)
    join public.lms_questions bq on bq.id::text = q.value ->> 'bankId'
  ),
  scored as (
    select
      p.*,
      coalesce((p.r ->> 'skipped')::boolean, false) or (p.r -> 'evaluation' ->> 'score') is null as was_skipped,
      -- Weaknesses paired with their category; null when the scorer didn't tag them.
      case when jsonb_typeof(p.r -> 'evaluation' -> 'weaknessTags') = 'array'
           and jsonb_typeof(p.r -> 'evaluation' -> 'weaknesses') = 'array' then
        coalesce((
          select jsonb_agg(
                   jsonb_build_object(
                     'category', coalesce(p.r -> 'evaluation' -> 'weaknessTags' ->> (w.i - 1)::integer, 'other'),
                     'text', w.value #>> '{}'
                   ) order by w.i)
          from jsonb_array_elements(p.r -> 'evaluation' -> 'weaknesses') with ordinality as w(value, i)
        ), '[]'::jsonb)
      end as weaknesses,
      case when jsonb_typeof(p.r -> 'evaluation' -> 'criteria') = 'array'
           then p.r -> 'evaluation' -> 'criteria' else '[]'::jsonb end as criteria
    from picked p
  ),
  ins as (
    insert into public.lms_question_attempts
      (user_id, session_id, question_id, domain, difficulty, topics, score, skipped, created_at,
       weaknesses, criteria, question_index, question_text)
    select
      new.user_id, new.id, s.id, s.domain, s.difficulty, s.topics,
      case when s.was_skipped then null
           else least(10, greatest(0, round((s.r -> 'evaluation' ->> 'score')::numeric, 1))) end,
      s.was_skipped,
      coalesce(new.completed_at, now()),
      case when s.was_skipped then null else s.weaknesses end,
      case when s.was_skipped then '[]'::jsonb else s.criteria end,
      s.question_index,
      s.question_text
    from scored s
    on conflict (session_id, question_id) do nothing
    returning question_id, skipped
  )
  update public.lms_questions bq
  set
    times_asked = bq.times_asked + 1,
    times_skipped = bq.times_skipped + ins.skipped::integer,
    status = case
      when bq.source = 'generated'
        and bq.times_asked + 1 >= 10
        and (bq.times_skipped + ins.skipped::integer)::numeric / (bq.times_asked + 1) > 0.6
      then 'retired'
      else bq.status
    end
  from ins
  where bq.id = ins.question_id;

  return null;
end;
$$;

revoke all on function public.lms_record_attempts() from public, anon, authenticated;
