# Requests for Fleet-Suite-Production

This repository never changes the product (CLAUDE.md, rule 2). When the
demo shows something the product should change, it is written up here
for the owner to carry over to the Fleet-Suite-Production session. The
demo moves to the tag that contains the change (docs/updating.md).

Numbers continue the product's own list (`docs/stage-1-report.md` at
v0.1.0 ends at S19).

| Id | Status | Found | Request |
|---|---|---|---|
| S20 | open: for the Stage 2 list | 2026-12-14, D3 acceptance of v0.1.0 | Parse form date/time inputs in the business time zone, not the device zone |
| S21 | open: **bug** | 2026-12-14, D3 | Return form: the default return time is below the input's minimum, so "Complete return" is blocked |
| S22 | open: **bug (money)** | 2026-12-14, D3 | Payment tab: "Outstanding before fees" leaves out return charges |
| S23 | open: layout (not a bug) | 2026-12-14, D3 | Agreement: more space between each signature label and the next signature line |
| S24 | open: **bug (reporting)** | 2026-12-14, D3 | Finance: a past rental is counted by the date it was recorded, not the rental's dates |
| S25 | open: minor | 2026-12-14, D3 | Finance: long-hire rent is labelled "Rental Extension" |
| S26 | open | 2026-12-14, D3 | Fleet: Rented/Overdue can be set by hand and then disagree with the rentals (Fleet Overdue 1, dashboard Overdue 2) |
| S27 | open | 2026-12-14, D3 | Staff: the administrator's own row offers Suspend |
| S28 | open: UX | 2026-12-14, D3 | Screen fixes: customer save message, checkout payment fields, return damage icon, Extend preview, Staff load time |
| S29 | open: demo data | 2026-12-14, D3 | Demo dataset: two customers share each of two names |
| S30 | open: optional | 2026-12-14, D3 | Login: demo account cards sign in directly in one click |
| S31 | open: **bug** | 2026-12-14, D3 (PDF) | Agreement never names the business (displayName/legalName) |
| S32 | open: **bug** | 2026-12-14, D3 (PDF) | Agreement odometer labels ignore the distance unit default |
| S33 | open: print | 2026-12-14, D3 (PDF) | Agreement print: banner over page 1, sections split across pages, no demo marking |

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
