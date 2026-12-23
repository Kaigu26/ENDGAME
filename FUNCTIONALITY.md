# ENDGAME - Time Tracker

Track a GRE preparation plan one activity at a time. The tracker uses India Standard Time (IST) for history, daily totals and partner comparisons.

## Daily workflow

1. Open settings and set your goal, dates, daily targets and score weights. Enter targets in minutes. A zero target skips that goal.
2. Tap an activity to start it. Selecting another activity ends the previous interval immediately. Tapping the active activity again switches to Misc. Tapping Misc while it is already active leaves it running.
3. In History, add a missed switch or edit its time or activity. Each switch runs until the next one. Deleting a switch extends the previous interval to the next switch. Check the neighbouring times after a correction.
4. Review the day, week or full plan. Use the activity breakdown to see where time went. Set an in-app reminder in settings.

For example, starting study at 09:00, switching to work at 10:30 and stopping at 11:00 records 90 minutes of study and 30 minutes of work. Misc starts at 11:00.

## Planning and scoring

- Add custom activities, remove unused buttons or restore them in settings. Saving plan changes recalculates reports while preserving recorded switches.
- Set date-specific study targets for commitments. A holiday skips work and a rest day skips the gym target.
- The three study categories contribute to one study total. Each scored goal earns up to its weight. The daily score scales earned points against available points to a maximum of 100. Extra time in one category cannot make up for a missed goal in another.
- Intervals crossing midnight are split across IST dates for reporting. Practice days are unscored. Exam-day revision appears separately from the preparation goal.

## Accountability partner

Create an invitation and have the other person join with the code. The partner view shows study totals, streaks, weekly comparisons and completed daily scores. The live ranking compares the fraction of each person's study target achieved. Both participants need a positive target for a ranking.

Turning off live sharing still shares completed daily results after midnight IST. Use **Stop sharing for both** to end the connection.

## Sync and CSV backups

Use the same signed-in account across devices. The tracker keeps a local journal of switches and syncs changes with the server. Check the save status before moving to another device.

In History, choose **Download CSV** for a snapshot. Where supported, select a backup folder on each computer and set the interval in settings. The CSV contains activity, start and end in IST, duration in seconds, status, snapshot time and switch ID. A running interval ends at the snapshot time in that export. Store these files privately.

## Source guide

| Area | Files |
| --- | --- |
| Timer, history and reports | `app/tracker.tsx`, `app/model.ts` |
| Settings and partner comparisons | `app/preferences.tsx`, `app/partner.tsx` |
| Backups | `app/archive.tsx` |
| Account and sync endpoints | `app/profile/route.ts`, `app/api/route.ts` |
| Database schema and migrations | `db/`, `drizzle/` |

The app uses React, TypeScript, vinext, ChatGPT authentication and Cloudflare D1. Use Node.js 22.13 or later. Install dependencies with `npm ci` and start development with `npm run dev`. Account sync and partner features require a configured authentication environment and a migrated D1 database bound as `DB`. A GitHub copy does not include the hosted database or deploy a live site.
