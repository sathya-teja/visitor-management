-- Allow EXPIRED status on visits and prevent deciding pending requests older than 30 minutes.

alter table public.visits drop constraint if exists visits_status_check;
alter table public.visits
  add constraint visits_status_check
  check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CHECKED_OUT', 'EXPIRED'));

create or replace function public.decide_visit(p_visit_id uuid, p_admin_id uuid, p_decision text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v visits%rowtype;
begin
  if p_decision not in ('APPROVED', 'REJECTED') then
    raise exception 'invalid decision';
  end if;

  -- Lock the row before checking status/expiry so concurrent operations serialize safely.
  select * into v
  from visits
  where id = p_visit_id
  for update;

  if not found then
    raise exception 'visit is not pending';
  end if;

  if v.status = 'EXPIRED' then
    return jsonb_build_object('id', v.id, 'status', v.status);
  end if;

  if v.status <> 'PENDING' then
    raise exception 'visit is not pending';
  end if;

  if v.created_at <= now() - interval '30 minutes' then
    update visits
    set status = 'EXPIRED'
    where id = p_visit_id and status = 'PENDING'
    returning * into v;

    if found then
      insert into audit_logs (visit_id, action, metadata)
      values (v.id, 'VISIT_EXPIRED', jsonb_build_object('reason', 'Timed out after 30 minutes'));
    end if;

    -- Return normally (instead of raising) so the EXPIRED update commits under the row lock.
    return jsonb_build_object('id', v.id, 'status', 'EXPIRED');
  end if;

  update visits
  set status = p_decision, decision_at = now(), decided_by = p_admin_id
  where id = p_visit_id and status = 'PENDING'
  returning * into v;

  if not found then
    raise exception 'visit is not pending';
  end if;

  return jsonb_build_object('id', v.id, 'status', v.status, 'decision_at', v.decision_at, 'decided_by', v.decided_by);
end;
$$;

revoke all on function public.decide_visit(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.decide_visit(uuid, uuid, text) to service_role;
