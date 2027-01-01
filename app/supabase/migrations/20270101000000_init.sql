-- Only the edge function (service role) reads these tables: RLS is on with no policies.
create table public.app (
    id int primary key default 1 check (id = 1),
    owner uuid,
    setup_code text default replace(gen_random_uuid()::text, '-', ''),
    cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    vapid jsonb
);
insert into public.app default values;

create table public.link_codes (code_hash text primary key, expires_at timestamptz not null);

create table public.device (
    token_hash text primary key,
    subscription jsonb,
    nudge_time text default '21:00',
    previews boolean not null default false,
    recaps boolean not null default true,
    monthly_day int,
    last_nudge date,
    last_recap date
);

create table public.notes (
    id uuid primary key default gen_random_uuid(),
    body text not null check (char_length(body) between 1 and 2000),
    created_at timestamptz not null default now(),
    alerted boolean not null default false
);

alter table public.app enable row level security;
alter table public.link_codes enable row level security;
alter table public.device enable row level security;
alter table public.notes enable row level security;
revoke all on public.app, public.link_codes, public.device, public.notes from anon, authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('notify', '*/5 * * * *', $$
    select net.http_post(
        url := 'https://cfzpeywwtfoguojmihet.supabase.co/functions/v1/api',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.app)),
        body := '{"action":"cron"}'::jsonb
    )
$$);
