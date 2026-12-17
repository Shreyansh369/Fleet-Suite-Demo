# Requests for Fleet-Suite-Production

This repository never changes the product (CLAUDE.md, rule 2). When the
demo shows something the product should change, it is written up here
for the owner to carry over to the Fleet-Suite-Production session. The
demo moves to the tag that contains the change (docs/updating.md).

Numbers continue the product's own list (`docs/stage-1-report.md` at
v0.1.0 ends at S19). S34 is the product's own (a `users` rules item it
found while making v0.1.1), so this list goes on at S35.

**v0.1.1** (pinned since 2026-12-15) contains the fixes for S19 and
S21–S33; the acceptance re-run of 2026-12-15 (docs/acceptance.md) checked
them on the live demo.

**v0.1.2** (pinned from 2026-12-16) contains the fixes for S35–S41,
S43–S47, S50, S51 and S52 (its CHANGELOG and `docs/v0.1.2-report.md`).
The acceptance run of 2026-12-16 (docs/acceptance.md) checked them on
the live demo.

| Id | Status | Found | Request |
|---|---|---|---|
| S20 | Stage 2 (not in v0.1.1) | 2026-12-14, D3 acceptance of v0.1.0 | Parse form date/time inputs in the business time zone, not the device zone |
| S21 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 | Return form: the default return time is below the input's minimum, so "Complete return" is blocked |
| S22 | **fixed in v0.1.1**, verified 2026-12-15 ($205 = $205) | 2026-12-14, D3 | Payment tab: "Outstanding before fees" leaves out return charges |
| S23 | fixed in v0.1.1 (CHANGELOG); not re-checked | 2026-12-14, D3 | Agreement: more space between each signature label and the next signature line |
| S24 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 | Finance: a past rental is counted by the date it was recorded, not the rental's dates |
| S25 | **fixed in v0.1.1**, verified 2026-12-15 (casing: S46) | 2026-12-14, D3 | Finance: long-hire rent is labelled "Rental Extension" |
| S26 | **fixed in v0.1.1**, verified 2026-12-15 (see also S37) | 2026-12-14, D3 | Fleet: Rented/Overdue can be set by hand and then disagree with the rentals (Fleet Overdue 1, dashboard Overdue 2) |
| S27 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 | Staff: the administrator's own row offers Suspend |
| S28 | **fixed in v0.1.1**, verified 2026-12-15; Staff load time not reproducible (2.4 s), closed | 2026-12-14, D3 | Screen fixes: customer save message, checkout payment fields, return damage icon, Extend preview, Staff load time |
| S29 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 | Demo dataset: two customers share each of two names |
| S30 | **done in v0.2.0** (UI-5, "Try the demo as" Admin/Staff), checked in the v0.2.1 code; product doc fix requested (below) | 2026-12-14, D3 | Login: demo account cards sign in directly in one click |
| S31 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 (PDF) | Agreement never names the business (displayName/legalName) |
| S32 | **fixed in v0.1.1**, verified 2026-12-15 | 2026-12-14, D3 (PDF) | Agreement odometer labels ignore the distance unit default |
| S33 | **fixed in v0.1.1**, verified 2026-12-15 (5-page PDF) | 2026-12-14, D3 (PDF) | Agreement print: banner over page 1, sections split across pages, no demo marking |
| S35 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15, v0.1.1 re-run | The scroll wheel over a focused number input changes its value (25.00 → 24.99) |
| S36 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Success messages appear at the top of the page while the user is at the bottom |
| S37 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | A vehicle with an active rental can be set to Available/Maintenance from Fleet, bypassing the return |
| S38 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Cancelled-bookings list shows device-zone times first, business-zone times on revisit |
| S39 | fixed in v0.1.2 (not a money bug); "$200.00 held" verified 2026-12-16 once the range covers today (S54) | 2026-12-15 | Checkout asked for a $200 deposit; Finance shows Deposit Held $0.00 |
| S40 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Payment Amount and past-booking "Rental charged" don't pre-fill from the computed figure |
| S41 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Past-booking payment methods omit Check; should use the business's till methods |
| S42 | Stage 2 | 2026-12-15 | Phone numbers are not normalised on save |
| S43 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | The agreement window's top is clipped under the demo banner |
| S44 | in v0.1.2, accepted 2026-12-16 (skeletons; figures at 4.2–4.5 s from India); re-measure from the US | 2026-12-15 | Dashboard KPIs show "—" for 5–9 s on first load |
| S45 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Required fields without a marker; browser bubbles instead of inline errors |
| S46 | **fixed in v0.1.2**, verified 2026-12-16 (dates; "Long-hire rent" casing not checked) | 2026-12-15 | Small alignment, truncation and casing issues |
| S47 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15 | Clipping and horizontal scroll at ~1078 px; input font size below 768 px |
| S48 | deferred (design decision) | 2026-12-15 | Breakpoints, mobile tables, visual refresh, dead auth CSS |
| S49 | Stage 2 (policy) | 2026-12-15 | Early-return billing as a business setting |
| S50 | **fixed in v0.1.2**, verified 2026-12-16 (3 pages) | 2026-12-15, v0.1.1 PDF | Keeping sections whole leaves large blank areas; the agreement is now 5 pages |
| S51 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15, v0.1.1 PDF | Agreement Date in follows the extension, but its charges stay at checkout ($135 printed, $205 owed) |
| S52 | **fixed in v0.1.2**, verified 2026-12-16 | 2026-12-15, v0.1.1 PDF | Owner signature caption nests parentheses |
| S53 | deferred (design; decide with S48) | 2026-12-16 | The app asks for the Inter font but never loads it, so most visitors see a fallback font |
| S54 | open: **bug (time zone)**; group with S20 | 2026-12-16, v0.1.2 run | Finance's date range ends at the device's "today", not the business's, so today's entries are hidden |
| S55 | open: print | 2026-12-16, v0.1.2 PDF | The app's grey page background prints below the agreement on page 3 |

