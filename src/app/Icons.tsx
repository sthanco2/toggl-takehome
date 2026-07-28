type IconProps = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const ClockIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.5V8l2.25 1.5" />
  </svg>
);

export const ReportIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2" />
    <path d="M5.25 10.5v-2M8 10.5v-5M10.75 10.5v-3.25" />
  </svg>
);

export const ClientIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="5.75" r="2.75" />
    <path d="M2.75 13.5a5.25 5.25 0 0 1 10.5 0" />
  </svg>
);

export const FolderIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M2 4.5a1.5 1.5 0 0 1 1.5-1.5h2.4a1 1 0 0 1 .8.4l.8 1.1h5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />
  </svg>
);

export const TaskIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M2.5 4.25 3.75 5.5 6 3.25M2.5 11.25l1.25 1.25L6 10.25M8.25 4.5h5.25M8.25 11.5h5.25" />
  </svg>
);

export const TimelineIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="2.25" y="3" width="11.5" height="3" rx="1" />
    <rect x="5.25" y="10" width="8.5" height="3" rx="1" />
  </svg>
);

export const MemberIcon = ClientIcon;

export const ApprovalIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="8" r="6.25" />
    <path d="m5.5 8.25 1.75 1.75 3.25-3.75" />
  </svg>
);

export const TimeOffIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M8 13.5V7M8 7c0-2.2 1.8-4 4-4 1.1 0 2 .9 2 2 0 1.1-.9 2-2 2zM8 7c0-2.2-1.8-4-4-4-1.1 0-2 .9-2 2 0 1.1.9 2 2 2z" />
  </svg>
);

export const UpgradeIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 11V5M5.5 7.5 8 5l2.5 2.5" />
  </svg>
);

export const DownloadIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M8 2.5v7M5.25 7l2.75 2.75L10.75 7M2.75 12.5h10.5" />
  </svg>
);

export const SettingsIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="8" r="2.25" />
    <path d="M8 1.75v1.5M8 12.75v1.5M14.25 8h-1.5M3.25 8h-1.5M12.42 3.58l-1.06 1.06M4.64 11.36l-1.06 1.06M12.42 12.42l-1.06-1.06M4.64 4.64 3.58 3.58" />
  </svg>
);

export const StarIcon = ({ size = 12, className }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    className={className}
    aria-hidden
  >
    <path d="m8 1.75 1.9 3.85 4.25.62-3.07 3 .72 4.23L8 11.45l-3.8 2 .72-4.23-3.07-3 4.25-.62z" />
  </svg>
);

export const ChevronDown = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="m4 6 4 4 4-4" />
  </svg>
);

export const ChevronRight = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="m6 4 4 4-4 4" />
  </svg>
);

export const ChevronLeft = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="m10 4-4 4 4 4" />
  </svg>
);

export const PlusIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M8 3.25v9.5M3.25 8h9.5" />
  </svg>
);

export const CloseIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export const SearchIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="7.25" cy="7.25" r="4.5" />
    <path d="m10.75 10.75 2.5 2.5" />
  </svg>
);

export const ArchiveIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3.25 6v6.5a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V6M6.5 9h3" />
  </svg>
);

export const InfoIcon = ({ size = 14, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 7.25v4M8 5.1v.1" />
  </svg>
);

export const PowerIcon = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className} aria-hidden strokeWidth={2}>
    <path d="M8 2.5v5.25M11.5 4.4a5 5 0 1 1-7 0" />
  </svg>
);
