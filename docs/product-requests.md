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

**Demo impact until then:** testers outside the business zone judge
bookings by dates, not hours (docs/acceptance.md). Not a blocker for the
demo.