## S20 — parse date/time inputs in the business time zone

**Seen:** on the live demo (business zone `America/New_York`) from a device
in `Asia/Calcutta`. The product shows its time-zone notice: times are shown
in the business's zone, but the booking, extension and return forms read
the date/time a person types in the **device's** zone.

**Why it matters:** a business's staff all work in its zone, but a manager
travelling, or the business's own remote staff (and every demo visitor
outside the US), would enter a pickup or return time that is stored hours
off from what they meant. Dates can shift by a day near midnight.

**Requested:** interpret every date/time input in the business's time zone
(`settings` time zone), so what is typed is what is stored and shown;
keep the notice. Covered by tests with a device zone different from the
business zone.

**Example (D3):** a pickup typed as Dec 15, 10:00 on a device in
`Asia/Calcutta` was stored and shown as Dec 14, 11:30 PM New York time.

**Seen on the printed agreement (D3, same device):** the booked pickup
printed as **11:30 PM**, while the checkout on the same day printed as
**12:34 PM**. The pickup was typed and converted from the device zone;
the checkout time is the real moment it happened.

**Seen again (v0.1.2 run, 2026-12-16, same device zone):** a past
booking typed as Nov 3, 10:00 shows as **Nov 2** in History, again
because the typed time is read in the device's zone. Finance's date range
has a related problem (S54).

**Demo impact until then:** testers outside the business zone judge
bookings by dates, not hours (docs/acceptance.md). Not a blocker for the
demo.

---

The following were found in the first acceptance run of the live demo
(2026-12-14, v0.1.0, desktop Chrome, a device in `Asia/Calcutta`; all data
invented). File and line pointers are at tag v0.1.0, read only.

## S21 — return form blocked by its own default time (bug)

**Seen:** on **Return**, the pre-filled return time is one minute before
the earliest time the field accepts (its minimum rounds up to the next
minute). "Complete return" does nothing but show the browser's small
validation hint; moving the time forward one minute works.

**Requested:** the default is never below the minimum (compute both from
the same rounded "now"); show an inline error instead of relying on the
browser's hint. Test: open Return and complete it without touching the
time.

## S22 — payment summary leaves out return charges (bug, money)

**Seen:** after a return with a $25.00 cleaning charge, the list of rentals
with a balance showed **$121.00** due, but the Payment tab's "Outstanding
before fees" showed **$96.00**.

**Code:** the summary shows `selectedPayableRental.outstandingCents`
(`components/reservation-composer.tsx`, around line 6979).

**Requested:** one outstanding calculation for the list and the summary,
including return adjustments. Test: return with a charge, then both views
show the same amount.

## S23 — space between signature labels and signature lines (layout)

**First reported** as the staff member's name under the renter's
signature. **Checked by the owner on a saved PDF (D3): not a bug.** The
renter's drawn signature sits above **RENTER SIGNATURE**, and the staff
member's name sits above **OWNER SIGNATURE**. Because each label is
close to the next signature line, the staff name reads as if it belongs
to the renter's label.

