export type AttributeCategory =
  | 'source'
  | 'engagementType'
  | 'size'
  | 'industry'
  | 'custom';

export type ClientAttribute = {
  category: AttributeCategory;
  /** For custom attributes this is the user-defined name; for fixed categories it mirrors `category`. */
  key: string;
  value: string;
};

export type Client = {
  id: string;
  name: string;
  attributes: ClientAttribute[];
  /** Hourly rate applied across the client's projects unless a project overrides it. */
  defaultRate: number;
  currency: string;
  notes?: string;
  contractTerms?: string;
  archived: boolean;
  createdAt: string;
};

export type Project = {
  id: string;
  name: string;
  clientId?: string;
  swatch: number;
  /** Takes precedence over the client's default rate. Ignored when `fixedFee` is set. */
  rateOverride?: number;
  /**
   * Mutually exclusive with hourly billing. Per Toggl's revenue model the fee is
   * spread evenly across the project's active days, so revenue for a partial range
   * is a partial fee.
   */
  fixedFee?: number;
  /** Active period, used to prorate a fixed fee. Missing end date ⇒ full fee applies. */
  startDate?: string;
  endDate?: string;
  estimatedHours?: number;
  archived?: boolean;
};

/** A report window. Both revenue and hours must be measured over the same one. */
export type DateRange = { start: string; end: string };

/**
 * What kind of unpaid work an entry is. Set only on non-billable time.
 *
 * "How much unbilled time" tells a freelancer a client is expensive. What kind of
 * unbilled time tells them whether it's fixable — endless meetings, scope that keeps
 * reopening, and being someone's Slack support channel are different problems with
 * different conversations attached.
 */
export type OverheadKind = 'meetings' | 'comms' | 'revisions' | 'admin';

export const OVERHEAD_LABELS: Record<OverheadKind, string> = {
  meetings: 'Meetings & calls',
  comms: 'Messages & email',
  revisions: 'Extra revisions',
  admin: 'Admin & prep',
};

export type Member = {
  id: string;
  name: string;
  /** Contracted hours per week — the denominator for utilization. */
  weeklyHours: number;
};

export type TimeEntry = {
  id: string;
  projectId: string;
  memberId: string;
  description: string;
  /** Focus already captures this today — and then drops non-billable time from its revenue math. */
  billable: boolean;
  hours: number;
  /** ISO date, no time component. */
  date: string;
  /**
   * Clock start, 24h decimal. Seed entries have none — the calendar flows them
   * sequentially — but an entry logged through the Log Time popover records the time
   * it claimed, so the block lands where the popover said it would.
   */
  startHour?: number;
  /** Only meaningful when `billable` is false. */
  overheadKind?: OverheadKind;
};
