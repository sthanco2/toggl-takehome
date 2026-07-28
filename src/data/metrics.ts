import { computeRevenue, entriesFor, rateFor } from './revenue';
import type {
  Client,
  ClientAttribute,
  DateRange,
  Member,
  Project,
  TimeEntry,
} from './types';

/**
 * Below this many logged entries, a rate is labelled provisional.
 *
 * Counted in entries rather than hours on purpose: one 8-hour entry is not a better
 * sample than eight 1-hour ones. What makes an effective rate trustworthy is having
 * seen the client behave repeatedly, not having logged a lot of time once.
 */
export const PROVISIONAL_ENTRY_THRESHOLD = 5;

/**
 * The shared shape behind every row of the effective-rate table, whatever level it
 * sits at. Both rates come from the same revenue figure — only the denominator moves.
 */
export type RateRollup = {
  billableHours: number;
  unbilledHours: number;
  totalHours: number;
  revenue: number;
  /** revenue ÷ billable hours. For T&M this collapses to the billable rate exactly. */
  billedRate: number;
  /** revenue ÷ all hours. The number Focus doesn't currently compute anywhere. */
  effectiveRate: number;
  /** Share of total hours never invoiced. */
  unbilledShare: number;
  /** Unpaid hours per billable hour. */
  overheadRatio: number;
  entryCount: number;
  isProvisional: boolean;
  /** No rate configured — render "—", never $0.00/h. */
  hasRate: boolean;
  /** A prorated fixed fee whose range doesn't cover the whole project. */
  isPartialPeriod: boolean;
  fixedFee?: number;
  /**
   * Hours belonging to work that actually has a rate.
   *
   * Rates divide by these rather than by total hours, so a project with no rate
   * configured doesn't drag a parent row's effective rate toward zero. We can't tell
   * "internal work, never billable" apart from "client work where I forgot to set a
   * rate", and quietly punishing the second would make the number untrustworthy.
   * Unrated rows stay visible in the table, marked, and excluded from the maths.
   */
  ratedTotalHours: number;
  ratedBillableHours: number;
};

const round = (n: number, dp = 2) => {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
};

function rollup(
  billableHours: number,
  unbilledHours: number,
  revenue: number,
  entryCount: number,
  hasRate: boolean,
  isPartialPeriod: boolean,
  fixedFee?: number,
  rated?: { total: number; billable: number },
): RateRollup {
  const totalHours = billableHours + unbilledHours;
  const ratedTotalHours = rated ? rated.total : hasRate ? totalHours : 0;
  const ratedBillableHours = rated ? rated.billable : hasRate ? billableHours : 0;

  const billedRate = ratedBillableHours > 0 ? revenue / ratedBillableHours : 0;
  const effectiveRate = ratedTotalHours > 0 ? revenue / ratedTotalHours : 0;

  return {
    billableHours: round(billableHours),
    unbilledHours: round(unbilledHours),
    totalHours: round(totalHours),
    revenue: round(revenue),
    billedRate: round(billedRate),
    effectiveRate: round(effectiveRate),
    unbilledShare: totalHours > 0 ? round(unbilledHours / totalHours, 4) : 0,
    overheadRatio: billableHours > 0 ? round(unbilledHours / billableHours, 4) : 0,
    entryCount,
    isProvisional: entryCount < PROVISIONAL_ENTRY_THRESHOLD,
    hasRate,
    isPartialPeriod,
    fixedFee,
    ratedTotalHours: round(ratedTotalHours),
    ratedBillableHours: round(ratedBillableHours),
  };
}

/**
 * Combine child rollups into a parent row. Rates are recomputed from the summed
 * inputs, never averaged across children — averaging rates would over-weight tiny
 * projects and produce a number that doesn't reconcile with the revenue shown.
 */
function combine(parts: RateRollup[]): RateRollup {
  const sum = (pick: (p: RateRollup) => number) =>
    parts.reduce((acc, p) => acc + pick(p), 0);

  return rollup(
    sum((p) => p.billableHours),
    sum((p) => p.unbilledHours),
    sum((p) => p.revenue),
    sum((p) => p.entryCount),
    parts.some((p) => p.hasRate),
    parts.some((p) => p.isPartialPeriod),
    undefined,
    { total: sum((p) => p.ratedTotalHours), billable: sum((p) => p.ratedBillableHours) },
  );
}

export type ProjectMetrics = RateRollup & { project: Project };

