# App decisions

| Decision | Reason | Revisit when |
| --- | --- | --- |
| A1 · Private training accounts alongside an isolated demo | Let users experience sign-up while keeping role selection out of private shifts | Real identity facade is available |
| A2 · One responsive web app | Share route revisions, controls and accessibility behavior | Native functionality is required |
| A3 · Independent source runs | Preserve source-specific custody, expiry and returns | Per-leg pickup custody is designed and verified |
| A4 · Receiver confirmation | Preserve institutional accountability without beneficiary photos or location history | A supplementary code is approved and tested |
| A5 · No automatic detour | The volunteer must review the changed itinerary | Keep explicit consent in future versions |
| A6 · Volunteer by default | Avoid assigning coordinator privileges on ordinary registration | Hosted onboarding and approval are verified |
| A7 · Named counters share an existing hub | Preserve verified route edges and keep separate balances | Validated coordinates, hours and travel data become available |
| A8 · Freeze on discrepancy | Retain the original ledger and show the reported count | Audited supervised recounts are available |
| A9 · Explicit cancellation, return and incident | Keep custody until staff attest a return | An approved transfer process exists |

A10 · v1.2 extends A7. Use separate coordinate and synthetic networks until a verified road service is available. A11 · Retain A8 freezes until the owning point recounts and a different role approves the same version. Preserve all custody and reservation balances.

A12 · Use a client-side draft and a labelled demo address. No message storage or email service. Revisit only if a monitored inbox is approved.

18 December · f665583 adopted Ember and “Keep the warmth going.” The [theme guide](BRAND.md) records the warmer palette, new flame mark and refreshed icons. Service paths and storage contracts are unchanged.

## Client readiness · 2af60e8

Registration no longer falls back to login. Denied reads remove the shift view. Packaging checks the expected scope and return paths. The tenfold request reminder only affects confirmation text. See [local evidence](TEST_RESULTS.md) and the [remaining gates](RELEASE_CHECKLIST.md).
