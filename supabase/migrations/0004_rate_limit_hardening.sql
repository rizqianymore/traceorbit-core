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
