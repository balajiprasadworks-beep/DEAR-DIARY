-- One account, several browsers: each keeps its own token, so linking one never unlinks another.
create table chat_token (
    token_hash text primary key,
    member uuid not null references chat_member (id) on delete cascade
);
insert into chat_token (token_hash, member) select token_hash, id from chat_member on conflict do nothing;
alter table chat_token enable row level security;
