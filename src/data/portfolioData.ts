import releaseGuardianImg from '../assets/images/project_release_guardian_1797002008956.jpg';
import waterFactoryImg from '../assets/images/project_water_factory_erp_1797002009417.jpg';
import nepalClientsImg from '../assets/images/project_nepal_client_sites_1797002009732.jpg';
import type { ProjectItem } from './types';

export const PROJECT_IMAGES: Record<ProjectItem['imageKey'], string> = {
  'release-guardian': releaseGuardianImg,
  stockpilot: '/images/stockpilot.png',
  'mpm-services': '/images/mpm-services-live.jpg',
  'water-factory': waterFactoryImg,
  'ai-reel-studio': '/images/ai-reel-studio.jpg',
  stockmatrix: '/images/stockmatrix.jpg',
  'nepal-clients': nepalClientsImg,
};

export const PROFILE_INFO = {
  shortName: 'Mithlesh',
  fullName: 'Mithlesh Kumar Das',
  role: 'Software Developer',
  subRole: 'Full-Stack & AI Engineer',
  heroLead:
    'Building full-stack products, backend services, and AI/RAG workflows from Biratnagar, Nepal.',
  email: 'mithleshkumardas527@gmail.com',
  phone: '+977-9703817024',
  phoneHref: 'tel:+9779703817024',
  location: 'Biratnagar, Province 1, Nepal',
  workingHours: '10:00 – 18:00 NPT (UTC+5:45)',
  linkedin: 'https://www.linkedin.com/in/mithlesh-das-876973343/',
  github: 'https://github.com/livelyfun',
  cvPath: '/Mithlesh_Kumar_Das_CV.pdf',
  profileImage: '/images/profile.jpg',
  storyParagraphs: [
    "I'm Mithlesh Kumar Das, a software developer from Biratnagar, Nepal, currently completing a Bachelor of Information Technology at Mahendra Morang Adarsh Multiple Campus.",
    'My work sits where business operations meet engineering — from Stockpilot and Release Guardian to Water Factory ERP and production client websites on Vercel. I care about data models, concurrency, RBAC, audit trails, automated tests, Docker, and observability.',
  ],
  skillHighlights: [
    'Languages: TypeScript, JavaScript, Python, C#, SQL, HTML5, CSS3',
    'Frontend: React, Next.js (App Router), Vite, Tailwind CSS',
    'Backend: FastAPI, ASP.NET Core MVC, Node.js, Express, WebSockets',
    'Data & Cache: PostgreSQL, SQLAlchemy, EF Core, Prisma, Redis',
    'AI & RAG: RAG pipelines, Gemini API, document retrieval flows',
    'DevOps & QA: Docker, GitHub Actions, Playwright, Lighthouse, xUnit',
  ],
} as const;

export interface SkillGroup {
  id: 'languages' | 'frontend' | 'backend' | 'data' | 'ai-rag' | 'devops-qa';
  title: string;
  items: readonly string[];
}

export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    id: 'languages',
    title: 'Languages',
    items: ['TypeScript', 'JavaScript', 'Python', 'C#', 'SQL', 'HTML5', 'CSS3'],
  },
  {
    id: 'frontend',
    title: 'Frontend',
    items: ['React', 'Next.js (App Router)', 'Vite', 'Tailwind CSS'],
  },
  {
    id: 'backend',
    title: 'Backend',
    items: ['FastAPI', 'ASP.NET Core MVC', 'Node.js', 'Express', 'WebSockets'],
  },
  {
    id: 'data',
    title: 'Data & Cache',
    items: ['PostgreSQL', 'SQLAlchemy', 'EF Core', 'Prisma', 'Redis'],
  },
  {
    id: 'ai-rag',
    title: 'AI & RAG',
    items: ['RAG pipelines', 'Gemini API', 'Document retrieval flows'],
  },
  {
    id: 'devops-qa',
    title: 'DevOps & QA',
    items: ['Docker', 'GitHub Actions', 'Playwright', 'Lighthouse', 'xUnit'],
  },
] as const;

export interface ServiceSlide {
  id: string;
  title: string;
  description: string;
  stackNote: string;
  icon: 'layers' | 'server' | 'cpu' | 'shield';
}

