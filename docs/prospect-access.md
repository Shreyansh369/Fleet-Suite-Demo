# Prospect access

What to send a prospect, and what they can and cannot do in the demo.
Everything here matches the product version pinned in `product-version`
(v0.2.0) and its `docs/feature-parity.md`. When the pin moves, check this
page against the new version's `docs/demo-integration.md` (its "Suggested
5-minute tour") and update it in the same PR.

---

## The demo

**URL:** https://fleet-suite-demo.web.app

**Logins.** The login page has a button for each demo account. One click
fills in the email and the shared password, then the visitor presses
**Sign in**. The password is shown on the login page itself, so it is not
repeated here or in emails (when it is rotated, nothing here goes stale).

| Role | Email | Can |
|---|---|---|
| Operations staff | `demo-ops@fleet-suite-demo.example.com` | Bookings, checkout, return, payments, customers, fleet, expenses; cancellations and discounts become requests for an administrator |
| Administrator | `demo-admin@fleet-suite-demo.example.com` | Everything operations staff can, plus Approvals, Finance, Staff and Settings |

Operations staff cannot open Finance or Settings: the menu hides them, and
the screens and the database refuse them.

**The data resets every 6 hours**, at 00:00, 06:00, 12:00 and 18:00 UTC
(7 PM, 1 AM, 7 AM and 1 PM in New York in winter; 05:30, 11:30, 17:30
and 23:30 in India). GitHub sometimes starts a reset up to about 30
minutes late. A reset deletes everything visitors entered and restores
one invented business, *Demo Car Rental Co.*, with 24 vehicles, 40
customers and its bookings, rentals, requests and expenses. A visitor
who is signed in at a reset may need to reload the page.

---

## A 5-minute tour

It uses only flows that work in the pinned version.

1. **Sign in as Operations staff.** The dashboard shows the fleet counts,
   the rentals out (two of them overdue) and the upcoming pickups.
2. **Book an Available vehicle.** Fleet → filter **Available** → pick one
   that is still Available (other visitors may have booked some) → book it
   for a few days for a new customer with invented details. Book each
   vehicle once: do not add a second future booking to a vehicle that
   already has one.
3. **Check it out.** Odometer, fuel, a damage mark on the diagram, a drawn
   signature and a payment at checkout. The vehicle moves to Rented, and
   the agreement opens from the rental file.
4. **Take a payment, then return the vehicle.** On the Payment tab, take
   a payment (the long hire that is overdue shows rent accrued since its
   paid-through date). Then return the new rental with a cleaning charge;
   the balance shows on the Payment tab.
5. **Sign out and sign in as Administrator.** Approvals holds a
   cancellation, a backdated return, a daily-rate discount and a payment
   correction. Approve the discount and open the booking: it is re-priced.
   A rejection needs a note. If Approvals is empty, another visitor got
   there first — make a discount request as Operations staff (Bookings →
   daily-rate discount) and approve it as Administrator.
6. **Finance.** Invoiced, received, expenses, margin and outstanding for
   the period; open a bill and print it (the browser's Print, or Save as
   PDF).
7. **Settings.** The business's name, logo, contact details, currency,
   time zone, payment methods and agreement terms. Changes here apply to
   every visitor until the next reset, so look rather than save.

---

## Good to know

- **Time zone.** Times are shown in the demo business's time zone,
  New York (`America/New_York`). A visitor in another zone sees a notice;
  dates and times they type are read in their own device's zone, so the
  hours can look shifted. Judge bookings, extensions and returns by their
  **dates**. (Product request S20.)
- **Shared and public.** Other visitors use the same demo at the same
  time and can see and change what you enter. **Do not enter real
  personal data**: use invented names, `@example.com` emails and
  555-01xx phone numbers.
- **Photos.** Uploaded pictures are **not** deleted by the reset. Upload
  only pictures you made yourself that show no people, faces, documents or
  number plates.
- **Quota.** The demo runs on free tiers. If it reports that a quota is
  exhausted, the quota renews around midnight Pacific time
  (`docs/runbook.md`).

**What the demo does not do** (not features of Fleet Suite at this
version; do not suggest otherwise):

- Refunds: there is no refund function.
- Email delivery tracking: an agreement can be printed or handed to the
  office's own email program, and nothing records its delivery.
- Online payments: payments are recorded by staff (cash, card, check and
  other methods); no card is charged.
- Customer self-booking: Fleet Suite is the staff's application; customers
  do not book or sign in.

---

## Text for a cold email

Plain text, ready to paste. Replace the last line's bracket with your
own sign-off.

```text
Fleet Suite is a web application for small vehicle-rental businesses: fleet, customers, bookings, checkout and return, payments, approvals and finance in one place.

Demo: https://fleet-suite-demo.web.app
Logins (the password is shown on the login page):
- Operations staff: demo-ops@fleet-suite-demo.example.com
- Administrator: demo-admin@fleet-suite-demo.example.com

A 5-minute tour:
- As Operations staff, look at the dashboard, then book a vehicle that is Available.
- Check it out: odometer, fuel, a damage mark and a drawn signature.
- Take a payment, then return the vehicle with a cleaning charge.
- Sign in as Administrator and approve the discount request in Approvals.
- Open Finance, print a bill, and look through Settings.

The demo is shared with other visitors and resets every 6 hours, so please use invented details only. Times are shown in New York time.

If you have questions or would like a walkthrough, reply to this email.
[Your name]
```
