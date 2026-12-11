export interface FreelanceCategory {
  id: string;
  name: string;
  shortDesc: string;
  talentCount: string;
  iconName: string;
}

export const FREELANCE_CATEGORIES: FreelanceCategory[] = [
  {
    id: 'Web & Full-Stack Dev',
    name: 'Web & Full-Stack Dev',
    shortDesc: 'React, Next.js, Node.js, PostgreSQL & SaaS',
    talentCount: '1,420+ pros',
    iconName: 'Code2',
  },
  {
    id: 'UI/UX & Product Design',
    name: 'UI/UX & Product Design',
    shortDesc: 'Figma systems, SaaS flows & prototypes',
    talentCount: '890+ pros',
    iconName: 'Palette',
  },
  {
    id: 'AI & Automation',
    name: 'AI & Automation',
    shortDesc: 'LLM agents, RAG pipelines & Python workflows',
    talentCount: '640+ pros',
    iconName: 'Sparkles',
  },
  {
    id: 'Mobile App Dev',
    name: 'Mobile App Dev',
    shortDesc: 'React Native, Flutter, iOS & Android',
    talentCount: '530+ pros',
    iconName: 'Smartphone',
  },
  {
    id: 'Video & Motion Design',
    name: 'Video & Motion Design',
    shortDesc: 'Product demos, YouTube edits & 3D motion',
    talentCount: '710+ pros',
    iconName: 'Video',
  },
  {
    id: 'Data & Analytics',
    name: 'Data & Analytics',
    shortDesc: 'SQL dashboards, BI pipelines & ML modeling',
    talentCount: '410+ pros',
    iconName: 'BarChart3',
  },
  {
    id: 'Content & Copywriting',
    name: 'Content & Copywriting',
    shortDesc: 'Technical docs, landing copy & B2B blogs',
    talentCount: '620+ pros',
    iconName: 'PenTool',
  },
  {
    id: 'DevOps & Cloud',
    name: 'DevOps & Cloud',
    shortDesc: 'Docker, CI/CD, Vercel, Render & security',
    talentCount: '380+ pros',
    iconName: 'Cloud',
  },
];

export const POPULAR_SKILLS = [
  'React',
  'TypeScript',
  'Node.js',
  'PostgreSQL',
  'Next.js',
  'Tailwind CSS',
  'Python',
  'Figma',
  'UI/UX Design',
  'Supabase',
  'FastAPI',
  'LLM Integration',
  'React Native',
  'Video Editing',
  'Docker',
  'SEO',
];

export const EXPERIENCE_LABELS: Record<string, string> = {
  entry: 'Entry Level',
  intermediate: 'Intermediate',
  expert: 'Senior / Expert',
};

export const DURATION_OPTIONS = [
  'Less than 1 week',
  '1-4 weeks',
  '1-3 months',
  '3-6 months',
  'Ongoing',
];
