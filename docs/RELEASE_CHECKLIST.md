# Developer 1 release checklist · 18 December 2026

**Local app candidate 2af60e8. End-to-end release remains open.** Seven numbered stages (01–07) have local evidence, four are partial and stage 08 depends on hosted inputs. This tally does not estimate percentage of effort. The [test record](TEST_RESULTS.md) and [scope limits](KNOWN_ISSUES.md) distinguish local evidence from production readiness.

| Stage | Status | Owner and work remaining | Evidence required to close |
| --- | --- | --- | --- |
| 00 · Contract | Partial | Both developers compare the v1.2 hash, fixtures, actor and tenant rules, error bodies, change plan and identity adapter. | Record both approvals and the agreed revision. |
| 08 · Connect | Blocked | Developer 2 clears cost eligibility, supplies the HTTPS API, storage transactions, hosted registration, assignment and auth adapter plus public configuration. Developer 1 builds the configured web ZIP and checks callback, protected deep links, role denial, renewal, sign-out and expiry. | Both sessions use the same hosted backend and verify a claim and its receipt. An intercepted response is insufficient. |
| 09 · Polish | Partial | Developer 1 tests a physical phone, keyboard and contrast on the candidate. Give an independent new tester the unprompted claim, edit and receipt task in the [R17 phone review](PHONE_REVIEW.md). Record hesitation, fix defects and freeze the candidate. | Device, browser, observations, final measurements and retest results. |
| 10 · Verify | Partial | Developer 1 drives all five isolated scenarios and negative cases on the hosted environment. Developer 2 compares persisted balances, authorization, audit events, idempotency and cleanup. Check mapped sites, concurrent reconciliation, stale writes and wrong actors. | Redacted results for R1–R22 by environment, including 201/409 with one event, delivered 30 and carried zero, and the alternative delivered 10 with 20 returned. Both owners review. |
| 11 · Release | Partial | Both owners integrate branches and confirm cost and cleanup ownership. Developer 1 checks the merged checkout, final URLs, mobile access, documentation and submission bundle. Preserve the local fallback and label any cloud footage accurately. | Release SHA, masked evidence, video under 180 seconds, working access instructions, backup and both sign-offs. Publishing the source does not complete the hosted release. |

## Already available

* [Desktop Contact Us](contact1366.png), [mobile Contact Us](contact360.png), [mapped routes](sites1366.png), [local walkthrough](../demo/ember.mp4) and [Developer 2 instructions](DEVELOPER_2_HANDOFF.md).
* Hosted package scan and local builds. The web ZIP marked awaiting-adapter is incomplete by design.
* Contact Us uses hello@ember.example as requested. It only prepares or copies a draft. Email delivery, a native app, live traffic and automated incident closure are outside this candidate.