**Requested:** more vertical space between each signature label and the
next signature line, so every name or signature clearly belongs to the
label under it. Code: `components/agreement-sheet.tsx`, around lines
850–890 at v0.1.0.

## S24 — Finance counts a past rental on the day it was recorded (bug, reporting)

**Seen:** a past rental for Nov 1–3 ($100.00), recorded on Dec 14, appeared
in a Finance report for Nov 30 – Dec 14.

**Code:** `recordPastRental` (`lib/services/firestore-client.ts:13172`)
writes ledger lines whose `occurredAt` Finance filters on.

**Requested:** a past rental's charges and payments count on the rental's
own dates (or an explicit business date), not the recording time. Test: a
past rental outside the report's range is not counted.

## S25 — long-hire rent labelled "Rental Extension" (minor)

**Seen:** the $270.00 rent taken on a long hire is listed in Finance as
"Rental Extension". **Requested:** its own label, for example "Rent".

## S26 — Fleet status can contradict the rentals

**Seen:** the Fleet status list lets staff set a vehicle to *Rented* or
*Overdue* by hand. The Fleet page showed **Overdue 1** while the dashboard
(derived from rentals) showed **Overdue 2**.

**Requested:** *Rented* and *Overdue* only through checkout and the derived
due date, not by hand; one source for the overdue count on both screens.

## S27 — Suspend offered on the administrator's own row

**Seen:** Staff shows a Suspend button on the signed-in administrator's own
account (not pressed). `feature-parity.md` says an administrator cannot
act on themselves. **Requested:** hide the self-actions, and keep (and
test) the rule that refuses them.

## S28 — screen fixes (UX)

- **Customers:** after saving, the success message is off-screen at the
  top and the form stays open, so nothing seems to happen. Scroll it into
  view or close the form.
- **Checkout payment:** the *Credit card* option shows as a large empty
  circle, and the card fields stay visible when *Cash* is selected.
- **Return:** a damage mark recorded at checkout shows a delete icon; marks
  carried from checkout should not be deletable at return (only a repair in
  Fleet clears them).
- **Extend:** show the current return date and the extra cost before
  submitting.
- **Staff:** the list took about 10 seconds to load with 3 accounts.

## S29 — duplicate customer names in the demo dataset

**Seen:** two customers named *Avery Dunmore* and two named
*Blake Kingsley* (`scripts/demo/data.ts`). **Requested:** unique invented
names, so a prospect searching finds one person.

## S30 — one-click demo sign-in (optional)

**Today, as designed:** a demo account card fills in the email and the
shared password; the visitor then presses *Sign in*
(`docs/demo-integration.md`, suggested tour). **Optional request:** sign in
directly on the click. A contract change for the demo only if the login
flow's behaviour changes.

**Done in v0.2.0 (UI-5):** "Try the demo as" **Admin** / **Staff** sign
in on the click (`components/login-form.tsx` calls the form's own
sign-in from `onPick`; checked at v0.2.1). **Doc fix requested:** the
product's `docs/demo-integration.md` at v0.2.1, "Suggested 5-minute
tour" step 1, still says "one click on the login page fills in the email
and password; then press Sign in". Please change it to say one click
signs in. This repository's docs already describe the one-click flow.

---

The following were found on the agreement saved as a PDF (owner, D3,
2026-12-14, a 4-page PDF from Chrome's "Save as PDF").

## S31 — the agreement never names the business (bug)

**Seen:** the agreement header shows the product logo and the contact
line, but never the business's `displayName` or `legalName`. The
document doesn't say which business the renter contracts with.

**Requested:** print the business's legal name (falling back to its
display name) in the agreement header, and again beside **OWNER
SIGNATURE**. Code: `components/agreement-sheet.tsx` (the header around
line 200 and the signature block around line 884 at v0.1.0). Test: an
agreement renders the settings' legal name in both places.

## S32 — odometer labels ignore the distance unit default (bug)

**Seen:** the agreement labels read **KM OUT / KM IN / TOTAL KM**.

**Code at v0.1.0:** `components/agreement-sheet.tsx`, around line 192:
the unit is "miles" only if `agreement.odometerOut.unit === "mi"`, and
otherwise always "km". It never falls back to
`settings.distanceUnitDefault` (`lib/settings/defaults.ts`).

**Requested:** labels follow the unit recorded at checkout; when none is
recorded, use `settings.distanceUnitDefault`. Test: one agreement with
the unit recorded as miles, and one with no unit and a "mi" default,
both print miles.

## S33 — agreement print layout and demo marking (print)

