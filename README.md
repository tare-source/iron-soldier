# Operation Iron Soldier

Personal 180-day bodyweight transformation app. Installable web app (PWA), works offline, stores everything on the device. No backend, no accounts, no subscriptions, no tracking.

## Run it

```
node serve.mjs
```

Open http://localhost:8140. Any static web server works; the app is plain HTML, CSS and JavaScript modules with no build step.

## Use it on your phone

Service workers, installation and notifications need HTTPS. To use the app on a phone, put this folder on any HTTPS static host (GitHub Pages, Netlify, Cloudflare Pages), open the address on the phone and install it:

- Android (Chrome): menu, Install app.
- iPhone (Safari): Share, Add to Home Screen. Notifications on iPhone only work from the Home Screen app.

Files to publish: `index.html`, `manifest.webmanifest`, `sw.js`, `css/`, `js/`, `icons/`. Do not publish `tests/` or `serve.mjs` (they are harmless, just unnecessary).

Your data stays in that phone's browser storage. Export a backup regularly (Profile, Backup); you can encrypt it with a passphrase.

## The campaign

- You enter your starting weight, height, age and day 1 on the setup screen; no personal values are stored in the code. Day 180 and the final assessment (the day after) follow from day 1.
- Monday Iron Chest, Tuesday Iron Back, Wednesday Iron Legs, Thursday Commando, Friday Muscle War, Saturday Hell Circuit, Sunday recovery. Sundays never get a hard workout.
- Six phases: Foundation (days 1–28), Intensification (29–63), Muscle Development (64–91), Special Forces (92–119), Iron Discipline (120–154), Final Campaign (155–180). Phase 1 is exactly the plan you specified.
- Recovery weeks 9, 17, 22; taper in week 26. Baseline assessment on day 6, midpoint on day 90, final the day after day 180.
- Progression comes from your logged results: each set's target is last time + 1 rep (+5 s for holds) within the range. Harder variations unlock only after you hit their target on the easier one. Two sessions below the range in a row and the app suggests the easier variation.
- Pain reports flag and skip every exercise that loads that area. Low readiness (sleep, energy, soreness) switches on reduced volume.
- Pausing freezes the day counter and moves the end date back; history is kept.

## Reminders

Reminders are scheduled on the device and respect training days, Sundays, pauses and tasks already done (a reminder whose task is finished is skipped; each fires at most once).

- They are delivered while the app is open or running in the background.
- On Android with the app installed, Chrome may also wake the app in the background (Periodic Background Sync) to deliver due reminders, as often as the browser allows.
- For alarms that fire even when the app is completely closed, use Reminders, Download calendar file (.ics) and import it into the phone calendar.
- If notifications are blocked, reminders appear as banners inside the app.

Web apps cannot schedule guaranteed alarms while fully closed without a push server; the calendar export covers that case without one.

## Test mode

Add `?today=2027-02-27` to the address to run the app as if it were that date (a banner shows while active). `?today=off` returns to the real date.

## Tests

```
python tests/e2e.py
```

The test suite is kept on the development computer and is not part of the published repository. It needs Python with Playwright (`pip install playwright`) and uses the Microsoft Edge installed on Windows. Start `node serve.mjs` first. Covers onboarding, every route and control, calendar progression, the full workout flow with rest timers, circuits, assessments, the Sunday protocol, notification scheduling and denial, measurements, charts, photos, nutrition, recovery, the plan editor, equipment upgrades, backup and restore, offline use and the 390 px mobile layout.

## Structure

```
index.html, manifest.webmanifest, sw.js   app shell, install manifest, offline cache and background reminders
css/app.css                               the whole visual system
js/main.js, router.js, pwa.js             boot, routing, install and update handling
js/db.js, store.js                        IndexedDB storage and in-memory state
js/campaign.js, program.js, history.js    180-day calendar, training programme and progression, records
js/workout.js                             workout session engine (timestamps, resumes after reload)
js/notifications.js                       reminder scheduling and delivery
js/nutrition.js, recovery.js              targets, food database, readiness and pain guidance
js/backup.js, charts.js, figure.js        backup/restore and .ics, SVG charts, exercise demonstration rig
js/data/exercises.js, demos.js            exercise library and demonstration keyframes
js/views/*.js                             one file per screen
```
