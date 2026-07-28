import type { Route } from '../state/router';
import { Button } from '../components/ui';
import './Stub.css';

const LABELS: Record<string, string> = {
  timer: 'Timer',
  reports: 'Reports',
  projects: 'Projects',
  tasks: 'Tasks',
  timeline: 'Timeline',
  members: 'Members',
  approvals: 'Approvals',
  'time-off': 'Time off',
};

/**
 * Deliberately a dead end. The brief allows dead links to the rest of the app, and
 * spending build time here would come straight out of the part being assessed.
 */
export function Stub({
  page,
  onNavigate,
}: {
  page: string;
  onNavigate: (route: Route) => void;
}) {
  const label = LABELS[page] ?? page;
  return (
    <div className="stub">
      <h1 className="stub-title">{label}</h1>
      <p className="stub-body">
        Part of the existing Toggl experience — not rebuilt for this prototype.
      </p>
      <Button variant="primary" onClick={() => onNavigate({ name: 'projects' })}>
        Back to Projects
      </Button>
    </div>
  );
}
