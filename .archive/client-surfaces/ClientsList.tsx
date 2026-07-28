import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import type { ClientMetrics } from '../data/metrics';
import { formatHours, formatOverhead, formatRate } from '../lib/format';
import { AttributePill, Button, EmptyState, ProvisionalTag, Tooltip } from '../components/ui';
import { ClientFormModal } from '../components/ClientFormModal';
import { ChevronDown, ClientIcon, PlusIcon, SearchIcon, SettingsIcon } from '../app/Icons';
import './ClientsList.css';

type SortKey = 'name' | 'totalHours' | 'overheadRatio' | 'effectiveRate';

/**
 * The roster. Layout follows the existing Projects panel (docs/reference/): full-bleed,
 * no card wrapper, pill toolbar, sortable uppercase headers, add-row at the bottom.
 *
 * Cross-client comparison lives in Reports — Focus keeps entities in PLAN and
 * comparison in ANALYZE, and grouping many clients is squarely the second thing.
 * What stays here is the one column that makes the page argue for itself: real rate
 * against the headline rate the client thinks they're paying.
 */
export function ClientsList({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const { metrics, addClient } = useStore();
  const [showArchived, setShowArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({
    key: 'effectiveRate',
    asc: false,
  });

  const archivedCount = metrics.filter((m) => m.client.archived).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = metrics.filter((m) => {
      if (m.client.archived !== showArchived) return false;
      if (!q) return true;
      return (
        m.client.name.toLowerCase().includes(q) ||
        m.client.attributes.some((a) => a.value.toLowerCase().includes(q))
      );
    });

    const dir = sort.asc ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort.key === 'name') return a.client.name.localeCompare(b.client.name) * dir;
      return (a[sort.key] - b[sort.key]) * dir;
    });
  }, [metrics, showArchived, query, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((prev) =>
      prev.key === key ? { key, asc: !prev.asc } : { key, asc: key === 'name' },
    );

  return (
    <>
      <div className="panel-head">
        <h1 className="panel-title">Clients</h1>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <PlusIcon size={14} /> New client
        </Button>
      </div>

      <div className="panel-toolbar">
        <button
          type="button"
          className="pill-control"
          onClick={() => setShowArchived((v) => !v)}
        >
          <ClientIcon size={14} />
          {showArchived ? 'Archived' : 'Active'}
          <ChevronDown size={13} />
        </button>
        {archivedCount > 0 && !showArchived && (
          <span className="toolbar-note">{archivedCount} archived</span>
        )}

        <div className="panel-toolbar-right">
          {searching ? (
            <input
              className="input search-input"
              placeholder="Search clients"
              value={query}
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => !query && setSearching(false)}
            />
          ) : (
            <button
              type="button"
              className="icon-button"
              aria-label="Search clients"
              onClick={() => setSearching(true)}
            >
              <SearchIcon size={16} />
            </button>
          )}
          <button type="button" className="icon-button" aria-label="Settings">
            <SettingsIcon size={16} />
          </button>
        </div>
      </div>

      {metrics.length === 0 ? (
        <EmptyState
          title="No clients yet"
          body="Add a client and every hour you track against them starts adding up — what you earned, and what it actually cost you."
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              <PlusIcon size={14} /> New client
            </Button>
          }
        />
      ) : (
        <>
          <table className="panel-table client-table">
            <thead>
              <tr>
                <th>
                  <SortHeader label="Client" k="name" sort={sort} onSort={toggleSort} />
                </th>
                <th className="col-attrs">Attributes</th>
                <th className="th-right">
                  <SortHeader
                    label="Tracked"
                    k="totalHours"
                    sort={sort}
                    onSort={toggleSort}
                  />
                </th>
                <th className="th-right">
                  <SortHeader
                    label="Overhead"
                    k="overheadRatio"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <Tooltip text="Unpaid time you spend for every hour you bill this client — calls that run long, extra revisions, questions between jobs." />
                </th>
                <th className="th-right col-rate">
                  <SortHeader
                    label="Real rate"
                    k="effectiveRate"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <Tooltip text="What this client actually paid you per hour — everything you earned divided by every hour you spent on them, invoiced or not." />
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <ClientRow key={m.client.id} m={m} onNavigate={onNavigate} />
              ))}
            </tbody>
          </table>

          {rows.length === 0 && (
            <EmptyState
              title={query ? 'No matches' : 'No archived clients'}
              body={
                query
                  ? 'Try a different name or attribute.'
                  : 'Clients you archive show up here, with their history intact.'
              }
            />
          )}

          {!showArchived && (
            <button className="panel-add" type="button" onClick={() => setCreating(true)}>
              <PlusIcon size={13} /> Add client
            </button>
          )}
        </>
      )}

      {creating && (
        <ClientFormModal onClose={() => setCreating(false)} onSubmit={addClient} />
      )}
    </>
  );
}

function SortHeader({
  label,
  k,
  sort,
  onSort,
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; asc: boolean };
  onSort: (k: SortKey) => void;
}) {
  const active = sort.key === k;
  return (
    <button
      type="button"
      className={`sortable${active ? ' is-sorted' : ''}`}
      onClick={() => onSort(k)}
    >
      {label}
      <ChevronDown
        size={12}
        className={`sort-caret${active && sort.asc ? ' is-asc' : ''}`}
      />
    </button>
  );
}

function ClientRow({
  m,
  onNavigate,
}: {
  m: ClientMetrics;
  onNavigate: (route: Route) => void;
}) {
  const go = () => onNavigate({ name: 'client', id: m.client.id });
  const heavy = m.overheadRatio >= 0.4;

  return (
    <tr
      className="client-row"
      tabIndex={0}
      role="link"
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      }}
    >
      <td>
        <div className="client-cell">
          <ClientIcon size={15} className="client-glyph" />
          <span className="client-name">{m.client.name}</span>
        </div>
      </td>
      <td className="col-attrs">
        <div className="attr-list">
          {m.client.attributes.slice(0, 2).map((a) => (
            <AttributePill key={a.key} value={a.value} />
          ))}
          {m.client.attributes.length > 2 && (
            <span className="attr-more">+{m.client.attributes.length - 2}</span>
          )}
          {m.client.attributes.length === 0 && (
            <AttributePill value="No attributes" muted />
          )}
        </div>
      </td>
      <td className="col-num tabular">{formatHours(m.totalHours)}</td>
      <td className="col-num">
        <span className={`overhead-value tabular${heavy ? ' is-heavy' : ''}`}>
          {m.unbilledHours > 0 ? formatOverhead(m.overheadRatio) : '—'}
        </span>
        {m.overhead.length > 0 && (
          <span className="overhead-kind">per hour billed</span>
        )}
      </td>
      <td className="col-num col-rate">
        <div className="rate-cell">
          <span className="rate-value tabular">
            {formatRate(m.effectiveRate, m.client.currency)}
          </span>
          {m.isProvisional ? (
            <ProvisionalTag entryCount={m.entryCount} />
          ) : (
            m.rateGap > 1 && (
              <span className="rate-gap tabular">
                from {formatRate(m.nominalRate, m.client.currency)}
              </span>
            )
          )}
        </div>
      </td>
    </tr>
  );
}
