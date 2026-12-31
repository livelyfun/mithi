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
