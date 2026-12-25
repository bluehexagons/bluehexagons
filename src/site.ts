// Shared by the build and browser. Keep this module free of DOM and Vite APIs.
export const siteOrigin = 'https://bluehexagons.com';

export type Page = {
  path: string;
  title: string;
  description: string;
  label: string;
  layout: 'portfolio' | 'article';
  sitemap: boolean;
};

export const pages = {
  home: {
    layout: 'portfolio',
    path: '',
    title: 'bluehexagons - Loren Crain',
    description: 'Games, tools, and infrastructure projects by Loren Crain, also known as bluehexagons, with public repositories and browser demos.',
    label: 'Games & projects',
    sitemap: true,
  },
  portfolio: {
    layout: 'portfolio',
    path: 'portfolio.html',
    title: 'Portfolio — Loren Crain / bluehexagons',
    description: 'Selected game development, web engineering, and infrastructure work by Loren Crain, with work samples and individual contribution credits.',
    label: 'Portfolio',
    sitemap: true,
  },
  profile: {
    layout: 'article',
    path: 'profile.html',
    title: 'Profile & resume — Loren Crain',
    description: 'Loren Crain is a software engineer and indie game developer in southwest Missouri. Experience, skills, work interests, and contact information.',
    label: 'Profile / resume',
    sitemap: true,
  },
  antistatic: {
    layout: 'portfolio',
    path: 'antistatic.html',
    title: 'Antistatic - bluehexagons',
    description: 'A platform fighter for Windows and Linux by Loren Crain. Find the game, character moves, controller setup, and details of its custom C and TypeScript engine.',
    label: 'Antistatic',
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
} as const satisfies Record<string, Page>;

type NavigationItem = { label: string } & ({ path: string } | { href: string });

export const primaryNavigation: readonly NavigationItem[] = [
  { path: pages.home.path, label: pages.home.label },
  { path: pages.portfolio.path, label: pages.portfolio.label },
  { path: pages.profile.path, label: pages.profile.label },
  { path: pages.antistatic.path, label: pages.antistatic.label },
  { path: pages.basaltwater.path, label: pages.basaltwater.label },
  { path: '#open-source', label: 'Public repositories' },
];

export function resolveSitePath(path: string, base: string): string {
  return `${base.replace(/\/*$/, '/')}${path.replace(/^\/+/, '')}`;
}

export function pageFile(path: string): string {
  return !path || path.endsWith('/') ? `${path}index.html` : path;
}

export function navigationLinks(base: string, currentPath: string) {
  const normalizedPath = currentPath.replace(/(^|\/)index\.html$/, '$1');
  return primaryNavigation.map(item => {
    const href = 'path' in item ? resolveSitePath(item.path, base) : item.href;
    return { label: item.label, href, current: !href.includes('#') && href === normalizedPath };
  });
}
