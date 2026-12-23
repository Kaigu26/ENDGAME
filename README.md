# ENDGAME - Time Tracker

A study planner for people fitting exam preparation around a full-time job.

**[Try the interactive demo](https://endgame-time-tracker.mirroredgecko256.chatgpt.site)** · [Functionality guide](FUNCTIONALITY.md) · [Demo source](demo/)

I built ENDGAME with AI assistance while preparing for the GRE. I wanted to know whether I could still hit my study target after work, exercise and sleep. A stopwatch could tell me how long I had studied. To answer the question, I also needed to see how much of the day was already spoken for.

![A running Quant session alongside today's targets and remaining time](docs/timer.jpg)

## Try it in a minute

1. Switch from **Quant** to **Verbal**. Tap Verbal again to send unplanned time to **Misc**.
2. Open **History** and correct a start time. The adjacent durations change together.
3. Go to **Reports → Week** to see how the day fits into the study plan.
4. Open **Partner** and compare progress against each person's own target.

The demo starts with 12 previous days of sample activity and a simulated study partner. All changes stay in memory and disappear on refresh. No account is required. The demo has no connection to the private tracker, its database or real invitations.

## Product decisions

| Problem | Design decision |
| --- | --- |
| Forgetting to stop a timer | Store each activity switch once. The next switch closes the previous interval. |
| A missed entry distorts the whole day | Allow corrections in the timeline and recalculate affected reports. |
| A long study session can hide missed sleep | Cap each goal's contribution to the daily score. Show the remaining time budget separately. |
| Partners have different schedules | Compare the fraction of each person's study target reached. Make live sharing optional in the full app. |

![Partner view with a target-based leaderboard, weekly comparison and completed scores](docs/partner.jpg)

## How it works

The React interface uses a shared [TypeScript model](app/model.ts) for event reconciliation, midnight boundaries, weighted scores and CSV export. All reporting uses India Standard Time.

The [full application](app/) syncs a local journal with authenticated server routes backed by Cloudflare D1. The [demo build](demo/build.mjs) uses the same screens and calculations with an [in-memory data source](demo/sample.ts). Folder backups are disabled in the demo. Manual CSV download remains available.

## Run the demo locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run demo
```

Open `dist/index.html` in a browser. Run `npm test` for the automated tests covering timing, corrections, scoring, sync, partner consent and exports.

For the hosted app, see [development notes](DEVELOPMENT.md). The source contains example settings and placeholders. It excludes live records, account identifiers and deployment credentials.
