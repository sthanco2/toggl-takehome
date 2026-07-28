import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import {
  computeBreakdowns,
  periodsInRange,
  utilizationByPeriod,
  type BreakdownDimension,
  type MemberBreakdown,
  type RateRollup,
} from '../data/metrics';
import { currentMember, defaultRange, members } from '../data/seed';
import { formatHours, formatMoney, formatPercent, formatRate } from '../lib/format';
import { EmptyState, ProvisionalTag, Tooltip } from '../components/ui';
import {
  ApprovalIcon,
  ChevronDown,
  ChevronRight,
  ClientIcon,
  CloseIcon,
  FolderIcon,
  MemberIcon,
  PlusIcon,
  ReportIcon,
  StarIcon,
  TaskIcon,
  TimelineIcon,
} from '../app/Icons';
import './Reports.css';

type ViewKey = 'summary' | 'utilization' | 'workload' | 'profitability' | 'time-logs';

type View = { key: ViewKey; label: string; icon: typeof ReportIcon; premium?: boolean; built?: boolean };

const VIEWS: View[] = [
  { key: 'summary', label: 'Summary', icon: ReportIcon },
  { key: 'utilization', label: 'Utilization', icon: TimelineIcon, premium: true, built: true },
  { key: 'workload', label: 'Workload', icon: TaskIcon, premium: true },
  { key: 'profitability', label: 'Profitability', icon: ApprovalIcon, premium: true },
  { key: 'time-logs', label: 'Time logs', icon: TaskIcon },
];

const UTILIZATION_TARGET = 0.8;

/** Working days in the mock reporting window, for the contracted-hours denominator. */
const WEEKS_IN_RANGE = 26 / 7;

