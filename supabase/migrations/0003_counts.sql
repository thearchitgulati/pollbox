-- Aggregation helpers (avoid PostgREST's 1000-row cap when counting votes).
create function public.option_vote_counts(p_poll_id uuid)
returns table(option_id uuid, vote_count bigint) language sql stable security definer set search_path = public as $$
  select o.id, count(v.id) from public.poll_options o
  left join public.votes v on v.option_id = o.id
  where o.poll_id = p_poll_id group by o.id
$$;
create function public.poll_vote_totals()
returns table(poll_id uuid, vote_count bigint) language sql stable security definer set search_path = public as $$
  select poll_id, count(*) from public.votes group by poll_id
$$;
revoke execute on function public.option_vote_counts(uuid), public.poll_vote_totals() from public, anon, authenticated;
grant execute on function public.option_vote_counts(uuid), public.poll_vote_totals() to service_role;
