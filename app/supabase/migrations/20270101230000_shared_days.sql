-- Days a person chose to share, and the name the other one sees.
alter table chat_member add column name text;
create table chat_entry (
    pair uuid not null,
    sender uuid not null,
    day date not null,
    entry jsonb not null,
    primary key (sender, day)
);
alter table chat_entry enable row level security;
