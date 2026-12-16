import { SectionId } from '../types';

export interface SectionMeta {
  id: SectionId;
  label: string;
  command: string;
  path: string;
  aliases: string[];
  description: string;
}

export const SECTIONS_META: SectionMeta[] = [
  {
    id: 'about',
    label: 'About',
    command: './about',
    path: 'about',
    aliases: ['about', './about', 'home', 'whoami', 'neofetch'],
    description: 'Profile metrics, resume & core tools',
  },
  {
    id: 'experience',
    label: 'Experience',
    command: './experience',
    path: 'experience',
    aliases: ['experience', './experience', 'exp', 'work'],
    description: 'Chronological engineering roles & impact',
  },
  {
    id: 'projects',
    label: 'Projects',
    command: './projects',
    path: 'projects',
    aliases: ['projects', './projects', 'proj'],
    description: 'Featured builds & interactive case studies',
  },
  {
    id: 'skills',
    label: 'Skills',
    command: './skills',
    path: 'skills',
    aliases: ['skills', './skills', 'stack'],
    description: 'Categorized technologies & craft',
  },
  {
    id: 'education',
    label: 'Education',
    command: './education',
    path: 'education',
    aliases: ['education', './education', 'edu', 'credentials'],
    description: 'Degrees, honors & certifications',
  },
  {
    id: 'testimonials',
    label: 'Testimonials',
    command: './testimonials',
    path: 'testimonials',
    aliases: ['testimonials', './testimonials', 'reviews'],
    description: 'Colleague & client recommendations',
  },
  {
    id: 'quote',
    label: 'Freelance',
    command: './freelance',
    path: 'freelance',
    aliases: ['freelance', './freelance', 'quote', './quote', 'pricing', 'estimate', 'calculator', 'budget'],
    description: 'Freelance project estimator & live delivery tracker',
  },
  {
    id: 'contact',
    label: 'Contact',
    command: './contact',
    path: 'contact',
    aliases: ['contact', './contact', 'mail', 'message'],
    description: 'Direct contact info & interactive message form',
  },
];

export function getSectionMeta(id: SectionId): SectionMeta {
  return SECTIONS_META.find((s) => s.id === id) || SECTIONS_META[0];
}
