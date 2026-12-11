export type StageId =
  | 'hero'
  | 'about'
  | 'services'
  | 'projects'
  | 'journey'
  | 'contact';

export interface WorldStage {
  id: StageId;
  label: string;
  shortLabel: string;
  theme: 'sky' | 'meadow' | 'hills' | 'crimson' | 'cave' | 'night';
  ground: 'brick' | 'grass';
}

export const WORLD_STAGES: readonly WorldStage[] = [
  { id: 'hero', label: 'Home', shortLabel: 'Start', theme: 'sky', ground: 'brick' },
  { id: 'about', label: 'About Me', shortLabel: 'About', theme: 'meadow', ground: 'grass' },
  { id: 'services', label: 'My Services', shortLabel: 'Services', theme: 'hills', ground: 'grass' },
  { id: 'projects', label: 'My Projects', shortLabel: 'Projects', theme: 'crimson', ground: 'grass' },
  { id: 'journey', label: 'Education & Craft', shortLabel: 'Journey', theme: 'cave', ground: 'brick' },
  { id: 'contact', label: 'Contact Me', shortLabel: 'Contact', theme: 'night', ground: 'grass' },
] as const;

export type ProjectCategory = 'all' | 'systems' | 'ai-fullstack' | 'client';

export interface ProjectLink {
  label: string;
  href: string;
  kind: 'live' | 'source';
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: Exclude<ProjectCategory, 'all'>;
  categoryLabel: string;
  imageKey:
    | 'release-guardian'
    | 'stockpilot'
    | 'mpm-services'
    | 'water-factory'
    | 'ai-reel-studio'
    | 'stockmatrix'
    | 'nepal-clients';
  imageAlt: string;
  tags: readonly string[];
  fullStack: readonly string[];
  links: readonly ProjectLink[];
}

export interface ContactFormValues {
  name: string;
  email: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export interface ContactValidationResult {
  isValid: boolean;
  errors: ContactFormErrors;
}

export function clampStageIndex(index: number, total: number = WORLD_STAGES.length): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, Math.round(index)));
}

export function getStageScrollTarget(stageIndex: number, viewportWidth: number): number {
  if (viewportWidth <= 0) return 0;
  const clamped = clampStageIndex(stageIndex);
  return clamped * viewportWidth;
}

export function getActiveStageFromScroll(
  scrollLeft: number,
  viewportWidth: number,
  stageCount: number = WORLD_STAGES.length
): number {
  if (viewportWidth <= 0 || stageCount <= 0) return 0;
  const raw = Math.round(scrollLeft / viewportWidth);
  return clampStageIndex(raw, stageCount);
}

/**
 * Returns HUD progress bar percentage between (100 / stageCount)% at stage 0
 * and 100% at the final stage, matching the Gamefolio top-right level bar.
 */
export function computeProgressPercent(
  scrollLeft: number,
  maxScrollLeft: number,
  stageCount: number = WORLD_STAGES.length
): number {
  const safeStages = Math.max(1, stageCount);
  const basePercent = Math.round(100 / safeStages);
  if (maxScrollLeft <= 0) return basePercent;
  const ratio = Math.max(0, Math.min(1, scrollLeft / maxScrollLeft));
  return Math.round(basePercent + ratio * (100 - basePercent));
}

export function computeCharacterFacing(
  deltaX: number,
  previousFacing: 'left' | 'right'
): 'left' | 'right' {
  if (deltaX > 0.5) return 'right';
  if (deltaX < -0.5) return 'left';
  return previousFacing;
}

export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number
): { items: T[]; totalPages: number; currentPage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const currentPage = Math.max(0, Math.min(totalPages - 1, requestedPage));
  const start = currentPage * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalPages,
    currentPage,
  };
}

export function filterProjects(
  projects: readonly ProjectItem[],
  category: ProjectCategory
): ProjectItem[] {
  if (category === 'all') return [...projects];
  return projects.filter((p) => p.category === category);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactForm(input: ContactFormValues): ContactValidationResult {
  const errors: ContactFormErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (name.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (message.length < 10) {
    errors.message = 'Please write a short message (at least 10 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