export function Reports({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const [view, setView] = useState<ViewKey>('utilization');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  // Pre-filtered to the current member. Arriving here from the timer, the question in
  // the user's head is about their own rate — the team roll-up is a second step, one
  // click away via Reset.
  const [memberFilter, setMemberFilter] = useState<string | null>(currentMember.id);

  const active = VIEWS.find((v) => v.key === view) ?? VIEWS[1];
  const ActiveIcon = active.icon;

  return (
    <>
      <div className="panel-head">
        <h1 className="panel-title">Reports</h1>
      </div>

      <div className="panel-toolbar">
        <div className="switcher-wrap">
          <button
            type="button"
            className="pill-control"
            onClick={() => setSwitcherOpen((v) => !v)}
            aria-expanded={switcherOpen}
          >
            <ActiveIcon size={15} />
            <span>{active.label}</span>
            <ChevronDown size={13} />
          </button>

          {switcherOpen && (
            <>
              <div className="switcher-scrim" onClick={() => setSwitcherOpen(false)} />
              <div className="switcher-menu" role="menu">
                <div className="switcher-heading">Defaults</div>
                {VIEWS.map((v) => {
                  const Icon = v.icon;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      role="menuitem"
                      className={`switcher-item${v.key === view ? ' is-active' : ''}`}
                      onClick={() => {
                        setView(v.key);
                        setSwitcherOpen(false);
                      }}
                    >
                      <Icon size={15} />
                      <span className="switcher-label">{v.label}</span>
                      {v.premium && <StarIcon size={11} className="nav-star" />}
                      {v.key === view && <span className="switcher-check">✓</span>}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <button type="button" className="pill-control">
          This month · W28–31
          <ChevronDown size={13} />
        </button>
      </div>

      <FilterBar value={memberFilter} onChange={setMemberFilter} />

      <div className="report-body">
        {active.built ? (
          <Utilization memberFilter={memberFilter} onNavigate={onNavigate} />
        ) : (
          <EmptyState
            title={`${active.label} report`}
            body="Part of the existing Toggl experience — not rebuilt for this prototype."
          />
        )}
      </div>
    </>
  );
}

/** Mirrors the real filter row: an active filter renders as a chip, with Reset. */
function FilterBar({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const selected = members.find((m) => m.id === value);

  return (
    <div className="filter-bar">
      {selected && (
        <span className="filter-chip">
          <MemberIcon size={13} />
          Member is {selected.name}
          <button
            type="button"
            className="filter-chip-clear"
            aria-label="Remove filter"
            onClick={() => onChange(null)}
          >
            <CloseIcon size={11} />
          </button>
        </span>
      )}

      <div className="filter-menu-wrap">
        <button
          type="button"
          className="pill-control is-plain"
          onClick={() => {
            setOpen((v) => !v);
            setPicking(false);
          }}
        >
          <PlusIcon size={13} /> Filter
        </button>

        {open && (
          <>
            <div className="switcher-scrim" onClick={() => setOpen(false)} />
            <div className="switcher-menu" role="menu">
              <div className="switcher-heading">{picking ? 'Member' : 'Filter by'}</div>
              {picking ? (
                members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="menuitem"
                    className="switcher-item"
                    onClick={() => {
                      onChange(m.id);
                      setOpen(false);
                      setPicking(false);
                    }}
                  >
                    <MemberIcon size={15} />
                    <span className="switcher-label">{m.name}</span>
                    {m.id === value && <span className="switcher-check">✓</span>}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className="switcher-item"
                  onClick={() => setPicking(true)}
                >
                  <MemberIcon size={15} />
                  <span className="switcher-label">Member</span>
                  <ChevronRight size={13} />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {selected && (
        <button type="button" className="filter-reset" onClick={() => onChange(null)}>
          Reset
        </button>
      )}
    </div>
  );
}

function Utilization({
  memberFilter,
  onNavigate,
}: {
  memberFilter: string | null;
  onNavigate: (route: Route) => void;
}) {
  const { clients, projects, entries } = useStore();
  const [dimension, setDimension] = useState<BreakdownDimension>('project');
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['m1']));

  const visibleMembers = useMemo(
    () => (memberFilter ? members.filter((m) => m.id === memberFilter) : members),
    [memberFilter],
  );

  const breakdowns = useMemo(
    () =>
      computeBreakdowns(visibleMembers, clients, projects, entries, dimension, defaultRange),
    [visibleMembers, clients, projects, entries, dimension],
  );

  const periods = useMemo(() => periodsInRange(defaultRange), []);

  const totals = useMemo(() => {
    const billable = breakdowns.reduce((a, b) => a + b.billableHours, 0);
    const unbilled = breakdowns.reduce((a, b) => a + b.unbilledHours, 0);
    const workHours = visibleMembers.reduce(
      (a, m) => a + Math.round(m.weeklyHours * WEEKS_IN_RANGE),
      0,
    );
    return {
      billable,
      unbilled,
      total: billable + unbilled,
      workHours,
      utilization: workHours > 0 ? billable / workHours : 0,
    };
  }, [breakdowns, visibleMembers]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (breakdowns.length === 0) {
    return (
      <EmptyState
        title="Nothing tracked in this range"
        body="Once time is logged, utilization and effective rate fill in here."
      />
    );
  }

  return (
    <>
      <div className="stat-row">
        <Stat label="Work hours" value={formatHours(totals.workHours)} />
        <Stat label="Logged time" value={formatHours(totals.total)} />
        <Stat
          label="Billable time"
          value={formatHours(totals.billable)}
          note={`(${formatPercent(totals.total > 0 ? totals.billable / totals.total : 0)})`}
        />
        <Stat
          label="Overall utilization"
          value={formatPercent(totals.utilization)}
          note={`(Target: ${formatPercent(UTILIZATION_TARGET)})`}
        />
      </div>

      <section className="report-card">
        <h2 className="report-card-title">
          What is my utilization?
          <Tooltip text="Billable hours as a share of contracted work hours. It says how much of the week was sold — not what it was sold for." />
        </h2>
        <UtilizationChart />
      </section>

      <section className="report-card">
        <h2 className="report-card-title">Am I under utilized?</h2>
        <table className="util-table">
          <thead>
            <tr>
              <th className="col-member">Members</th>
              {periods.map((p) => (
                <th key={p.key}>
                  <span className="period-label">{p.label}</span>
                  <span className="period-sub">{p.sublabel}</span>
                </th>
              ))}
              <th className="col-total">Total</th>
            </tr>
          </thead>
          <tbody>
            {breakdowns.map((b) => {
              const work = Math.round(b.member.weeklyHours * WEEKS_IN_RANGE);
              const util = work > 0 ? b.billableHours / work : 0;
              const perPeriod = utilizationByPeriod(
                entries.filter((e) => e.memberId === b.member.id),
                periods,
                b.member.weeklyHours,
              );
              return (
                <tr key={b.member.id}>
                  <td className="col-member">
                    <div className="member-cell">
                      <span className="avatar">{b.initials}</span>
                      <div>
                        <span className="member-name">{b.member.name}</span>
                        <span className="member-sub">{b.member.weeklyHours}h/week</span>
                      </div>
                    </div>
                  </td>
                  {perPeriod.map((value, i) => (
                    <td
                      key={periods[i].key}
                      className={`tabular${value < UTILIZATION_TARGET ? ' is-below-target' : ''}`}
                    >
                      {formatPercent(value)}
                    </td>
                  ))}
                  <td className="col-total">
                    <span className="util-total tabular">{formatPercent(util)}</span>
                    <span className="util-bar-track">
                      <span
                        className={`util-bar${util < UTILIZATION_TARGET ? ' is-below' : ''}`}
                        style={{ width: `${Math.min(100, util * 100)}%` }}
                      />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="report-legend is-centered">
          <span className="legend-key is-below" /> Below target (&lt;
          {formatPercent(UTILIZATION_TARGET)})
        </p>
      </section>

      {/*
        Effective rate. Utilization says how much time was billable; this says what
        that time was actually worth once the non-billable hours count against it.
        Same revenue Focus already computes — different denominator.
      */}
      <section className="report-card">
        <div className="report-card-head">
          <h2 className="report-card-title">
            Effective rate
            <Tooltip text="Revenue divided by every hour logged, billable or not. Billed rate is what the client pays for invoiced hours; effective rate is what they paid for all the hours they took." />
          </h2>
          <div className="breakdown-controls">
            <span className="control-static">Breakdown by: Member</span>
            <label className="pill-control">
              <span className="control-label">and:</span>
              <select
                className="control-select"
                value={dimension}
                onChange={(e) => setDimension(e.target.value as BreakdownDimension)}
              >
                <option value="project">Project</option>
                <option value="client">Client</option>
              </select>
            </label>
          </div>
        </div>

        <table className="rate-table">
          <thead>
            <tr>
              <th className="col-tree">
                Member | {dimension === 'project' ? 'Project' : 'Client'}
              </th>
              <th className="th-right">Billable</th>
              <th className="th-right">Non-billable</th>
              <th className="th-right">Total hours</th>
              <th className="th-right">Revenue</th>
              <th className="th-right">
                Billed rate
                <Tooltip text="Revenue ÷ billable hours. For hourly work this is exactly the rate charged." />
              </th>
              <th className="th-right">
                Effective rate
                <Tooltip text="Revenue ÷ all hours logged, including time never invoiced." />
              </th>
            </tr>
          </thead>
          <tbody>
            {breakdowns.map((b) => (
              <MemberRows
                key={b.member.id}
                breakdown={b}
                dimension={dimension}
                expanded={expanded.has(b.member.id)}
                onToggle={() => toggle(b.member.id)}
                onNavigate={onNavigate}
              />
            ))}
          </tbody>
        </table>

        <p className="report-legend">
          Revenue follows the existing billing rules — hourly work bills at its rate,
          fixed fees prorate across the project's active days and split between members
          by billable hours. Work with no rate set is shown but left out of the maths.
        </p>
      </section>
    </>
  );
}

function MemberRows({
  breakdown,
  dimension,
  expanded,
  onToggle,
  onNavigate,
}: {
  breakdown: MemberBreakdown;
  dimension: BreakdownDimension;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: (route: Route) => void;
}) {
  return (
    <>
      <tr className="rate-row is-parent" onClick={onToggle}>
        <td className="col-tree">
          <button type="button" className="tree-toggle" aria-expanded={expanded}>
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <span className="avatar avatar-sm">{breakdown.initials}</span>
          <span className="row-label is-strong">{breakdown.member.name}</span>
          <span className="row-count">({breakdown.rows.length})</span>
        </td>
        <RateCells rollup={breakdown} />
      </tr>

      {expanded &&
        breakdown.rows.map((row) => (
          <tr
            key={row.id}
            className={`rate-row is-child${dimension === 'project' ? ' is-linked' : ''}`}
            onClick={() =>
              dimension === 'project'
                ? onNavigate({ name: 'project', id: row.id, tab: 'dashboard' })
                : undefined
            }
          >
            <td className="col-tree">
              <span className="tree-indent" />
              {row.swatch != null ? (
                <FolderIcon size={13} className={`swatch-${row.swatch}`} />
              ) : (
                <ClientIcon size={13} className="swatch-2" />
              )}
              <span className="row-label">{row.label}</span>
              {row.isProvisional && <ProvisionalTag entryCount={row.entryCount} />}
            </td>
            <RateCells rollup={row} />
          </tr>
        ))}
    </>
  );
}

/**
 * Rate cells, shared by parent and child rows so the two can't drift apart.
 *
 * Three states matter: no rate configured (render "—", never $0.00/h — Focus ships
 * Billable off, so unrated work is common and calling it worthless would be a lie),
 * genuinely unpaid work ($0.00/h, which is the finding), and a prorated fixed fee
 * whose range doesn't cover the project.
 */
function RateCells({ rollup }: { rollup: RateRollup }) {
  const gap = rollup.billedRate - rollup.effectiveRate;

  return (
    <>
      <td className="col-num tabular">{formatHours(rollup.billableHours)}</td>
      <td className={`col-num tabular${rollup.unbilledHours > 0 ? ' is-unbilled' : ''}`}>
        {rollup.unbilledHours > 0 ? formatHours(rollup.unbilledHours) : '—'}
      </td>
      <td className="col-num tabular">{formatHours(rollup.totalHours)}</td>
      <td className="col-num tabular">
        {rollup.hasRate ? formatMoney(rollup.revenue) : <span className="muted-dash">—</span>}
        {rollup.fixedFee != null && <span className="fee-flag">fixed fee</span>}
      </td>
      <td className="col-num tabular">
        {rollup.hasRate ? (
          formatRate(rollup.billedRate)
        ) : (
          <span className="no-rate">
            —<span className="no-rate-hint">no rate set</span>
          </span>
        )}
      </td>
      <td className="col-num">
        {rollup.hasRate ? (
          <span className={`effective-rate tabular${gap > 10 ? ' is-heavy' : ''}`}>
            {formatRate(rollup.effectiveRate)}
            {rollup.isPartialPeriod && (
              <Tooltip text="This fixed fee is prorated because the range doesn't cover the whole project, so the rate moves as the range changes." />
            )}
          </span>
        ) : (
          <span className="muted-dash">—</span>
        )}
      </td>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value tabular">
        {value}
        {note && <span className="stat-note"> {note}</span>}
      </span>
    </div>
  );
}

/** Static shape, matching the real report's chart. Not the point of this view. */
function UtilizationChart() {
  const points = [62, 71, 58, 80, 66, 74, 61, 55, 69, 63];
  const w = 100;
  const h = 40;
  const path = points
    .map((p, i) => `${(i / (points.length - 1)) * w},${h - (p / 100) * h}`)
    .join(' L ');

  return (
    <div className="util-chart">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
        <line
          x1="0"
          x2={w}
          y1={h - UTILIZATION_TARGET * h}
          y2={h - UTILIZATION_TARGET * h}
          className="chart-target"
        />
        <path d={`M ${path} L ${w},${h} L 0,${h} Z`} className="chart-area" />
        <path d={`M ${path}`} className="chart-line" />
      </svg>
      <span className="chart-target-label">Target: {formatPercent(UTILIZATION_TARGET)}</span>
    </div>
  );
}
