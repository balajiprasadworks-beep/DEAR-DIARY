alter table public.app add column telegram_chat bigint, add column telegram_code text;
alter table public.device add column last_hug timestamptz;
