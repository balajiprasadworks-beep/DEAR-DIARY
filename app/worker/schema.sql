create table app (
    id integer primary key default 1 check (id = 1),
    owner text,
    setup_code text default (lower(hex(randomblob(16)))),
    vapid text,
    telegram_chat integer,
    telegram_code text
);
insert into app (id) values (1);

create table link_codes (code_hash text primary key, expires_at text not null);

create table device (
    token_hash text primary key,
    subscription text,
    nudge_time text default '21:00',
    previews integer not null default 0,
    recaps integer not null default 1,
    monthly_day integer,
    last_nudge text,
    last_recap text,
    last_hug text
);

create table notes (
    id text primary key,
    body text not null check (length(body) between 1 and 2000),
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    alerted integer not null default 0,
    letter integer not null default 0
);

create table chat_member (
    id text primary key,
    pair text not null,
    user_id text unique,
    token_hash text not null unique,
    subscription text,
    name text
);
create table chat_code (
    code_hash text primary key,
    pair text not null unique,
    maker text not null,
    expires_at text not null
);
create table chat_message (
    id text primary key,
    pair text not null,
    sender text not null,
    body text not null check (length(body) between 1 and 2000),
    letter integer not null default 0,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index chat_message_pair on chat_message (pair, created_at desc);
create table chat_token (
    token_hash text primary key,
    member text not null references chat_member (id) on delete cascade
);
create table chat_entry (
    pair text not null,
    sender text not null,
    day text not null,
    entry text not null,
    primary key (sender, day)
);

create table users (
    id text primary key,
    email text not null unique,
    password_hash text not null,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table sessions (
    token_hash text primary key,
    user_id text not null references users (id) on delete cascade,
    expires_at text not null
);
create table login_attempts (email text primary key, failed integer not null, window_start text not null);
