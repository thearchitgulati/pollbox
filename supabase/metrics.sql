-- Launch metrics. Run one query at a time in the Supabase SQL editor. Demo polls and @example.com accounts are excluded.
-- Needs migration 0008 for queries 4 and 5.

-- 1. North star: published polls with 3+ responses, by week published.
with real as (
  select p.* from polls p join app_users u on u.id = p.owner_id
  where not p.is_demo and u.email not like '%@example.com'
)
select date_trunc('week', published_at) as week, count(*) as polls
from real p where published_at is not null and (select count(*) from ballots b where b.poll_id = p.id) >= 3
group by 1 order by 1 desc;

-- 2. Activation: share of new accounts that published a poll within 24 hours.
select date_trunc('week', u.created_at) as week, count(*) as signups,
  round(100.0 * count(*) filter (where exists (select 1 from polls p where p.owner_id = u.id and not p.is_demo and p.published_at < u.created_at + interval '24 hours')) / count(*), 1) as activated_pct
from app_users u where u.email not like '%@example.com' and u.created_at <= now() - interval '24 hours' group by 1 order by 1 desc;

-- 3. Retention: share of poll creators who made a second poll within 30 days of their first.
with firsts as (select owner_id, min(created_at) as first_at from polls where not is_demo and owner_id is not null group by 1)
select count(*) as creators,
  round(100.0 * count(*) filter (where exists (select 1 from polls p where p.owner_id = f.owner_id and p.created_at > f.first_at and p.created_at <= f.first_at + interval '30 days')) / nullif(count(*), 0), 1) as repeat_pct
from firsts f join app_users u on u.id = f.owner_id
where u.email not like '%@example.com' and f.first_at <= now() - interval '30 days';

-- 4. Where polls are created.
select coalesce(source, 'unknown (before tracking)') as source, count(*) from polls where not is_demo group by 1;

-- 5. Link opens against responses, per poll (opens are page loads, not unique people).
select p.title,
  (select count(*) from events e where e.poll_id = p.id and e.name = 'link_opened') as opens,
  (select count(*) from ballots b where b.poll_id = p.id) as responses
from polls p where not p.is_demo and p.status <> 'draft' order by opens desc limit 50;

-- 6. Assistant connections by app.
select client_name, count(distinct user_id) as users from oauth_used_codes group by 1 order by 2 desc;
