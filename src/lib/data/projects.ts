export type Project = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  repo?: string;
  demo?: string;
  /** Real screenshot of the live demo. Omitted when no public demo exists or a screenshot isn't available yet. */
  image?: string;
  /** Brand icon shown instead of a screenshot when the project has no public demo to capture. */
  brand?: 'discord';
  /** Year the work was done, from the repository history. */
  year?: string;
  /** Who or what the project was made for. */
  context?: string;
  role?: string;
  /** What the project does, one line each, shown on its detail page. */
  highlights?: string[];
};

export const projects: Project[] = [
  {
    slug: 'tempe',
    title: 'TEMPE',
    description:
      'Tugas Emang Perlu Dikerjain. A task and lecture-material manager built for a Human-Computer Interaction course project.',
    tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL'],
    repo: 'https://github.com/AzsaNrD/TEMPE',
    demo: 'https://tempe-two.vercel.app/',
    image: '/projects/tempe.png',
    year: '2024',
    context: 'Course project',
    role: 'Solo',
    highlights: [
      'A dashboard with urgent tasks, the latest assignments and course materials, and announcements.',
      'Assignments with a done status, filters by type and status, and search.',
      'Course materials grouped by semester.',
      'Sign-in with NextAuth, a profile page, and password reset.',
      'Server actions with access checks, on PostgreSQL through Drizzle ORM.',
    ],
  },
  {
    slug: 'ru-d1-bot',
    title: 'RU-D1 Discord Bot',
    description:
      'Real-time attendance tracker for Minilemon Studio, integrated with our Discord server and backed by MongoDB.',
    tags: ['Node.js', 'Discord.js', 'MongoDB'],
    brand: 'discord',
    context: 'Minilemon Studio',
  },
  {
    slug: 'forum-app',
    title: 'Forum App',
    description:
      "Final submission for Dicoding's 'Becoming React Web Developer Expert', featuring Redux state management, Cypress E2E tests, and Storybook component docs.",
    tags: ['React', 'Redux', 'Cypress', 'Storybook'],
    repo: 'https://github.com/AzsaNrD/forum-app',
    demo: 'https://forum-app-sooty.vercel.app/',
    image: '/projects/forum-app.png',
    year: '2022',
    context: 'Dicoding submission',
    role: 'Solo',
    highlights: [
      'Threads with categories, comments, votes, and a leaderboard.',
      'Sign up and sign in against the Dicoding Forum API.',
      'Redux state, with unit tests for its actions and reducers.',
      'Component tests, a Cypress end-to-end login test, and Storybook stories.',
      'Continuous integration on GitHub Actions.',
    ],
  },
  {
    slug: 'apex-stat',
    title: 'Apex Stat',
    description:
      'Look up Apex Legends player stats by username. Built with React and the Apex Legends Status API.',
    tags: ['React', 'API'],
    repo: 'https://github.com/AzsaNrD/apexstat',
    demo: 'https://azsanrd.github.io/apexstat/',
    image: '/projects/apex-stat.png',
    year: '2022',
    context: 'Personal project',
    role: 'Solo',
    highlights: [
      'Look up a player by username and platform.',
      'Stats come from the Apex Legends Status API.',
    ],
  },
];
