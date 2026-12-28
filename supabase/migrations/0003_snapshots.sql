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
