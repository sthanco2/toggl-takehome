# Toggl Focus — Take-Home Assignment

This repo is a job-application deliverable for a Toggl Focus product/design assignment. It is **not** part of Tate's personal Life-OS or his side project — it's a standalone, disposable prototype repo with a hard deadline. See `docs/brief.md` for the full assignment text.

## What this is

A frontend-only working prototype that redesigns one specific piece of the Toggl Focus individual-user experience (Individual Contributor and/or Freelancer personas), targeting **W0 retention** — value a new user experiences within their first week. No production backend; mocked/local data is fine and expected.

## Stack

- Vite + React + TypeScript
- Keep dependencies minimal. This is a prototype meant to be built fast and reviewed by a human watching a 5-minute Loom, not shipped to production.

## Working style for this project

- **Product judgment stays with Tate.** AI usage is expected and evaluated — but the choice of *what problem to solve*, *what to leave out*, and *what "good" looks like* has to be his call, not the model's default. When helping, surface tradeoffs and options; don't silently pick the scope.
- **The W0 constraint is load-bearing, not decorative.** Every proposed feature/interaction should be checked against: does this change what a first-week user experiences? If a pain point only shows up months into a client relationship, either show the week-one hook or drop it.
- **Prioritize the prototype's legibility over its completeness.** The brief explicitly says polish/completeness matters less than interactions + design + value being validate-able in a short video. Favor a few interactions done convincingly over broad, shallow coverage.
- **Track assumptions.** Anywhere real Toggl Focus data/behavior is unknown or unverified, log the assumption in `notes/assumptions.md` rather than silently guessing — the brief asks for assumptions to be stated explicitly.
- **This repo has no connection to Busuu, the side project, or Life-OS.** Don't pull context, voice, or conventions from those. Treat it as a clean slate scoped only to this assignment.

## Structure

- `docs/brief.md` — the assignment brief, verbatim
- `docs/product-thinking.md` — the lean-product reasoning behind the scope decision (persona, need, value prop, feature cuts) — read this before proposing scope changes
- `docs/` — insights writeup, deliverable notes, wireframes/reasoning docs go here
- `notes/assumptions.md` — running list of assumptions made about Toggl Focus product behavior
- `src/` — the prototype (standard Vite React app layout)

## Deliverables checklist (see docs/brief.md for detail)

- [ ] Insights writeup (public link)
- [ ] Loom video, ≤5 min, camera on (public link)
- [ ] Deployed prototype (one-click link)
- [ ] Source code (this repo, public or shared)
