# Assumptions log

Running list of assumptions made about Toggl Focus product behavior, personas, or data — anywhere real usage/exploration didn't give a definitive answer. Reference these directly in the Loom / insights writeup per the brief's instruction to state assumptions explicitly.

<!-- Format:
## [date] — [short label]
Assumption:
Why it was needed:
How it shapes the prototype:
-->

## 2026-07-27 — Cost model is labor cost per member ⚠️ LOAD-BEARING, UNVERIFIED

**Assumption:** Focus computes Cost as labor cost per member (bill rate − employee cost), i.e. an agency model. A solo freelancer therefore has no cost input, so Cost = 0 and Margin = 100% for every client, permanently.

**Evidence:** The Profitability report showed `Cost 0.00 USD` and `Margin 100%` for both clients, with "Which projects need attention? — Nothing to flag" against a 30% margin target. Not confirmed against Toggl's "How it works" doc or the Settings screen where labor cost would be configured.

**Why it was needed:** It's the spine of the argument that Focus's profitability apparatus is inert for the freelancer persona.

**How it shapes the prototype:** Justifies introducing effective rate as a separate metric rather than fixing margin.

**Two sub-questions, neither tested:**
1. Can a solo user set a labor cost for themselves (likely — `Members` exists and the agency model requires the field)? If so, cost is unset-by-default rather than structurally absent.
2. Does cost multiply labor cost by **all tracked hours** or **billable hours only**? If all hours, Toggl can already see unbilled drag and effective rate is partly redundant with margin. If billable only, non-billable time enters neither side of the equation and is mathematically ignored.

**Decision (2026-07-27):** proceeding without testing, and **stating this openly rather than asserting the strong version**. The claim we make is the defensible one: *in its default state, a freelancer's margin reads 100% for every client and tells them nothing.* That is directly observed, not inferred. We do not claim Toggl is structurally incapable of seeing unbilled time.

**Why the feature survives either answer:** margin is a percentage against a self-assigned cost, while effective rate is dollars-per-hour comparable to a target rate and across clients; client segmentation by attribute is absent under any configuration; and the default state fails regardless (labor cost off, Billable off, Premium-gated).

## 2026-07-27 — Clients exist as a label, not a managed entity

**Assumption:** Clients can be created inline from the New Project modal and from a project's `Choose client` field, but there is no dedicated surface anywhere for creating, editing, archiving, or rating them.

**Evidence:** Firsthand. `CLIENT` field in New Project modal, `Choose client` chip on project detail, `Client` in Reports filters and as a breakdown dimension. No Clients item in the sidebar.

**Not verified:** whether clients can be renamed or deleted from some settings surface not yet explored.

**How it shapes the prototype:** The whole client-management build. An earlier draft of `product-thinking.md` claimed Focus "has no client entity" — corrected; it has one, it just has no home and no attributes.

## 2026-07-27 — Non-billable time is captured and then discarded

**Assumption:** Focus lets time be marked non-billable at log time and stores it, but Revenue in the Profitability report counts billable hours only — so non-billable time never affects margin.

**Evidence:** Non-billable marking confirmed firsthand. The revenue-exclusion half is inferred from the report's structure, not tested with mixed billable/non-billable data.

**How it shapes the prototype:** Underpins "we need no new data capture" — the effective-rate denominator uses data Focus already has.

## 2026-07-27 — Premium gating and trial state

**Assumption:** Star-marked items (Estimate, Billable, Fixed fee, Profitability/Utilization/Workload reports, Timeline, Approvals, Time off) are Premium. A new signup gets a 30-day trial with these unlocked but **off by default** at the project level.

**Evidence:** "You're trying 10 Premium features on this project", "30-day free trial" modal, `30 DAYS` badge on Upgrade, star icons throughout. Toggles observed in the off position on a fresh project.

**How it shapes the prototype:** Supports the W0 claim that the profitability promise sits behind toggles a week-one user never flips. The prototype must decide its own gating story for Clients — currently assumed ungated.

## 2026-07-27 — Estimates are project-level only

**Assumption:** The `Estimate` toggle sets a project-level time budget; there is no client-level estimate or budget.

**Evidence:** Project detail right rail — "Estimate: See how tracked hours compare to your time budget". Reports Summary has an `ESTIMATED TIME` column.

**How it shapes the prototype:** Client detail shows estimate vs. actual per project, rolled up — not a client-level estimate field.

## 2026-07-27 — Effective-rate denominator excludes unassigned time

**Assumption:** Time logged with no project (and therefore no client) is excluded from client effective-rate math entirely.

**Why it was needed:** Focus allows entries without a project; they can't be attributed to a client.

**How it shapes the prototype:** Mock data attaches all entries to projects. A real build would need a decision about whether unassigned time counts as a client cost — arguably it should, since "untracked collaboration time" is exactly the freelancer pain point. Out of scope here; worth naming in the writeup.

## 2026-07-27 — Product naming

**Assumption:** The product calls itself "Toggl 2.0" in-app (onboarding, trial modal), while the assignment brief calls it "Toggl Focus."

**How it shapes the prototype:** Prototype copy follows the in-app naming where it reproduces real Focus surfaces, and the brief's naming in written deliverables.
