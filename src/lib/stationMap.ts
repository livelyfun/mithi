export const EXPECTED_PROJECT_IDS = [
  'release-guardian',
  'stockpilot',
  'mpm-services',
  'water-factory-erp',
  'ai-reel-studio',
  'stockmatrix',
  'nepal-clients',
] as const;

export const EXPECTED_SKILL_IDS = [
  'languages',
  'frontend',
  'backend',
  'data',
  'ai-rag',
  'devops-qa',
] as const;

export const EXPECTED_JOURNEY_IDS = ['schooling', 'bit-degree', 'how-i-work'] as const;

export function findById<T extends { id: string }>(items: readonly T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

export function getInteractionLabel(role: string | undefined, itemId: string | undefined): string | null {
  if (!role) return null;
  if (role === 'mailbox') return 'Contact Mithlesh';
  if (role === 'parcelCV') return 'Download CV (PDF)';
  if (role === 'noticeBoard') return 'Live Client Sites';
  if (role === 'menuBoard') return 'Services Menu';
  if (role === 'flag' && itemId === 'summit-flag') return 'Let’s Build Together';
  return null;
}
