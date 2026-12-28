-- schema.sql — GENERATED FILE, jangan diedit manual.
-- Sumber: supabase/migrations/*.sql
-- Regenerate dengan: npm run db:bundle
--
-- Cara pakai: tempel seluruh isi file ini di Supabase SQL Editor lalu Run.
-- Skrip idempoten dan aman dijalankan ulang.

-- ============================================================
-- migrasi 0001_init.sql
-- ============================================================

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

-- ============================================================
-- migrasi 0002_rate_limit.sql
-- ============================================================

-- Distributed rate limit untuk deployment multi-instance.
-- Bucket disimpan di tabel dan diubah lewat fungsi SECURITY DEFINER
-- sehingga hitungan tetap benar walau ada beberapa replika app.

create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  hits timestamptz[] not null default '{}'::timestamptz[],
  updated_at timestamptz not null default now()
);

create index if not exists idx_rate_limit_buckets_updated_at
  on public.rate_limit_buckets (updated_at);

alter table public.rate_limit_buckets enable row level security;

-- Tidak ada policy: tabel hanya disentuh oleh fungsi di bawah.
revoke all on public.rate_limit_buckets from anon, authenticated;

drop function if exists public.hit_rate_limit(text, int, int);

create or replace function public.hit_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_window int := greatest(coalesce(p_window_seconds, 60), 1);
  v_start timestamptz := v_now - make_interval(secs => v_window);
  v_hits timestamptz[];
  v_count int;
  v_retry int;
begin
  if coalesce(trim(p_key), '') = '' then
    raise exception 'bucket key required';
  end if;
  if p_limit is null or p_limit < 1 then
    raise exception 'invalid limit';
  end if;

  insert into public.rate_limit_buckets (bucket_key, hits, updated_at)
  values (p_key, '{}'::timestamptz[], v_now)
  on conflict (bucket_key) do nothing;

  select hits into v_hits
  from public.rate_limit_buckets
  where bucket_key = p_key
  for update;

  v_hits := array(
    select h from unnest(coalesce(v_hits, '{}'::timestamptz[])) as h
    where h > v_start
  );
  v_count := coalesce(array_length(v_hits, 1), 0);

  if v_count >= p_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_hits[1] + make_interval(secs => v_window) - v_now)))
    );
    update public.rate_limit_buckets
    set hits = v_hits, updated_at = v_now
    where bucket_key = p_key;
    return jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry,
      'count', v_count
    );
  end if;

  v_hits := v_hits || v_now;
  v_count := v_count + 1;

  update public.rate_limit_buckets
  set hits = v_hits, updated_at = v_now
  where bucket_key = p_key;

  -- Sesekali buang bucket yang sudah lama tidak dipakai.
  if v_count = 1 and random() < 0.02 then
    delete from public.rate_limit_buckets
    where updated_at < now() - interval '1 day';
  end if;

  return jsonb_build_object(
    'allowed', true,
    'remaining', greatest(p_limit - v_count, 0),
    'retry_after_seconds', 0,
    'count', v_count
  );
end;
$$;

revoke all on function public.hit_rate_limit(text, int, int) from public;
revoke all on function public.hit_rate_limit(text, int, int) from anon;
grant execute on function public.hit_rate_limit(text, int, int) to authenticated;

notify pgrst, 'reload schema';

-- ============================================================
-- migrasi 0003_snapshots.sql
-- ============================================================

-- Arsip snapshot real-time yang diisi job terjadwal (bukan per request user),
-- dipakai untuk audit, replay, dan menstabilkan beban sumber publik.

create table if not exists public.snapshots (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('live', 'economy')),
  generated_at timestamptz not null,
  payload jsonb not null,
  captured_by text not null default 'cron',
  captured_at timestamptz not null default now()
);

create index if not exists idx_snapshots_kind_captured
  on public.snapshots (kind, captured_at desc);

alter table public.snapshots enable row level security;

drop policy if exists "Users can read snapshots" on public.snapshots;
create policy "Users can read snapshots"
  on public.snapshots for select to authenticated
  using (true);

revoke all on public.snapshots from anon, authenticated;
grant select on public.snapshots to authenticated;

-- Retensi: snapshot disimpan 48 jam, bucket rate limit basi dibuang.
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
  delete from public.snapshots where captured_at < now() - interval '48 hours';
  delete from public.rate_limit_buckets where updated_at < now() - interval '1 day';
end;
$$;

revoke all on function public.cleanup_expired_data() from public;
revoke all on function public.cleanup_expired_data() from anon;
grant execute on function public.cleanup_expired_data() to authenticated;

notify pgrst, 'reload schema';

-- ============================================================
-- migrasi 0004_rate_limit_hardening.sql
-- ============================================================

-- Hardening rate limit: cegah user login memakai RPC untuk mengunci bucket
-- user lain atau mengirim parameter ekstrem.
--
-- Bucket key yang dipakai server:
--   <scope>:user:<uuid>   — hanya boleh untuk auth.uid() sendiri
--   <scope>:account:<sha> — dipakai di jalur login (tanpa sesi, in-memory)
--   <scope>:ip:<ip>       — jalur tanpa sesi (in-memory)

create or replace function public.hit_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_uid uuid := auth.uid();
  v_window int := coalesce(p_window_seconds, 60);
  v_start timestamptz;
  v_hits timestamptz[];
  v_count int;
  v_retry int;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if coalesce(trim(p_key), '') = '' then
    raise exception 'bucket key required';
  end if;
  if length(p_key) > 200 then
    raise exception 'bucket key too long';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 10000 then
    raise exception 'invalid limit';
  end if;
  if v_window < 1 or v_window > 86400 then
    raise exception 'invalid window';
  end if;

  -- User tidak boleh menulis bucket milik user lain, dan hanya scope yang
  -- dikenal server yang boleh dipakai (mencegah spam baris bucket).
  if not exists (
    select 1
    from unnest(array[
      'agent',
      'agent-daily',
      'audit-read',
      'audit-write',
      'audit-export',
      'feedback-read',
      'feedback-write',
      'history',
      'history-write',
      'ekonomi',
      'berita-ekonomi',
      'live',
      'live-stream',
      'ontology',
      'admin-members',
      'admin-members-write'
    ]) as scope_name
    where p_key = scope_name || ':user:' || v_uid::text
  ) then
    raise exception 'bucket key mismatch';
  end if;

  v_start := v_now - make_interval(secs => v_window);

  insert into public.rate_limit_buckets (bucket_key, hits, updated_at)
  values (p_key, '{}'::timestamptz[], v_now)
  on conflict (bucket_key) do nothing;

  select hits into v_hits
  from public.rate_limit_buckets
  where bucket_key = p_key
  for update;

  v_hits := array(
    select h from unnest(coalesce(v_hits, '{}'::timestamptz[])) as h
    where h > v_start
  );
  v_count := coalesce(array_length(v_hits, 1), 0);

  if v_count >= p_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_hits[1] + make_interval(secs => v_window) - v_now)))
    );
    update public.rate_limit_buckets
    set hits = v_hits, updated_at = v_now
    where bucket_key = p_key;
    return jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry,
      'count', v_count
    );
  end if;

  v_hits := v_hits || v_now;
  v_count := v_count + 1;

  update public.rate_limit_buckets
  set hits = v_hits, updated_at = v_now
  where bucket_key = p_key;

  if v_count = 1 and random() < 0.02 then
    delete from public.rate_limit_buckets
    where updated_at < now() - interval '1 day';
  end if;

  return jsonb_build_object(
    'allowed', true,
    'remaining', greatest(p_limit - v_count, 0),
    'retry_after_seconds', 0,
    'count', v_count
  );
end;
$$;

revoke all on function public.hit_rate_limit(text, int, int) from public;
revoke all on function public.hit_rate_limit(text, int, int) from anon;
grant execute on function public.hit_rate_limit(text, int, int) to authenticated;

notify pgrst, 'reload schema';

-- ============================================================
-- migrasi 0005_admin.sql
-- ============================================================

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

-- ============================================================
-- migrasi 0006_admin_insight.sql
-- ============================================================

-- Ringkasan data dan analitik untuk admin panel.
-- Satu panggilan RPC mengembalikan angka real dari tabel yang benar-benar ada;
-- tidak ada data contoh. Hanya admin yang boleh memanggil.
--
-- Jendela analitik mengikuti retensi: audit/feedback/riwayat 24 jam,
-- snapshot 48 jam.

create or replace function public.admin_insight()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_now timestamptz := now();
  v_audit_from timestamptz := v_now - interval '24 hours';
  v_snap_from timestamptz := v_now - interval '48 hours';
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select p.role into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'admin' then
    raise exception 'forbidden';
  end if;

  return jsonb_build_object(
    'generatedAt', v_now,
    'auditWindowHours', 24,
    'snapshotWindowHours', 48,
    'retentionHours', 24,
    'counts', jsonb_build_object(
      'profiles', (select count(*) from public.profiles),
      'auditLogs', (select count(*) from public.audit_logs),
      'feedback', (select count(*) from public.agent_feedback),
      'history', (select count(*) from public.analysis_history),
      'snapshots', (select count(*) from public.snapshots),
      'rateLimitBuckets', (select count(*) from public.rate_limit_buckets)
    ),
    'roles', (
      select coalesce(jsonb_object_agg(role, n), '{}'::jsonb)
      from (
        select role, count(*) as n from public.profiles group by role
      ) as r
    ),
    'audit', jsonb_build_object(
      'total24h', (
        select count(*) from public.audit_logs
        where created_at > v_audit_from
      ),
      'byKind', (
        select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb)
        from (
          select kind, count(*) as n
          from public.audit_logs
          where created_at > v_audit_from
          group by kind
        ) as k
      ),
      'hourly', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'at', (extract(epoch from h) * 1000)::bigint,
              'count', coalesce(c.n, 0)
            )
            order by h
          ),
          '[]'::jsonb
        )
        from generate_series(
          date_trunc('hour', v_now) - interval '23 hours',
          date_trunc('hour', v_now),
          interval '1 hour'
        ) as h
        left join (
          select date_trunc('hour', created_at) as hh, count(*) as n
          from public.audit_logs
          where created_at > v_audit_from
          group by 1
        ) as c on c.hh = h
      ),
      'topActors', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('actor', actor, 'count', n)
            order by n desc, actor
          ),
          '[]'::jsonb
        )
        from (
          select actor, count(*) as n
          from public.audit_logs
          where created_at > v_audit_from
          group by actor
          order by n desc, actor
          limit 5
        ) as a
      ),
      'latest', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', id,
              'at', created_at,
              'actor', actor,
              'kind', kind,
              'action', action
            )
            order by created_at desc
          ),
          '[]'::jsonb
        )
        from (
          select id, created_at, actor, kind, action
          from public.audit_logs
          order by created_at desc
          limit 8
        ) as l
      )
    ),
    'feedback', jsonb_build_object(
      'total24h', (
        select count(*) from public.agent_feedback
        where created_at > v_audit_from
      ),
      'up', (
        select count(*) from public.agent_feedback
        where created_at > v_audit_from and verdict = 'up'
      ),
      'down', (
        select count(*) from public.agent_feedback
        where created_at > v_audit_from and verdict = 'down'
      ),
      'withCorrection', (
        select count(*) from public.agent_feedback
        where created_at > v_audit_from and length(trim(correction)) > 0
      ),
      'latest', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', id,
              'at', created_at,
              'verdict', verdict,
              'question', left(question, 160),
              'correction', left(correction, 240),
              'actor', actor
            )
            order by created_at desc
          ),
          '[]'::jsonb
        )
        from (
          select id, created_at, verdict, question, correction, actor
          from public.agent_feedback
          order by created_at desc
          limit 5
        ) as f
      )
    ),
    'history', jsonb_build_object(
      'total24h', (
        select count(*) from public.analysis_history
        where created_at > v_audit_from
      ),
      'users24h', (
        select count(distinct user_id) from public.analysis_history
        where created_at > v_audit_from and user_id is not null
      ),
      'lastAt', (
        select max(created_at) from public.analysis_history
        where created_at > v_audit_from
      )
    ),
    'snapshots', jsonb_build_object(
      'total48h', (
        select count(*) from public.snapshots
        where captured_at > v_snap_from
      ),
      'latestLiveAt', (
        select max(captured_at) from public.snapshots where kind = 'live'
      ),
      'latestEconomyAt', (
        select max(captured_at) from public.snapshots where kind = 'economy'
      ),
      'latestGeneratedAt', (
        select max(generated_at) from public.snapshots
        where captured_at > v_snap_from
      )
    ),
    'members', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'email', p.email,
            'fullName', p.full_name,
            'role', p.role,
            'createdAt', p.created_at,
            'audit24h', coalesce(a.n, 0),
            'lastAuditAt', a.last_at
          )
          order by
            case p.role when 'admin' then 0 when 'analyst' then 1 else 2 end,
            p.created_at
        ),
        '[]'::jsonb
      )
      from public.profiles p
      left join (
        select user_id, count(*) as n, max(created_at) as last_at
        from public.audit_logs
        where created_at > v_audit_from and user_id is not null
        group by user_id
      ) as a on a.user_id = p.id
    )
  );
end;
$$;

revoke all on function public.admin_insight() from public;
revoke all on function public.admin_insight() from anon;
grant execute on function public.admin_insight() to authenticated;

notify pgrst, 'reload schema';

-- ============================================================
-- migrasi 0007_approval.sql
-- ============================================================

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
