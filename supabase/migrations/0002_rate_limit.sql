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
