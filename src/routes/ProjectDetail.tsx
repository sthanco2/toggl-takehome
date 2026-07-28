import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { ProjectTab, Route } from '../state/router';
import { computeProjectMetrics } from '../data/metrics';
import { computeRevenue } from '../data/revenue';
import { defaultRange, members, today } from '../data/seed';
import { formatHours, formatMoney } from '../lib/format';
import { Button, EmptyState } from '../components/ui';
import { UnbilledPanel } from '../components/UnbilledPanel';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClientIcon,
  FolderIcon,
} from '../app/Icons';
import './ProjectDetail.css';

const TABS: { key: ProjectTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'board', label: 'Board' },
  { key: 'timeline', label: 'Timeline' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'members', label: 'Members' },
];

export function ProjectDetail({
  projectId,
  tab,
  onNavigate,
}: {
  projectId: string;
  tab: ProjectTab;
  onNavigate: (route: Route) => void;
}) {
  const { clients, projects } = useStore();
  const project = projects.find((p) => p.id === projectId);
  const client = project?.clientId ? clients.find((c) => c.id === project.clientId) : undefined;

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        body="This project may have been removed."
        action={<Button onClick={() => onNavigate({ name: 'projects' })}>Back to projects</Button>}
      />
    );
  }

  return (
    <div className="project-detail">
      <div className="project-head">
        <button
          className="head-back"
          type="button"
          aria-label="Back to projects"
          onClick={() => onNavigate({ name: 'projects' })}
        >
          <ChevronLeft size={16} />
        </button>
        <FolderIcon size={16} className={`swatch-${project.swatch}`} />
        <h1 className={`project-heading swatch-${project.swatch}`}>{project.name}</h1>
        {client && (
          <span className="head-client">
            <ClientIcon size={14} />
            {client.name}
          </span>
        )}
        <button className="head-more" type="button" aria-label="More">
          ⋮
        </button>

        <div className="head-actions">
          <button type="button" className="pill-control is-plain">
            Saved views <ChevronDown size={13} />
          </button>
          <button type="button" className="pill-control">Share</button>
          <Button variant="primary">Save view</Button>
        </div>
      </div>

      <nav className="project-tabs" aria-label="Project sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`project-tab${t.key === tab ? ' is-active' : ''}`}
            aria-current={t.key === tab ? 'page' : undefined}
            onClick={() => onNavigate({ name: 'project', id: project.id, tab: t.key })}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'dashboard' ? (
        <Dashboard projectId={project.id} />
      ) : (
        <EmptyState
          title={`${TABS.find((t) => t.key === tab)?.label}`}
          body="Part of the existing Toggl experience — not rebuilt for this prototype."
        />
      )}
    </div>
  );
}

const DAY_MS = 86_400_000;

