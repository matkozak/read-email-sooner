# read-later: Email → Instapaper via Cloudflare Workers

## Context

Pocket is dead, and Read Email Later (reademaillater.com) is unlikely to be maintained.
Instapaper has email-in but doesn't sync to Kobo readers. We recreate the core flow:
receive email → store HTML → add to Instapaper → syncs to Kobo.

Personal-use service, no user management needed.

## Language: TypeScript (not a choice)

`workers-rs` does not support the `email` event handler (open issues #274/#446, unresolved).
You'd need raw `wasm_bindgen` FFI to bind to the JS email event — defeating the purpose.
TypeScript gets first-class email handler, `postal-mime`, and R2 bindings out of the box.

## Architecture

```
Email → Cloudflare Email Routing → Email Worker
  → parse MIME (postal-mime)
  → extract HTML body (or wrap text in <pre>)
  → try Instapaper /bookmarks/add with content= param (no storage needed)
  → if that fails: store in R2 at /{uuid}.html, submit that URL instead
```

Worker also serves R2 objects via `fetch()` handler for the fallback path.

## Project Structure

```
read-later/
  src/
    index.ts          -- email() + fetch() handlers
    mime.ts            -- postal-mime wrapper
    instapaper.ts      -- API client with content-first / R2-URL fallback
    oauth.ts           -- OAuth 1.0a HMAC-SHA1 signing (Web Crypto, ~50 lines)
  wrangler.toml
  package.json
  tsconfig.json
```

## Key Decisions

1. **Content-first, R2-fallback**: Try Instapaper's `content` param (sends HTML inline,
   no storage needed). Fall back to R2 URL if it fails (size limits undocumented).
2. **Hand-roll OAuth 1.0a**: Only one endpoint to sign. ~50 lines using `crypto.subtle`
   (HMAC-SHA1). Avoids a dependency for minimal code.
3. **Minimal HTML processing**: Pass email HTML as-is. Instapaper's readability engine
   handles extraction. Sanitization/ad-filtering is a future concern.
4. **R2 serving via Worker**: The `fetch()` handler serves `/{uuid}.html` from R2.
   UUID provides unguessability. No separate domain needed.

## Dependencies

Runtime: `postal-mime` (zero-dep MIME parser for Workers/browser)
Dev: `wrangler`, `@cloudflare/workers-types`

## Configuration

`wrangler.toml`:
- R2 bucket binding (`read-later-emails`)
- `R2_PUBLIC_URL` var (Worker's own URL for constructing public links)

Secrets (via `wrangler secret put`):
- `INSTAPAPER_CONSUMER_KEY`, `INSTAPAPER_CONSUMER_SECRET`
- `INSTAPAPER_TOKEN`, `INSTAPAPER_TOKEN_SECRET`

## Pre-requisites (manual, one-time)

1. Request OAuth consumer key at instapaper.com (human-reviewed, may take days)
2. xAuth token exchange via curl to get long-lived access token
3. Cloudflare Email Routing: route `readlater@yourdomain.com` → this Worker
4. Create R2 bucket `read-later-emails`

## Implementation Order

1. Scaffold project (`npm create cloudflare@latest`)
2. `oauth.ts` — OAuth 1.0a signing (testable in isolation)
3. `instapaper.ts` — API client
4. `mime.ts` — email parsing
5. `index.ts` — wire it all together
6. `wrangler.toml` — bindings and routes
7. R2 lifecycle rule: auto-delete after 7 days (Instapaper fetches immediately)

## Verification

- `wrangler dev` supports email Workers locally — POST raw `.eml` files to
  `/cdn-cgi/handler/email` to trigger the handler
- Test OAuth signing against known test vectors
- Forward a real newsletter and verify it appears in Instapaper
- Check Kobo sync after Instapaper processes the article
