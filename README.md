# Operation Iron Soldier

Personal 180-day transformation app for home (bodyweight) and gym training. Installable web app (PWA), works offline, stores everything on the device. No backend, no accounts, no subscriptions, no tracking.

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

## Look and feel

Midnight navy, brass and parchment, set in Saira (with Saira Stencil for mission names), both bundled under the SIL Open Font License. The Soldier is the app's coach: a small mascot who wears your current rank (helmet and chevrons, then an officer's beret, then a General's cap), shows the ribbons of your latest medals, and reacts to your day. After every mission a celebration screen shows the XP you earned, your streak, new records and medals, and your progress to the next rank.

## Start date

Day 1 is chosen on the setup screen (a Monday). If day 1 has passed and nothing has been trained yet, the Command screen offers to move day 1 to the coming Monday in one tap. Profile has Start again: pick a new Monday, with or without deleting what was logged (measurements, photos, your foods and settings always stay).

## Home or gym

Every training day has a home plan and a gym plan. Pick your usual place and a place per weekday in Profile, or switch on the day itself. The gym plan uses barbells, dumbbells, cables and machines with extra work for the lats, triceps, shoulders and biceps. Weighted lifts use double progression: same weight and one more rep each time, and once every set reaches the top of the range the weight goes up by the exercise's step. You log weight and reps per set; the app shows what you did on the same set last time.

## Rank, muscle map, orders and medals

- Strength rating 0 to 1000 per exercise: five standards (beginner, novice, intermediate, advanced, elite) worth 200 points each, shown as metals: Iron, Bronze, Silver, Gold, Platinum, Diamond, each in three steps. Bodyweight exercises use your best set; weighted lifts use your estimated one-rep max (Epley, at most 15 reps counted) divided by your bodyweight on that day. Standards are adjusted when the profile says female.
- Each muscle takes the best rating of the exercises that train it; the muscle map colours the front and back view by level. The overall rating is the average of ten main muscle groups.
- Ten ranks from Recruit to General. A promotion needs both the strength rating and the service XP of the rank. XP comes only from logged things: missions, Sunday recovery, assessments, personal records, daily orders, one extra quick mission per day.
- Daily orders (mission, protein, water, check-in and one rotating order such as the Monday weigh-in) tick themselves off from what you log.
- 37 medals for service, discipline, combat, strength and campaign milestones, each with the date you earned it.
- "You against your past self" compares your best sets and body measurements with four weeks ago.

## Workouts

Rest and timed holds run on a ring timer, and the Soldier stands next to it. Barbell lifts show the plates for each side of a 20 kg bar, and the first working set of a compound lift shows a warm-up ramp. Optional voice cues read out the next set when a rest ends, where the device supports speech.

## Quick missions

Choose 10, 20, 30 or 45 minutes, a focus and home or gym; the app builds a workout from exercises you can do there, have unlocked and that do not load an area you reported pain in. It can replace the day's mission or be logged as an extra session. None are offered on Sundays.

## Food barcodes

In Nutrition, Scan barcode reads the barcode from a photo on the device (the browser's own reader where available, otherwise the bundled ZXing library). Only the barcode number is sent to Open Food Facts, a free public food database, to look up the values per 100 g; the product is then saved on the device. Products that are missing can be entered from the label and are kept with their barcode.

## Meal photo estimates

In Nutrition, Photo of a meal sends a photo of your plate to Claude (Anthropic's model `claude-opus-5-5`, through the official `@anthropic-ai/sdk`, bundled into `js/vendor/anthropic-sdk.mjs`) with your own Claude API key. Claude returns each food with an estimated weight, calories and macros; you can change the grams or untick items before anything is logged. The key is stored only on the device and is never written into a backup file; the first photo asks for your permission before anything is sent, and the app does not keep the photo. Each photo uses a few cents of API credit.

## Reminders with buttons

Reminders name the day's mission, minutes and place, and use today's logged numbers (protein left, water on pace). Some carry buttons: Start mission, +250 ml and +500 ml of water, Photo of a meal. On Android they show the Soldier's picture.

## Android app

The same app is packaged as an Android app (Capacitor, separate project). It adds alarms that fire with the app closed, a rest countdown on the lock screen and a home-screen widget with the day, mission, streak and rank.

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

The test suite is kept on the development computer and is not part of the published repository. It needs Python with Playwright (`pip install playwright`) and uses the Microsoft Edge installed on Windows. Start `node serve.mjs` first. Covers onboarding, every route and control, home and gym plans with weights, quick missions, barcode scanning, ranks, orders and medals, calendar progression, the full workout flow with rest timers, circuits, assessments, the Sunday protocol, notification scheduling and denial, measurements, charts, photos, nutrition, recovery, the plan editor, equipment upgrades, backup and restore, offline use and the 390 px mobile layout.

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
js/ranks.js, orders.js, medals.js         strength ratings, ranks and XP, daily orders, medals and past-self comparison
js/quick.js, barcode.js, widget.js        quick mission generator, barcode reading and food lookup, Android widget data
js/data/exercises.js, demos.js, muscles.js  exercise library, demonstration keyframes, muscles and strength standards
js/vendor/zxing.min.js                    ZXing barcode reader (@zxing/library 0.21.3, see ZXING-LICENSE.txt)
js/vendor/anthropic-sdk.mjs               Anthropic SDK 1.17.0 bundled for the browser (see ANTHROPIC-SDK-LICENSE.txt)
js/mascot.js, coach.js, anatomy.js        the Soldier, his daily line, and the muscle map figures
js/gym.js, foodphoto.js                   plates and warm-up sets, meal photo estimates
fonts/                                    Saira and Saira Stencil (OFL.txt)
js/views/*.js                             one file per screen
```
