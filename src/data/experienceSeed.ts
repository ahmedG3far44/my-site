/**
 * Real work experience seed data for Ahmed Gafar (MAIM Digital Solutions & GMind).
 * Mapped directly to the Terminal Portfolio Experience schema (server/src/models/Experience.ts).
 */

export interface ExperienceSeedItem {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  highlights: string[];
  techStack: string[];
  order: number;
}

export const LEGACY_DEMO_EXPERIENCE_COMPANIES = [
  'Vercelian Labs',
  'Linearity Cloud',
  'Northstar Studio',
] as const;

export const EXPERIENCE_SEED: ExperienceSeedItem[] = [
  {
    role: 'Full-Stack Web Developer Intern',
    company: 'MAIM Digital Solutions',
    location: 'Alexandria, Egypt · Remote',
    startDate: 'Jul 2025',
    endDate: 'Sep 2025',
    current: false,
    description:
      '<p>Completed a Full-Stack Web Development internship focused on designing, developing, and deploying scalable web applications.</p><ul><li>Strengthened frontend development skills using HTML, CSS, JavaScript, TypeScript, Tailwind CSS, and React.js.</li><li>Built backend services using Express.js and MongoDB for API development and database management.</li><li>Developed RESTful APIs and learned best practices for client-server communication.</li><li>Gained hands-on experience with deployment workflows, including hosting full-stack applications on VPS environments.</li><li>Designed and developed a capstone project, <strong>Eventx Studio</strong>, a full-stack online event booking platform that enables users to browse, book, and manage events efficiently.</li></ul>',
    highlights: [
      'Designed and developed capstone project Eventx Studio, a full-stack online event booking & management platform',
      'Built backend RESTful APIs with Express.js and MongoDB and deployed full-stack apps on Linux VPS environments',
    ],
    techStack: [
      'HTML',
      'CSS',
      'JavaScript',
      'TypeScript',
      'Tailwind CSS',
      'React.js',
      'Express.js',
      'MongoDB',
      'REST APIs',
      'VPS Deployment',
    ],
    order: 0,
  },
  {
    role: 'Full Stack Engineer',
    company: 'MAIM Digital Solutions',
    location: 'Alexandria, Egypt · Remote',
    startDate: 'Jun 2025',
    endDate: 'Sep 2025',
    current: false,
    description:
      '<p>Engineered and deployed the <strong>EventX</strong> event discovery, booking, ticketing, and analytics platform end-to-end across REST APIs, React/TypeScript UI, and Linux VPS infrastructure.</p><ul><li>Implemented <strong>23 REST endpoints</strong> for EventX using Express and MongoDB, covering authentication, role-based access, event booking, ticketing, and analytics.</li><li>Built React and TypeScript interfaces for event discovery, booking, QR-coded tickets, and analytics using reusable components.</li><li>Configured Linux VPS deployment for the React frontend and Node.js API using NGINX, SSL, and PM2 monitoring and automatic restarts.</li></ul>',
    highlights: [
      'Implemented 23 REST endpoints covering authentication, role-based access, event booking, ticketing, and analytics',
      'Built reusable React + TypeScript interfaces for event discovery, QR-coded tickets, and live analytics',
      'Configured production Linux VPS hosting with NGINX, SSL, and PM2 monitoring and automatic restarts',
    ],
    techStack: [
      'React',
      'TypeScript',
      'Node.js',
      'Express',
      'MongoDB',
      'REST APIs',
      'RBAC',
      'Nginx',
      'SSL',
      'PM2',
      'Linux VPS',
    ],
    order: 1,
  },
  {
    role: 'Frontend Developer Intern',
    company: 'GMind',
    location: 'Alexandria, Egypt · Remote',
    startDate: 'Jul 2024',
    endDate: 'Sep 2024',
    current: false,
    description:
      '<p>Completed a Frontend Development internship focused on building modern, responsive web applications using React and state management tools.</p><ul><li>Developed strong foundations in HTML5, CSS3, and JavaScript for creating responsive and interactive user interfaces.</li><li>Built reusable UI components using React.js following component-based architecture.</li><li>Worked with Redux, Redux Toolkit, and Redux Thunk for scalable state management and asynchronous data handling.</li><li>Improved understanding of frontend architecture, performance optimization, and clean code practices.</li><li>Collaborated on a final team project to build a complete E-commerce web application with product listing, cart management, and dynamic state updates.</li></ul>',
    highlights: [
      'Collaborated on a final team E-commerce web application with product listing, cart management, and dynamic state updates',
      'Built reusable React.js UI components with Redux, Redux Toolkit, and Redux Thunk',
    ],
    techStack: [
      'HTML5',
      'CSS3',
      'JavaScript',
      'React.js',
      'Redux',
      'Redux Toolkit',
      'Redux Thunk',
    ],
    order: 2,
  },
];
