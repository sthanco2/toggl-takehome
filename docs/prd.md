# PRD — Effective Rate for Toggl Focus

Build spec for the take-home prototype. Reasoning lives in `docs/product-thinking.md` — read this file to build, read that one to understand *why*. UI reference: `docs/reference/`.

## 1. Summary

Focus lets you mark time non-billable, stores it, and then drops it from every number that matters. Revenue counts billable hours only. Margin is labour cost per member, which for a solo freelancer is zero — so **every project reads 100% profit, permanently**. Utilization says how much of the week was billable, never what it was worth.

The result: the project quietly eating you alive and the one paying you well look identical.

This prototype adds **effective rate** — `revenue ÷ every hour logged, billable or not` — shown against the billed rate. It uses the revenue figure Focus already computes and changes only the denominator, and it needs no new data capture, because the non-billable time is already being recorded and discarded.

It appears in three places, in the order a user meets them: **at the moment time is logged**, **on the project it belongs to**, and **in the report where the comparison lives**.

**W0:** marking time non-billable is a first-session behaviour — a kickoff call, a scoping chat, prep. The moment a week-one user does it, there is something true to show them. No accumulated history required.

## 2. Goals

- A user who logs a non-billable entry sees what it cost, at that moment, without going looking.
- Effective rate is legible per member and per project, sitting beside the billed rate so the gap is the finding.
- The unbilled hours behind the number are inspectable, and reclassifiable in one click.
- Every figure reconciles with revenue Focus already shows elsewhere.
- The app states consequences and never renders a verdict — no "bill this", no "drop this client".
- Small samples and unrated work are labelled, not quietly folded into an average.

## 3. Non-goals

- **Rebuilding the Profitability report.** It ships with a client breakdown today. We add one number it doesn't compute; we don't re-deliver what exists.
- **Redefining revenue.** Focus's rules are adopted as-is, including fixed-fee proration. The whole credibility of the feature rests on only the denominator changing.
- **Client management** — roster, client detail, attributes, archive, client-level rates. Built, then cut (see product-thinking, "Cut, and why"). Code in `.archive/client-surfaces/`.
- **Client segmentation by attribute** — cut with the above.
- **Onboarding** — cut with client management; the Timer carries the W0 argument instead.
- **Categorising unbilled time** into meetings / comms / revisions / admin — built, then cut: Focus captures no such category, so the figures were unreproducible.
- **Estimate accuracy / quoting** — real, but a different topic.
- Cost rates, payroll, invoicing, payment processing.
- Individual Contributor persona features.

## 4. Persona and data

**Freelancer**, working with a subcontractor — which is also what makes the member split demonstrable and gives the feature an agency case.

Mock data: 2 members, 7 clients, 10 projects, ~3.7 weeks of history over `2026-07-06 → 2026-07-31`, "today" at `2026-07-28`. Unbilled ratios sit between 7% and 39% by project, tuned to be plausible rather than dramatic.

## 5. Surfaces

Focus separates an entity's own numbers (a project's Dashboard tab) from comparison across entities (Reports). We follow that seam rather than inventing a layout.

| Surface | Job | Built |
|---|---|---|
| **Timer** (`TRACK`) | Capture, and the moment of consequence | Landing page |
| **Projects** (`PLAN`) | The roster | List, faithful to the real panel |
| **Project → Dashboard** | This project's numbers, and the unbilled hours behind them | Faithful reproduction + our addition |
| **Reports → Utilization** (`ANALYZE`) | Effective rate across members and projects | Faithful reproduction + our addition |

Everything else in the nav is a dead stub, which the brief allows. Buttons *inside* our feature all work.

### 5.1 Timer (P0 — carries the W0 argument)

Reproduces the real timer: entry bar with project/task/tag/billable chips and a running clock, week navigation, the Logged bar, and a week calendar with day totals and a now-line.

- **Opens with the Log Time popover pre-filled**: a real description, a real project, a real duration, and the **billable toggle off**. One click logs it.
- The billable toggle is live; the note beneath it changes with it (*"Not billable. Vantage Logistics won't be invoiced for this."*).
- A coach mark points at the button so a cold reviewer has one obvious thing to click.
- Logging writes a real entry: the calendar block appears at its stated time, day and week totals update, and every downstream view recalculates.
- **The nudge**: on log, a card appears in the slot Focus uses for its setup checklist (bottom-left, above Upgrade) showing billed rate against effective rate for that project, the unbilled total, and two ways in — *See my effective rate* → Reports, *Open project dashboard* → the project. Collapsible and dismissible.

**Acceptance criteria**
- A reviewer opening cold logs the entry without instructions.
- The logged entry is visible on the calendar and reflected in the nudge's numbers.
- The nudge names a consequence and never recommends an action.

### 5.2 Project Dashboard (P0)

Reproduce the real dashboard faithfully — `Shown in USD` / `Show: Budget progress`, the Revenue / Cost / Profit stat row, the cumulative revenue chart with a Today marker, and the Member and task breakdown with expandable rows and pagination.

Faithfulness is the point: **it renders `Cost 0.00` and `Profit = Revenue` on every project**, which is what the real product shows a freelancer. The critique is made by their own dashboard on our data, not by our copy.

Then, below it:

- **"Where the unbilled time went"** — the individual unbilled entries, largest first, each with the member who worked it and the date.
- **Bill it** — reclassify one entry as billable. Every rate recalculates immediately.

