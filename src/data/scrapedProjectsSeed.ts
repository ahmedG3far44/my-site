/**
 * Seed data scraped from https://ahmedg3far.online and https://ahmedg3far.online/project/{project_id}
 * Mapped directly to the Terminal Portfolio Project schema (server/src/models/Project.ts).
 */

export interface ProjectSeedItem {
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl: string;
  videoUrl: string;
  gallery: {
    url: string;
    caption: string;
    publicId: string;
  }[];
  techTags: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  year: string;
  order: number;
}

export const LEGACY_DEMO_PROJECT_SLUGS = [
  'nebula-trace-studio',
  'aether-design-os',
  'sentinel-auth-gateway',
] as const;

export const SCRAPED_PROJECTS_SEED: ProjectSeedItem[] = [
  {
    "title": "Foliokit Store – Modern Themes & Templates E-commerce store",
    "slug": "foliokit-store",
    "summary": "A modern project management platform designed to help teams organize tasks, collaborate efficiently, and track project progress through an intuitive and streamlined workspace.",
    "content": "<blockquote><p>Work smarter, stay organized, and bring your team's ideas to life.</p></blockquote><h2>Project Overview</h2><p>Foliokit is a modern SaaS project management platform built to simplify how individuals and teams manage their daily workflows. The platform provides a centralized workspace where users can create projects, assign tasks, monitor progress, and collaborate with team members.</p><p>With a clean interface and intuitive navigation, DevFlow focuses on improving productivity while reducing the complexity of project management. Its responsive design ensures a consistent experience across desktop, tablet, and mobile devices.</p><p>The application combines practical project management features with a scalable architecture, making it suitable for startups, freelancers, and growing teams.</p><h3>Key Features</h3><ul><li>Project Management: Create, organize, and manage multiple projects.</li><li>Task Tracking: Track task statuses, priorities, and deadlines.</li><li>Team Collaboration: Assign tasks and collaborate with team members.</li><li>Interactive Dashboard: Monitor project performance and productivity.</li><li>Responsive Design: Optimized experience across all screen sizes.</li><li>Authentication: Secure user registration and login.</li><li>Notifications: Stay updated with important project activities.</li></ul><h3>Engineering Challenges</h3><ul><li>Designing a scalable architecture that supports multiple projects and users.</li><li>Managing complex application states across different dashboard components.</li><li>Building an intuitive user experience without overwhelming users with unnecessary information.</li><li>Ensuring consistent performance across different devices and screen sizes.</li><li>Implementing secure authentication and appropriate access permissions.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Improving frontend architecture and reusable component design.</li><li>Understanding effective state management in complex applications.</li><li>Applying responsive design principles and accessibility best practices.</li><li>Developing secure authentication workflows.</li><li>Improving problem-solving skills through real-world development challenges.</li><li>Understanding the importance of maintainable and scalable code.</li></ul><p><strong>Timeline:</strong> 2026-08-30 → 2026-11-01</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/image/upload/v1796041720/portfolio/rhafaxxhuqhnwyefnkdq.jpg",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1796042398/portfolio/r4r1ii6gmlaqdfetsvxp.png",
        "caption": "Foliokit Store – Modern Themes & Templates E-commerce store — 1",
        "publicId": "portfolio/r4r1ii6gmlaqdfetsvxp"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1796042398/portfolio/ljzusz62btcwvlktpftt.png",
        "caption": "Foliokit Store – Modern Themes & Templates E-commerce store — 2",
        "publicId": "portfolio/ljzusz62btcwvlktpftt"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1796042398/portfolio/qtp6z4gw9o2btw5uldii.png",
        "caption": "Foliokit Store – Modern Themes & Templates E-commerce store — 3",
        "publicId": "portfolio/qtp6z4gw9o2btw5uldii"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1796042398/portfolio/beeewjkp9th8dykttxe2.png",
        "caption": "Foliokit Store – Modern Themes & Templates E-commerce store — 4",
        "publicId": "portfolio/beeewjkp9th8dykttxe2"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1796042399/portfolio/ntgvf6pbxumgholgvtqm.jpg",
        "caption": "Foliokit Store – Modern Themes & Templates E-commerce store — 5",
        "publicId": "portfolio/ntgvf6pbxumgholgvtqm"
      }
    ],
    "techTags": [
      "TypeScript",
      "CSS3",
      "React",
      "Tailwind CSS",
      "Vite",
      "ESLint",
      "Framer Motion",
      "React Hook Form",
      "Express",
      "Node.js",
      "REST API",
      "Mongoose",
      "TypeORM",
      "JWT",
      "MongoDB",
      "AWS S3",
      "Docker",
      "Docker Compose",
      "PM2",
      "CI/CD",
      "Cloudflare",
      "GitHub",
      "Git",
      "Stripe"
    ],
    "liveUrl": "https://foliokit.store",
    "repoUrl": "https://github.com/ahmedG3far44/foliokit-store",
    "featured": true,
    "year": "2026",
    "order": 0
  },
  {
    "title": "Njerka.fit – AI Health & Fitness Platform",
    "slug": "njerka-fit",
    "summary": "Njerka.fit is a full-stack AI-powered health and fitness platform that delivers personalized meal plans, workout programs, health insights, progress analytics, community features, subscription management, and an administrative dashboard within one scalable ecosystem.",
    "content": "<blockquote><p>AI-powered personalized nutrition, fitness, and wellness platform designed to help users achieve their health goals through intelligent meal planning, workout generation, progress tracking, and family collaboration.</p></blockquote><h2>Project Overview</h2><p>Njerka.fit is an AI-powered health and fitness platform developed to simplify healthy living through intelligent automation. The platform generates fully personalized meal plans and workout programs based on each user's body metrics, goals, dietary preferences, allergies, activity level, and lifestyle. Instead of offering static plans, users can regenerate, refine, or replace meals and workouts using AI to better match their preferences.</p><p>The platform combines nutrition tracking, workout management, progress analytics, grocery planning, gamification, and social interaction into a unified experience. Users can monitor calories and macronutrients, log completed workouts, upload InBody scans for automatic data extraction, visualize long-term progress through interactive charts, maintain daily streaks, earn rewards, and participate in community and family features.</p><p>The application also includes a complete subscription management system powered by Stripe, Google OAuth authentication, PDF exports, email automation, and an advanced administration dashboard for monitoring users, subscriptions, revenue analytics, and platform performance. The entire system was designed using a scalable full-stack architecture with React, Express, MongoDB, Docker, and automated CI/CD deployment pipelines.</p><h3>Key Features</h3><ul><li>AI-generated personalized meal plans</li><li>AI-generated workout programs</li><li>Dynamic meal refinement and replacement using AI</li><li>BMR and TDEE calculations</li><li>Daily AI health insights</li><li>Nutrition and macro tracking</li><li>Workout tracking with exercise GIF demonstrations</li><li>Smart grocery list generation</li><li>Progress analytics and interactive charts</li><li>InBody scan OCR extraction</li><li>Daily scheduling for meals and workouts</li><li>Streak and reward gamification system</li><li>Community feed with posts, likes, and comments</li><li>Family plan management</li><li>Family leaderboards</li><li>Stripe subscription management</li><li>Google OAuth authentication</li><li>Secure JWT authentication</li><li>PDF export for meals, workouts, and grocery lists</li><li>Responsive dashboard</li><li>Comprehensive Admin Panel</li><li>Revenue and user analytics</li><li>Dockerized deployment</li><li>Automated CI/CD pipeline</li></ul><h3>Engineering Challenges</h3><ul><li>Designing scalable AI workflows while minimizing API costs and response latency.</li><li>Building flexible meal and workout generation pipelines that adapt to different user preferences.</li><li>Managing complex authentication flows across JWT, Google OAuth, and admin authentication.</li><li>Integrating Stripe subscriptions with secure webhook handling.</li><li>Designing MongoDB schemas for multiple interconnected modules.</li><li>Synchronizing nutrition plans, grocery lists, schedules, and progress tracking.</li><li>Building reusable UI components while maintaining accessibility and responsiveness.</li><li>Creating a production-ready Docker deployment with automated CI/CD pipelines.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Architecting large-scale full-stack applications.</li><li>Designing modular backend services using clean architecture principles.</li><li>Integrating Large Language Models into production systems.</li><li>Implementing secure authentication and authorization strategies.</li><li>Building subscription-based SaaS products with Stripe.</li><li>Containerizing applications with Docker.</li><li>Automating deployments using GitHub Actions.</li><li>Optimizing MongoDB schema design for scalability.</li><li>Building highly reusable React component systems.</li><li>Deploying secure production applications with Nginx and SSL.</li></ul><p><strong>Timeline:</strong> 2026-02-27 → 2026-06-22 &middot; <strong>Deployment:</strong> Own VPS</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785336135/portfolio/b6f0dluubrec06h8sipt.mp4",
    "videoUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785255457/portfolio/vjt3nffqldpazla5ppha.mp4",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785255400/portfolio/yce6bd1i29i9eyhokbrm.jpg",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 1",
        "publicId": "portfolio/yce6bd1i29i9eyhokbrm"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257458/portfolio/ni26nucyppozigkbbuug.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 2",
        "publicId": "portfolio/ni26nucyppozigkbbuug"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257458/portfolio/kbpu7a4uuw9jmyndltok.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 3",
        "publicId": "portfolio/kbpu7a4uuw9jmyndltok"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257459/portfolio/txxtfjtcg8vojqybouyw.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 4",
        "publicId": "portfolio/txxtfjtcg8vojqybouyw"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257459/portfolio/agc32qvs3nxl20cyllxl.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 5",
        "publicId": "portfolio/agc32qvs3nxl20cyllxl"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257459/portfolio/ifutl9rdckpokjtnuuda.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 6",
        "publicId": "portfolio/ifutl9rdckpokjtnuuda"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257459/portfolio/wck4batzpzz4nakuvvz5.jpg",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 7",
        "publicId": "portfolio/wck4batzpzz4nakuvvz5"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257459/portfolio/dfhremi38wqpwhfk7qgp.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 8",
        "publicId": "portfolio/dfhremi38wqpwhfk7qgp"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257460/portfolio/w03ngyywxox4wovlachs.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 9",
        "publicId": "portfolio/w03ngyywxox4wovlachs"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785257460/portfolio/ojzxc7cilp7a6tyvjzij.png",
        "caption": "Njerka.fit – AI Health & Fitness Platform — 10",
        "publicId": "portfolio/ojzxc7cilp7a6tyvjzij"
      }
    ],
    "techTags": [
      "React",
      "TypeScript",
      "React Router",
      "Zod",
      "Tailwind CSS",
      "JavaScript",
      "HTML",
      "React Query",
      "Recharts",
      "Shadcn UI",
      "Redux",
      "CSS",
      "Framer Motion",
      "Express.js",
      "Node.js",
      "REST API",
      "JWT",
      "MongoDB",
      "PM2",
      "CI/CD",
      "GitHub Actions",
      "Nginx",
      "Linux",
      "Git",
      "GitHub",
      "Stripe",
      "Ubuntu"
    ],
    "liveUrl": "https://www.njerka.xyz",
    "repoUrl": "https://github.com/ahmedG3far44/njrk.fit",
    "featured": true,
    "year": "2026",
    "order": 1
  },
  {
    "title": "DevPilot – Self-Hosted Platform as a Service (PaaS)",
    "slug": "devpilot-paas",
    "summary": "DevPilot is an open-source Platform as a Service (PaaS) that enables developers to deploy applications directly to their own VPS with GitHub integration, automated builds, SSL certificates, DNS configuration, process management, and production-ready infrastructure.",
    "content": "<blockquote><p>An open-source self-hosted deployment platform that delivers a Vercel-like experience with full infrastructure ownership, automated deployments, SSL provisioning, and DNS management.</p></blockquote><h2>Project Overview</h2><p>DevPilot is a self-hosted deployment platform built to provide developers with the convenience of modern cloud deployment services while maintaining complete ownership of their infrastructure. Inspired by platforms like Vercel and Render, DevPilot automates the entire deployment lifecycle—from connecting a GitHub repository to provisioning a production-ready application on a VPS.</p><p>The platform intelligently detects supported frameworks such as Next.js, React, Express.js, and NestJS, then automatically installs dependencies, executes build processes, configures reverse proxy rules, provisions SSL certificates using Let's Encrypt, manages application processes with PM2, and updates DNS records through AWS Route 53. Developers can deploy projects with minimal configuration while retaining complete control over servers and networking.</p><p>DevPilot was designed with scalability and automation in mind, offering secure GitHub OAuth authentication, environment variable management, monorepo support, customizable build configurations, and real-time deployment workflows. The project demonstrates modern DevOps practices by combining infrastructure automation, backend services, and an intuitive web interface into a unified developer experience.</p><h3>Key Features</h3><ul><li>Self-hosted Platform as a Service (PaaS)</li><li>One-click application deployment</li><li>GitHub OAuth authentication</li><li>GitHub repository integration</li><li>Automatic project type detection</li><li>Next.js deployment support</li><li>React deployment support</li><li>Express.js deployment support</li><li>NestJS deployment support</li><li>Automated dependency installation</li><li>Automated production builds</li><li>PM2 process management</li><li>Automatic Nginx reverse proxy configuration</li><li>Automatic SSL certificate generation</li><li>Let's Encrypt integration</li><li>AWS Route 53 DNS automation</li><li>Custom root directory support</li><li>Monorepo deployment support</li><li>Environment variable management</li><li>Production deployment automation</li><li>VPS infrastructure management</li><li>Open-source architecture</li></ul><h3>Engineering Challenges</h3><ul><li>Designing a deployment engine capable of supporting multiple JavaScript frameworks.</li><li>Automating infrastructure provisioning across Nginx, PM2, SSL, and DNS services.</li><li>Securely executing remote deployment commands over SSH.</li><li>Managing deployment workflows while handling failures and recovery.</li><li>Supporting monorepo project structures with configurable root directories.</li><li>Integrating AWS Route 53 APIs for automated DNS management.</li><li>Implementing secure GitHub OAuth authentication.</li><li>Creating a scalable architecture suitable for future support of additional frameworks and deployment providers.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building deployment automation platforms from scratch.</li><li>Designing production-grade DevOps workflows.</li><li>Managing Linux servers and VPS infrastructure.</li><li>Automating SSL provisioning with Let's Encrypt.</li><li>Configuring Nginx as a reverse proxy for multiple applications.</li><li>Managing Node.js applications with PM2.</li><li>Working with GitHub OAuth and GitHub APIs.</li><li>Automating DNS management using AWS Route 53.</li><li>Designing scalable backend architectures for deployment platforms.</li><li>Building developer-focused SaaS and infrastructure tooling.</li></ul><p><strong>Timeline:</strong> 2025-12-24 → 2026-05-28 &middot; <strong>Deployment:</strong> EC2</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/image/upload/v1785258045/portfolio/mzvz8aogxz98u3ezuhbz.jpg",
    "videoUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785585373/portfolio/upol9gfzuhvmuazlceud.mp4",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585639/portfolio/wfzzed6ov1htiuedlgvy.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 1",
        "publicId": "portfolio/wfzzed6ov1htiuedlgvy"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585639/portfolio/jkwi61oobrwzspgisrmb.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 2",
        "publicId": "portfolio/jkwi61oobrwzspgisrmb"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585639/portfolio/fglvrfztscrnw8facphr.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 3",
        "publicId": "portfolio/fglvrfztscrnw8facphr"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585639/portfolio/xejgmn1rsrjgj0lze1fu.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 4",
        "publicId": "portfolio/xejgmn1rsrjgj0lze1fu"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585639/portfolio/sxzbm4on1tpseq8giki1.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 5",
        "publicId": "portfolio/sxzbm4on1tpseq8giki1"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585640/portfolio/s8qzhddkznefvgu9opwn.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 6",
        "publicId": "portfolio/s8qzhddkznefvgu9opwn"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785585640/portfolio/f15rwfdno4x8rqsrykjm.png",
        "caption": "DevPilot – Self-Hosted Platform as a Service (PaaS) — 7",
        "publicId": "portfolio/f15rwfdno4x8rqsrykjm"
      }
    ],
    "techTags": [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Express.js",
      "Node.js",
      "AWS S3",
      "MongoDB",
      "AWS EC2",
      "CI/CD",
      "Nginx",
      "PM2",
      "Linux",
      "GitHub",
      "Git",
      "GitHub OAuth",
      "Socket.io",
      "REST API",
      "Shadcn UI"
    ],
    "liveUrl": "https://devpilot.njerka.xyz",
    "repoUrl": "https://github.com/ahmedG3far44/devpilot-app",
    "featured": true,
    "year": "2026",
    "order": 2
  },
  {
    "title": "TechPad – Full-Stack E-Commerce Platform",
    "slug": "techpad-ecommerce",
    "summary": "TechPad is a full-stack e-commerce platform built with the MERN + TypeScript stack, providing secure authentication, product management, shopping cart functionality, order tracking, and an administrative dashboard, all deployed using modern cloud infrastructure and automated deployment pipelines.",
    "content": "<blockquote><p>A modern full-stack e-commerce platform for PC accessories featuring secure shopping, intelligent product management, order processing, and a scalable cloud-ready architecture.</p></blockquote><h2>Project Overview</h2><p>TechPad is a modern full-stack e-commerce application developed for selling PC accessories and electronic products. The platform delivers a complete online shopping experience, allowing customers to browse products, manage shopping carts, place orders securely, and track their purchases through a responsive and user-friendly interface.</p><p>The application includes a comprehensive administration dashboard for managing products, categories, users, inventory, and customer orders. Secure JWT authentication protects both customer and administrative functionality, while Amazon S3 integration enables reliable cloud storage for product images. The backend exposes scalable REST APIs that power all client-side functionality.</p><p>Designed with scalability and maintainability in mind, TechPad utilizes Docker-based deployment, Nginx reverse proxy, SSL certificates via Certbot, GitHub Actions for automated CI/CD, and cloud hosting on a VPS with a Vercel-powered frontend. The project demonstrates best practices for building production-ready e-commerce applications using the MERN ecosystem.</p><h3>Key Features</h3><ul><li>Secure JWT authentication</li><li>User registration and login</li><li>Product catalog management</li><li>Category management</li><li>Product search and filtering</li><li>Shopping cart system</li><li>Checkout workflow</li><li>Order management</li><li>Order tracking</li><li>Customer account management</li><li>Product image upload with AWS S3</li><li>Responsive design</li><li>Admin dashboard</li><li>User management</li><li>Inventory management</li><li>Analytics dashboard</li><li>RESTful API architecture</li><li>Cloud deployment</li><li>Automated CI/CD pipeline</li><li>Production-ready infrastructure</li></ul><h3>Engineering Challenges</h3><ul><li>Designing a scalable e-commerce architecture that supports future growth.</li><li>Building secure authentication and authorization for customers and administrators.</li><li>Managing product inventory, categories, and order workflows efficiently.</li><li>Integrating Amazon S3 for secure and scalable image storage.</li><li>Implementing responsive interfaces while maintaining high performance.</li><li>Configuring production deployment using Docker, Nginx, SSL, and VPS infrastructure.</li><li>Automating deployment pipelines with GitHub Actions.</li><li>Maintaining clean and modular code across both frontend and backend applications.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building enterprise-level e-commerce applications.</li><li>Designing secure RESTful APIs.</li><li>Implementing authentication and authorization using JWT.</li><li>Managing cloud storage with Amazon S3.</li><li>Deploying scalable web applications to VPS infrastructure.</li><li>Configuring Nginx and SSL certificates for production.</li><li>Automating CI/CD workflows using GitHub Actions.</li><li>Structuring maintainable MERN applications with TypeScript.</li><li>Optimizing frontend performance and user experience.</li><li>Applying production-ready software engineering best practices.</li></ul><p><strong>Timeline:</strong> 2025-10-22 → 2026-07-27 &middot; <strong>Deployment:</strong> Vecel (client) / VPS(server)</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785343094/portfolio/okgnpeej5a7p5bhhiqjo.mp4",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259299/portfolio/rccjohacx5fg8petobcn.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 1",
        "publicId": "portfolio/rccjohacx5fg8petobcn"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259299/portfolio/kgfbnirmzqjxybgi2br7.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 2",
        "publicId": "portfolio/kgfbnirmzqjxybgi2br7"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259301/portfolio/bdibjlepavrskgikdbnj.jpg",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 3",
        "publicId": "portfolio/bdibjlepavrskgikdbnj"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259301/portfolio/r66ttlrfhkdnnlsxviof.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 4",
        "publicId": "portfolio/r66ttlrfhkdnnlsxviof"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259301/portfolio/h1qwbh2tjd9rh5zznoqo.jpg",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 5",
        "publicId": "portfolio/h1qwbh2tjd9rh5zznoqo"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259300/portfolio/mlp5sxhpifsvvyfyphhh.jpg",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 6",
        "publicId": "portfolio/mlp5sxhpifsvvyfyphhh"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259301/portfolio/ho2pnrkelrdswkds6opx.jpg",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 7",
        "publicId": "portfolio/ho2pnrkelrdswkds6opx"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259301/portfolio/hksyi70a85nwwejmhvqr.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 8",
        "publicId": "portfolio/hksyi70a85nwwejmhvqr"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259302/portfolio/a0l7bdnuzwydaas1bcye.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 9",
        "publicId": "portfolio/a0l7bdnuzwydaas1bcye"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785259302/portfolio/wlfvycq3giy5jtqfieen.png",
        "caption": "TechPad – Full-Stack E-Commerce Platform — 10",
        "publicId": "portfolio/wlfvycq3giy5jtqfieen"
      }
    ],
    "techTags": [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Recharts",
      "Framer Motion",
      "Express",
      "Node.js",
      "JWT",
      "MongoDB",
      "Nginx",
      "GitHub Actions",
      "CI/CD",
      "Vercel",
      "Linux",
      "Git",
      "GitHub"
    ],
    "liveUrl": "https://techpad-ruby.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/techpad",
    "featured": false,
    "year": "2026",
    "order": 3
  },
  {
    "title": "FPS Wise AI – AI Gaming Performance Analyzer",
    "slug": "fps-wise-ai",
    "summary": "FPS Wise AI is a next-generation gaming performance platform that combines artificial intelligence, hardware benchmarking, game databases, and real-world pricing to help gamers understand how their PC performs, optimize game settings, and make smarter hardware upgrade decisions.",
    "content": "<blockquote><p>An AI-powered gaming performance platform that predicts FPS, analyzes hardware bottlenecks, compares game prices, and recommends the best PC upgrades based on your budget.</p></blockquote><h2>Project Overview</h2><p>FPS AI is a comprehensive gaming performance analysis platform designed for PC gamers who want accurate insights into how modern games will perform on their hardware. Instead of simply determining whether a game can run, the platform predicts expected FPS across multiple resolutions and graphics settings using benchmark data, AI models, and hardware performance analysis.</p><p>The platform combines a massive game database with intelligent hardware profiling, allowing users to analyze bottlenecks, compare CPUs and GPUs, estimate performance across thousands of games, and receive personalized upgrade recommendations based on their preferred resolution, target FPS, budget, and geographic region. It also aggregates game prices from multiple official stores to help users purchase games at the best available price.</p><p>Built with modern web technologies and AI-first architecture, FrameWise AI includes secure authentication, hardware profile management, role-based administration, AI chat assistance, pricing comparison, analytics dashboards, localization, and a scalable backend powered by Next.js, PostgreSQL, Prisma, and OpenRouter. The project demonstrates advanced software architecture, AI integration, and high-performance full-stack development.</p><h3>Key Features</h3><ul><li>AI-powered FPS prediction</li><li>Rule-based offline FPS estimation</li><li>Hardware bottleneck analysis</li><li>Personalized PC upgrade planner</li><li>Budget-based upgrade recommendations</li><li>AI gaming assistant</li><li>Hardware profile management</li><li>50,000+ game database</li><li>Game search and advanced filtering</li><li>System requirements generation</li><li>Multi-resolution FPS analysis</li><li>Interactive FPS performance charts</li><li>Official game price comparison</li><li>Best deal detection</li><li>Region-based pricing</li><li>Multi-currency support</li><li>Google &amp; GitHub OAuth</li><li>Secure authentication</li><li>User preferences management</li><li>Search history</li><li>Role-based admin dashboard</li><li>User management</li><li>Hardware pricing management</li><li>Contact management</li><li>Responsive modern UI</li><li>AI-powered optimization suggestions</li></ul><h3>Engineering Challenges</h3><ul><li>Designing an accurate FPS estimation pipeline that combines benchmark data with AI-generated predictions.</li><li>Integrating multiple external APIs while maintaining fast response times.</li><li>Managing large datasets for games, hardware, and pricing efficiently.</li><li>Building scalable AI workflows with controlled API costs.</li><li>Designing flexible hardware comparison and bottleneck analysis algorithms.</li><li>Supporting localization, currencies, and region-specific pricing.</li><li>Building a modern Next.js application using Server Components and Server Actions.</li><li>Creating an extensible architecture for future desktop hardware detection.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Architecting AI-first web applications.</li><li>Integrating Large Language Models into production workflows.</li><li>Building scalable Next.js App Router applications.</li><li>Designing feature-based clean architecture.</li><li>Working with Prisma and PostgreSQL at scale.</li><li>Building advanced authentication systems using NextAuth.</li><li>Integrating multiple third-party APIs into one platform.</li><li>Optimizing server rendering and streaming performance.</li><li>Designing developer-friendly design systems.</li><li>Building intelligent recommendation engines for gaming hardware.</li></ul><p><strong>Timeline:</strong> 2026-06-28 → 2026-07-27 &middot; <strong>Deployment:</strong> Vercel</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785343144/portfolio/mphsp3b6izuei2yieqfn.mp4",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262782/portfolio/w1yk82zabkigrjtv6s7y.png",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 1",
        "publicId": "portfolio/w1yk82zabkigrjtv6s7y"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262783/portfolio/rytajdthi8tzfrkn083d.png",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 2",
        "publicId": "portfolio/rytajdthi8tzfrkn083d"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262784/portfolio/rnynrofxozguvx4nh3z6.png",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 3",
        "publicId": "portfolio/rnynrofxozguvx4nh3z6"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262784/portfolio/ufinoco5fxqhfqhfnh0n.png",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 4",
        "publicId": "portfolio/ufinoco5fxqhfqhfnh0n"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262789/portfolio/ijh3y2yiyuysz5tvyf6g.jpg",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 5",
        "publicId": "portfolio/ijh3y2yiyuysz5tvyf6g"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262790/portfolio/k1wv8xrzid0zzv1dnpjw.jpg",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 6",
        "publicId": "portfolio/k1wv8xrzid0zzv1dnpjw"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262791/portfolio/sbywvqq3aapambjc5kis.jpg",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 7",
        "publicId": "portfolio/sbywvqq3aapambjc5kis"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785262793/portfolio/rymlqhmryahfflpokvek.jpg",
        "caption": "FPS Wise AI – AI Gaming Performance Analyzer — 8",
        "publicId": "portfolio/rymlqhmryahfflpokvek"
      }
    ],
    "techTags": [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Shadcn UI",
      "React Query",
      "REST API",
      "JWT",
      "Prisma ORM",
      "NeonDB",
      "PostgreSQL",
      "Git",
      "GitHub",
      "Vercel"
    ],
    "liveUrl": "https://fps-ashen.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/fps",
    "featured": false,
    "year": "2026",
    "order": 4
  },
  {
    "title": "JobFit AI – AI Resume & Cover Letter Optimizer",
    "slug": "jobfit-ai",
    "summary": "JobFit AI is a full-stack web application that leverages artificial intelligence to optimize resumes, generate personalized cover letters, compare resume versions, and export professional documents while ensuring ATS compatibility and preserving factual information.",
    "content": "<blockquote><p>An AI-powered career platform that creates ATS-optimized resumes and personalized cover letters tailored to every job opportunity.</p></blockquote><h2>Project Overview</h2><p>JobFit AI is an intelligent career assistant designed to help job seekers maximize their chances of passing Applicant Tracking Systems (ATS) and securing interviews. Users can upload an existing resume or create one manually, provide a target job description, and receive an AI-optimized version that improves keyword relevance, readability, and impact while preserving all factual information.</p><p>Beyond resume optimization, the platform offers complete resume version management, side-by-side comparison, inline editing, AI-generated cover letters, multiple export templates, and document generation in both PDF and DOCX formats. The application also supports profile management, cloud-based file storage, onboarding workflows, dark mode, and customizable user preferences for a seamless experience.</p><p>Built with a modern full-stack architecture, JobFit AI integrates OpenRouter-powered language models, secure JWT authentication, Cloudinary file storage, automated document parsing, and scalable REST APIs. The project demonstrates expertise in AI integration, document processing, user experience design, and production-ready SaaS application development.</p><h3>Key Features</h3><ul><li>AI-powered ATS resume optimization</li><li>AI-generated personalized cover letters</li><li>Resume version management</li><li>Side-by-side resume comparison</li><li>Inline resume editor</li><li>Resume upload (PDF, DOC, DOCX)</li><li>Automatic text extraction</li><li>Resume parsing</li><li>Professional PDF export</li><li>DOCX export</li><li>Multiple resume templates</li><li>Resume version history</li><li>Secure JWT authentication</li><li>User profile management</li><li>Cloud file storage</li><li>Drag-and-drop uploads</li><li>AI writing style selection</li><li>Dashboard with analytics</li><li>Dark &amp; light themes</li><li>Responsive modern interface</li><li>Onboarding workflow</li><li>Settings management</li><li>Contact links management</li><li>RESTful API architecture</li></ul><h3>Engineering Challenges</h3><ul><li>Designing AI prompts that improve ATS compatibility without altering factual information.</li><li>Parsing PDF and DOCX files accurately while preserving formatting.</li><li>Building an efficient resume versioning system with comparison capabilities.</li><li>Generating professional cover letters tailored to different companies and writing styles.</li><li>Supporting multiple export formats with consistent layouts.</li><li>Integrating AI, cloud storage, document generation, and parsing services into a unified workflow.</li><li>Creating reusable UI components for complex document editing.</li><li>Maintaining scalability while handling AI-generated content efficiently.</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building AI-powered career and productivity applications.</li><li>Optimizing documents for Applicant Tracking Systems (ATS).</li><li>Integrating document parsing and generation technologies.</li><li>Working with cloud file storage services.</li><li>Designing scalable document versioning systems.</li><li>Building advanced document editing interfaces.</li><li>Engineering AI prompts for professional writing assistance.</li><li>Developing production-ready REST APIs.</li><li>Structuring large-scale MERN applications.</li><li>Improving UX for document-centric SaaS products.</li></ul><p><strong>Timeline:</strong> 2026-06-28 → 2026-07-27 &middot; <strong>Deployment:</strong> Vercel (client)/ VPS (server)</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785343121/portfolio/yelpayev9tip0af4cthx.mp4",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263929/portfolio/zqiubhkjiino8cnitwjf.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 1",
        "publicId": "portfolio/zqiubhkjiino8cnitwjf"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263930/portfolio/r9gblm5f6s1xaiqdyx7j.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 2",
        "publicId": "portfolio/r9gblm5f6s1xaiqdyx7j"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263930/portfolio/pnboqyt1e2xjwgnzkcyg.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 3",
        "publicId": "portfolio/pnboqyt1e2xjwgnzkcyg"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263930/portfolio/ax9swfz7oalcii4trzzn.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 4",
        "publicId": "portfolio/ax9swfz7oalcii4trzzn"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263930/portfolio/elaqfl42m4c6vrtjmwql.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 5",
        "publicId": "portfolio/elaqfl42m4c6vrtjmwql"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785263931/portfolio/ck9f8fkixpdujjgtw5sc.png",
        "caption": "JobFit AI – AI Resume & Cover Letter Optimizer — 6",
        "publicId": "portfolio/ck9f8fkixpdujjgtw5sc"
      }
    ],
    "techTags": [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Framer Motion",
      "HTML",
      "CSS",
      "Express.js",
      "JWT",
      "REST API",
      "MongoDB",
      "Vercel",
      "PM2",
      "GitHub Actions",
      "CI/CD",
      "Linux",
      "Nginx",
      "GitHub",
      "Git"
    ],
    "liveUrl": "https://jobfit-alpha.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/jobfit",
    "featured": false,
    "year": "2026",
    "order": 5
  },
  {
    "title": "Urban Bistro – Food Ordering System",
    "slug": "urban-bistro",
    "summary": "Urban Bistro is a full-stack food ordering platform that enables customers to discover restaurants, browse menus, and place orders while providing restaurant owners with powerful tools to manage menus, orders, sales analytics, and multiple restaurants from a single dashboard.",
    "content": "<blockquote><p>A modern full-stack restaurant management and food ordering platform built with the MERN stack.</p></blockquote><h2>Project Overview</h2><p>Urban Bistro is a modern full-stack food ordering and restaurant management system developed using the MERN stack. The platform delivers a seamless experience for both customers and restaurant owners through a responsive, intuitive, and scalable web application.</p><p>Customers can browse restaurants based on their location, explore menus with automatically localized currencies, add meals to a shopping cart, complete orders, and track order history and delivery status. The application focuses on delivering a smooth and user-friendly ordering experience across desktop and mobile devices.</p><p>Restaurant owners have access to a comprehensive dashboard where they can create and manage multiple restaurants, customize menus, generate food images using AI, monitor incoming orders, update order statuses, and analyze sales performance with filtering options. The system also supports role-based authentication, secure APIs, and scalable backend architecture suitable for production-ready applications.</p><h3>Key Features</h3><ul><li>Responsive full-stack food ordering platform</li><li>Role-based authentication for customers and restaurant owners</li><li>Browse restaurants by location</li><li>Restaurant profile pages with menus</li><li>Shopping cart with real-time updates</li><li>Secure order checkout process</li><li>Order history and status tracking</li><li>Restaurant management dashboard</li><li>Manage multiple restaurants from one account</li><li>Create, edit, and delete menu items</li><li>AI-generated food images</li><li>Sales analytics dashboard</li><li>Date-filtered sales reports</li><li>Order management workflow</li><li>Multi-currency support</li><li>Automatic currency detection</li><li>JWT authentication</li><li>RESTful API architecture</li><li>Responsive mobile-first interface</li><li>Toast notifications</li><li>Smooth UI animations</li><li>404 error page</li><li>Image fallback support</li><li>Reusable component architecture</li></ul><h3>Engineering Challenges</h3><ul><li>Designing a scalable backend architecture for multiple user roles</li><li>Synchronizing shopping cart currency across different restaurants</li><li>Implementing secure JWT authentication and authorization</li><li>Managing complex restaurant and order relationships in MongoDB</li><li>Building reusable frontend components</li><li>Creating responsive layouts for all screen sizes</li><li>Implementing sales analytics with accurate aggregation</li><li>Keeping frontend and backend data synchronized</li><li>Handling image fallbacks gracefully</li><li>Optimizing application state using Zustand</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building scalable MERN applications</li><li>Designing RESTful APIs</li><li>Implementing JWT authentication</li><li>Structuring enterprise-level Express projects</li><li>Managing application state with Zustand</li><li>Working with MongoDB relationships using Mongoose</li><li>Creating responsive user interfaces with Tailwind CSS</li><li>Handling multi-role authorization</li><li>Developing analytics dashboards</li><li>Improving UX through animations and notifications</li></ul><p><strong>Timeline:</strong> 2025-07-29 → 2026-07-23 &middot; <strong>Deployment:</strong> Vercel (client) / VPS (server)</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342764/portfolio/gf00gwflnu2tqlc55leq.jpg",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342771/portfolio/dqath5xhmvqgsiml1cpc.png",
        "caption": "Urban Bistro – Food Ordering System — 1",
        "publicId": "portfolio/dqath5xhmvqgsiml1cpc"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342771/portfolio/c5g2ohrzkbiqqdg2qrlf.png",
        "caption": "Urban Bistro – Food Ordering System — 2",
        "publicId": "portfolio/c5g2ohrzkbiqqdg2qrlf"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342771/portfolio/wtqyhkxpwrh4zzdplifh.png",
        "caption": "Urban Bistro – Food Ordering System — 3",
        "publicId": "portfolio/wtqyhkxpwrh4zzdplifh"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342772/portfolio/zynycbvccn5plrg8nacs.png",
        "caption": "Urban Bistro – Food Ordering System — 4",
        "publicId": "portfolio/zynycbvccn5plrg8nacs"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342772/portfolio/kbb08wlbwb70hgll4hxf.png",
        "caption": "Urban Bistro – Food Ordering System — 5",
        "publicId": "portfolio/kbb08wlbwb70hgll4hxf"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342774/portfolio/wmfraadfjtx4ynbaydgv.png",
        "caption": "Urban Bistro – Food Ordering System — 6",
        "publicId": "portfolio/wmfraadfjtx4ynbaydgv"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342775/portfolio/npwvfuvtwck5yyaeaaep.jpg",
        "caption": "Urban Bistro – Food Ordering System — 7",
        "publicId": "portfolio/npwvfuvtwck5yyaeaaep"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342774/portfolio/rbymjomox4x3wto8acvy.png",
        "caption": "Urban Bistro – Food Ordering System — 8",
        "publicId": "portfolio/rbymjomox4x3wto8acvy"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342774/portfolio/fyhp8owwlsewa84iw83q.png",
        "caption": "Urban Bistro – Food Ordering System — 9",
        "publicId": "portfolio/fyhp8owwlsewa84iw83q"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785342775/portfolio/mvlfc0nwfi3oghxceqdf.png",
        "caption": "Urban Bistro – Food Ordering System — 10",
        "publicId": "portfolio/mvlfc0nwfi3oghxceqdf"
      }
    ],
    "techTags": [
      "TypeScript",
      "React",
      "HTML5",
      "CSS3",
      "JavaScript",
      "Tailwind CSS",
      "Vite",
      "React Hook Form",
      "Express",
      "Node.js",
      "MongoDB",
      "PM2",
      "GitHub Actions",
      "Ubuntu",
      "CI/CD",
      "Linux",
      "Vercel",
      "Cloudflare",
      "GitHub",
      "Git",
      "Postman",
      "Cloudinary"
    ],
    "liveUrl": "https://ordering-food-system.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/ordering-food-system",
    "featured": false,
    "year": "2026",
    "order": 6
  },
  {
    "title": "Terminal Portfolio",
    "slug": "terminal-portfolio",
    "summary": "Terminal Portfolio is a full-stack portfolio management platform that enables developers to build and manage beautiful terminal-style portfolios. It features GitHub OAuth authentication, dynamic portfolio routing, project management, Cloudinary media uploads, multilingual support, customizable themes, and a powerful super admin dashboard.",
    "content": "<blockquote><p>A modern terminal-inspired developer portfolio platform with GitHub integration, dynamic routing, and a powerful admin dashboard.</p></blockquote><h2>Project Overview</h2><p>Terminal Portfolio is a production-ready full-stack portfolio platform designed specifically for developers. Inspired by modern terminal interfaces, it combines a unique user experience with powerful portfolio management capabilities, allowing every developer to showcase their projects through a personalized public URL.</p><p>The platform integrates directly with GitHub to authenticate users, import repositories, display contribution statistics, and render repository README files with syntax highlighting. It supports dynamic routing, multilingual content, customizable themes, media uploads through Cloudinary, and responsive layouts optimized for desktop and mobile devices.</p><p>Beyond individual portfolios, the platform includes a comprehensive administration system featuring project management, GitHub repository synchronization, theme management, user management, analytics, and a dedicated super admin dashboard. Built with scalability and maintainability in mind, the project follows modern full-stack development practices using React, Express, MongoDB, and TypeScript.</p><h3>Key Features</h3><ul><li>Modern terminal-inspired portfolio interface</li><li>Dynamic portfolio URLs for every user</li><li>GitHub OAuth authentication</li><li>JWT-based authentication</li><li>Project management dashboard</li><li>GitHub repository importer</li><li>Automatic README rendering</li><li>Syntax-highlighted markdown viewer</li><li>GitHub contribution heatmap</li><li>Contribution statistics and streak tracking</li><li>Dynamic project pages</li><li>Cloudinary media uploads</li><li>Image and video support</li><li>Role-based authentication</li><li>Super Admin dashboard</li><li>Theme management system</li><li>Database-driven color themes</li><li>Multi-language support</li><li>RTL support</li><li>Responsive design</li><li>Portfolio customization</li><li>GitHub API integration</li><li>RESTful API architecture</li><li>Reusable component architecture</li><li>Secure file uploads</li><li>Real-time dashboard updates</li><li>Modern animations with Framer Motion</li><li>SEO-friendly routing</li><li>Mobile-first design</li></ul><h3>Engineering Challenges</h3><ul><li>Designing dynamic username-based routing</li><li>Implementing secure GitHub OAuth authentication</li><li>Synchronizing GitHub repositories with local data</li><li>Rendering complex Markdown documents</li><li>Building a scalable theme management system</li><li>Supporting multilingual layouts with RTL</li><li>Managing media uploads through Cloudinary</li><li>Designing reusable dashboard components</li><li>Handling authentication for multiple user roles</li><li>Building a flexible project management architecture</li><li>Maintaining responsive layouts across devices</li><li>Optimizing frontend performance</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building enterprise-level MERN applications</li><li>Integrating GitHub OAuth and APIs</li><li>Implementing secure JWT authentication</li><li>Designing scalable REST APIs</li><li>Working with Cloudinary media services</li><li>Managing multilingual applications</li><li>Building reusable React architectures</li><li>Developing dynamic routing systems</li><li>Managing MongoDB relationships</li><li>Implementing theme systems</li><li>Creating responsive user interfaces</li><li>Applying clean architecture principles</li></ul><p><strong>Timeline:</strong> 2026-02-28 → 2026-07-25 &middot; <strong>Deployment:</strong> Vercel (client)/ VPS (server)</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343768/portfolio/kkid94gsjfllagjpb9mr.png",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343685/portfolio/syexsueqirgdam2vpic4.png",
        "caption": "Terminal Portfolio — 1",
        "publicId": "portfolio/syexsueqirgdam2vpic4"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343685/portfolio/nes9fgfv2dujf8ibd4mk.jpg",
        "caption": "Terminal Portfolio — 2",
        "publicId": "portfolio/nes9fgfv2dujf8ibd4mk"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343685/portfolio/hpupplekycs7qelyxnzm.png",
        "caption": "Terminal Portfolio — 3",
        "publicId": "portfolio/hpupplekycs7qelyxnzm"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343685/portfolio/gppfhkwaruexooiyb9vs.jpg",
        "caption": "Terminal Portfolio — 4",
        "publicId": "portfolio/gppfhkwaruexooiyb9vs"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343685/portfolio/lc4ljxe1bso9xzsdw1rq.png",
        "caption": "Terminal Portfolio — 5",
        "publicId": "portfolio/lc4ljxe1bso9xzsdw1rq"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785343686/portfolio/vnuzwh5prlhuiqhzghti.png",
        "caption": "Terminal Portfolio — 6",
        "publicId": "portfolio/vnuzwh5prlhuiqhzghti"
      }
    ],
    "techTags": [
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Framer Motion",
      "Axios",
      "Express",
      "Node.js",
      "Mongoose",
      "REST API",
      "JWT",
      "OAuth 2.0",
      "MongoDB",
      "Nginx",
      "Ubuntu",
      "CI/CD",
      "GitHub Actions",
      "Vercel",
      "Linux",
      "PM2",
      "Git",
      "GitHub",
      "Cloudinary",
      "Postman",
      "GitHub OAuth"
    ],
    "liveUrl": "https://terminal-portfolio-five-psi.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/terminal-portfolio",
    "featured": false,
    "year": "2026",
    "order": 7
  },
  {
    "title": "Folio Customized Portfolio CMS Builder",
    "slug": "folio-cms-builder",
    "summary": "Folio is a full-stack portfolio builder that enables developers and tech professionals to create, customize, and manage beautiful portfolio websites through an intuitive dashboard. It includes complete CRUD operations, theme customization, layout management, resume uploads, project showcases, and secure authentication.",
    "content": "<blockquote><p>A modern full-stack portfolio builder that empowers developers and tech professionals to create fully customizable personal portfolio websites.</p></blockquote><h2>Project Overview</h2><p>Folio is a production-ready portfolio management platform built to help developers, designers, and technology professionals showcase their work through highly customizable personal websites. The application combines a clean user experience with powerful content management capabilities, allowing users to build professional portfolios without modifying code.</p><p>Through an intuitive dashboard, users can manage personal information, upload resumes, organize projects, experiences, skills, and testimonials, while customizing portfolio layouts and color themes in real time. The platform provides complete CRUD functionality and secure media uploads, making portfolio management simple and efficient.</p><p>Built using React, Express, PostgreSQL, Prisma ORM, and Neon Database, Folio follows modern full-stack development practices with secure JWT authentication, cloud storage integration using AWS S3, responsive design, and scalable architecture suitable for production deployment.</p><h3>Key Features</h3><ul><li>Full-stack portfolio builder</li><li>Personal portfolio management dashboard</li><li>JWT authentication</li><li>User registration and login</li><li>Resume upload and management</li><li>Personal profile management</li><li>About section editor</li><li>Hero image upload</li><li>Portfolio customization</li><li>Theme color customization</li><li>Layout customization</li><li>Section visibility management</li><li>Project management</li><li>Project image gallery</li><li>Project thumbnails</li><li>Project tags</li><li>Source code links</li><li>Experience management</li><li>Company logo uploads</li><li>Skills management</li><li>Feedback management</li><li>Contact information management</li><li>Responsive portfolio website</li><li>Cloud file storage with AWS S3</li><li>RESTful API architecture</li><li>CRUD operations across all modules</li><li>Reusable React components</li><li>Modern responsive UI</li><li>Production-ready architecture</li></ul><h3>Engineering Challenges</h3><ul><li>Designing a flexible portfolio customization system</li><li>Building reusable CRUD modules</li><li>Managing cloud file uploads with AWS S3</li><li>Implementing secure JWT authentication</li><li>Designing scalable database models using Prisma</li><li>Creating configurable page layouts</li><li>Supporting dynamic themes</li><li>Managing responsive UI across devices</li><li>Optimizing media uploads</li><li>Structuring enterprise-level React applications</li><li>Integrating Neon PostgreSQL with Prisma ORM</li><li>Building maintainable REST APIs</li></ul><h3>Key Takeaways &amp; Learnings</h3><ul><li>Building scalable full-stack applications</li><li>Working with Prisma ORM</li><li>Managing PostgreSQL databases</li><li>Integrating Neon Database</li><li>Implementing JWT authentication</li><li>Working with AWS S3 storage</li><li>Building configurable CMS-like systems</li><li>Creating reusable React architectures</li><li>Designing RESTful APIs</li><li>Developing responsive interfaces</li><li>Applying clean architecture principles</li><li>Building production-ready portfolio platforms</li></ul><p><strong>Timeline:</strong> 2025-07-15 → 2026-07-25 &middot; <strong>Deployment:</strong> Vercel (client)/ VPS (server)</p>",
    "thumbnailUrl": "https://res.cloudinary.com/drjne80qo/video/upload/v1785345722/portfolio/dciufbjmvu7qxvgrjzsn.mp4",
    "videoUrl": "",
    "gallery": [
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345738/portfolio/ne61s4jbfektv7zbec7p.png",
        "caption": "Folio Customized Portfolio CMS Builder — 1",
        "publicId": "portfolio/ne61s4jbfektv7zbec7p"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345764/portfolio/oxfgv4tdqxph8ssztx26.png",
        "caption": "Folio Customized Portfolio CMS Builder — 2",
        "publicId": "portfolio/oxfgv4tdqxph8ssztx26"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345773/portfolio/xofrprabddefn7z99tun.jpg",
        "caption": "Folio Customized Portfolio CMS Builder — 3",
        "publicId": "portfolio/xofrprabddefn7z99tun"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345786/portfolio/tpfpbrjgluwthblcu9it.jpg",
        "caption": "Folio Customized Portfolio CMS Builder — 4",
        "publicId": "portfolio/tpfpbrjgluwthblcu9it"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345794/portfolio/wveiphzik0zcv6vb6zmx.jpg",
        "caption": "Folio Customized Portfolio CMS Builder — 5",
        "publicId": "portfolio/wveiphzik0zcv6vb6zmx"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345803/portfolio/m7ofzvvzkx53qhrmvhxz.png",
        "caption": "Folio Customized Portfolio CMS Builder — 6",
        "publicId": "portfolio/m7ofzvvzkx53qhrmvhxz"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345803/portfolio/cxmkr6uydllftchj0i7o.png",
        "caption": "Folio Customized Portfolio CMS Builder — 7",
        "publicId": "portfolio/cxmkr6uydllftchj0i7o"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345803/portfolio/hjz1yu2yxvscbsxhodkb.png",
        "caption": "Folio Customized Portfolio CMS Builder — 8",
        "publicId": "portfolio/hjz1yu2yxvscbsxhodkb"
      },
      {
        "url": "https://res.cloudinary.com/drjne80qo/image/upload/v1785345803/portfolio/ur7tecfzcheepndoqllj.png",
        "caption": "Folio Customized Portfolio CMS Builder — 9",
        "publicId": "portfolio/ur7tecfzcheepndoqllj"
      }
    ],
    "techTags": [
      "React",
      "Tailwind CSS",
      "Shadcn UI",
      "Vite",
      "Framer Motion",
      "Express",
      "Node.js",
      "REST API",
      "Prisma",
      "JWT",
      "PostgreSQL",
      "AWS S3",
      "Neon",
      "Ubuntu",
      "CI/CD",
      "Linux",
      "GitHub Actions",
      "PM2",
      "Nginx",
      "Vercel",
      "GitHub",
      "Git",
      "Sharp",
      "Postman"
    ],
    "liveUrl": "https://folio-app-amber.vercel.app",
    "repoUrl": "https://github.com/ahmedG3far44/folio-app",
    "featured": false,
    "year": "2026",
    "order": 8
  }
];
