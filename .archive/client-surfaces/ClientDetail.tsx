import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import { PROVISIONAL_ENTRY_THRESHOLD } from '../data/metrics';
import { formatHours, formatMoney, formatOverhead, formatRate } from '../lib/format';
import {
  AttributePill,
  Button,
  EmptyState,
  ProvisionalTag,
  SplitBar,
  Tooltip,
} from '../components/ui';
import { UnbilledPanel } from '../components/UnbilledPanel';
import { ClientFormModal } from '../components/ClientFormModal';
import { ArchiveIcon, ChevronLeft, ChevronRight, FolderIcon } from '../app/Icons';
import './ClientDetail.css';

/**
 * The client's own page — the equivalent of a project's Dashboard tab, scoped to one
 * client. Cross-client comparison lives in Reports; this page answers one question:
 * what is this client actually worth, and where did the difference go?
 */
export function ClientDetail({
  clientId,
  onNavigate,
}: {
  clientId: string;
  onNavigate: (route: Route) => void;
}) {
  const { metricsFor, entries, updateClient, setArchived, markEntryBillable } = useStore();
  const [editing, setEditing] = useState(false);

  const m = metricsFor(clientId);

  const unbilledEntries = useMemo(() => {
    if (!m) return [];
    const projectIds = new Set(m.projects.map((p) => p.project.id));
    return entries
      .filter((e) => !e.billable && projectIds.has(e.projectId))
      .sort((a, b) => b.hours - a.hours);
  }, [m, entries]);

  if (!m) {
    return (
      <EmptyState
        title="Client not found"
        body="This client may have been removed."
        action={
          <Button onClick={() => onNavigate({ name: 'clients' })}>Back to clients</Button>
        }
      />
    );
  }

  const { client } = m;
  const projectName = (id: string) =>
    m.projects.find((p) => p.project.id === id)?.project.name ?? 'Project';

  return (
    <div className="detail">
      <button className="back-link" type="button" onClick={() => onNavigate({ name: 'clients' })}>
        <ChevronLeft size={14} /> Clients
      </button>

      <div className="panel-head detail-head">
        <div className="detail-title">
          <h1 className="panel-title">{client.name}</h1>
          {client.archived && <span className="archived-badge">Archived</span>}
          <div className="attr-list">
            {client.attributes.map((a) => (
              <AttributePill key={`${a.key}-${a.value}`} value={a.value} />
            ))}
            {client.attributes.length === 0 && (
              <AttributePill value="No attributes yet" muted />
            )}
          </div>
        </div>
        <div className="detail-actions">
          <Button onClick={() => setEditing(true)}>Edit</Button>
          <Button
            variant={client.archived ? 'secondary' : 'danger'}
            onClick={() => setArchived(client.id, !client.archived)}
          >
            <ArchiveIcon size={14} />
            {client.archived ? 'Unarchive' : 'Archive'}
          </Button>
        </div>
      </div>

      {/* Headline: what they really pay, and the bar that explains it. */}
      <section className="rate-panel">
        <div className="rate-main">
          <span className="rate-panel-label">
            What {client.name} actually pays you
            <Tooltip text="Everything this client earned you, divided by every hour you spent on them — including the hours you never invoiced." />
          </span>
          <div className="rate-headline">
            <span className="rate-big tabular">{formatRate(m.effectiveRate, client.currency)}</span>
            {m.isProvisional && <ProvisionalTag entryCount={m.entryCount} />}
          </div>
          {m.isProvisional ? (
            <p className="rate-note">
              Based on {m.entryCount} logged {m.entryCount === 1 ? 'entry' : 'entries'}.
              This sharpens once you've tracked {PROVISIONAL_ENTRY_THRESHOLD} or more.
            </p>
          ) : m.rateGap > 1 ? (
            <p className="rate-note">
              You bill <strong>{formatRate(m.nominalRate, client.currency)}</strong>. The
              difference is <strong>{formatHours(m.unbilledHours)}</strong> you tracked and
              never invoiced.
            </p>
          ) : (
            <p className="rate-note">
              Almost exactly your {formatRate(m.nominalRate, client.currency)} rate — very
              little unbilled time here.
            </p>
          )}
        </div>

        <div className="rate-breakdown">
          <SplitBar billable={m.billableHours} unbilled={m.unbilledHours} height={10} />
          <div className="breakdown-legend">
            <div className="legend-item">
              <span className="legend-swatch is-billed" />
              <div>
                <span className="legend-value tabular">{formatHours(m.billableHours)}</span>
                <span className="legend-label">
                  Billed · {formatMoney(m.revenue, client.currency)}
                </span>
              </div>
            </div>
            <div className="legend-item">
              <span className="legend-swatch is-unbilled" />
              <div>
                <span className="legend-value tabular">{formatHours(m.unbilledHours)}</span>
                <span className="legend-label">
                  Unpaid · {formatOverhead(m.overheadRatio)} per hour billed
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <UnbilledPanel
        overhead={m.overhead}
        unbilledHours={m.unbilledHours}
        entries={unbilledEntries.map((e) => ({
          id: e.id,
          description: e.description,
          hours: e.hours,
          date: e.date,
          meta: projectName(e.projectId),
        }))}
        onBill={markEntryBillable}
        emptyBody="Every hour tracked against this client made it onto an invoice."
      />

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Projects</h2>
          <span className="card-sub">
            {m.projects.length} {m.projects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
        {m.projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            body="Assign a project to this client and its time rolls up here."
          />
        ) : (
          <table className="project-table">
            <thead>
              <tr>
                <th>Project</th>
                <th className="col-num">Tracked</th>
                <th className="col-num">Estimate</th>
                <th className="col-num">Earned</th>
                <th className="col-num">Real rate</th>
              </tr>
            </thead>
            <tbody>
              {m.projects.map((p) => {
                const over =
                  p.project.estimatedHours != null && p.totalHours > p.project.estimatedHours;
                return (
                  <tr key={p.project.id}>
                    <td>
                      <div className="project-cell">
                        <FolderIcon size={14} className={`swatch-${p.project.swatch}`} />
                        <span>{p.project.name}</span>
                        {p.project.fixedFee != null && (
                          <span className="pill fee-pill">
                            Fixed {formatMoney(p.project.fixedFee, client.currency)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="col-num tabular">{formatHours(p.totalHours)}</td>
                    <td className={`col-num tabular${over ? ' is-over' : ''}`}>
                      {p.project.estimatedHours != null
                        ? `${formatHours(p.project.estimatedHours)}${over ? ' over' : ''}`
                        : '—'}
                    </td>
                    <td className="col-num tabular">
                      {formatMoney(p.revenue, client.currency)}
                    </td>
                    <td className="col-num tabular col-strong">
                      {formatRate(p.effectiveRate, client.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {client.notes && (
        <section className="card notes-card">
          <div className="card-head">
            <h2 className="card-title">Notes</h2>
          </div>
          <p className="notes-body">{client.notes}</p>
        </section>
      )}

      <button
        className="compare-link"
        type="button"
        onClick={() => onNavigate({ name: 'reports' })}
      >
        Compare this against your other clients
        <ChevronRight size={14} />
      </button>

      {editing && (
        <ClientFormModal
          client={client}
          onClose={() => setEditing(false)}
          onSubmit={(input) => updateClient(client.id, input)}
        />
      )}
    </div>
  );
}
