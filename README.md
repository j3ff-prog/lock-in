# Lock in

Installable web app with daily reminders, hosted free on a Cloudflare Worker.

## Deploy (about 5 minutes)

You need Node 20 or newer and a Cloudflare account.

    cd lock-in
    npm install
    npx wrangler login
    npm run deploy

The first deploy creates the storage (KV) for you. If it asks you to choose a
workers.dev subdomain, pick any name. It then prints your app's address, like
https://lock-in.yourname.workers.dev

## On your phone

1. Open the address in Chrome (Android) or Safari (iPhone).
2. Install it: "Install app" / "Add to Home screen". On iPhone, do this before turning on reminders.
3. Open the app, go to Settings, tap "Turn on reminders", then "Send a test".

Reminders are sent on the hour. New schedules can take about 15 minutes to start after the first deploy.

## Good to know

- Your log stays on your phone. Clearing browser data deletes it, so export a backup sometimes.
- Cloudflare stores only your phone's push address and your reminder hours.
- Edit the training plan in public/plan.js, then run `npm run deploy` again.
