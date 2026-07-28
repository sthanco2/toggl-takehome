# Product Thinking — Problem Space

The reasoning behind the scope decision for this assignment: personas, needs, how they were narrowed, what was tried and discarded, and why we landed on effective rate. Read this before proposing scope changes — it's the record of *why*, not just *what*.

See `docs/brief.md` for the assignment brief. Build spec: `docs/prd.md`. UI reference: `docs/reference/`.

## Personas

Per the brief, two individual-user personas are in scope:

**Individual Contributors (IC)** — embedded in client organizations, usually long-term engagements. Time tracking = protecting their work, showing value, staying in control of professional boundaries. Core challenges: scope creep, untracked collaboration time, working across client tools, proving productivity remotely.

**Freelancers** — juggle multiple clients, projects, rates, deadlines simultaneously. Time tracking = better business decisions, realistic planning, understanding where effort actually goes. Core challenges: forgetting to track time, reconstructing their day, estimating future work, understanding which clients/projects are actually profitable, avoiding overcommitment.

## Needs list

Full brainstormed list per persona — the brief's explicit pain points plus more granular extrapolated ones. Raw list: `notes/user-needs.csv`.

## Categories

The needs list was grouped into five categories, evaluated across *both* personas together rather than per-persona, so overlap and persona-specific needs stayed visible. Mapping: `notes/user-needs-categories.csv`.

| # | Category | Applies to |
|---|---|---|
| 1 | Capture time accurately with minimal friction | Both |
| 2 | Convert time data into an external-facing case | Both |
| 3 | Recover/reconstruct after a tracking gap | Freelancer only |
| 4 | Use time data for forward-looking business decisions | Freelancer only |
| 5 | Defend boundaries/scope in real time | IC only |

## Evaluation framework

**Importance** — is this a real, high-value problem, independent of whether Toggl already solves it?
- Encountered in the first week (hard constraint — failing this disqualifies a category regardless of other scores)
- Applies to multiple personas
- High frequency (recurs in a normal week vs. one-off)
- Root cause, not a downstream symptom of another category

**Satisfaction** — how well is this need already met today by anything: native feature, competitor, or manual workaround?
- Thoroughness of current solutions
- Public sentiment — do people raise this unprompted (reviews, forums)?

The target is **high importance, low satisfaction**.

## Scores

| Category | Encountered W0 | Root cause | Multi-persona | High frequency | **Importance** | Thoroughness of current solutions | Public sentiment | **Satisfaction** |
|---|---|---|---|---|---|---|---|---|
| 1. Capture time accurately | Y | Y | Y | Y | **4** | High | High — clearest, most repeated complaint | **4** |
| 2. External-facing case | Y | Y | Y | Y | **4** | High | Mixed — invoicing/reporting well-liked; client-legibility side is an evidence gap | **3** |
| 3. Recover after a gap | Y | N | N | Y | **2** | High | High, but correlated with category 1, not independent | **4** |
| 4. Forward-looking business decisions | Y | Y | N | Y | **3** | Medium | Low-Medium — real, but inferred rather than loudly voiced | **2** |
| 5. Defend boundaries | Y | N | N | Y | **2** | — | Low confidence — evidence gap | — |

Sentiment sourcing caveat: Capterra/G2 reviews and web search, not firsthand use. Strong for categories 1 and 3; thinner for 2's IC side, 4, and especially 5.

## Why category 4

- **Category 1 (capture)** — highest importance, highest satisfaction. Already heavily invested in (reminders, idle detection, manual entry). Not a differentiated bet.
- **Category 2 (external-facing case)** — high importance, but the well-evidenced part already exists robustly in Track. Mostly a porting exercise.
- **Category 3 (recover)** — a downstream symptom of category 1, not an independent problem.
- **Category 5 (defend boundaries)** — reads as a derivative of category 2, weakest evidence base.
- **Category 4 (business decisions)** — chosen. Lowest satisfaction of the viable candidates, and genuinely underserved rather than inherited from Track.

## How the direction evolved

Three pivots, each caused by learning something in the actual product. Recorded because the reasoning matters more than the destination.

**1. Capacity/overcommitment → client management.** The first plan anchored on booked hours vs. capacity, chosen because it's the one need in category 4 that's naturally week-one. Dropped after firsthand exploration surfaced something more fundamental about how Focus models client work.

