import type { AttributeCategory } from './types';

export type AttributeDefinition = {
  key: string;
  category: AttributeCategory;
  label: string;
  /** Shown under the heading during onboarding, where the payoff isn't obvious yet. */
  hint: string;
  values: string[];
};

/**
 * Fixed taxonomy. Presented as client *attributes* rather than tags: Focus's existing
 * project tags are flat labels, and flat labels can't be grouped by. Keeping these
 * visually distinct signals a deliberately different thing rather than a second,
 * inconsistent tag system.
 */
export const ATTRIBUTE_DEFINITIONS: AttributeDefinition[] = [
  {
    key: 'source',
    category: 'source',
    label: 'How you found them',
    hint: 'Later this tells you which channels are actually worth your time.',
    values: [
      'Referral',
      'Freelance platform',
      'Inbound',
      'Cold outreach',
      'Returning client',
      'Personal network',
    ],
  },
  {
    key: 'engagementType',
    category: 'engagementType',
    label: 'How you work with them',
    hint: 'Retainers and one-off projects rarely pay the same in practice.',
    values: ['Retainer', 'Project-based', 'Ad-hoc / hourly'],
  },
  {
    key: 'size',
    category: 'size',
    label: 'How big they are',
    hint: 'Bigger clients often carry more unbilled overhead.',
    values: ['Solo / individual', 'Small business', 'Mid-market', 'Enterprise'],
  },
  {
    key: 'industry',
    category: 'industry',
    label: 'Industry',
    hint: 'Optional. Useful once you have a few clients in the same space.',
    values: [
      'Software',
      'Healthcare',
      'E-commerce',
      'Finance',
      'Media',
      'Logistics',
      'Non-profit',
      'Other',
    ],
  },
];

export const ATTRIBUTE_BY_KEY = new Map(
  ATTRIBUTE_DEFINITIONS.map((d) => [d.key, d]),
);

export function attributeLabel(key: string): string {
  return ATTRIBUTE_BY_KEY.get(key)?.label ?? key;
}

/** Short label used in table headers and the group-by control, where the long form is too wordy. */
export const SHORT_LABELS: Record<string, string> = {
  source: 'Source',
  engagementType: 'Engagement',
  size: 'Size',
  industry: 'Industry',
};

export function shortLabel(key: string): string {
  return SHORT_LABELS[key] ?? key;
}