export function computeProjectMetrics(
  project: Project,
  entries: TimeEntry[],
  client?: Client,
  range?: DateRange,
  /**
   * When scoping to one member, this is the whole team's entry list. A fixed fee is
   * earned by the project, not by a person, so it's split across members in
   * proportion to the billable hours each of them put in.
   */
  allEntries?: TimeEntry[],
): ProjectMetrics {
  const own = entriesFor(entries, project.id, range);

  let billableHours = 0;
  let unbilledHours = 0;
  for (const entry of own) {
    if (entry.billable) billableHours += entry.hours;
    else unbilledHours += entry.hours;
  }

  let feeShare = 1;
  if (project.fixedFee != null && allEntries && allEntries !== entries) {
    const teamBillable = entriesFor(allEntries, project.id, range)
      .filter((e) => e.billable)
      .reduce((a, e) => a + e.hours, 0);
    feeShare = teamBillable > 0 ? billableHours / teamBillable : 0;
  }

  const { revenue, hasRate, isPartialPeriod } = computeRevenue(
    project,
    billableHours,
    client,
    range,
  );

  return {
    project,
    ...rollup(
      billableHours,
      unbilledHours,
      revenue * feeShare,
      own.length,
      hasRate,
      isPartialPeriod,
      project.fixedFee,
    ),
  };
}

export type ClientMetrics = RateRollup & {
  client: Client;
  projects: ProjectMetrics[];
  estimatedHours?: number;
  /** Kept for readability at call sites that predate the rollup rename. */
  nominalRate: number;
  rateGap: number;
};

export function computeClientMetrics(
  client: Client,
  projects: Project[],
  entries: TimeEntry[],
  range?: DateRange,
): ClientMetrics {
  const own = projects.filter((p) => p.clientId === client.id);
  const projectMetrics = own.map((p) => computeProjectMetrics(p, entries, client, range));
  const base = combine(projectMetrics);

  const estimatedHours = own.reduce<number | undefined>((acc, p) => {
    if (p.estimatedHours == null) return acc;
    return (acc ?? 0) + p.estimatedHours;
  }, undefined);

  return {
    ...base,
    client,
    projects: projectMetrics,
    estimatedHours,
    nominalRate: base.billedRate,
    rateGap: round(base.billedRate - base.effectiveRate),
  };
}

/* ------------------------------------------------------------------ *
 * Effective-rate breakdown tree
 * ------------------------------------------------------------------ */

export type BreakdownDimension = 'project' | 'client';

export type BreakdownRow = RateRollup & {
  id: string;
  label: string;
  /** Project swatch index, where the row represents a project. */
  swatch?: number;
  /** Secondary label — the client a project belongs to. */
  sublabel?: string;
};

export type MemberBreakdown = RateRollup & {
  member: Member;
  initials: string;
  rows: BreakdownRow[];
};

export type PeriodBucket = {
  key: string;
  /** Column heading, e.g. "W28" or "MON". */
  label: string;
  /** Second line under the heading, e.g. "7/6". */
  sublabel: string;
  start: string;
  end: string;
};

const DAY_MS = 86_400_000;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const shortDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};

/**
 * Split a range into columns for the utilization grid.
 *
 * The real report shows one column per day because its default range is a week. Over
 * a month that would be ~20 columns, so anything longer than a fortnight buckets by
 * week instead — same grid, readable width.
 */
export function periodsInRange(range: DateRange, weekStartNumber = 28): PeriodBucket[] {
  const start = new Date(`${range.start}T00:00:00Z`);
  const end = new Date(`${range.end}T00:00:00Z`);
  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;

  if (days <= 14) {
    const out: PeriodBucket[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start.getTime() + i * DAY_MS);
      const day = d.getUTCDay();
      if (day === 0 || day === 6) continue;
      const iso = isoDate(d);
      out.push({
        key: iso,
        label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        sublabel: shortDate(iso),
        start: iso,
        end: iso,
      });
    }
    return out;
  }

  const out: PeriodBucket[] = [];
  let cursor = new Date(start);
  // Align to the Monday on or before the range start.
  cursor = new Date(cursor.getTime() - ((cursor.getUTCDay() + 6) % 7) * DAY_MS);

  let n = 0;
  while (cursor <= end) {
    const weekEnd = new Date(cursor.getTime() + 6 * DAY_MS);
    const bucketStart = isoDate(cursor) < range.start ? range.start : isoDate(cursor);
    const bucketEnd = isoDate(weekEnd) > range.end ? range.end : isoDate(weekEnd);
    out.push({
      key: `w${weekStartNumber + n}`,
      label: `W${weekStartNumber + n}`,
      sublabel: shortDate(bucketStart),
      start: bucketStart,
      end: bucketEnd,
    });
    cursor = new Date(cursor.getTime() + 7 * DAY_MS);
    n++;
  }
  return out;
}

/**
 * Billable hours ÷ contracted hours, per column. Contracted hours are prorated for a
 * partial period so a short final week doesn't read as a slump that never happened.
 */
export function utilizationByPeriod(
  entries: TimeEntry[],
  periods: PeriodBucket[],
  weeklyHours: number,
): number[] {
  return periods.map((p) => {
    const billable = entries
      .filter((e) => e.billable && e.date >= p.start && e.date <= p.end)
      .reduce((a, e) => a + e.hours, 0);

    const spanDays = Math.round(
      (Date.parse(`${p.end}T00:00:00Z`) - Date.parse(`${p.start}T00:00:00Z`)) / DAY_MS + 1,
    );
    const contracted = spanDays >= 5 ? weeklyHours : (weeklyHours / 5) * spanDays;
    return contracted > 0 ? billable / contracted : 0;
  });
}

