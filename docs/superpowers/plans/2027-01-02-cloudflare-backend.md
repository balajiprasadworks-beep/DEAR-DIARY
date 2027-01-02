# Cloudflare Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dear Diary runs on Cloudflare with all its Supabase data.

**Architecture:** One Worker serves the same `POST {action}` API. A small adapter gives D1 the query-builder calls `index.ts` and `chat.ts` already use, so their logic stays. A Durable Object does bcrypt; a Cron Trigger runs reminders.

**Tech Stack:** Cloudflare Workers, D1, Durable Objects, Wrangler, `bcryptjs`, `web-push`, Vitest, `node:sqlite` (tests).

**Spec:** `docs/superpowers/specs/2027-01-02-cloudflare-backend-design.md`

## Global Constraints

- Base commit includes `3ee46a3`.
- Same action names, reply shapes, status codes and error wording as `app/supabase/functions/api/`.
- Same table and column names. UUIDs and timestamps are text (`new Date().toISOString()` form), booleans 0/1, JSON text.
- Keep the existing VAPID key pair.
- Never commit the export file, tokens or password hashes. Test data is invented.
- Do not delete the Supabase project or `app/supabase/`.
- Free Cloudflare plan. A paid plan or password resets need the owner's yes.

## Review Focus

1. Repeated wrong passwords: after 10 failures in 15 minutes for one email, reply 429 (Task 2).
2. Email typed with capitals or spaces: signs in to the same account (Task 2).
3. Password over 72 bytes, where bcrypt silently truncates: rejected with 400 (Task 2).
4. Timer firing twice in the same window: one push only (Task 3).
5. Expired or revoked session on `/send`: back to the sign-in form, no stuck page (Task 6).

---

### Task 1: Database adapter and schema

**Files:**
- Create: `app/worker/schema.sql`, `app/worker/db.ts`, `app/worker/db.test.ts`, `app/worker/tsconfig.json`
- Modify: `app/package.json`

**Interfaces:**
- Produces: `database(d1: D1Database): { from(table: string): Query }`. `Query` supports `select, insert, update, delete, eq, neq, gt, is, order(col, {ascending}), limit, single, maybeSingle` and resolves to `{ data, error }`.

- [ ] **Step 1:** Install `wrangler`, `@cloudflare/workers-types` (dev), `bcryptjs`, `web-push@3.6.7`.
- [ ] **Step 2:** `schema.sql`: the tables `app`, `link_codes`, `device`, `notes`, `chat_member`, `chat_code`, `chat_message`, `chat_token`, `chat_entry` from `app/supabase/migrations/`, with the same keys, checks, defaults, the `chat_message` index and the `chat_token` cascade. No `cron_secret`. Add:
  - `users(id text primary key, email text not null unique, password_hash text not null, created_at text not null)`
  - `sessions(token_hash text primary key, user_id text not null references users(id) on delete cascade, expires_at text not null)`
  - `login_attempts(email text primary key, failed integer not null, window_start text not null)`
- [ ] **Step 3:** Failing tests in `db.test.ts`, running `schema.sql` on `node:sqlite` behind a minimal D1 shim:
  - insert into `notes` then `.select().single()` returns a UUID `id`, `letter === false`, ISO `created_at`
  - `device.subscription` object round-trips; `previews` returns as boolean
  - `delete().eq().gt().select()` returns the deleted rows, and `[]` the second time
  - `update().eq().is("vapid", null)` changes nothing once set
  - `maybeSingle()` on no rows gives `data: null, error: null`
  - a 2001-character note gives a non-null `error`
- [ ] **Step 4:** Run `npx vitest run worker/db.test.ts`. Expected: FAIL.
- [ ] **Step 5:** Write `db.ts`. Bound parameters only; table and column names checked against `^[a-z_]+$`. Convert booleans and JSON by column name; generate `id` with `crypto.randomUUID()` for `notes`, `chat_member`, `chat_message`.
- [ ] **Step 6:** Run again. Expected: PASS. Commit.

### Task 2: Accounts and sessions

**Files:**
- Create: `app/worker/auth.ts`, `app/worker/passwords.ts`, `app/worker/auth.test.ts`

**Interfaces:**
- Consumes: `database()`.
- Produces:
  - `type Hasher = { hash(p: string): Promise<string>; verify(p: string, h: string): Promise<boolean> }`
  - `class Passwords extends DurableObject` implementing `Hasher` with `bcryptjs` (cost 10)
  - `createUser(db, hasher, email, password): Promise<{ id: string } | { error: string }>`
  - `signIn(db, hasher, email, password): Promise<{ token: string; userId: string } | { error: string; status: 400 | 429 }>`
  - `userFrom(db, token): Promise<string | null>`
  - `signOut(db, token): Promise<void>`
  - `changePassword(db, hasher, token, password): Promise<{ ok: true } | { error: string; status: 400 | 401 }>`

- [ ] **Step 1:** Failing tests:
  - a `$2a$10$` hash of an invented password verifies
  - `" Name@Example.com "` signs in to `name@example.com`
  - duplicate email: error `A user with this email address has already been registered`
  - password over 72 bytes: status 400
  - 10 wrong passwords, then the right one: 429; after 15 minutes: succeeds
  - expired session: `userFrom` is `null`; sessions last 180 days
  - change to the same password: error containing `different`
  - change succeeds: other sessions die, the current one lives
