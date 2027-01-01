-- "Us": two phones joined by a code. Only the server function reads these.
create table chat_member (
    id uuid primary key default gen_random_uuid(),
    pair uuid not null,
    user_id uuid unique,
    token_hash text not null unique,
    subscription jsonb
);
create table chat_code (
    code_hash text primary key,
    pair uuid not null unique,
    maker uuid not null,
    expires_at timestamptz not null
);
create table chat_message (
    id uuid primary key default gen_random_uuid(),
    pair uuid not null,
    sender uuid not null,
    body text not null check (char_length(body) between 1 and 2000),
    letter boolean not null default false,
    created_at timestamptz not null default now()
);
create index chat_message_pair on chat_message (pair, created_at desc);
alter table chat_member enable row level security;
alter table chat_code enable row level security;
alter table chat_message enable row level security;