export const SERVICE_SLIDES: readonly ServiceSlide[] = [
  {
    id: 'fullstack',
    title: 'Full-Stack Products',
    description:
      'Building responsive, accessible web applications and client websites with Next.js, React, TypeScript, and PostgreSQL deployed cleanly on Vercel.',
    stackNote: 'Next.js · React · TypeScript · Tailwind CSS · Vercel',
    icon: 'layers',
  },
  {
    id: 'backend',
    title: 'Backend & ERP Systems',
    description:
      'Engineering concurrency-safe APIs, immutable stock ledgers, OAuth2/JWT auth, RBAC, audit trails, and real-time WebSocket data streams.',
    stackNote: 'FastAPI · ASP.NET Core · Node.js · PostgreSQL · Redis',
    icon: 'server',
  },
  {
    id: 'ai-rag',
    title: 'AI & RAG Workflows',
    description:
      'Integrating retrieval-augmented knowledge pipelines, Gemini AI media orchestration, and practical AI features directly into operational software.',
    stackNote: 'RAG Pipelines · Gemini API · Python · Express · Web Audio',
    icon: 'cpu',
  },
  {
    id: 'reliability',
    title: 'Monitoring & DevOps',
    description:
      'Shipping deterministic HTTP, Playwright, and Lighthouse checks alongside Docker Compose environments, xUnit/pytest suites, and GitHub Actions CI.',
    stackNote: 'Playwright · Lighthouse · Docker · xUnit · GitHub Actions',
    icon: 'shield',
  },
];

export const PROJECTS: readonly ProjectItem[] = [
  {
    id: 'release-guardian',
    title: 'Release Guardian',
    tagline: 'Synthetic monitoring & release verification',
    description:
      'Self-hosted, multi-tenant reliability platform running deterministic HTTP, Playwright browser, and Lighthouse checks to correlate regressions with deployments.',
    category: 'systems',
    categoryLabel: 'Backend & Systems',
    imageKey: 'release-guardian',
    imageAlt: 'Release Guardian synthetic monitoring and Lighthouse verification dashboard',
    tags: ['FastAPI', 'Next.js', 'Playwright'],
    fullStack: [
      'Python',
      'FastAPI',
      'Next.js',
      'TypeScript',
      'Playwright',
      'Lighthouse',
      'PostgreSQL',
      'Redis',
      'Celery',
      'Docker',
    ],
    links: [
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/Release-Guardian',
        kind: 'source',
      },
    ],
  },
  {
    id: 'stockpilot',
    title: 'Stockpilot',
    tagline: 'Inventory & stock control ERP',
    description:
      'ASP.NET Core MVC inventory system featuring an immutable stock ledger, weighted-average costing, concurrency-safe deductions, RBAC, and audit trails.',
    category: 'systems',
    categoryLabel: 'Backend & Systems',
    imageKey: 'stockpilot',
    imageAlt: 'Stockpilot inventory dashboard showing stock value and recent movements',
    tags: ['C#', '.NET 10', 'PostgreSQL'],
    fullStack: [
      'C#',
      '.NET 10',
      'ASP.NET Core MVC',
      'EF Core',
      'PostgreSQL 17',
      'Bootstrap',
      'xUnit',
      'Docker',
    ],
    links: [
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/Stockpilot',
        kind: 'source',
      },
    ],
  },
  {
    id: 'mpm-services',
    title: 'MPM Services',
    tagline: 'Melbourne property maintenance site',
    description:
      'Production Next.js website for a family-owned Melbourne property maintenance business with local SEO, structured data, gallery, reviews, and quote flows.',
    category: 'client',
    categoryLabel: 'Client Sites',
    imageKey: 'mpm-services',
    imageAlt: 'MPM Services Melbourne property maintenance website homepage',
    tags: ['Next.js', 'TypeScript', 'Local SEO'],
    fullStack: ['Next.js', 'TypeScript', 'React', 'Vercel', 'Structured Data SEO', 'Accessibility'],
    links: [
      { label: 'Live Site', href: 'https://mpm-services.vercel.app/', kind: 'live' },
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/Melbourne-Property-Management-and-Services-Australia',
        kind: 'source',
      },
    ],
  },
  {
    id: 'water-factory-erp',
    title: 'Water Factory ERP',
    tagline: 'Inventory, delivery & RAG knowledge',
    description:
      'Warehouse-scoped ERP managing inventory, deliveries, returns, payments, and receivables, extended with RAG knowledge flows for business docs.',
    category: 'ai-fullstack',
    categoryLabel: 'AI & Full-Stack',
    imageKey: 'water-factory',
    imageAlt: 'Water Factory ERP warehouse stock ledger and delivery management interface',
    tags: ['Next.js', 'PostgreSQL', 'RAG'],
    fullStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'RAG Pipelines', 'Vercel'],
    links: [
      { label: 'Live Site', href: 'https://water-factory-erp-gamma.vercel.app/', kind: 'live' },
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/stock-management-system-rag-setup-',
        kind: 'source',
      },
    ],
  },
  {
    id: 'ai-reel-studio',
    title: 'AI Reel Studio',
    tagline: 'Prompt to short-form video studio',
    description:
      'End-to-end creation studio turning prompts into Reels, Shorts, and TikToks via storyboard generation, asset orchestration, audio synthesis, and captions.',
    category: 'ai-fullstack',
    categoryLabel: 'AI & Full-Stack',
    imageKey: 'ai-reel-studio',
    imageAlt: 'AI Reel Studio short-form video creation interface',
    tags: ['React', 'Gemini AI', 'Web Audio'],
    fullStack: ['TypeScript', 'React', 'Vite', 'Express', 'Gemini AI', 'Web Audio API'],
    links: [
      { label: 'Live Site', href: 'https://ai-reel-studio-eta.vercel.app/', kind: 'live' },
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/AI-Reel-Studio',
        kind: 'source',
      },
    ],
  },
  {
    id: 'stockmatrix',
    title: 'StockMatrix',
    tagline: 'Multi-market real-time stock terminal',
    description:
      'Full-stack terminal spanning NASDAQ, NYSE, NSE, BSE, LSE, and HKEX with FastAPI OAuth2/JWT, Redis TTL caching, WebSockets, and SVG candlesticks.',
    category: 'systems',
    categoryLabel: 'Backend & Systems',
    imageKey: 'stockmatrix',
    imageAlt: 'StockMatrix multi-market real-time stock trading terminal dashboard',
    tags: ['FastAPI', 'Redis', 'WebSockets'],
    fullStack: [
      'Python',
      'FastAPI',
      'SQLAlchemy',
      'Redis',
      'WebSockets',
      'Docker',
      'React',
      'TypeScript',
      'Tailwind CSS',
    ],
    links: [
      {
        label: 'Source Code',
        href: 'https://github.com/livelyfun/Track-the-stock-market',
        kind: 'source',
      },
    ],
  },
  {
    id: 'nepal-clients',
    title: 'Nepal Client Sites',
    tagline: 'Production business sites on Vercel',
    description:
      'Responsive websites with local SEO and booking flows for Gorkhali Gym (Itahari), Hotel Gorkha (Dharan), Hotel Mamta (Ilam), and a trainer portfolio.',
    category: 'client',
    categoryLabel: 'Client Sites',
    imageKey: 'nepal-clients',
    imageAlt: 'Showcase of responsive Nepali hotel and fitness business websites',
    tags: ['Next.js', 'Vercel', 'Local SEO'],
    fullStack: ['Next.js', 'TypeScript', 'React', 'Vercel', 'Local SEO'],
    links: [
      { label: 'Gorkhali Gym', href: 'https://gorkhali-gym.vercel.app/', kind: 'live' },
      { label: 'Hotel Gorkha', href: 'https://hotel-gorkha-website.vercel.app/', kind: 'live' },
      { label: 'Hotel Mamta Ilam', href: 'https://mamta-hotel-ilam.vercel.app/', kind: 'live' },
      {
        label: 'Trainer Portfolio',
        href: 'https://gym-trainer-portfolio-three.vercel.app/',
        kind: 'live',
      },
    ],
  },
];

