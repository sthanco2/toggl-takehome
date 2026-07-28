import type { Client, Member, Project, TimeEntry } from './types';

/**
 * Mock data for a freelancer roughly three weeks into using Focus.
 *
 * The numbers are tuned, not random. The demo has to make one thing visible cold:
 * the clients with the best headline rates are not the clients paying best per hour,
 * because unbilled time is doing the damage and nothing in Focus shows it.
 *
 * Specifically:
 *  - Vantage bills the highest hourly rate of anyone and lands mid-table on reality.
 *  - Platform-sourced work looks fine per-hour and bleeds out in overhead.
 *  - Referral work is quietly the best, which is the argument for tracking source at all.
 */

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Deterministic PRNG so the prototype renders identically on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260727);

/**
 * The mock reporting window. Declared before the day list because entry generation
 * derives from it — the two must not drift apart.
 */
export const defaultRange = { start: '2026-07-06', end: '2026-07-31' };

/** "Now" for the prototype — the point the revenue chart stops drawing at. */
export const today = '2026-07-28';

/**
 * Every weekday in the reporting window. Must span exactly the range the reports use
 * — generating entries over a narrower window leaves the first and last columns of
 * the utilization grid structurally starved, which looks like a data bug.
 */
function workdays(): string[] {
  const days: string[] = [];
  const cursor = new Date(`${defaultRange.start}T00:00:00Z`);
  const end = new Date(`${defaultRange.end}T00:00:00Z`);
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) days.push(iso(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

const DAYS = workdays();

let entryId = 0;

/**
 * Place each entry on whichever day that member has worked least so far.
 *
 * Random dates, and a rotating cursor, both produced weeks at 130% utilization beside
 * weeks at 45% — a project's block of large billable entries lands on a run of
 * adjacent days and skews the whole week. Balancing per member keeps the utilization
 * grid looking like a working month instead of a data bug, while entry sizes still
 * vary enough that individual days stay uneven.
 */
const dayLoad = new Map<string, number>();
function leastLoadedDay(memberId: string, hours: number): string {
  let best = DAYS[0];
  let bestLoad = Infinity;
  for (const day of DAYS) {
    // Tiny jitter so equally-loaded days don't always resolve to the earliest one.
    const load = (dayLoad.get(`${memberId}:${day}`) ?? 0) + rand() * 0.4;
    if (load < bestLoad) {
      bestLoad = load;
      best = day;
    }
  }
  dayLoad.set(`${memberId}:${best}`, (dayLoad.get(`${memberId}:${best}`) ?? 0) + hours);
  return best;
}

/**
 * Split a total number of hours into plausible individual entries and scatter them
 * across the date range. Billable and unbilled time are generated separately so each
 * can carry its own realistic entry size — unbilled work is mostly small interruptions,
 * which is precisely why it never feels worth logging as billable.
 */
function generateEntries(
  projectId: string,
  totalHours: number,
  billable: boolean,
  descriptions: string[],
  { min, max }: { min: number; max: number },
  /** Share of this block's hours belonging to the second member. */
  subcontractorShare = 0,
): TimeEntry[] {
  const entries: TimeEntry[] = [];
  let remaining = totalHours;
  let assignedToSub = 0;
  const subTarget = totalHours * subcontractorShare;

  while (remaining > 0.05) {
    const size = Math.min(remaining, min + rand() * (max - min));
    const hours = Math.round(size * 4) / 4; // quarter-hour granularity
    if (hours <= 0) break;
    remaining = Math.round((remaining - hours) * 100) / 100;

    // Fill the subcontractor's share first, so the split is exact rather than noisy.
    const toSub = assignedToSub + hours <= subTarget + 0.01;
    if (toSub) assignedToSub += hours;

    const memberId = toSub ? 'm2' : 'm1';
    entries.push({
      id: `e${++entryId}`,
      projectId,
      memberId,
      description: descriptions[Math.floor(rand() * descriptions.length)],
      billable,
      hours,
      date: leastLoadedDay(memberId, hours),
    });
  }

  return entries;
}

const BILLABLE_WORK: string[] = [
  'Design revisions',
  'Build out components',
  'Implementation',
  'Copy pass',
  'Wireframes',
  'Prototype iteration',
  'Data modelling',
  'QA and fixes',
];

const MEETINGS: string[] = [
  'Call ran long',
  'Unscheduled sync',
  'Stakeholder review',
  'Scoping chat',
];

const COMMS: string[] = [
  'Slack questions',
  'Follow-up email thread',
  'Status update',
  'Chasing an answer',
];

const REVISIONS: string[] = [
  'Extra revision round',
  'Reviewing their feedback doc',
  'Reworking the approved version',
];

const ADMIN: string[] = [
  'Kickoff prep',
  'Invoice and paperwork',
  'Onboarding to their tools',
];

const MIXED_OVERHEAD: string[] = [...MEETINGS, ...COMMS, ...REVISIONS, ...ADMIN];

/** Weighted pool — repeat a group so a project's unbilled entries lean one way. */
const skew = (heavy: string[], rest: string[]) => [...heavy, ...heavy, ...heavy, ...rest];

type ProjectSpec = {
  project: Project;
  billableHours: number;
  unbilledHours: number;
  /** Defaults to a mix. Skewed per project so its unbilled entries read distinctly. */
  overheadPool?: string[];
  /** Fraction of this project's time worked by the subcontractor. */
  subShare?: number;
  /** Her unbilled share is set separately — it's the more interesting number. */
  subUnbilledShare?: number;
};

/**
 * The workspace's people. A freelancer who subcontracts is the common shape once the
 * business grows past one person — and it's what makes this table work for agencies
 * too: a subcontractor's unbilled hours cost exactly as much as your own.
 */
export const members: Member[] = [
  { id: 'm1', name: 'Sam Hancock', weeklyHours: 40 },
  { id: 'm2', name: 'Priya Raman', weeklyHours: 20 },
];

export const currentMember = members[0];

export const clients: Client[] = [
  {
    id: 'c1',
    name: 'Northwind Studio',
    attributes: [
      { category: 'source', key: 'source', value: 'Referral' },
      { category: 'engagementType', key: 'engagementType', value: 'Retainer' },
      { category: 'size', key: 'size', value: 'Small business' },
      { category: 'industry', key: 'industry', value: 'Software' },
    ],
    defaultRate: 95,
    currency: 'USD',
    notes: 'Monthly retainer, 20h. Rolls over unused hours one month.',
    archived: false,
    createdAt: '2026-07-06',
  },
  {
    id: 'c2',
    name: 'Halcyon Health',
    attributes: [
      { category: 'source', key: 'source', value: 'Referral' },
      { category: 'engagementType', key: 'engagementType', value: 'Project-based' },
      { category: 'size', key: 'size', value: 'Mid-market' },
      { category: 'industry', key: 'industry', value: 'Healthcare' },
    ],
    defaultRate: 110,
    currency: 'USD',
    archived: false,
    createdAt: '2026-07-07',
  },
  {
    id: 'c3',
    name: 'Vantage Logistics',
    attributes: [
      { category: 'source', key: 'source', value: 'Cold outreach' },
      { category: 'engagementType', key: 'engagementType', value: 'Project-based' },
      { category: 'size', key: 'size', value: 'Enterprise' },
      { category: 'industry', key: 'industry', value: 'Logistics' },
    ],
    defaultRate: 130,
    currency: 'USD',
    notes: 'Six stakeholders. Every decision needs a meeting.',
    archived: false,
    createdAt: '2026-07-06',
  },
  {
    id: 'c4',
    name: 'Brightpath Agency',
    attributes: [
      { category: 'source', key: 'source', value: 'Freelance platform' },
      { category: 'engagementType', key: 'engagementType', value: 'Ad-hoc / hourly' },
      { category: 'size', key: 'size', value: 'Small business' },
      { category: 'industry', key: 'industry', value: 'Media' },
    ],
    defaultRate: 80,
    currency: 'USD',
    archived: false,
    createdAt: '2026-07-08',
  },
  {
    id: 'c5',
    name: 'Kettle & Co',
    attributes: [
      { category: 'source', key: 'source', value: 'Freelance platform' },
      { category: 'engagementType', key: 'engagementType', value: 'Project-based' },
      { category: 'size', key: 'size', value: 'Solo / individual' },
      { category: 'industry', key: 'industry', value: 'E-commerce' },
    ],
    defaultRate: 75,
    currency: 'USD',
    notes: 'Fixed fee. Third round of revisions was not in the quote.',
    archived: false,
    createdAt: '2026-07-09',
  },
  {
    id: 'c6',
    name: 'Marlowe Design',
    attributes: [
      { category: 'source', key: 'source', value: 'Personal network' },
      { category: 'engagementType', key: 'engagementType', value: 'Ad-hoc / hourly' },
      { category: 'size', key: 'size', value: 'Solo / individual' },
    ],
    defaultRate: 90,
    currency: 'USD',
    archived: false,
    createdAt: '2026-07-24',
  },
  {
    id: 'c7',
    name: 'Ola Ceramics',
    attributes: [
      { category: 'source', key: 'source', value: 'Personal network' },
      { category: 'engagementType', key: 'engagementType', value: 'Project-based' },
      { category: 'size', key: 'size', value: 'Solo / individual' },
    ],
    defaultRate: 70,
    currency: 'USD',
    notes: 'Wrapped in June. Kept for reference.',
    archived: true,
    createdAt: '2026-06-02',
  },
];

const specs: ProjectSpec[] = [
  // Referral retainer — disciplined scope, modest overhead. Quietly the best client.
  // Priya delivers; Sam absorbs the client contact. That asymmetry is the point of
  // splitting effective rate by member — the owner's rate is worse than the person
  // doing the billable work, and nothing in Focus currently shows that.
  {
    project: { id: 'p1', name: 'Design system', clientId: 'c1', swatch: 1, estimatedHours: 40 },
    billableHours: 34,
    unbilledHours: 2.5,
    subShare: 0.25,
    subUnbilledShare: 0.1,
  },
  {
    project: { id: 'p2', name: 'Marketing site refresh', clientId: 'c1', swatch: 3 },
    billableHours: 12.5,
    unbilledHours: 1,
  },

  // Referral project work — highest headline rate, still clean.
  {
    project: { id: 'p3', name: 'Patient portal', clientId: 'c2', swatch: 4, estimatedHours: 60 },
    billableHours: 41,
    unbilledHours: 4,
    subShare: 0.35,
    subUnbilledShare: 0.2,
  },

  // Enterprise cold outreach — best rate on paper, buried in meetings.
  {
    project: { id: 'p4', name: 'Fleet dashboard', clientId: 'c3', swatch: 2, estimatedHours: 50 },
    billableHours: 34,
    unbilledHours: 9.5,
    overheadPool: skew(MEETINGS, [...COMMS, ...ADMIN]),
    subShare: 0.5,
    subUnbilledShare: 0.1,
  },
  {
    project: { id: 'p5', name: 'Stakeholder workshops', clientId: 'c3', swatch: 5 },
    billableHours: 7,
    unbilledHours: 4.5,
    overheadPool: skew(MEETINGS, ADMIN),
  },

  // Platform work — small tickets, constant interruption.
  {
    project: { id: 'p6', name: 'Campaign landing pages', clientId: 'c4', swatch: 6 },
    billableHours: 19,
    unbilledHours: 5.5,
    overheadPool: skew(COMMS, [...REVISIONS, ...ADMIN]),
    subShare: 0.6,
    subUnbilledShare: 0.2,
  },

  // Fixed fee that has long since stopped being worth it — scope keeps reopening.
  // Dated so the fee prorates properly over the mock reporting window.
  {
    project: {
      id: 'p7',
      name: 'Shopfront redesign',
      clientId: 'c5',
      swatch: 2,
      fixedFee: 2400,
      estimatedHours: 30,
      startDate: '2026-07-06',
      endDate: '2026-07-31',
    },
    billableHours: 31,
    unbilledHours: 6.5,
    overheadPool: skew(REVISIONS, [...COMMS, ...MEETINGS]),
  },

  // Brand new — deliberately under the provisional threshold.
  {
    project: { id: 'p8', name: 'Brand refresh', clientId: 'c6', swatch: 5 },
    billableHours: 5.5,
    unbilledHours: 0.75,
  },

  // Archived client retains its history.
  {
    project: { id: 'p9', name: 'Product photography site', clientId: 'c7', swatch: 3 },
    billableHours: 22,
    unbilledHours: 2.5,
  },

  // Own admin, no client and no rate. Exists so the table has to handle the case
  // Focus makes common by shipping the Billable toggle off: hours with no rate
  // behind them. These render as "—", not $0.00/h, and stay out of the rate maths.
  {
    project: { id: 'p10', name: 'Admin & invoicing', swatch: 4 },
    billableHours: 0,
    unbilledHours: 4.5,
    overheadPool: skew(ADMIN, COMMS),
  },
];

export const projects: Project[] = specs.map((s) => s.project);

export const timeEntries: TimeEntry[] = specs.flatMap((spec) => [
  ...generateEntries(
    spec.project.id,
    spec.billableHours,
    true,
    BILLABLE_WORK,
    { min: 1.5, max: 4 },
    spec.subShare ?? 0,
  ),
  // Unbilled time arrives in small pieces, which is exactly why it disappears.
  ...generateEntries(
    spec.project.id,
    spec.unbilledHours,
    false,
    spec.overheadPool ?? MIXED_OVERHEAD,
    { min: 0.25, max: 1.25 },
    spec.subUnbilledShare ?? spec.subShare ?? 0,
  ),
]);
