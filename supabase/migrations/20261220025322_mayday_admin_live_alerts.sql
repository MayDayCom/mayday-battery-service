-- Dedicated revision signal. No customer columns are published.
create table public.mayday_signal (
 id smallint primary key check(id=1), revision uuid not null default gen_random_uuid()
);
alter table public.mayday_signal enable row level security;
revoke all on public.mayday_signal from public,anon,authenticated;
grant select on public.mayday_signal to authenticated;
create policy admin_signal on public.mayday_signal for select to authenticated
 using ((select auth.jwt()->>'email')='maydaycom030@gmail.com');
insert into public.mayday_signal(id) values (1);
alter publication supabase_realtime add table public.mayday_signal;

create table public.mayday_push_config (
 id smallint primary key check(id=1), hook text not null default (gen_random_uuid()::text || gen_random_uuid()::text),
 signing jsonb, public_key text
);
create table public.mayday_devices (
 endpoint text primary key check(length(endpoint) between 40 and 1800),
 registered_at timestamptz default now()
);
alter table public.mayday_push_config enable row level security;
alter table public.mayday_devices enable row level security;
revoke all on public.mayday_push_config, public.mayday_devices from public, anon, authenticated;
grant select,update on public.mayday_push_config to service_role;
grant select,insert,update,delete on public.mayday_devices to service_role;
insert into public.mayday_push_config(id) values (1);

create function public.mayday_signal_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 begin
  update public.mayday_signal set revision=gen_random_uuid() where id=1;
  if tg_table_name='repair_requests' and tg_op='INSERT' and exists(select 1 from public.mayday_devices) then
   perform net.http_post(
    url:='https://wfisyxxlrxwdzfztgrmm.supabase.co/functions/v1/mayday-alert',
    headers:=jsonb_build_object('Content-Type','application/json','x-mayday-hook',(select hook from public.mayday_push_config where id=1)),
    body:='{"action":"new"}'::jsonb,timeout_milliseconds:=12000);
  end if;
 exception when others then
  raise warning 'Mayday notification skipped (%)',SQLSTATE;
 end;
 return null;
end $$;
revoke all on function public.mayday_signal_change() from public,anon,authenticated;
create trigger mayday_signal_requests after insert or update or delete on public.repair_requests
 for each row execute function public.mayday_signal_change();
create trigger mayday_signal_items after insert or update or delete on public.repair_batteries
 for each statement execute function public.mayday_signal_change();