# Ember · Independent phone review (R17)

**Status — not run.** Use a physical phone and a new tester once the disposable hosted shift is available. A desktop rehearsal can catch wording issues but cannot close this gate. Never use real beneficiary data. Record only anonymous observations.

## Before the session

1. Record the release SHA, OS, browser, viewport, theme, connection and date. Check HTTPS, login and sign-out. Keep separate volunteer, pickup point, coordinator and shelter sessions. Use separate browser profiles or devices to avoid account overlap.
2. Seed a fresh synthetic trip with 30 blankets at Lotus, demand for 30 at Dawn and room for 20 at Lake. Verify the volunteer can carry 30. Use fresh test assignments for each participant.
3. Hand the participant the volunteer session. Give the other roles to the facilitator until needed. Read only the relevant task below, without pointing to controls. Ask the participant to say what they expect to happen.

## Task cards

**Volunteer** — You can deliver 30 blankets from Lotus to Dawn. Take responsibility for that trip. Tell me when you think you can leave.

**Facilitator only** — Check that 30 are held. Confirm pickup as Lotus staff. Hand the tester the Dawn session.

**Shelter** — Your team now needs only 10 blankets in total. Update the request. What do you think will happen to the remaining blankets?

**Facilitator only** — Accept Lake as a second stop in the volunteer session. Keep the tester in the Dawn session.

**Shelter** — Ten blankets have arrived at Dawn. Record what arrived and show how you know it was recorded.

**Facilitator only** — Confirm the remaining 20 as Lake staff. Verify 30 delivered, zero carried and one receipt per stop. Repeat separately with the detour declined and verify 10 delivered and 20 returned.

## Observation sheet

| Task | Completed without help | Elapsed time | Hesitation or wrong turn | Intervention | Fix and retest |
| --- | --- | --- | --- | --- | --- |
| Claim | Pending | — | — | — | — |
| Edit | Pending | — | — | — | — |
| Receipt | Pending | — | — | — | — |

Afterward ask what felt uncertain and whether the tester could distinguish reserved, carried and received quantities. Record both assisted and unassisted results. Do not describe this as field validation.

## Device checks for Developer 1

- Test both themes, portrait and landscape, increased text size, glare, keyboard focus, accessible control names and the software keyboard covering confirmation controls.
- Exercise location permission denial and manual coordinates, map tile failure, offline navigation, reconnect and sign-out. Verify protected pages after reopening the browser.
- With Developer 2, interrupt a response on a disposable shift. Reconcile the original command key and verify a single audit event before continuing.
- Record defects, severity, owner, updated SHA and repeat results in [test results](TEST_RESULTS.md). Keep tokens, account identifiers and precise locations out of evidence.