export interface JourneySlide {
  id: string;
  quote: string;
  title: string;
  subtitle: string;
  badgeType: 'photo' | 'campus' | 'craft';
  href?: string;
}

export const JOURNEY_SLIDES: readonly JourneySlide[] = [
  {
    id: 'bit-degree',
    quote:
      'Completing my Bachelor of Information Technology with hands-on work in TypeScript, Python, C#/.NET, PostgreSQL, Docker, REST APIs, and AI/RAG workflows.',
    title: 'B.IT — MMAMC Biratnagar',
    subtitle: '2024 – Present · Mahendra Morang Adarsh Multiple Campus',
    badgeType: 'photo',
    href: 'https://mmamc.edu.np/',
  },
  {
    id: 'how-i-work',
    quote:
      'Branch per change, descriptive commits, and pull requests even solo. I build for correctness after launch: concurrency safety, audit trails, integration tests, and CI.',
    title: 'Engineering Discipline',
    subtitle: 'Git · GitHub Actions · Docker · Spoken: Nepali, English, Hindi, Madhesi',
    badgeType: 'craft',
  },
  {
    id: 'schooling',
    quote:
      'Completed Higher Secondary (Grade 12 · GPA 2.95) and Secondary Education (Grade 10 · GPA 3.90) in Biratnagar, building strong analytical foundations.',
    title: 'Shikshadeep School',
    subtitle: 'Biratnagar, Nepal · Grade 10 GPA 3.90 & Grade 12 Completed',
    badgeType: 'campus',
  },
];

export interface ShippedClientBadge {
  name: string;
  href: string;
  accentColor: string;
}

export const SHIPPED_LIVE_SITES: readonly ShippedClientBadge[] = [
  { name: 'MPM Services', href: 'https://mpm-services.vercel.app/', accentColor: '#38BDF8' },
  {
    name: 'Water Factory ERP',
    href: 'https://water-factory-erp-gamma.vercel.app/',
    accentColor: '#34D399',
  },
  { name: 'Gorkhali Gym', href: 'https://gorkhali-gym.vercel.app/', accentColor: '#F59E0B' },
  { name: 'Hotel Gorkha', href: 'https://hotel-gorkha-website.vercel.app/', accentColor: '#A78BFA' },
];
