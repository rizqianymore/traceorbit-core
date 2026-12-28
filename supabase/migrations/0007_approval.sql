-- Registrasi dengan verifikasi email dan persetujuan manual admin.

alter table public.profiles
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected'));

-- Setujui seluruh akun yang sudah ada sebelumnya agar tidak terkunci.
update public.profiles
set status = 'approved'
where status = 'pending';

create or replace function public.admin_list_pending_members()
returns table (
  id uuid,
  email text,
  full_name text,
  role text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if v_role is distinct from 'admin' then
    raise exception 'forbidden';
  end if;

  return query
  select p.id, p.email, p.full_name, p.role, p.status, p.created_at
  from public.profiles p
  where p.status in ('pending', 'rejected')
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_pending_members() from public;
revoke all on function public.admin_list_pending_members() from anon;
grant execute on function public.admin_list_pending_members() to authenticated;

create or replace function public.admin_set_member_status(
  p_user_id uuid,
  p_status text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_member public.profiles;
begin
  if v_admin is null then
    raise exception 'not authenticated';
  end if;
  if p_status not in ('approved', 'rejected', 'pending') then
    raise exception 'invalid status';
  end if;
  if p_user_id is null then
    raise exception 'member required';
  end if;
  if p_user_id = v_admin then
    raise exception 'cannot change own status';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = v_admin and p.role = 'admin'
  ) then
    raise exception 'forbidden';
  end if;

  update public.profiles
  set status = p_status
  where id = p_user_id
  returning * into v_member;

  if v_member.id is null then
    raise exception 'member not found';
  end if;

  insert into public.audit_logs (user_id, actor, kind, action, detail)
  values (
    v_admin,
    'Admin',
    'human',
    'Memperbarui status persetujuan anggota',
    left('Email: ' || v_member.email || ' -> ' || p_status, 1200)
  );

  return v_member;
end;
$$;

revoke all on function public.admin_set_member_status(uuid, text) from public;
revoke all on function public.admin_set_member_status(uuid, text) from anon;
grant execute on function public.admin_set_member_status(uuid, text) to authenticated;

notify pgrst, 'reload schema';
