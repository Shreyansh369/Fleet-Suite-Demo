# Acceptance checklist

Run after **every pin bump** (and after the first deploy) against the live
demo at `https://fleet-suite-demo.web.app`. It proves that the deployed
version works end to end on demo data, that the roles hold, that uploads
stay small, that a reset cleans up, and that the demo is isolated.

Record each run in the **Runs** table at the end, and paste the table
into the PR that moved the pin.

**Rules while testing**
- Synthetic data only: `@example.com` / `@example.test` emails, 555-01xx
  phone numbers, `DEMO-` licence numbers, invented names. Never type real
  personal data.
- Photos: only pictures you made yourself that show no people, faces,
  number plates or documents (for example a drawing saved from Paint, or
  a photo of a plain object). The dataset's own sample licence cards are
  fine. Never use pictures from the internet.
- Book only vehicles whose status is **Available**, and never a second
  future booking on a vehicle that already has one (known limitation S18
  in the product's `docs/stage-1-report.md`).
- Reset when you are done (section 8); the reset deletes everything you
  entered.
- **After a deploy that adds Firestore indexes** (always the first deploy),
  the composite indexes take several minutes to build. Until then some
  screens (Approvals, for example) say "The query requires an index. That
  index is currently building". Wait until Firebase console → Firestore →
  Indexes shows every index **Enabled**, then test. It is a fault only if
  the message persists after that.
- **Testers outside the business's time zone.** The demo business is in
  `America/New_York`. A tester whose device is in another zone (for example
  `Asia/Calcutta`) sees the product's time-zone notice, and the product
  reads date/time **inputs in the device's zone** while it shows times in
  the business's zone (as designed at v0.1.0; product request S20 in
  `docs/product-requests.md`). Judge bookings, extensions and returns by
  their **dates**, not their hours, and do not report hour offsets as
  failures.

The two demo logins are on the login page, under "Try the demo as": the
**Staff** button signs in as **Operations staff**
`demo-ops@fleet-suite-demo.example.com` and the **Admin** button as
**Administrator** `demo-admin@fleet-suite-demo.example.com`. One click
signs in with the shared password; there is no separate **Sign in**
press.

---

## 1. The live build is the pinned version, for the demo project

From the repository folder (Command Prompt):

```bat
node scripts\smoke.mjs --project fleet-suite-demo --version 0.2.1
node scripts\check-target.mjs --project fleet-suite-demo
```

- [ ] `smoke: passed.` (`/` and `/login` answer 200; `/build-info.json`
      names the project, mode `demo`, instance `demo`, version from
      `product-version` without the `v`)
- [ ] `check-target` accepts the project named in the live
      `build-info.json`, i.e. `config/demo-project.sha256` matches the
      deployed project (isolation check, recorded in section 9).

## 2. Banner and logins

Open the site in a private/incognito window.

- [ ] A **demo banner** is visible on the login screen and after signing in.
- [ ] The login screen shows "Try the demo as" with **Admin** and
      **Staff** buttons, and "Password for both: …".
- [ ] One click on **Staff** signs in (no separate **Sign in** press) →
      the dashboard, as Operations staff.
- [ ] Sign out; one click on **Admin** signs in → the dashboard, with
      **Finance**, **Settings**, **Staff** and **Approvals** in the
      navigation.

## 3. Operations walk-through

Signed in as **Operations staff**. Each line names the
`feature-parity.md` row it covers.

| | Step | Parity row |
|---|---|---|
| [ ] | Dashboard shows fleet counts, two overdue rentals, upcoming pickups, an insurance renewal | Dashboard |
| [ ] | **Fleet** → filter *Available* → open a vehicle; search by plate works | Fleet |
| [ ] | **Customers** → create `Test Prospect`, email `test.prospect@example.test`, phone `555-0142`, licence `DEMO-123456`, a country and expiry, and a licence photo (your own picture); search finds it | Customers |
| [ ] | **New booking** for that customer on an **Available** vehicle, 3 days: a quote appears (cheapest daily/weekly mix) | Bookings |
| [ ] | **Checkout** that booking: odometer, fuel, one **photo**, a damage mark, a **drawn signature**, a **payment** → the vehicle shows *Rented*; the agreement opens | Checkout, Payments |
| [ ] | **Extend** that rental by 2 days → re-priced; the extra amount is added | Extension |
| [ ] | **Return** it: fuel, a cleaning charge → the balance due shows on the Payment tab | Return |
| [ ] | **Payment** on the long hire (the rental picked up about 39 days ago): the balance includes the accrued rent; take a payment | Payments |
| [ ] | **Request a cancellation** of another upcoming booking (with a reason) → it says it went to Approvals | Bookings, Approvals |
| [ ] | **Request a daily-rate discount** on a booking (e.g. $10.00 off, with a reason) → charged in full until approved | Discounts |
| [ ] | **Past rental** entry for a customer: recorded; the vehicle keeps its status | Past rentals |
| [ ] | **Expenses** → record one (category, vendor, vehicle, note) | Expenses |
| [ ] | Open a **rental file**: agreement, licence, photos, payments | Agreements & rental file |

