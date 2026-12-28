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
