import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import { computeProjectMetrics } from '../data/metrics';
import { defaultRange } from '../data/seed';
import { formatHours, formatMoney } from '../lib/format';
import { Button } from '../components/ui';
import {
  ChevronDown,
  FolderIcon,
  PlusIcon,
  ReportIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
  TaskIcon,
  TimelineIcon,
} from '../app/Icons';
import './ProjectsList.css';

/** Matches the existing Projects panel in docs/reference/projects_panel.png. */
export function ProjectsList({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const { clients, projects, entries } = useStore();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const rows = useMemo(
    () =>
      projects.map((p) =>
        computeProjectMetrics(
          p,
          entries,
          p.clientId ? clientById.get(p.clientId) : undefined,
          defaultRange,
        ),
      ),
    [projects, entries, clientById],
  );

  const allSelected = selected.size === rows.length && rows.length > 0;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <div className="panel-head">
        <h1 className="panel-title">Projects</h1>
        <Button variant="primary">
          <PlusIcon size={14} /> New project
        </Button>
      </div>

      <div className="panel-toolbar">
        <button type="button" className="pill-control">
          <TaskIcon size={14} /> Active <ChevronDown size={13} />
        </button>
        <button type="button" className="pill-control is-pressed">
          <ReportIcon size={14} /> Filters
        </button>
        <button type="button" className="pill-control">
          <TimelineIcon size={14} /> Group by
        </button>
        <button type="button" className="pill-control">
          <ChevronDown size={14} /> Sort by
        </button>

        <div className="panel-toolbar-right">
          <button type="button" className="icon-button" aria-label="Search">
            <SearchIcon size={16} />
          </button>
          <button type="button" className="icon-button has-star" aria-label="Export">
            <FolderIcon size={16} />
            <StarIcon size={9} className="corner-star" />
          </button>
          <button type="button" className="icon-button" aria-label="Settings">
            <SettingsIcon size={16} />
          </button>
        </div>
      </div>

      <div className="panel-subtoolbar">
        <button type="button" className="pill-control is-plain">
          <PlusIcon size={13} /> Filter
        </button>
      </div>

      <table className="panel-table projects-table">
        <thead>
          <tr>
            <th className="col-check">
              <input
                type="checkbox"
                aria-label="Select all projects"
                checked={allSelected}
                onChange={() =>
                  setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.project.id)))
                }
              />
            </th>
            <th>Project</th>
            <th>Client</th>
            <th className="col-center">Billable</th>
            <th className="th-right">Rate</th>
            <th>Dates</th>
            <th>Time status</th>
            <th className="th-right">Fixed fee</th>
            <th>
              Tags <StarIcon size={10} className="head-star" />
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => {
            const client = m.project.clientId ? clientById.get(m.project.clientId) : undefined;
            const over =
              m.project.estimatedHours != null && m.totalHours > m.project.estimatedHours;
            return (
              <tr
                key={m.project.id}
                className="project-row"
                onClick={() =>
                  onNavigate({ name: 'project', id: m.project.id, tab: 'dashboard' })
                }
              >
                <td className="col-check" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${m.project.name}`}
                    checked={selected.has(m.project.id)}
                    onChange={() => toggle(m.project.id)}
                  />
                </td>
                <td>
                  <div className="project-cell">
                    <FolderIcon size={15} className={`swatch-${m.project.swatch}`} />
                    <span className={`project-name swatch-${m.project.swatch}`}>
                      {m.project.name}
                    </span>
                  </div>
                </td>
                <td className="muted-cell">{client?.name ?? ''}</td>
                <td className="col-center">
                  {m.hasRate && <span className="billable-badge">$</span>}
                </td>
                <td className="col-num tabular">
                  {m.project.fixedFee == null && m.hasRate ? (
                    <>
                      {m.billedRate.toFixed(0)} <span className="unit">{client?.currency ?? 'USD'}</span>
                    </>
                  ) : (
                    ''
                  )}
                </td>
                <td className="muted-cell tabular">
                  {m.project.startDate
                    ? `${short(m.project.startDate)} – ${short(m.project.endDate)}`
                    : ''}
                </td>
                <td className="tabular">{formatHours(m.totalHours)}</td>
                <td className="col-num tabular">
                  {m.project.fixedFee != null ? (
                    <>
                      {formatMoney(m.project.fixedFee).replace('$', '')}{' '}
                      <span className="unit">{client?.currency ?? 'USD'}</span>
                    </>
                  ) : (
                    ''
                  )}
                </td>
                <td className={`col-num tabular${over ? ' is-over' : ''}`}>
                  {m.project.estimatedHours != null
                    ? `${over ? '+' : '−'}${formatHours(Math.abs(m.totalHours - m.project.estimatedHours))}`
                    : ''}
                </td>
                <td />
              </tr>
            );
          })}
        </tbody>
      </table>

      <button className="panel-add" type="button">
        <PlusIcon size={13} /> Add project
      </button>
    </>
  );
}

function short(iso?: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
