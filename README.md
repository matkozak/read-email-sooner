# read-email-sooner

[Read Email Later](https://www.reademaillater.com/) was a service I used to
drop email newsletters into my Kobo e-reader, via Pocket. Now Pocket is dead,
and Read Email Later seems unlikely to be maintained. Instapaper replaced
Pocket on Kobo readers and has and email-in feature, but as of early 2026, the
emailed articles do *not* sync.

I got tired of waiting so this repo is a tiny, personal re-implementation of
Read Email Later. It runs entirely off the free tier Cloudflare Workers as long
as you bring your own domain.

## How it works

1. Cloudflare Email Routing receives mail at your domain
2. Email Worker parses the message, stores the HTML body in KV
3. Worker POSTs the KV URL to the [Instapaper Simple API](https://www.instapaper.com/api/simple)
4. Instapaper syncs to your e-reader

The fetch handler serves stored articles as plain HTML so Instapaper can
scrape them. Articles auto-expire from KV after a week.

## Setup

You need a domain on Cloudflare with
[Email Routing](https://developers.cloudflare.com/email-routing/) enabled
and an [Instapaper](https://www.instapaper.com/) account.

```sh
git clone https://github.com/matkozak/read-email-sooner
cd read-email-sooner
npm install

# Create a KV namespace — note the ID it prints
wrangler kv namespace create EMAIL_KV

# Edit wrangler.jsonc:
#   - set the KV namespace id to the one you just created
#   - set WORKER_URL to your domain (e.g. https://save.yourdomain.com)

# Store your Instapaper credentials
wrangler secret put INSTAPAPER_USERNAME
wrangler secret put INSTAPAPER_PASSWORD

# Deploy
wrangler deploy
```

Finally, configure an Email Routing rule in the Cloudflare dashboard to
forward mail to this worker.