**2. Client management → corrected premise.** The plan became "Focus has no client entity." **That was wrong**, and finding out was the most useful thing in this process. Focus *does* have a client object: projects have a `Choose client` field, `Client` is a filter dimension and a breakdown dimension in Reports, and the **Profitability report already breaks down by client** with a per-client margin badge. Client-level profitability reporting is not a gap — it ships today. Building client management would have meant re-delivering an existing report with a thinner version.

**3. Client management → effective rate.** With the premise corrected, the remaining gap was narrower and sharper. It isn't that clients lack a home. It's that **Focus captures non-billable time and then discards it from every number that matters.**

The client-management build (roster, client detail, attributes, segmentation, client-first onboarding) was built and then cut. Code preserved in `.archive/client-surfaces/`. Cut because it solved a structural gap that turned out to be mostly filled, and because it split the prototype's attention across two arguments instead of landing one.

## What firsthand exploration found

Screenshots in `docs/reference/`.

**What Focus already has:**
- A **client object**, usable as a filter and breakdown dimension in Reports.
- A **Profitability report** (Premium): Revenue / Cost / Profit / Margin, trend chart with forecast, a "which projects need attention?" panel on a 30% margin target, and a client-and-project breakdown table.
- A **Utilization report** (Premium): work hours, logged time, billable time and share, overall utilization against an 80% target, and a per-member grid.
- **Non-billable time capture** — time can be marked non-billable at log time, and is stored.
- Project-level **Estimate**, **Billable**, and **Fixed fee** toggles — all Premium, all off by default.

**The gap, in three parts:**

1. **The profitability math is agency-shaped and inert for a solo freelancer.** Cost means labour cost per member — the gap between what you bill a client and what you pay an employee. A freelancer has no employee, so cost is 0, **margin reads 100% for every project, permanently**, the 30% target never trips, and "which projects need attention?" says "Nothing to flag" forever. It fails silently and in the flattering direction. (Cost-model detail is inferred, not verified — see `notes/assumptions.md`.)

2. **Revenue counts billable hours only, so the real cost is invisible by construction.** The call that ran long, the revision round that wasn't in the quote, the questions between jobs — that time is captured, then dropped from the revenue calculation. It never reduces a margin. The project quietly eating you alive and the one paying you well both render as 100% profit. Fixed-fee work sharpens it: a fee divided by creeping hours is a rate that decays, and nothing surfaces the decay.

3. **Utilization answers the wrong question for this persona.** It says how much of your week was *billable* — a staffing question, built for deciding whether a team is busy enough. It says nothing about what that time was worth. A freelancer can run at 106% utilization while their effective rate sits 18% below what they think they charge, and both numbers are on the same screen agreeing that everything is fine.

**The unifying read:** Focus already computes revenue correctly. It just divides by the wrong denominator. **Effective rate = revenue ÷ every hour logged, billable or not** — same numerator Focus already computes, different denominator. That framing matters: it makes this a small, credible change rather than a new revenue model.

Critically, it needs **no new data capture**. The non-billable time is already being recorded and thrown away.

## The W0 hook

The earlier client direction argued that week one teaches the wrong hierarchy. True, but it required onboarding as a surface and needed a few clients before it paid off.

The current hook is stronger because it's immediate: **a week-one user logs their first non-billable entry on day one.** Marking time non-billable is a normal thing to do in the first session — a kickoff call, a scoping chat, prep. The moment they do, there is something real to show them, and no accumulated history is required for it to be true.

So the prototype opens on the Timer with exactly that entry ready to log, and surfaces the consequence at the moment it's created rather than in a report they'd have to go looking for. Everything downstream — the project dashboard, the effective-rate table — is where that first moment leads.

## Why this isn't freelancer-only

Splitting effective rate by member turns out to matter for teams too. In the prototype's data, Sam (the owner) and Priya (a subcontractor) work the same clients at the same rates — and Sam's effective rate is **$78.02** against Priya's **$94.57**, because Sam absorbs every call, every Slack thread, every scoping conversation while Priya delivers.

Same client, split by person: Vantage Logistics is **$50/h for Sam and $114/h for Priya** at an identical $130 billed rate. The client isn't uniformly unprofitable — the *owner's* time on it is. That's an argument for changing who takes the calls, not for dropping the client, and no current view can tell those apart.

This is why the feature belongs in **Utilization** rather than in a freelancer-only page: an agency has the same blind spot per person that a freelancer has overall. It makes the business case for Toggl actually shipping it much stronger than "add a report for solo users."

---

# Solution Space

## Kano prioritization

Candidate features for the effective-rate direction, sorted Must-have / Performance / Delighter.