- [ ] **Step 2:** Run `npx vitest run worker/auth.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Store SHA-256 of session tokens, never the token.
- [ ] **Step 4:** Run again. Expected: PASS. Commit.

### Task 3: Worker, push and timer

**Files:**
- Create: `app/worker/index.ts`, `app/worker/push.ts`, `app/worker/cron.ts`, `app/worker/index.test.ts`, `app/worker/wrangler.jsonc`
- Move: `chat.ts`, `chat.test.ts`, `schedule.ts`, `schedule.test.ts`, `telegram.ts` from `app/supabase/functions/api/` to `app/worker/` (copy, keeping the originals)

**Interfaces:**
- Consumes: Tasks 1 and 2.
- Produces: new actions `signIn {email,password} -> {token, userId}`, `signOut`, `changePassword {password}`, each using `Authorization: Bearer`. `runReminders(db, push, now: Date): Promise<string[]>`. `sendPush(subscription, vapid, payload): Promise<"sent" | "gone" | "failed">`.

- [ ] **Step 1:** Failing tests: `config` returns the stored public key; `send` without the owner's session is 401; `register` with a valid code creates a user and links a phone only when none is linked; `cron` action is 404; `runReminders` twice at the same time pushes once.
- [ ] **Step 2:** Run `npx vitest run worker`. Expected: new tests FAIL.
- [ ] **Step 3:** Port `index.ts`. `TELEGRAM_BOT_TOKEN` comes from `env`, so `telegram(token, method, body)`. `sendPush` uses `webpush.generateRequestDetails` then `fetch`; VAPID subject is the web app's URL (`env.APP_URL`).
- [ ] **Step 4:** `wrangler.jsonc`: D1 binding `DB`, Durable Object `PASSWORDS` with a SQLite class migration, cron `*/5 * * * *`, `nodejs_compat`.
- [ ] **Step 5:** Tests pass; `npx tsc -p worker` is clean.
- [ ] **Step 6:** Risk check in `npx wrangler dev`: sign up, sign in, and send one push to a local stub endpoint. Expected: both succeed. If `web-push` fails to load, replace it with a Web Crypto library. Commit.

### Task 4: Import script

**Files:**
- Create: `app/worker/import.mjs`, `app/worker/import.test.mjs`

**Interfaces:**
- Produces: `toSql(dump): string` and `compare(dump, rows): string[]` (differences, empty when equal). CLI: `node worker/import.mjs <export.json>` writes SQL to stdout.

- [ ] **Step 1:** Failing tests with an invented dump: quotes, emoji and newlines survive a load into `node:sqlite`; `auth_users.encrypted_password` becomes `users.password_hash`; emails are lowercased; timestamps become `toISOString()` form; `compare` reports a changed message body.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Insert parents first (`users`, `chat_member`, then `chat_token`).
- [ ] **Step 4:** Run. Expected: PASS. Load the real export into local D1; `compare` returns `[]`. Commit.

### Task 5: Deploy and import

Needs from the owner: a Cloudflare account, an API token (secure form, host `api.cloudflare.com`), the account ID, and the Worker's `workers.dev` host allowed on this session's network.

- [ ] **Step 1:** `wrangler d1 create dear-diary` (region Asia-Pacific); put its ID in `wrangler.jsonc`.
- [ ] **Step 2:** `wrangler d1 execute dear-diary --remote --file worker/schema.sql`, then `wrangler deploy`.
- [ ] **Step 3:** Import the export with `--remote`; delete the temporary SQL file. `compare` on the remote rows returns `[]`.
- [ ] **Step 4:** Owner runs `wrangler secret put TELEGRAM_BOT_TOKEN` or adds it in the Cloudflare dashboard.
- [ ] **Step 5:** On the deployed Worker, create a throwaway account, sign in, then delete it. The owner confirms an existing password works. If CPU limits fail it, stop and ask.
- [ ] **Step 6:** Check the Cron Trigger logs show a successful run. Commit.

### Task 6: Point the web app at Cloudflare

**Files:**
- Create: `app/src/session.ts`, `app/src/session.test.ts`
- Modify: `app/src/api.ts`, `ProfileGate.tsx`, `PasswordSettings.tsx`, `SendPage.tsx`, `chat.ts`, `app/package.json`, `app/README.md`

**Interfaces:**
- Consumes: the Worker URL from Task 5 and Task 3's actions.
- Produces: `API_URL` in `api.ts`; `ownerSession(): string`, `saveSession(token)`, `clearSession()`, `endOnUnauthorized(error): boolean` in `session.ts`.

- [ ] **Step 1:** Failing tests: `endOnUnauthorized(new ApiError("Sign in first.", 401))` clears the stored token and returns `true`; a status 0 (offline) error keeps it.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Only `/send` stores a session; other screens use the token once. Remove `@supabase/supabase-js`. Change "in Supabase" on `/send` to "in Cloudflare".
- [ ] **Step 4:** `npm test && npm run build`. Expected: PASS. `grep -ri supabase app/src` prints nothing.
- [ ] **Step 5:** Commit and push. On the Vercel preview the owner checks: sign in, Us chat, send a note, an alert.
- [ ] **Step 6:** Switch over by merging the PR (owner's decision).
