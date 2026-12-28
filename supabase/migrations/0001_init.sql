create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'analyst' check (role in ('admin', 'analyst', 'viewer')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  actor text not null,
  kind text not null check (kind in ('human', 'agent', 'system')),
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.agent_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  verdict text not null check (verdict in ('up', 'down')),
  question text not null default '',
  reply text not null,
  correction text not null default '',
  actor text not null default 'Analis',
  created_at timestamptz not null default now()
);

create table if not exists public.analysis_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  prompt text not null,
  reply text not null,
  focus_id text,
  overlays jsonb not null default '[]'::jsonb,
  connection_map jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);
create index if not exists idx_agent_feedback_created_at
  on public.agent_feedback (created_at desc);
create index if not exists idx_analysis_history_user_created
  on public.analysis_history (user_id, created_at desc);

drop function if exists public.cleanup_expired_data(int);

create or replace function public.cleanup_expired_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cutoff timestamptz := now() - interval '24 hours';
begin
  delete from public.audit_logs where created_at < cutoff;
  delete from public.agent_feedback where created_at < cutoff;
  delete from public.analysis_history where created_at < cutoff;
end;
$$;

revoke all on function public.cleanup_expired_data() from public;
revoke all on function public.cleanup_expired_data() from anon;
grant execute on function public.cleanup_expired_data() to authenticated;

create or replace function public.append_audit_log(
  p_kind text,
  p_action text,
  p_detail text default ''
)
returns public.audit_logs
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor text;
  v_row public.audit_logs;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_kind not in ('human', 'agent', 'system') then
    raise exception 'invalid kind';
  end if;
  if coalesce(trim(p_action), '') = '' then
    raise exception 'action required';
  end if;

  if p_kind = 'agent' then
    v_actor := 'Trace AI';
  elsif p_kind = 'system' then
    v_actor := 'Sistem';
  else
    select u.email into v_actor from auth.users u where u.id = v_uid;
    v_actor := coalesce(nullif(trim(v_actor), ''), 'Analis');
  end if;

  insert into public.audit_logs (user_id, actor, kind, action, detail)
  values (
    v_uid,
    left(v_actor, 80),
    p_kind,
    left(trim(p_action), 160),
    left(coalesce(p_detail, ''), 1200)
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.append_audit_log(text, text, text) from public;
revoke all on function public.append_audit_log(text, text, text) from anon;
grant execute on function public.append_audit_log(text, text, text) to authenticated;

create or replace function public.append_agent_feedback(
  p_verdict text,
  p_question text,
  p_reply text,
  p_correction text default ''
)
returns public.agent_feedback
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor text;
  v_row public.agent_feedback;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_verdict not in ('up', 'down') then
    raise exception 'invalid verdict';
  end if;
  if coalesce(trim(p_reply), '') = '' then
    raise exception 'reply required';
  end if;

  select u.email into v_actor from auth.users u where u.id = v_uid;
  v_actor := coalesce(nullif(trim(v_actor), ''), 'Analis');

  insert into public.agent_feedback (
    user_id,
    actor,
    verdict,
    question,
    reply,
    correction
  )
  values (
    v_uid,
    left(v_actor, 80),
    p_verdict,
    left(coalesce(p_question, ''), 1000),
    left(p_reply, 4000),
    left(coalesce(p_correction, ''), 1000)
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.append_agent_feedback(text, text, text, text) from public;
revoke all on function public.append_agent_feedback(text, text, text, text) from anon;
grant execute on function public.append_agent_feedback(text, text, text, text) to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;
alter table public.agent_feedback enable row level security;
alter table public.analysis_history enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Authenticated users can read audit logs" on public.audit_logs;
create policy "Users can read own audit logs or admins read all"
  on public.audit_logs for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

drop policy if exists "Authenticated users can insert audit logs" on public.audit_logs;

drop policy if exists "Authenticated users can read feedback" on public.agent_feedback;
create policy "Users can read own feedback or admins read all"
  on public.agent_feedback for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

drop policy if exists "Authenticated users can insert feedback" on public.agent_feedback;

drop policy if exists "Users manage own analysis history" on public.analysis_history;
create policy "Users manage own analysis history"
  on public.analysis_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant usage on schema public to anon, authenticated;
revoke all on public.profiles, public.audit_logs, public.agent_feedback, public.analysis_history from anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.agent_feedback to authenticated;
grant select, insert, update, delete on public.analysis_history to authenticated;

notify pgrst, 'reload schema';