**Must-have** (expected; absence causes dissatisfaction, presence doesn't delight):
- Mark time non-billable at log time *(exists today)*
- See total billable vs. non-billable hours *(exists today, in Utilization)*
- See effective rate somewhere at all
- See it per project, not just in aggregate
- Have it reconcile with the revenue figure already shown elsewhere

**Performance** (satisfaction scales with how well it's done):
- Granularity of the breakdown — per member, per project, per client, per task
- Honesty about small samples and unrated work
- Seeing *which* entries the unbilled time consists of, not just the total
- Correct handling of fixed-fee and prorated revenue
- How close the number sits to where the decision gets made

**Delighter** (unexpected; presence creates outsized satisfaction):
- Surfacing the consequence at the moment time is logged, not in a report
- Reclassifying an entry as billable and watching the rate move
- Effective rate per *member*, exposing that the owner absorbs the overhead
- Comparing kinds of client by attribute *(cut — see below)*

## MVP feature set

**1. Capture (already exists — preserved, not rebuilt)**
The billable flag on a time entry is the entire data dependency. Focus already has it. We add nothing to the capture flow beyond opening on it.

**2. Effective rate (the core bet — Performance tier)**
- `revenue ÷ all hours logged`, against `revenue ÷ billable hours` — the rate you charge next to the rate you got.
- Lives in **Reports → Utilization**, below the existing "Am I under utilized?" table. Utilization says how much time was billable; this says what it was worth. Same report, completed thought.
- Broken down **Member → Project | Client**, matching the shape of the breakdown table Focus already ships.
- Revenue follows Focus's existing rules exactly — hourly bills at its rate, fixed fees prorate across active days and split between members by billable hours. Same numerator, different denominator.

**3. The unbilled hours behind it (Performance tier)**
- On a project's Dashboard, below the member and task breakdown: the individual unbilled entries, largest first.
- **Bill it** — reclassify one entry as billable; every rate recalculates. Turns a passive metric into something actionable without leaving the page.

**4. Surfacing it at the moment of capture (Delighter tier)**
- The Timer is where the product opens, so it's where the prototype opens.
- Logging a non-billable entry triggers a card in the slot Focus uses for its setup checklist: what the entry did to the project's effective rate, and a way to look closer.
- States the consequence; never renders a verdict. No "bill this" or "drop this client."

**Where each piece lives.** Focus separates an entity's own numbers (a project's Dashboard tab) from comparison across entities (Reports). We follow that seam rather than inventing a layout: per-project unbilled detail on the Dashboard, cross-entity effective rate in Reports.

**Not rebuilt.** The Profitability report already breaks down by client. We deliberately don't re-deliver it — the differentiation is one number it doesn't compute, placed where the decision happens.

## Cut, and why

- **Client management** (roster, client detail, attributes, archive, client-level rates) — built, then cut. Focus's client object and client-level profitability reporting already exist; this was largely re-delivery, and it split the prototype across two arguments.
- **Client segmentation by attribute** ("do referral clients pay better than platform clients?") — the most painful cut. Genuinely unanswerable in Focus today and genuinely useful. Cut because it requires a client-attribute taxonomy that only pays off after several clients and weeks of history, which puts it in tension with the W0 constraint the sharper insight satisfies cleanly.
- **Client-first onboarding** — cut with client management.
- **Overhead categorisation** (splitting unbilled time into meetings / comms / revisions / admin) — built, then cut. It looked good, but Focus captures no such category, so the numbers were unreproducible. Entry descriptions carry the same signal honestly, because a user actually typed them.
- **Capacity/overcommitment** — superseded at the first pivot.
- **Estimate accuracy** ("do I systematically under-quote?") — real, in the brief's pain list, and computable from data we have. Cut as a different topic: it's about pricing the next job, not valuing the current one, and it would dilute a page that's tightly about what an hour was worth.

## Post-MVP measurement

- Share of tracked time marked non-billable, per user — if it's near zero, either the feature has nothing to work with or people are mislabelling, and both are worth knowing before investing further.
- Whether users who see their effective rate change what they mark billable in following weeks.
- Whether the gap between billed and effective rate narrows over time for users who engage with the feature — the outcome that would justify it, and the one this prototype can only gesture at.

## Open items

- The cost-model inference (agency labour cost per member) is stated, not verified — see `notes/assumptions.md`. The claim made on camera should be the observed one: *in its default state, margin reads 100% for every project and tells a freelancer nothing.*
- Client segmentation remains the strongest candidate for a follow-up, if the attribute-collection cost can be justified.