function Dashboard({ projectId }: { projectId: string }) {
  const { clients, projects, entries, markEntryBillable } = useStore();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? 'Unknown';

  const projectEntries = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.projectId === projectId &&
          e.date >= defaultRange.start &&
          e.date <= defaultRange.end,
      ),
    [entries, projectId],
  );

  const unbilledEntries = useMemo(
    () =>
      projectEntries
        .filter((e) => !e.billable)
        .sort((a, b) => b.hours - a.hours)
        .map((e) => ({
          id: e.id,
          description: e.description,
          hours: e.hours,
          date: e.date,
          meta: memberName(e.memberId),
        })),
    [projectEntries],
  );

  const project = projects.find((p) => p.id === projectId)!;
  const client = project.clientId ? clients.find((c) => c.id === project.clientId) : undefined;
  const currency = client?.currency ?? 'USD';

  const metrics = useMemo(
    () => computeProjectMetrics(project, entries, client, defaultRange),
    [project, entries, client],
  );

  // Cost is labour cost per member — with no cost rate configured it stays at zero,
  // which is exactly what the real dashboard shows for a freelancer. Reproduced as-is.
  const cost = 0;
  const profit = metrics.revenue - cost;

  /** Cumulative revenue per day, stopping at today the way the real chart does. */
  const series = useMemo(() => {
    const start = Date.parse(`${defaultRange.start}T00:00:00Z`);
    const end = Date.parse(`${defaultRange.end}T00:00:00Z`);
    const todayMs = Date.parse(`${today}T00:00:00Z`);
    const out: { date: string; value: number | null }[] = [];

    let cumulative = 0;
    for (let t = start; t <= end; t += DAY_MS) {
      const date = new Date(t).toISOString().slice(0, 10);
      const dayEntries = entries.filter((e) => e.projectId === projectId && e.date === date);
      const billable = dayEntries.filter((e) => e.billable).reduce((a, e) => a + e.hours, 0);
      cumulative += computeRevenue(project, billable, client, {
        start: date,
        end: date,
      }).revenue;
      out.push({ date, value: t <= todayMs ? cumulative : null });
    }
    return out;
  }, [entries, project, client, projectId]);

  /** Member → task, where a task is the entry description. */
  const breakdown = useMemo(() => {
    const own = entries.filter(
      (e) => e.projectId === projectId && e.date >= defaultRange.start && e.date <= defaultRange.end,
    );
    const totalBillable = own.filter((e) => e.billable).reduce((a, e) => a + e.hours, 0);

    return members
      .map((member) => {
        const mine = own.filter((e) => e.memberId === member.id);
        if (mine.length === 0) return null;

        const billable = mine.filter((e) => e.billable).reduce((a, e) => a + e.hours, 0);
        const hours = mine.reduce((a, e) => a + e.hours, 0);
        const share = totalBillable > 0 ? billable / totalBillable : 0;
        const revenue =
          project.fixedFee != null ? metrics.revenue * share : billable * metrics.billedRate;

        const byTask = new Map<string, { hours: number; billable: number }>();
        for (const e of mine) {
          const cur = byTask.get(e.description) ?? { hours: 0, billable: 0 };
          cur.hours += e.hours;
          if (e.billable) cur.billable += e.hours;
          byTask.set(e.description, cur);
        }

        const tasks = [...byTask.entries()]
          .map(([name, v]) => ({
            name,
            hours: v.hours,
            revenue:
              project.fixedFee != null
                ? totalBillable > 0
                  ? metrics.revenue * (v.billable / totalBillable)
                  : 0
                : v.billable * metrics.billedRate,
          }))
          .sort((a, b) => b.hours - a.hours);

        return { member, hours, revenue, tasks };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null)
      .sort((a, b) => b.hours - a.hours);
  }, [entries, projectId, project, metrics]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <div className="dash-toolbar">
        <button type="button" className="pill-control">
          Shown in {currency} <ChevronDown size={13} />
        </button>
        <button type="button" className="pill-control">
          <span className="control-label">Show:</span> Budget progress <ChevronDown size={13} />
        </button>
      </div>

      <div className="stat-row dash-stats">
        <div className="stat">
          <span className="stat-label">Revenue</span>
          <span className="stat-value tabular">
            {money(metrics.revenue)} <span className="stat-unit">{currency}</span>
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Cost</span>
          <span className="stat-value tabular">
            {money(cost)} <span className="stat-unit">{currency}</span>
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Profit</span>
          <span className="stat-value tabular">
            {money(profit)} <span className="stat-unit">{currency}</span>
          </span>
        </div>
      </div>

      <section className="report-card">
        <h2 className="report-card-title">Revenue</h2>
        <RevenueChart series={series} />
        <div className="chart-legend">
          <span className="chart-key">
            <span className="chart-swatch is-cost" /> Cost
          </span>
          <span className="chart-key">
            <span className="chart-swatch is-revenue" /> Revenue
          </span>
        </div>
      </section>

      <section className="report-card">
        <div className="report-card-head">
          <h2 className="report-card-title">Member and task breakdown</h2>
          <div className="breakdown-controls">
            <span className="control-static">Breakdown by: Member</span>
            <span className="control-static">and: Task</span>
          </div>
        </div>

        <table className="rate-table dash-table">
          <thead>
            <tr>
              <th className="col-tree">Member | Task</th>
              <th className="th-right">Logged time</th>
              <th className="th-right">Cost</th>
              <th className="th-right">Revenue</th>
              <th className="th-right">Profit</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.map((b) => {
              const open = expanded.has(b.member.id);
              return (
                <MemberGroup
                  key={b.member.id}
                  group={b}
                  open={open}
                  currency={currency}
                  onToggle={() => toggle(b.member.id)}
                />
              );
            })}
          </tbody>
        </table>

        <div className="pagination">
          <span className="page-select">
            1 <ChevronDown size={12} />
          </span>
          <span className="page-of">of 1</span>
          <button type="button" className="page-arrow" aria-label="Previous page" disabled>
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="page-arrow" aria-label="Next page" disabled>
            <ChevronRight size={14} />
          </button>
        </div>
      </section>

      {/*
        The hours the dashboard above can't see. Revenue, Cost and Profit are all
        blind to non-billable time, so a project reading 100% profit can still be
        carrying twenty hours nobody paid for. Scoped to this project, and attributed
        to the person who worked it rather than to the project name, which is implied.
      */}
      <UnbilledPanel
        unbilledHours={metrics.unbilledHours}
        entries={unbilledEntries}
        onBill={markEntryBillable}
        emptyBody="Every hour tracked on this project made it onto an invoice."
      />
    </>
  );
}

