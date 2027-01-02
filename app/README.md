# Dear Diary

A private gratitude journal that runs as a Home Screen web app.

- Entries stay on the phone (`localStorage`). Back them up from Settings.
- A Cloudflare Worker (`worker/`, D1 database) holds notes, accounts, chats, shared days, the push address and reminder times.
- `/send` is the page for writing notes.
- `supabase/` is the previous backend, kept until the switch is confirmed.

```bash
npm install && npm test && npm run build
```

Deploy the server with `npx wrangler deploy -c worker/wrangler.jsonc`.
