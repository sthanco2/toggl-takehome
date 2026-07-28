import type { Client, DateRange, Project, TimeEntry } from './types';

/**
 * Revenue, matching Toggl's existing definition rather than inventing one.
 *
 *   T&M:        billable hours × billable rate
 *   Fixed fee:  fee × (days in range ÷ project duration), spread evenly across the
 *               project's active days including weekends. No end date ⇒ full fee.
 *
 * Effective rate is deliberately built on top of this: same numerator Toggl already
 * computes, different denominator. Redefining revenue would make the metric much
 * harder to trust and much harder to ship.
 */

const DAY_MS = 86_400_000;

const asUTC = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Inclusive day count between two ISO dates. */
export function daysBetween(start: string, end: string): number {
  return Math.max(0, Math.round((asUTC(end) - asUTC(start)) / DAY_MS) + 1);
}

export function inRange(date: string, range?: DateRange): boolean {
  if (!range) return true;
  return date >= range.start && date <= range.end;
}

/** The hourly rate that applies to a project: its own override, else the client default. */
export function rateFor(project: Project, client?: Client): number | undefined {
  if (project.rateOverride != null) return project.rateOverride;
  return client?.defaultRate;
}

export type RevenueResult = {
  revenue: number;
  /**
   * False when the project is billable in principle but no rate has been set.
   * Distinguishing this from genuinely unpaid work is what keeps the table
   * trustworthy — Focus ships the Billable toggle off, so unrated projects are common.
   */
  hasRate: boolean;
  /**
   * True when a fixed fee had to be prorated because the range doesn't fully cover
   * the project's active period. The resulting rate is arithmetically fine but
   * practically misleading if the hours are lumpy, so it gets labelled.
   */
  isPartialPeriod: boolean;
};

export function computeRevenue(
  project: Project,
  billableHours: number,
  client: Client | undefined,
  range?: DateRange,
): RevenueResult {
  if (project.fixedFee != null) {
    // No end date: the full fee applies, per the fallback in the revenue model.
    if (!project.startDate || !project.endDate) {
      return { revenue: project.fixedFee, hasRate: true, isPartialPeriod: range != null };
    }

    const duration = daysBetween(project.startDate, project.endDate);
    if (duration === 0) return { revenue: 0, hasRate: true, isPartialPeriod: false };

    if (!range) {
      return { revenue: project.fixedFee, hasRate: true, isPartialPeriod: false };
    }

    const overlapStart = range.start > project.startDate ? range.start : project.startDate;
    const overlapEnd = range.end < project.endDate ? range.end : project.endDate;
    const overlap = overlapEnd < overlapStart ? 0 : daysBetween(overlapStart, overlapEnd);

    return {
      revenue: (project.fixedFee * overlap) / duration,
      hasRate: true,
      isPartialPeriod: overlap < duration,
    };
  }

  const rate = rateFor(project, client);
  if (rate == null || rate === 0) {
    return { revenue: 0, hasRate: false, isPartialPeriod: false };
  }
  return { revenue: billableHours * rate, hasRate: true, isPartialPeriod: false };
}

export function entriesFor(
  entries: TimeEntry[],
  projectId: string,
  range?: DateRange,
): TimeEntry[] {
  return entries.filter((e) => e.projectId === projectId && inRange(e.date, range));
}
