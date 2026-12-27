// Shared by the build and browser. Keep this module free of DOM and Vite APIs.
export const siteOrigin = 'https://bluehexagons.com';

export type Page = {
  path: string;
  title: string;
  description: string;
  label: string;
  layout: 'portfolio' | 'article';
  sitemap: boolean;
  /** Ask search engines to skip the page. It then has no canonical URL. */
  noindex?: boolean;
};

export const pages = {
  home: {
    layout: 'portfolio',
    path: '',
    title: 'bluehexagons — Games by Loren Crain',
    description: 'Explore Antistatic and End of Blackjack, play browser games, and discover selected projects by indie game developer Loren Crain.',
    label: 'Home',
    sitemap: true,
  },
  projects: {
    layout: 'portfolio',
    path: 'projects.html',
    title: 'All projects — bluehexagons',
    description: 'Browse games, applications, creative tools, infrastructure, and experiments by Loren Crain, with demos, screenshots, and source code.',
    label: 'Projects',
    sitemap: true,
  },
  portfolio: {
    layout: 'portfolio',
    path: 'portfolio.html',
    title: 'Work samples — Loren Crain / bluehexagons',
    description: 'Selected game development, web engineering, and infrastructure work by Loren Crain, with work samples and individual contribution credits.',
    label: 'Work samples',
    sitemap: true,
  },
  profile: {
    layout: 'article',
    path: 'profile.html',
    title: 'Profile & resume — Loren Crain',
    description: 'Loren Crain is a software engineer and indie game developer in southwest Missouri. Experience, skills, work interests, and contact information.',
    label: 'Résumé',
    sitemap: true,
  },
  antistatic: {
    layout: 'portfolio',
    path: 'antistatic.html',
    title: 'Antistatic 0.10 — bluehexagons',
    description: 'Watch the Antistatic 0.10 trailers and explore guided training, Reactor, and online play in Loren Crain’s platform fighter for Windows and Linux.',
    label: 'Antistatic',
    sitemap: true,
  },
  guide: {
    layout: 'portfolio',
    path: 'antistatic-guide.html',
    title: 'Antistatic 0.10 player guide — bluehexagons',
    description: 'Set up a match, try Courses and Drills, look up fighter moves, and learn how to play online and share replays in Antistatic 0.10.',
    label: 'Player guide',
    sitemap: true,
  },
  engine: {
    layout: 'portfolio',
    path: 'antistatic-engine.html',
    title: 'Inside the Antistatic 0.10 engine — bluehexagons',
    description: 'How Loren Crain built Antistatic with TypeScript, C, OpenGL, and Node.js. Explore 0.10 rendering, training, netplay, and replay design.',
    label: 'Inside the engine',
    sitemap: true,
  },
  blackjack: {
    layout: 'portfolio',
    path: 'end-of-blackjack.html',
    title: 'End of Blackjack — bluehexagons',
    description: 'Try the demo of this first-person blackjack game set after the end of the world. See the prototype, final game, and credits.',
    label: 'End of Blackjack',
    sitemap: true,
  },
  foodguide: {
    layout: 'portfolio',
    path: 'foodguide.html',
    title: 'Don’t Starve Food Guide — bluehexagons',
    description: 'Simulate crock pot meals and find recipes for your inventory in the unofficial Don’t Starve Food Guide. Use the web or offline desktop edition.',
    label: 'Don’t Starve Food Guide',
    sitemap: true,
  },
  vectorPose: {
    layout: 'portfolio',
    path: 'vector-pose.html',
    title: 'Vector Pose — bluehexagons',
    description: 'Rig and pose vector characters with Vector Pose. Try example projects in your browser or download the Windows editor.',
    label: 'Vector Pose',
    sitemap: true,
  },
  basaltwater: {
    layout: 'article',
    path: 'basaltwater.html',
    title: 'Basaltwater: infrastructure and deployment engineering — Loren Crain',
    description: 'How Loren Crain designs Basaltwater for repeatable Linux setup, safer deployments, and managed coding environments.',
    label: 'Basaltwater',
    sitemap: true,
  },
  privacy: {
    layout: 'article',
    path: 'privacy.html',
    title: 'Privacy Policy - bluehexagons',
    description: 'Privacy Policy for bluehexagons.com and related services.',
    label: 'Privacy',
    sitemap: false,
  },
  // Hosts serve this file at any missing address, so its links need the full base.
  notFound: {
    layout: 'article',
    path: '404.html',
    title: 'Page not found — bluehexagons',
    description: 'This page does not exist on bluehexagons.com. Find games and projects by Loren Crain.',
    label: 'Page not found',
    sitemap: false,
    noindex: true,
  },
} as const satisfies Record<string, Page>;

export const primaryNavigation = [pages.home, pages.projects, pages.portfolio, pages.profile];

export function resolveSitePath(path: string, base: string): string {
  return `${base.replace(/\/*$/, '/')}${path.replace(/^\/+/, '')}`;
}

export function pageFile(path: string): string {
  return !path || path.endsWith('/') ? `${path}index.html` : path;
}

export function navigationLinks(base: string, currentPath: string) {
  const normalizedPath = currentPath.replace(/(^|\/)index\.html$/, '$1');
  return primaryNavigation.map(item => {
    const href = resolveSitePath(item.path, base);
    return { label: item.label, href, current: href === normalizedPath };
  });
}