## 4. Administrator walk-through

Sign out; one click on **Admin** on the login page.

| | Step | Parity row |
|---|---|---|
| [ ] | **Approvals** lists your cancellation and discount requests, plus the seeded backdated return and payment correction | Approvals |
| [ ] | **Reject** is disabled until a note is typed | Approvals |
| [ ] | Approve the **cancellation** → the booking appears in the cancelled list | Bookings, Approvals |
| [ ] | Approve the **discount** → the message and the booking show the rental days re-priced (seeded DEMO-110: $320.00 → $280.00; on a hire where a weekly or monthly rate is cheaper, the message says the price does not change) | Discounts |
| [ ] | Open an **agreement** → print to PDF works; the approved seeded agreement is frozen | Agreements & rental file |
| [ ] | **Finance** loads: invoiced, received, expenses, margin, outstanding for the month; your expense counts; **open a bill** | Finance, Expenses |
| [ ] | **Settings** screen loads (business name, currency, time zone, terms) | Settings |
| [ ] | **Staff** lists the two demo accounts and the seeded sign-up awaiting approval | Auth & staff |
| [ ] | **Fleet**: the vehicle in *Cleaning* shows two damage marks from its last return; mark it *Available* | Fleet |
| [ ] | (Optional) **Google sign-in** with your own Google account → "pending approval" screen; the reset removes this account | Auth & staff |

## 5. Roles hold

Signed in as **Operations staff**:

- [ ] **Finance** and **Settings** are not in the navigation.
- [ ] Typing `https://fleet-suite-demo.web.app/finance` in the address bar
      does not show finance figures (refused or redirected).
- [ ] The same for `/settings`.
- [ ] **Staff** management is not available.

## 6. Uploads are small and contained

In the demo **Cloudinary** console → Media Library → folder
`fleet-suite-demo`, open the photos you uploaded in section 3:

- [ ] Each is at most **350 KB**.
- [ ] Each is at most **1,600 px** on its longest side.
- [ ] Each is in the folder `fleet-suite-demo` with a random public ID.
- [ ] Only JPEG/PNG/WebP files are there.

Upload at least one large picture (for example a 4,000 × 3,000 drawing
saved from Paint as PNG) to see the browser shrink it.

## 7. Nothing is claimed that does not exist

