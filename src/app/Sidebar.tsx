import {
  ApprovalIcon,
  ChevronDown,
  ClockIcon,
  DownloadIcon,
  FolderIcon,
  MemberIcon,
  ReportIcon,
  SettingsIcon,
  StarIcon,
  TaskIcon,
  TimeOffIcon,
  TimelineIcon,
  UpgradeIcon,
} from './Icons';
import type { Route } from '../state/router';
import './Sidebar.css';

type Item = {
  label: string;
  icon: typeof ClockIcon;
  route: Route;
  premium?: boolean;
};

type Section = { heading: string; items: Item[] };

/**
 * Mirrors the real Focus sidebar (docs/reference/). Timer, Projects and Reports are
 * built; everything else is a dead stub, which the brief explicitly allows.
 */
const SECTIONS: Section[] = [
  {
    heading: 'Track',
    items: [{ label: 'Timer', icon: ClockIcon, route: { name: 'timer' } }],
  },
  {
    heading: 'Analyze',
    items: [{ label: 'Reports', icon: ReportIcon, route: { name: 'reports' } }],
  },
  {
    heading: 'Plan',
    items: [
      { label: 'Projects', icon: FolderIcon, route: { name: 'projects' } },
      { label: 'Tasks', icon: TaskIcon, route: { name: 'stub', page: 'tasks' } },
      { label: 'Timeline', icon: TimelineIcon, route: { name: 'stub', page: 'timeline' }, premium: true },
    ],
  },
  {
    heading: 'Manage',
    items: [
      { label: 'Members', icon: MemberIcon, route: { name: 'stub', page: 'members' } },
      { label: 'Approvals', icon: ApprovalIcon, route: { name: 'stub', page: 'approvals' }, premium: true },
      { label: 'Time off', icon: TimeOffIcon, route: { name: 'stub', page: 'time-off' }, premium: true },
    ],
  },
];

function isActive(route: Route, item: Item): boolean {
  if (item.route.name === 'timer') return route.name === 'timer';
  if (item.route.name === 'reports') return route.name === 'reports';
  if (item.route.name === 'projects') {
    return route.name === 'projects' || route.name === 'project';
  }
  if (item.route.name === 'stub' && route.name === 'stub') {
    return item.route.page === route.page;
  }
  return false;
}

export function Sidebar({
  route,
  onNavigate,
}: {
  route: Route;
  onNavigate: (route: Route) => void;
}) {
  return (
    <nav className="sidebar" aria-label="Main">
      <button className="workspace" type="button">
        <span className="workspace-name">Freelancer Organiza…</span>
        <ChevronDown size={14} />
      </button>

      <div className="nav-scroll">
        {SECTIONS.map((section) => (
          <div className="nav-section" key={section.heading}>
            <div className="nav-heading">{section.heading}</div>
            {section.items.map((item) => {
              const active = isActive(route, item);
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`nav-item${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.route)}
                >
                  <Icon size={16} />
                  <span className="nav-label">{item.label}</span>
                  {item.premium && <StarIcon size={11} className="nav-star" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="nav-footer">
        <button className="nav-item nav-upgrade" type="button">
          <UpgradeIcon size={16} />
          <span className="nav-label">Upgrade</span>
          <span className="trial-badge">30 days</span>
        </button>
        <button className="nav-item" type="button">
          <DownloadIcon size={16} />
          <span className="nav-label">Download apps</span>
        </button>
        <button className="nav-item" type="button">
          <SettingsIcon size={16} />
          <span className="nav-label">Settings</span>
        </button>
      </div>
    </nav>
  );
}
