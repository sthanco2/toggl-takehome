import { formatDate, formatHours } from '../lib/format';
import { Button, EmptyState } from './ui';
import './UnbilledPanel.css';

export type UnbilledEntry = {
  id: string;
  description: string;
  hours: number;
  date: string;
  /** Context line under the description — the project on a client page, the person on a project page. */
  meta: string;
};

/**
 * Unbilled time, shown wherever it's relevant.
 *
 * The entries themselves, largest first, each billable back in one click. Deliberately
 * no categorisation of *what kind* of unbilled work it was — Focus doesn't capture
 * that, and inventing it would put a number on screen nobody could reproduce.
 */
export function UnbilledPanel({
  unbilledHours,
  entries,
  onBill,
  emptyBody,
}: {
  unbilledHours: number;
  entries: UnbilledEntry[];
  onBill: (entryId: string) => void;
  emptyBody: string;
}) {
  return (
    <>
      <section className="card unbilled-card">
        <div className="card-head">
          <h2 className="card-title">Where the unbilled time went</h2>
          <span className="card-sub tabular">{formatHours(unbilledHours)}</span>
        </div>

        {entries.length === 0 ? (
          <EmptyState title="Nothing unbilled" body={emptyBody} />
        ) : (
          <>
            <p className="card-note">
              Tracked, but never invoiced. Bill any of it and the rate above updates.
            </p>
            <ul className="unbilled-list">
              {entries.map((entry) => (
                <li className="unbilled-row" key={entry.id}>
                  <span className="unbilled-hours tabular">{formatHours(entry.hours)}</span>
                  <div className="unbilled-main">
                    <span className="unbilled-desc">{entry.description}</span>
                    <span className="unbilled-meta">
                      {entry.meta} · {formatDate(entry.date)}
                    </span>
                  </div>
                  <Button size="sm" onClick={() => onBill(entry.id)}>
                    Bill it
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