- [ ] No **refund** action anywhere (refunds are not a feature).
- [ ] No **email delivery receipts or tracking** (not implemented; the
      agreement is sent from the office's own mail).
- [ ] *Import* (`feature-parity.md`) is a command-line script for a
      business's own inventory; it is not part of the demo and is never
      run against it.

## 8. A reset removes what a prospect entered

Note two things you created: the customer `Test Prospect`, and (if you did
the optional step) your Google account. Then:

```bat
node scripts\local-reset.mjs
node scripts\local-reset.mjs --apply
```

(after D4: Actions → reset-demo → Run workflow).

- [ ] The dry run lists the extra documents and Auth users to delete.
- [ ] `--apply` ends with `Done: --reset applied and verified.`
- [ ] **Customers** → search `Test Prospect`: not found.
- [ ] Your Google account can no longer sign in to a workspace (it is
      gone; signing in again only creates a new pending request).
- [ ] Both demo logins still work with the shared password.
- [ ] The booking you checked out is back to the seeded state.

## 9. Isolation

- [ ] `config/demo-project.sha256` matches the project in the live
      `build-info.json` (section 1: smoke test project match plus
      `check-target`).
- [ ] **Demo credentials fail on every production instance.** For each
      Fleet Suite production instance you run (none exists yet at
      v0.1.0), open its login page and try both demo emails with the
      shared password: each must fail ("no account" or "wrong
      password"), and a production build shows no demo banner or demo
      login buttons. Never try this against the original client
      application or its project.

---

## Runs

| Date | Pin | Tester | Sections passed | Notes |
|---|---|---|---|---|
| 2026-12-14 | v0.1.0 | owner (browser checks by Claude in Chrome, normal tab) | **1–9 pass** (roles = §5). §4 agreement PDF passed (owner: 4-page PDF opens, renter signature shows). §6 passed (67 KB / 10 KB uploads; owner: a 4000 × 3000 picture was shrunk to ≤ 1,600 px and ≤ 350 KB; every upload in folder `fleet-suite-demo` with a random name). §8 passed (owner: `local-reset.mjs` dry run listed the QA data, e.g. customers 41 → 40; `--apply` wrote 647 documents, both verifiers held; then 40 customers, no Test Prospect, DEMO-118 back to seed, DEMO-119/120 gone, both logins work). §9: hash matches the live build-info project; demo logins on production not testable yet (no production instance exists), to repeat when one is live | first deploy (D3); waited for indexes; device in Asia/Calcutta (S20). Product bugs S21, S22, S24, S31, S32; smaller issues S23 (layout), S25–S30, S33 (print) in docs/product-requests.md. Cloudinary uploads are not removed by a reset (docs/runbook.md) |
| 2026-12-15 | v0.1.1 | owner (browser checks by Claude in Chrome) | Deploy (D3 flow from the owner's PC): smoke test version 0.1.1, commit 213ed2f8b6f9; reset wrote 646 documents, both verifiers held. Re-run of the fixed items, **all pass**: quick check (Overdue: Dashboard 2, Fleet 2), S21, S22 ($205 = $205), S24, S25, S26, S27, S28a–d, S29, S31, S32. S28e `/staff`: list visible after 2.4 s; `Listen/channel` 200 in 310–358 ms; nothing pending or failed; no console errors; not reproducible, closed. S33 **passed** (owner, 5-page PDF: no banner or notice text, "DEMO — SAMPLE DOCUMENT, NOT VALID" in both headers, no section split); S31 and S32 confirmed on paper; a typed renter name prints "NAME ENTERED, NOT SIGNED" | Test data left until the next reset: customer Chrome Tester; DEMO-119 returned with $205 outstanding; $270 cash rent on DEMO-102; past rental DEMO-120. New requests S35–S52 in docs/product-requests.md (money: S35, S39, S51; integrity: S37) |
| 2026-12-16 | v0.1.2 | owner (browser checks by Claude in Chrome; PDF checked by the owner) | Deployed automatically by `deploy-demo` after the pin PR (#12) was merged (smoke test, reset and verify passed); `build-info` shows 0.1.2. **Pass:** S35, S36, S37, S38, S40, S41, S43, S45, S46 (dates), S47, S51, S52. S50 **passed** (owner's PDF: 3 pages, no banner text, the demo line in both headers; TOTAL $217.00 = Daily $192.00 + Cleaning $25.00; caption "Display — Legal"). S44 accepted (skeletons while loading; figures at 4.21 s and 4.53 s from India, likely network latency; re-measure from a US location). S39 **failed only because of S54**: with the Finance range extended to Dec 16, "Deposit held … $200.00 held" shows correctly. Not checked: "Long-hire rent" casing (no long-hire line visible) | Device in Asia/Calcutta. New requests S54 (Finance range in the device's day; group with S20) and S55 (grey print background); S20 example added (past booking Nov 3 10:00 shows as Nov 2) |

---

## Automation (D4)

Every workflow ran once successfully on 2026-12-15, after `docs/setup.md`
parts E1–G (deploy key, `demo` environment, `protect-main` ruleset with
the required checks `repo-tests` and `verify-pin`, Workload Identity
Federation, `DEMO_AUTOMATION_ENABLED=true`). Pin: v0.1.1.

| Workflow | Trigger | Result | Run |
|---|---|---|---|
| `verify-pin` | push of PR #9's branch | success, about 2.5 min (product checkout through the read-only deploy key, `pnpm verify` with the rules tests, dummy demo build, build-info check, `build:check`) | [run](https://github.com/Shreyansh369/Fleet-Suite-Demo/actions/runs/49553173074/job/152572625471) |
| `deploy-demo` | started by hand on `main` | success, 71 s (WIF login, deploy of rules, indexes and hosting, smoke test, reset, verify) | [run](https://github.com/Shreyansh369/Fleet-Suite-Demo/actions/runs/49554351039/job/152576802059) |
| `reset-demo` | started by hand on `main` | success, 45 s (WIF login, reset, verify) | [run](https://github.com/Shreyansh369/Fleet-Suite-Demo/actions/runs/49555782650/job/152581850379) |

- **WIF:** the deployer service account needed only the six roles in
  `docs/setup.md` F3; no `roles/firebase.viewer`, and no key exists
  (`keys list` returned 0 items).
- **Schedule:** Actions → reset-demo shows the schedule `0 */6 * * *`,
  enabled. The 60-day rule and the monthly check are in `docs/runbook.md`.
- **Test data:** the `deploy-demo` reset removed the data left by the
  v0.1.1 run (customer Chrome Tester, DEMO-119, the DEMO-102 payment,
  DEMO-120).
- From now on, the demo resets every 6 hours without the owner; the local
  `local-reset.mjs` stays available for a reset between runs.
