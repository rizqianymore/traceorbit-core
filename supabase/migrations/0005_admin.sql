-- Admin panel & role (admin / analyst / viewer).
-- Semua fungsi memeriksa role pemanggil sendiri; klien tidak pernah memakai
-- service role untuk membaca atau mengubah profil anggota.

create or replace function public.admin_list_members()
returns table (
  id uuid,
  email text,
  full_name text,
  role text,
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
  select p.id, p.email, p.full_name, p.role, p.created_at
  from public.profiles p
  order by
    case p.role when 'admin' then 0 when 'analyst' then 1 else 2 end,
    p.created_at asc;
end;
$$;

revoke all on function public.admin_list_members() from public;
revoke all on function public.admin_list_members() from anon;
grant execute on function public.admin_list_members() to authenticated;

create or replace function public.admin_set_member_role(
  p_user_id uuid,
  p_role text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_actor text;
  v_member public.profiles;
begin
  if v_admin is null then
    raise exception 'not authenticated';
  end if;
  if p_role not in ('admin', 'analyst', 'viewer') then
    raise exception 'invalid role';
  end if;
  if p_user_id is null then
    raise exception 'member required';
  end if;
  if p_user_id = v_admin then
    raise exception 'cannot change own role';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = v_admin and p.role = 'admin'
  ) then
    raise exception 'forbidden';
  end if;

  update public.profiles
  set role = p_role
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
    'Mengubah role anggota',
    left('Email: ' || v_member.email || ' -> ' || p_role, 1200)
  );

  return v_member;
end;
$$;

revoke all on function public.admin_set_member_role(uuid, text) from public;
revoke all on function public.admin_set_member_role(uuid, text) from anon;
grant execute on function public.admin_set_member_role(uuid, text) to authenticated;

notify pgrst, 'reload schema';
