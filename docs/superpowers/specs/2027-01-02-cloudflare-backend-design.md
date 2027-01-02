# Move the Dear Diary backend from Supabase to Cloudflare

## Intent

Replace Supabase with another backend and bring all its data across. The free
Supabase plan pauses projects and allows only two active ones, which left the
app's server features offline.

**Done means:** the app works against Cloudflare, every exported row is present
there, existing phones stay linked, and people can sign in.

**Not in scope:** new features, moving the web app off its current host, moving
diary entries off the phone. Do not delete the Supabase project.

## Approaches

| Option | Trade-off | Decision |
|---|---|---|
| Cloudflare Worker + D1 + cron | One place, no inactivity pause; data and passwords need converting | **Chosen** |
| Neon + Vercel functions | Same Postgres; a 5-minute timer exceeds free compute hours | Rejected |
| Firebase | Largest rewrite; scheduled jobs need a paid plan | Rejected |

## Starting point

Build from commit `3ee46a3`. It matches the deployed function and includes
`chat_token`. The default branch was one commit behind it when this was written.

## Design

- **API:** one Worker that takes the same `POST {action}` requests and returns
  the same replies. `chat.ts`, `schedule.ts` and `telegram.ts` keep their logic.
- **Database:** D1 (SQLite), same tables and column names. UUIDs and timestamps
  become text, booleans 0/1, JSON text. Keep the checks, keys and cascade.
- **Timer:** a Cron Trigger every 5 minutes replaces `pg_cron` and `pg_net`, so
  `cron_secret` and the public `cron` action go away.
- **Sign-in (replaces Supabase Auth):** a `users` table holding the existing IDs
  and bcrypt password hashes, and a `sessions` table holding hashed random
  tokens. Actions for sign in, sign out and change password. Limit repeated
  failed sign-ins.
- **Web app:** new API address; remove `@supabase/supabase-js`. Anyone signed in
  on `/send` signs in once more.
- **Push:** keep the existing VAPID key pair so subscriptions stay valid.
- **Secrets:** `TELEGRAM_BOT_TOKEN` set on the Worker by the owner. It cannot be
  read out of Supabase.

## Data

The export holds the `app` row (without `cron_secret`), `device`, `notes`,
`link_codes`, `chat_member`, `chat_token`, `chat_code`, `chat_message`,
`chat_entry`, and each account's ID, email, password hash and creation time.
Left behind: Supabase login sessions, logs and internal tables. Storage and
Vault were empty.

The export file holds private data and is never committed. Import it with a
script, then compare per-table row counts and content fingerprints.

## Risks to test first

1. **bcrypt CPU time.** A free Worker request gets 10 ms of CPU. Try verifying
   in a Durable Object. If that fails, ask the owner before choosing between
   password resets and a paid plan.
2. **`web-push` on Workers.** Try it with `nodejs_compat`; otherwise use a
   library built on Web Crypto.

## Switching over

1. Deploy the Worker and D1, import, verify.
2. Test sign-in, notes, chat, push and the timer.
3. Ship the web app change.

Supabase stays paused, so nothing new is written there and the export stays
current. If it is woken before the switch, export again.

## Needed from the owner

A Cloudflare account and an API token, and the Telegram bot token.
