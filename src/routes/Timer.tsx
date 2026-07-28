import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import { computeProjectMetrics } from '../data/metrics';
import { currentMember, defaultRange, today } from '../data/seed';
import type { TimeEntry } from '../data/types';
import { formatHours, formatRate } from '../lib/format';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClockIcon,
  CloseIcon,
  FolderIcon,
  InfoIcon,
  PlusIcon,
  ReportIcon,
  SettingsIcon,
  TaskIcon,
  TimelineIcon,
} from '../app/Icons';
import './Timer.css';

const DAY_MS = 86_400_000;
// Sam logs ~11h/day across billable and unbilled work, so the grid has to reach late
// enough that a full day fits without blocks spilling past the last hour line.
const GRID_START = 7;
const GRID_END = 23;
const HOUR_PX = 46;
const NOW_HOUR = 14;

/** The pre-filled entry the user lands on. Unbilled, and attached to a real project. */
const PREFILL = {
  description: 'Call ran long',
  projectId: 'p4',
  billable: false,
  startHour: 10,
  hours: 1.75,
};

export function Timer({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const { projects, clients, entries, addEntry } = useStore();
  const [popoverOpen, setPopoverOpen] = useState(true);
  const [justLogged, setJustLogged] = useState<string | null>(null);
  const [nudgeOpen, setNudgeOpen] = useState(false);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  /** Monday-anchored week containing today. */
  const week = useMemo(() => {
    const t = new Date(`${today}T00:00:00Z`);
    const monday = new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * DAY_MS);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday.getTime() + i * DAY_MS);
      return d.toISOString().slice(0, 10);
    });
  }, []);

  /**
   * Entries carry a date and a duration but no clock time, so the calendar lays each
   * day out sequentially from 9am. Deterministic, and enough to make the week read
   * like a real one.
   */
  const layout = useMemo(() => {
    const byDay = new Map<
      string,
      { entry: TimeEntry; top: number; height: number; pinned: boolean }[]
    >();

    for (const date of week) {
      const mine = entries
        .filter((e) => e.date === date && e.memberId === currentMember.id)
        .sort((a, b) => a.id.localeCompare(b.id));

      let cursor = 9;
      const placed = mine.map((entry) => {
        // Entries with a real clock time sit where they say. The rest flow after one
        // another from 9am, which is enough to make the week read like a real one.
        const pinned = entry.startHour != null;
        const start = pinned ? (entry.startHour as number) : cursor;
        if (!pinned) cursor += entry.hours;
        return {
          entry,
          pinned,
          top: (start - GRID_START) * HOUR_PX,
          height: Math.max(20, entry.hours * HOUR_PX - 2),
        };
      });
      byDay.set(date, placed);
    }
    return byDay;
  }, [entries, week]);

  const dayTotals = useMemo(
    () =>
      new Map(
        week.map((date) => [
          date,
          entries
            .filter((e) => e.date === date && e.memberId === currentMember.id)
            .reduce((a, e) => a + e.hours, 0),
        ]),
      ),
    [entries, week],
  );

  const loggedThisWeek = week.reduce((a, d) => a + (dayTotals.get(d) ?? 0), 0);

  const prefillProject = projectById.get(PREFILL.projectId);
  const prefillClient = prefillProject?.clientId
    ? clientById.get(prefillProject.clientId)
    : undefined;

  const logIt = () => {
    const created = addEntry({
      projectId: PREFILL.projectId,
      memberId: currentMember.id,
      description: PREFILL.description,
      billable: PREFILL.billable,
      hours: PREFILL.hours,
      date: today,
      startHour: PREFILL.startHour,
    });
    setPopoverOpen(false);
    setJustLogged(created.id);
    setNudgeOpen(true);
  };

  // Recomputed from live entries, so the nudge shows the rate *after* the new entry.
  const prefillMetrics = useMemo(
    () =>
      computeProjectMetrics(
        prefillProject ?? projects[0],
        entries,
        prefillClient,
        defaultRange,
      ),
    [prefillProject, prefillClient, entries, projects],
  );

  const hours = Array.from({ length: GRID_END - GRID_START + 1 }, (_, i) => GRID_START + i);

  return (
    <div className="timer-page">
      {/* Entry bar */}
      <div className="timer-bar">
        <input
          className="timer-input"
          placeholder="What are you working on?"
          aria-label="What are you working on?"
        />
        <button type="button" className="entry-chip">
          <TaskIcon size={13} /> Task
        </button>
        <button type="button" className={`entry-chip is-project swatch-bg-${prefillProject?.swatch}`}>
          <FolderIcon size={13} /> {prefillProject?.name ?? 'Project'}
        </button>
        <button type="button" className="entry-chip">
          # Tags
        </button>
        <button type="button" className="entry-chip is-icon" aria-label="Billable">
          $
        </button>
        <span className="timer-clock tabular">0:00:00</span>
        <button type="button" className="timer-play" aria-label="Start timer">
          ▶
        </button>
      </div>

      {/* Week nav */}
      <div className="timer-toolbar">
        <div className="week-nav">
          <button type="button" className="week-arrow" aria-label="Previous week">
            <ChevronLeft size={15} />
          </button>
          <span className="week-label">
            <ClockIcon size={14} /> This week • W31
          </span>
          <button type="button" className="week-arrow" aria-label="Next week">
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="timer-toolbar-right">
          <button type="button" className="pill-control">
            5 Days <ChevronDown size={13} />
          </button>
          <button type="button" className="icon-button" aria-label="Timeline view">
            <TimelineIcon size={16} />
          </button>
          <button type="button" className="icon-button" aria-label="List view">
            <TaskIcon size={16} />
          </button>
          <button type="button" className="icon-button" aria-label="Settings">
            <SettingsIcon size={16} />
          </button>
        </div>
      </div>

      {/* Logged / planned bar */}
      <div className="logged-row">
        <span className="logged-label">Logged</span>
        <span className="logged-track">
          <span
            className="logged-fill"
            style={{ width: `${Math.min(100, (loggedThisWeek / 40) * 100)}%` }}
          />
        </span>
        <span className="logged-value tabular">{formatHours(loggedThisWeek)}</span>
        <button className="logged-link" type="button" onClick={() => onNavigate({ name: 'reports' })}>
          View reports <ChevronRight size={13} />
        </button>
      </div>

      {/* Day headers */}
      <div className="cal-head">
        <div className="cal-gutter">
          <button type="button" className="zoom-btn" aria-label="Zoom out">−</button>
          <button type="button" className="zoom-btn" aria-label="Zoom in">+</button>
        </div>
        {week.map((date) => {
          const d = new Date(`${date}T00:00:00Z`);
          const total = dayTotals.get(date) ?? 0;
          const isToday = date === today;
          return (
            <div className={`cal-day-head${isToday ? ' is-today' : ''}`} key={date}>
              <span className="day-num">{d.getUTCDate()}</span>
              <span className="day-meta">
                <span className="day-name">
                  {d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}
                </span>
                <span className="day-total">{total > 0 ? formatHours(total) : '–'}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* Calendar grid */}
      <div className="cal-scroll">
        <div className="cal-grid" style={{ height: (GRID_END - GRID_START) * HOUR_PX }}>
          <div className="cal-gutter">
            {hours.map((h) => (
              <span className="hour-label" key={h} style={{ top: (h - GRID_START) * HOUR_PX }}>
                {label(h)}
              </span>
            ))}
          </div>

          {week.map((date) => (
            <div className={`cal-col${date === today ? ' is-today' : ''}`} key={date}>
              {hours.map((h) => (
                <span className="hour-line" key={h} style={{ top: (h - GRID_START) * HOUR_PX }} />
              ))}

              {(layout.get(date) ?? []).map(({ entry, top, height, pinned }) => {
                const project = projectById.get(entry.projectId);
                const client = project?.clientId ? clientById.get(project.clientId) : undefined;
                return (
                  <button
                    type="button"
                    key={entry.id}
                    className={`cal-block swatch-bg-${project?.swatch ?? 1}${
                      entry.id === justLogged ? ' is-new' : ''
                    }${!entry.billable ? ' is-unbilled' : ''}${pinned ? ' is-pinned' : ''}`}
                    style={{ top, height }}
                    onClick={() =>
                      project &&
                      onNavigate({ name: 'project', id: project.id, tab: 'dashboard' })
                    }
                  >
                    <span className="block-title">{entry.description}</span>
                    <span className="block-sub">
                      {project?.name}
                      {client ? ` · ${client.name}` : ''}
                    </span>
                    <span className="block-foot">
                      <span className="block-dur tabular">
                        <ClockIcon size={11} /> {formatHours(entry.hours)}
                      </span>
                      {entry.billable && <span className="block-billable">$</span>}
                    </span>
                  </button>
                );
              })}

              {date === today && (
                <span className="now-line" style={{ top: (NOW_HOUR - GRID_START) * HOUR_PX }} />
              )}
            </div>
          ))}
        </div>

        {popoverOpen && prefillProject && (
          <LogTimePopover
            projectName={prefillProject.name}
            swatch={prefillProject.swatch}
            clientName={prefillClient?.name}
            onClose={() => setPopoverOpen(false)}
            onLog={logIt}
          />
        )}
      </div>

      {nudgeOpen && prefillProject && (
        <RateNudge
          projectName={prefillProject.name}
          projectId={prefillProject.id}
          billedRate={prefillMetrics.billedRate}
          effectiveRate={prefillMetrics.effectiveRate}
          unbilledHours={prefillMetrics.unbilledHours}
          currency={prefillClient?.currency ?? 'USD'}
          onNavigate={onNavigate}
          onDismiss={() => setNudgeOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * Fires once the user logs the unbillable hour, in the slot Focus uses for its setup
 * checklist. The point is to close the loop immediately: the entry they just saved is
 * real work that no number in the product accounts for, and here is what it cost.
 *
 * It states the consequence and offers a way to look — it doesn't tell anyone to bill
 * the time or drop the client. That judgment stays with the user.
 */
function RateNudge({
  projectName,
  projectId,
  billedRate,
  effectiveRate,
  unbilledHours,
  currency,
  onNavigate,
  onDismiss,
}: {
  projectName: string;
  projectId: string;
  billedRate: number;
  effectiveRate: number;
  unbilledHours: number;
  currency: string;
  onNavigate: (route: Route) => void;
  onDismiss: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className="nudge" aria-live="polite">
      <div className="nudge-head">
        <span className="nudge-title">Time logged</span>
        <button
          type="button"
          className="nudge-collapse"
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand' : 'Collapse'}
          onClick={() => setCollapsed((v) => !v)}
        >
          <ChevronDown size={14} className={collapsed ? 'is-flipped' : undefined} />
        </button>
      </div>
      <span className="nudge-rule" />

      {!collapsed && (
        <>
          <p className="nudge-body">
            1h 45m on <strong>{projectName}</strong> that you won't invoice. It still
            counts against what this project actually pays you.
          </p>

          <div className="nudge-rates">
            <div className="nudge-rate">
              <span className="nudge-rate-label">Billed rate</span>
              <span className="nudge-rate-value tabular">
                {formatRate(billedRate, currency)}
              </span>
            </div>
            <div className="nudge-rate is-real">
              <span className="nudge-rate-label">Effective rate</span>
              <span className="nudge-rate-value tabular">
                {formatRate(effectiveRate, currency)}
              </span>
            </div>
            <p className="nudge-rate-note">
              {formatHours(unbilledHours)} unbilled on this project so far.
            </p>
          </div>

          <p className="nudge-next">What's next?</p>
          <button
            type="button"
            className="nudge-link"
            onClick={() => onNavigate({ name: 'reports' })}
          >
            <ReportIcon size={15} /> See my effective rate
          </button>
          <button
            type="button"
            className="nudge-link"
            onClick={() => onNavigate({ name: 'project', id: projectId, tab: 'dashboard' })}
          >
            <FolderIcon size={15} /> Open project dashboard
          </button>

          <button type="button" className="nudge-dismiss" onClick={onDismiss}>
            Don't show this again
          </button>
        </>
      )}
    </aside>
  );
}

function LogTimePopover({
  projectName,
  swatch,
  clientName,
  onClose,
  onLog,
}: {
  projectName: string;
  swatch: number;
  clientName?: string;
  onClose: () => void;
  onLog: () => void;
}) {
  const [billable, setBillable] = useState(false);

  return (
    <div className="log-pop" role="dialog" aria-label="Log time">
      <div className="log-head">
        <span className="log-title">
          Log time <InfoIcon size={13} />
        </span>
        <button type="button" className="log-close" aria-label="Close" onClick={onClose}>
          <CloseIcon size={15} />
        </button>
      </div>

      <p className="log-desc">Call ran long</p>

      <div className="log-chips">
        <button type="button" className="entry-chip">
          <TaskIcon size={13} /> Task
        </button>
        <button type="button" className={`entry-chip is-project swatch-bg-${swatch}`}>
          <FolderIcon size={13} /> {projectName}
        </button>
        {/*
          Left off deliberately. This is the moment the whole prototype turns on: the
          hour is real work for a real client, it just isn't billable — so Focus records
          it and then drops it from every number that matters.
        */}
        <button
          type="button"
          className={`entry-chip is-icon${billable ? ' is-on' : ''}`}
          aria-pressed={billable}
          onClick={() => setBillable((v) => !v)}
          title={billable ? 'Billable' : 'Not billable'}
        >
          $
        </button>
      </div>

      <div className="log-row">
        <span className="log-row-label">
          <TimelineIcon size={13} /> Plan
        </span>
        <button type="button" className="log-add">
          <PlusIcon size={12} /> Add
        </button>
      </div>

      <div className="log-row">
        <span className="log-row-label">
          <ClockIcon size={13} /> Log
        </span>
        <span className="log-when">
          <span className="log-date">Tue, Jul 28</span>
          <span className="log-time">10:00 AM</span>
          <span className="log-arrow">→</span>
          <span className="log-time">11:45 AM</span>
        </span>
        <span className="log-dur tabular">
          <ClockIcon size={12} /> 1h 45m
        </span>
        <button type="button" className="log-clear" aria-label="Clear">
          <CloseIcon size={12} />
        </button>
      </div>

      {clientName && (
        <p className="log-note">
          {billable
            ? `Billable to ${clientName}.`
            : `Not billable. ${clientName} won't be invoiced for this.`}
        </p>
      )}

      <div className="log-foot">
        {/* Scaffolding for reviewers, not product chrome — a cold opener needs one
            obvious thing to click before any of the rest works. */}
        <span className="log-hint">Tester, start here</span>
        <button type="button" className="btn btn-primary log-submit" onClick={onLog}>
          Log time • 1h 45m <span className="log-enter">⏎</span>
        </button>
      </div>
    </div>
  );
}

function label(h: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}
