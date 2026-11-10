-- Atomically replace a poll's options (only when it has no votes).
create function public.replace_poll_options(p_poll_id uuid, p_options text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.votes where poll_id = p_poll_id) then
    raise exception 'Options cannot be changed after votes exist' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_options, 1), 0) not between 2 and 6 then
    raise exception 'A poll needs between 2 and 6 options' using errcode = 'check_violation';
  end if;
  delete from public.poll_options where poll_id = p_poll_id;
  insert into public.poll_options(poll_id, option_text, position)
    select p_poll_id, t.o, t.i - 1 from unnest(p_options) with ordinality as t(o, i);
end $$;
revoke execute on function public.replace_poll_options(uuid, text[]) from public, anon, authenticated;
grant execute on function public.replace_poll_options(uuid, text[]) to service_role;