**Acceptance criteria**
- Member revenue splits reconcile exactly to project revenue, for both hourly and fixed-fee projects.
- Billing an entry visibly moves the numbers.

### 5.3 Reports → Utilization (P0 — the core bet)

Reproduce the real view — stat row (work hours, logged, billable + share, overall utilization vs. 80% target), the utilization chart, and the per-member "Am I under utilized?" grid with one column per period and a total bar.

- **Pre-filtered to the current member** on arrival, with the `Member is …` chip, an ×, and Reset. Someone arriving from the timer is asking about their own rate; the team roll-up is one click away.
- `+ Filter → Member` works.

Then, below "Am I under utilized?":

**Effective rate**, breakdown `Member | Project` (switchable to `Client`), expandable rows:

| Column | Why |
|---|---|
| Member \| Project | The tree, matching Focus's existing breakdown table |
| Billable | numerator's basis |
| Non-billable | the input currently invisible everywhere else |
| Total hours | the denominator, stated |
| Revenue | the numerator |
| Billed rate | `revenue ÷ billable hours` — without it, effective rate has no reference point |
| Effective rate | `revenue ÷ all hours` |

Billed rate and effective rate sitting adjacent *is* the finding; a separate variance column was tried and removed as redundant.

**Three states that decide whether the table is trustworthy:**

1. **No rate configured** → render `—` with a "no rate set" hint, never `$0.00/h`. Focus ships Billable off by default, so unrated work is common; calling it worthless would be a lie. These rows stay visible and are **excluded from the rate maths** — a project with no rate must not drag a parent's effective rate toward zero.
2. **Genuinely unpaid work** → `$0.00/h`. Not missing data; the finding.
3. **Prorated fixed fee** where the range doesn't cover the project's active period → mark it. The arithmetic is fine and the number is misleading.

**Small-sample honesty (hard requirement)**: below a threshold, label as provisional. Measured in **logged entries, not hours** — one 8-hour entry is not a better sample than eight 1-hour ones. Floor: 5 entries.

**Acceptance criteria**
- A reviewer opening cold sees a billed rate and an effective rate side by side and understands the gap without narration.
- Parent rows recompute from summed inputs, never average their children's rates.
- Filtering by member rescopes the stat row, the grid, and the table, including the contracted-hours denominator.

## 6. Data model (mock, frontend-only)

```ts
type Member = { id: string; name: string; weeklyHours: number };

type Project = {
  id: string;
  name: string;
  clientId?: string;
  swatch: number;
  rateOverride?: number;   // precedence over client.defaultRate
  fixedFee?: number;       // prorated across startDate…endDate
  startDate?: string;
  endDate?: string;
  estimatedHours?: number;
};

type TimeEntry = {
  id: string;
  projectId: string;
  memberId: string;
  description: string;
  billable: boolean;       // already captured by Focus today
  hours: number;
  date: string;
  startHour?: number;      // set when logged via the popover
};
```

**Revenue** — Focus's existing definition, adopted unchanged:
- T&M: `billable hours × rate`
- Fixed fee: `fee × (days in range ÷ project duration)`; no end date ⇒ full fee
- Scoped to one member, a fixed fee splits by that member's share of billable hours

**Billed rate** = `revenue ÷ billable hours` — for T&M this collapses to exactly the billable rate, so the column is self-consistent across billing types.

**Effective rate** = `revenue ÷ all hours logged`.

Both divide by *rated* hours only, so unrated work is excluded rather than punished.

Revenue and hours must be measured over the **same range** — mixing all-time hours with a partial-period fee produces garbage.

## 7. Design constraints

- **Build into the existing Focus experience.** Match `docs/reference/` — spacing, component style, copy tone. Panels are full-bleed with pill toolbars and edge-to-edge tables, not cards.
- **Type**: Inter, base `14px / 500 / 1.43`. The 500 body weight is load-bearing — Focus reads heavier than a default Inter build.
- **Colour**: plum/magenta primary, pale pink active-nav fill, light neutral sidebar. Values are sampled by eye from screenshots.
- Light mode only.
- Premium features carry a star. Our addition sits inside Utilization, which is Premium — accepted, because the W0 moment is delivered on the **Timer**, which isn't gated.
- Frontend only, mock/local data, minimal dependencies.
- **Legibility over completeness.** A reviewer opens cold, before any video, and needs the value in under a minute.

## 8. Success metrics

- Share of tracked time marked non-billable, per user — if near zero, the feature has nothing to work with, or people are mislabelling. Both are worth knowing early.
- % of users who open the effective-rate breakdown within week one.
- % who use **Bill it** — the clearest signal the number changed a decision.
- Whether the gap between billed and effective rate narrows over subsequent weeks for engaged users. The outcome that would justify the feature; this prototype can only gesture at it.
- Counter-metric: no increase in time logged as billable that later gets written off at invoicing — we want accurate labelling, not optimistic labelling.

## 9. Open decisions

- Whether the small-sample threshold stays at 5 entries.
- Whether effective rate deserves a target the user sets (mirroring the 80% utilization target), which would give the stat row a headline but requires somewhere to set it.

## 10. Assumptions

Logged in `notes/assumptions.md`. The load-bearing one is the cost model — the claim made on camera should be the directly observed version: *in its default state, margin reads 100% for every project and tells a freelancer nothing.*