type Group = {
  member: (typeof members)[number];
  hours: number;
  revenue: number;
  tasks: { name: string; hours: number; revenue: number }[];
};

function MemberGroup({
  group,
  open,
  currency,
  onToggle,
}: {
  group: Group;
  open: boolean;
  currency: string;
  onToggle: () => void;
}) {
  return (
    <>
      <tr className="rate-row is-parent" onClick={onToggle}>
        <td className="col-tree">
          <button type="button" className="tree-toggle" aria-expanded={open}>
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <span className="row-label is-strong">{group.member.name}</span>
          <span className="row-count">({group.tasks.length})</span>
        </td>
        <td className="col-num tabular">{formatHours(group.hours)}</td>
        <td className="col-num tabular">0.00</td>
        <td className="col-num tabular">
          {money(group.revenue)} <span className="unit">{currency}</span>
        </td>
        <td className="col-num tabular">
          {money(group.revenue)} <span className="unit">{currency}</span>
        </td>
      </tr>
      {open &&
        group.tasks.map((task) => (
          <tr className="rate-row is-child" key={task.name}>
            <td className="col-tree">
              <span className="tree-indent" />
              <span className="task-dot" />
              <span className="row-label">{task.name}</span>
            </td>
            <td className="col-num tabular">{formatHours(task.hours)}</td>
            <td className="col-num tabular">0.00</td>
            <td className="col-num tabular">
              {money(task.revenue)} <span className="unit">{currency}</span>
            </td>
            <td className="col-num tabular">
              {money(task.revenue)} <span className="unit">{currency}</span>
            </td>
          </tr>
        ))}
    </>
  );
}

function money(n: number): string {
  return formatMoney(n).replace('$', '');
}

function RevenueChart({ series }: { series: { date: string; value: number | null }[] }) {
  const w = 100;
  const h = 40;
  const max = Math.max(1, ...series.map((s) => s.value ?? 0));
  const step = w / Math.max(1, series.length - 1);

  const drawn = series.filter((s) => s.value != null);
  const todayIndex = drawn.length - 1;

  const pts = drawn.map((s, i) => `${i * step},${h - ((s.value as number) / max) * h}`);
  const line = pts.length > 1 ? `M ${pts.join(' L ')}` : '';
  const area = pts.length > 1 ? `${line} L ${todayIndex * step},${h} L 0,${h} Z` : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));

  // Label the ends and today — a tick per day would be unreadable over a month.
  const labels = [0, Math.floor(series.length / 2), series.length - 1];

  return (
    <div className="rev-chart">
      <div className="rev-axis">
        {[...ticks].reverse().map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <div className="rev-plot">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
          {ticks.map((_, i) => (
            <line
              key={i}
              x1="0"
              x2={w}
              y1={h - (i / (ticks.length - 1)) * h}
              y2={h - (i / (ticks.length - 1)) * h}
              className="rev-grid"
            />
          ))}
          {area && <path d={area} className="rev-area" />}
          {line && <path d={line} className="rev-line" />}
          <line
            x1={todayIndex * step}
            x2={todayIndex * step}
            y1="0"
            y2={h}
            className="rev-today"
          />
        </svg>
        <span className="rev-today-label" style={{ left: `${(todayIndex * step) / w * 100}%` }}>
          Today
        </span>
        <div className="rev-xaxis">
          {labels.map((i) => (
            <span key={i} style={{ left: `${(i * step) / w * 100}%` }}>
              {new Date(`${series[i].date}T00:00:00Z`).toLocaleDateString('en-US', {
                month: 'numeric',
                day: 'numeric',
                timeZone: 'UTC',
              })}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