**Seen:** the on-screen demo banner prints over page 1, and section boxes
split across page breaks.

**Requested:**
- In print, hide on-screen banners and notices (the demo banner, the
  time-zone notice and similar).
- In demo mode only, print one small line in the agreement header:
  **"DEMO — SAMPLE DOCUMENT, NOT VALID"**.
- Use `break-inside: avoid` on the agreement's sections, so no box
  splits across pages.

Test: a print-media check (for example Playwright `emulateMedia({ media:
"print" })`) that the banner is hidden and the demo line appears only in
demo mode.

---

The following were found in the acceptance re-run of v0.1.1 on the live
demo (2026-12-15, browser checks by Claude in Chrome for the owner; all
data invented). They are not in v0.1.1.

## S35 — the scroll wheel changes money inputs (bug, money)

**Seen:** with a number input focused, turning the mouse wheel over it
changed the value: a cleaning charge of 25.00 became 24.99 without the
user noticing.

**Requested:** the wheel never changes a money or odometer input (for
example, blur on wheel, or a text input with `inputmode="decimal"` and
explicit parsing). Applies to every money and odometer field. Test: a
wheel event over each such focused input leaves its value unchanged.

## S36 — success messages appear off-screen

**Seen:** "Booking confirmed", "Return completed", "Payment recorded" and
"Record past booking" render at the top of the page while the user is at
the bottom, so nothing visible happens. (S28 fixed this for the customer
form only.)

**Requested:** one pattern for every success message: shown where the
user is (a toast, or scrolled into view), on every form.

## S37 — a rented vehicle can be made Available from Fleet (bug, integrity)

**Seen:** a vehicle that is Rented or Overdue (it has an active rental)
can be set to Available or Maintenance from the Fleet status selector,
which bypasses the return. S26 stopped setting Rented/Overdue by hand;
this is the reverse direction.

**Requested:** refuse a status change on a vehicle with an active rental,
in the Firestore rules and in the screen; only the return frees it.
Tests: a rules test (the change is refused, an administrator included) and
an e2e check that the selector is disabled.

## S38 — cancelled-bookings times change zone on revisit

**Seen:** the cancelled-bookings list first showed a time in the device
zone (Dec 10, 1:44 PM IST), then in the business zone (3:14 AM) when
revisited. Relates to S20.

**Requested:** always format in the business zone, including the first
render.

## S39 — deposit taken at checkout, not shown in Finance (investigate, money)

**Seen:** checkout showed a $200.00 deposit due; Finance shows Deposit
Held $0.00 for DEMO-119 and DEMO-104.

**Requested:** find out whether the deposit is not recorded, recorded
under another heading, or not counted by Finance; then make checkout and
Finance agree. Test with a checkout that takes a deposit.

## S40 — payment amounts don't pre-fill

**Seen:** the Payment tab's Amount and the past booking's "Rental charged"
start empty, although the computed rent or total is known.

**Requested:** pre-fill them with the computed figure, still editable.

## S41 — past-booking payment methods omit Check

**Seen:** the past-booking form offers fewer payment methods than the till
(no Check). **Requested:** use the business's enabled till methods.

## S42 — phone numbers are not normalised (Stage 2)

Phone numbers are stored as typed. Deferred to Stage 2.

## S43 — agreement window clipped under the demo banner

**Seen:** the top of the agreement window is hidden under the demo banner.
**Requested:** offset the window (or the banner) so its top is visible.

## S44 — dashboard KPIs blank for 5–9 s on first load

**Seen:** on first load the dashboard KPIs show "—" for 5 to 9 seconds.

**Requested:** investigate the load path (which reads, in what order, and
whether one waits on another), fix what is slow, and show skeleton
placeholders while loading. Compare with the Staff finding in S28 (one
measurement there pointed at the connection, not the query).

## S45 — required fields and error messages

**Seen:** some required fields have no required marker (Issuing country,
Extension note), and errors appear as the browser's own bubbles.
**Requested:** mark every required field, and show inline errors.

## S46 — small layout issues

- The discount Reason input sits lower than "USD off".
- The checkout card fields are misaligned.
- The customer form's close X is on a line of its own.
- Dashboard dates are cut off ("Dec 15, 20…").
- "Long-Hire Rent" on screen vs "Long-hire rent" in the code and
  CHANGELOG: pick one casing.

## S47 — responsive layout

- At about 1078 px the fifth Finance KPI card is clipped with a
  horizontal scroll, and History clips its Status column. No page should
  scroll horizontally between 1024 and 1440 px.
