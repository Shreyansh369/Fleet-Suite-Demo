# Runbook

Day-to-day operation of the public demo at `https://fleet-suite-demo.web.app`.
Commands are for Windows Command Prompt, run from the repository folder
(`cd /d %USERPROFILE%\work\Fleet-Suite-Demo`). Every script checks the
target first (sha256 of the project id against `config/demo-project.sha256`)
and always runs a dry run before it asks for the typed project id.

## Free-tier budget

The demo runs on Firebase Spark: per day, 50,000 document reads, 20,000
writes and 20,000 deletes, reset around **midnight Pacific time**.

One reset deletes everything in the demo and writes the dataset again:

| Per reset | Documents |
|---|---|
| Written | about 650 (the product guarantees at most 800) |
| Deleted | the previous dataset plus whatever visitors added (about 650–800) |
| Read | up to about 2,400: listing what to delete, the seed's own verifier, then `demo:verify` |

At one reset every 6 hours (4 a day), with the ceiling of 800:

- writes: 800 × 4 = **3,200 / 20,000** a day (16 %)
- deletes: 800 × 4 = **3,200 / 20,000** a day (16 %)
- reads: about 2,400 × 4 = about **9,600 / 50,000** a day (under 20 %)

A deploy adds one more reset. The rest of the quota is for visitors: each
screen of the app reads tens to a few hundred documents.

## Reset the demo by hand

Before each batch of cold emails (until the scheduled reset is live, D4), and
whenever the data looks vandalised:

```bat
node scripts\local-reset.mjs
node scripts\local-reset.mjs --apply
```

The first command is the dry run: it shows what is in the project and what
would be deleted and written. The second asks you to type `fleet-suite-demo`,
then deletes every document except `settings/instance`, deletes every Auth
account except the two demo accounts, writes the dataset and verifies it.

After D4 you can instead run the **reset-demo** workflow: Actions →
reset-demo → Run workflow (branch `main`).

If a reset fails half-way (exit code 1 after "Seed"), the demo is in an
unknown state: run the reset again. `settings/instance` is never deleted, so
the project stays a demo and the rerun is allowed.

## Rotate the demo password

The demo password is **public by design**: the login screen shows it and
the one-click sign-in fills it in. Rotating it only makes sense if you want
old screenshots or emails to stop working. Three values must stay equal:
`NEXT_PUBLIC_DEMO_PASSWORD_HINT` (built into the site), `DEMO_ADMIN_PASSWORD`
and `DEMO_OPS_PASSWORD` (set on the accounts by the seed).

1. Choose a new password of at least 10 characters.
2. Set it as `NEXT_PUBLIC_DEMO_PASSWORD_HINT` in `config\demo.env.local`
   (the local scripts copy it into both seed passwords) and, after D4, in the
   `demo` environment: variable `DEMO_PASSWORD_HINT` and secrets
   `DEMO_ADMIN_PASSWORD`, `DEMO_OPS_PASSWORD`.
3. Rebuild and redeploy, so the login screen shows the new one:
   `node scripts\local-deploy.mjs` (or Actions → deploy-demo).
4. Reset, so the accounts get it: `node scripts\local-reset.mjs --apply`
   (deploy-demo does this itself).
5. Update `docs/prospect-access.md` and any email template.

Between steps 3 and 4 the one-click sign-in fills in the new password while
the accounts still have the old one; do both steps together.

## A prospect locked or changed a demo account

The seeded accounts cannot be demoted or removed while the instance is in
demo mode (the product's rules enforce it), but a visitor can still change a
password, or Firebase can block an account after many wrong attempts. The
remedy is a reset: it sets both passwords again and deletes every other
account. Run **Reset the demo by hand** above.

## Vandalism

Anything a visitor writes to Firestore is gone at the next reset (every 6
hours after D4). For something offensive on screen now, reset by hand.

Uploaded photos are not removed by a reset: they live in the demo Cloudinary
account. If offensive images are uploaded, delete them in Cloudinary →
Media Library → folder `fleet-suite-demo`. Check that folder now and then;
Cloudinary Free has a fixed monthly credit allowance, so delete old uploads
if usage climbs (Cloudinary → Dashboard).

## Quota exhaustion

**Symptom:** the demo stops loading data; screens show permission or
"quota exceeded" errors; the Firebase console → Usage shows reads, writes or
deletes at the daily limit.

**What happens on Spark:** nothing is billed. Firestore refuses further
operations until the quota resets around **midnight Pacific time**
(08:00 UTC, 13:30 IST, give or take daylight saving). The scheduled resets in
that window fail too; that is harmless, the next one after midnight Pacific
restores the data.

**A bot can exhaust the quota.** App Check is off for this demo (owner's
decision: the product supports reCAPTCHA Enterprise only, and App Check
cannot be enforced on Firestore on Spark without Cloud Functions), and the
web config is public, so anyone can script reads against the project. There
is no free-tier way to stop a determined bot. **The remedy is to wait for the
daily quota reset.** If it keeps happening:

1. Lower the reset frequency to free write and delete quota: change the cron
   in `.github/workflows/reset-demo.yml` from `0 */6 * * *` to
   `0 */12 * * *` (2 a day) by a PR, and change "every 6 hours" in
   `docs/prospect-access.md`.
2. Take the demo offline (below) until the bot gives up, and send prospects
   a screen recording meanwhile.
3. The paid alternative (Blaze, so App Check can be enforced with a backend)
   is outside this demo's free-tier rule; it is the owner's decision.

## Take the demo offline

Hosting stops serving the site; data, rules and accounts stay. Only ever
against the demo project, after the target check:

```bat
node scripts\local-offline.mjs --dry-run
node scripts\local-offline.mjs
```

The second asks you to type `fleet-suite-demo`, then runs
`pnpm exec firebase hosting:disable --project fleet-suite-demo --force`.
Also disable the scheduled reset while offline: Actions → reset-demo → "…" →
Disable workflow.

**Back online:** `node scripts\local-deploy.mjs` (or Actions →
deploy-demo), then re-enable reset-demo.

## Roll back a bad release

Fastest: Firebase console → Hosting → Release history → the previous
release → **Rollback**. Then fix it properly: a PR that sets
`product-version` back to the last good tag; merging it redeploys
(docs/updating.md). Firestore rules and indexes are not rolled back by the
console; the redeploy restores them.

## Scheduled resets stopped

GitHub runs schedules from `main` only, and pauses them in a public
repository after **60 days without any commit**. Actions → reset-demo shows
a banner; click **Enable workflow**. Any commit to `main` also keeps it
alive. When a scheduled run fails, GitHub emails the person who last
changed the workflow's schedule; check Actions → reset-demo now and then.

## Where things are

| Thing | Where |
|---|---|
| Pinned product version | `product-version` |
| Live build's version and commit | `https://fleet-suite-demo.web.app/build-info.json` |
| Local configuration | `config\demo.env.local` (never committed) |
| CI configuration | GitHub → Settings → Environments → `demo` |
| Logins for prospects | `docs/prospect-access.md` |
| One-time console setup | `docs/setup.md` |