/** One breakdown per member, busiest first, skipping anyone with no time in range. */
export function computeBreakdowns(
  members: Member[],
  clients: Client[],
  projects: Project[],
  entries: TimeEntry[],
  dimension: BreakdownDimension,
  range?: DateRange,
): MemberBreakdown[] {
  return members
    .map((member) =>
      computeMemberBreakdown(
        member,
        clients,
        projects,
        entries.filter((e) => e.memberId === member.id),
        dimension,
        range,
        entries,
      ),
    )
    .filter((b) => b.totalHours > 0)
    .sort((a, b) => b.totalHours - a.totalHours);
}

/**
 * Member → project|client, matching the shape of the existing client/project
 * breakdown table. The member level is a roll-up of everything below it, so for a
 * freelancer the top row answers "what is my time actually worth" in one number.
 *
 * Keeping member as the top level is deliberate: an agency has the same blind spot
 * per person that a freelancer has overall, so this table earns its place in
 * Utilization rather than needing a freelancer-only home.
 */
export function computeMemberBreakdown(
  member: Member,
  clients: Client[],
  projects: Project[],
  entries: TimeEntry[],
  dimension: BreakdownDimension,
  range?: DateRange,
  allEntries?: TimeEntry[],
): MemberBreakdown {
  const clientById = new Map(clients.map((c) => [c.id, c]));

  const projectMetrics = projects.map((p) =>
    computeProjectMetrics(
      p,
      entries,
      p.clientId ? clientById.get(p.clientId) : undefined,
      range,
      allEntries,
    ),
  );

  const withTime = projectMetrics.filter((m) => m.totalHours > 0);

  let rows: BreakdownRow[];

  if (dimension === 'project') {
    rows = withTime.map((m) => ({
      ...m,
      id: m.project.id,
      label: m.project.name,
      swatch: m.project.swatch,
    }));
  } else {
    const grouped = new Map<string, ProjectMetrics[]>();
    for (const m of withTime) {
      const key = m.project.clientId ?? '__none__';
      const bucket = grouped.get(key);
      if (bucket) bucket.push(m);
      else grouped.set(key, [m]);
    }

    rows = [...grouped.entries()].map(([key, parts]) => ({
      ...combine(parts),
      id: key,
      label: key === '__none__' ? 'No client' : clientById.get(key)?.name ?? 'Unknown',
    }));
  }

  rows.sort((a, b) => a.effectiveRate - b.effectiveRate);

  const initials = member.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return { ...combine(withTime), member, initials, rows };
}

/* ------------------------------------------------------------------ *
 * Attribute grouping
 * ------------------------------------------------------------------ */

export type AttributeGroup = {
  key: string;
  label: string;
  clients: ClientMetrics[];
  totalHours: number;
  revenue: number;
  effectiveRate: number;
  unbilledShare: number;
  isProvisional: boolean;
};

export const UNASSIGNED_GROUP = '__unassigned__';

export function groupByAttribute(
  metrics: ClientMetrics[],
  attributeKey: string,
): AttributeGroup[] {
  const buckets = new Map<string, ClientMetrics[]>();

  for (const m of metrics) {
    const value = m.client.attributes.find((a) => a.key === attributeKey)?.value ?? UNASSIGNED_GROUP;
    const existing = buckets.get(value);
    if (existing) existing.push(m);
    else buckets.set(value, [m]);
  }

  const groups: AttributeGroup[] = [];
  for (const [key, clients] of buckets) {
    const totalHours = clients.reduce((a, c) => a + c.totalHours, 0);
    const unbilledHours = clients.reduce((a, c) => a + c.unbilledHours, 0);
    const revenue = clients.reduce((a, c) => a + c.revenue, 0);
    const entryCount = clients.reduce((a, c) => a + c.entryCount, 0);

    groups.push({
      key,
      label: key === UNASSIGNED_GROUP ? 'Not set' : key,
      clients,
      totalHours: round(totalHours),
      revenue: round(revenue),
      effectiveRate: totalHours > 0 ? round(revenue / totalHours) : 0,
      unbilledShare: totalHours > 0 ? round(unbilledHours / totalHours, 4) : 0,
      isProvisional: entryCount < PROVISIONAL_ENTRY_THRESHOLD,
    });
  }

  // Highest effective rate first — the ordering is the finding.
  groups.sort((a, b) => {
    if (a.key === UNASSIGNED_GROUP) return 1;
    if (b.key === UNASSIGNED_GROUP) return -1;
    return b.effectiveRate - a.effectiveRate;
  });

  return groups;
}

export function attributeValue(
  client: Client,
  key: string,
): ClientAttribute | undefined {
  return client.attributes.find((a) => a.key === key);
}

export { rateFor };