- Below 768 px, inputs must use a font size of at least 16 px, so iOS
  doesn't zoom in on focus.

## S48 — layout system (deferred; design decision later)

Consolidate the 13 CSS breakpoints, show tables as row cards on phones,
a visual refresh, and remove the dead generations of auth CSS. Deferred
until the owner decides on the design.

## S49 — early-return billing (Stage 2, policy)

An early return bills the full booked (or extended) days. Make
early-return billing a business setting. Deferred to Stage 2.

---

The following were found on the agreement printed from v0.1.1 (owner,
2026-12-15, a 5-page PDF of DEMO-119). S31, S32 and S33 passed on paper;
a typed renter name prints "NAME ENTERED, NOT SIGNED", as designed.

## S50 — the printed agreement has large blank areas (print)

**Seen:** since S33 keeps every section whole across page breaks, the
agreement prints on 5 pages, with page 1 half empty.

**Requested:** aim for 3–4 pages. Let the vehicle section and the
gas/charges section share a page, reduce vertical spacing in print, and
keep `break-inside: avoid` only on small boxes (signature blocks, single
rows), not on long sections. Keep the S33 print test, and add a page-count
check to it.

## S51 — agreement dates and charges disagree after an extension (bug, money)

**Seen:** DEMO-119's agreement shows **Date in 12/19**, the extended
return date, but its charges list only Daily $135.00. There's no
extension (+$45.00) and no Detailing/cleaning ($25.00), and the TOTAL is
$135.00 while $205.00 is owed.

**Code at v0.1.1** (`lib/services/firestore-client.ts`): the agreement's
`dateIn` is taken from the live rental, `toIso(rental.expectedReturnAt)`
(around lines 2453 and 4192), which an extension moves; its `charges` are
read from the agreement's stored `charges` (around line 2330), which are
written at checkout and not updated by an extension or a return. So
one half of the agreement follows the rental and the other half doesn't.

**Requested:** dates and charges must agree. Either:
- the printed agreement reflects extensions and return charges (the
  owner's preference), while the frozen approved version stays
  unchanged; or
- it stays the checkout contract and does not move its dates.

Decide from the original design in the code (what the approved, frozen
version is meant to record), document the decision in the product's
docs, and test it: an agreement printed after an extension and a return
with a charge shows dates and a total that match what is owed (or, for
the second option, the checkout date and total).

## S52 — owner signature caption nests parentheses (wording)

**Seen:** the caption renders "Demo Car Rental Co. (Demo Car Rental
Company (sample business))".

**Code at v0.1.1:** `businessNameLine` (`lib/agreement.ts`, around line
253) returns `` `${displayName} (${legalName})` ``, and the demo's legal
name itself ends in parentheses.

**Requested:** "Demo Car Rental Co. — Demo Car Rental Company (sample
business)", that is, the display name, an em dash, then the legal name.
Test with a legal name that contains parentheses.

---

## S53 — the Inter font is requested but never loaded (design, deferred)

**Seen:** the app's styles ask for the Inter font, but nothing loads it,
so most visitors (on Windows, where Inter is not installed) see a
fallback font.

**Requested:** decide deliberately, together with S48 (layout system):
either self-host Inter (for example `next/font/local`, which serves the
font from the app's own origin and keeps the Content Security Policy as
it is), or switch on purpose to a system font stack and drop the Inter
request. Deferred until the owner decides on the design.

---

The following were found in the acceptance run of v0.1.2 on the live
demo (2026-12-16, browser checks by Claude in Chrome for the owner, and
the owner's PDF check; device in `Asia/Calcutta`).

## S54 — Finance's date range uses the device's "today" (bug, time zone)

**Seen:** the Finance screen's default date range ends at the device's
local "today" (Asia/Calcutta) instead of the business's (America/New_York).
Today's DEMO-118 entries (checkout, deposit, extension, adjustment,
payment) were hidden until "To" was set to Dec 16 by hand. With the
range extended, the deposit line read "$200.00 held" correctly (S39).

**Requested:** compute the bounds of every Finance range, the default and
a custom one, with `zonedDayBounds` in the business's time zone, so a
day means the business's day whatever the device's zone. Group with S20
(date/time inputs in the business zone). Test: with a device zone ahead
of the business zone, entries made in the business's "today" appear in
the default range.

## S55 — grey background printed under the agreement (print)

**Seen:** on page 3 of the printed agreement, the app's grey page
background prints below the agreement card.

**Requested:** a white page background in print (for example the `body`
and app containers set to white under `@media print`). Extend the print
test to check the background colour.
