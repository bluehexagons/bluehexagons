import {
  antistaticSteam, antistaticTrailers, blackjackDemo, githubRepositoryUrl, projects, repositoryGroups,
  type Project, type RepositoryProject,
} from '../src/content/projects.ts';
import { pages, resolveSitePath, type Page } from '../src/site.ts';
import { link, renderCredit, renderGallery } from './content.ts';
import { galleryPreviewPath } from './gallery.ts';
import { escapeHtml as escape } from './html.ts';

const { antistatic, blackjack, foodguide, vectorPose, basaltwater, airDash, clicker } = projects;
const releases = [antistatic, blackjack];
const selected = [foodguide, vectorPose, basaltwater];

function arrow(external = false): string {
  const path = external ? 'M5 15 15 5H6M15 5v9' : 'M3 10h14m-6-6 6 6-6 6';
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

function action(href: string, label: string, primary = false): string {
  return `<a class="action${primary ? ' primary' : ''}" href="${escape(href)}">${escape(label)} ${arrow(href.startsWith('https:'))}</a>`;
}

export function renderHome(base: string): string {
  const games = releases.map(game => {
    const page = resolveSitePath(game.page, base);
    const image = game.images[0];
    return `<section id="${game.id}" class="release" aria-labelledby="${game.id}-title">
      <h2 id="${game.id}-title"><a class="cover" href="${escape(page)}">
        <img src="/${escape(galleryPreviewPath(image.path) ?? image.path)}" alt="" fetchpriority="high" />
        <span class="cover-title"><span class="genre">${escape(game.category)}</span>${escape(game.name)}</span>
      </a></h2>
      <p>${escape(game.pitch)}</p>
      <div class="actions">${game === antistatic
        ? action(page, 'Explore game', true) + action(antistaticSteam, 'Steam') + action(`${page}#trailers`, 'Trailers')
        : action(blackjackDemo, 'Try the demo', true) + action(page, 'Game details')}</div>
    </section>`;
  }).join('\n');

  const browserGames = repositoryGroups.find(group => group.id === 'browser-games')!.projects;
  const playable = ['snakeproject', 'goclick', 'three-in-a-row'].map(repository => {
    const game = browserGames.find(item => item.repository === repository);
    if (!game?.screenshot || !game.demo) throw new Error(`Missing playable game: ${repository}`);
    return `<a href="${escape(game.demo)}"><img src="/${escape(game.screenshot.path)}" alt="" />${escape(game.name)} ${arrow(true)}</a>`;
  }).join('\n');

  const rows = selected.map(project => {
    const art = 'images' in project ? `<img class="art" src="/${escape(project.images[0].path)}" alt="" loading="lazy" />`
      : '<span class="art terminal"><svg aria-hidden="true" viewBox="0 0 32 24" width="28" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3 4 8 8-8 8M15 20h13"/></svg></span>';
    return `<a id="${project.id}" class="selection" href="${escape(resolveSitePath(project.page, base))}">${art}
      <span><strong>${escape(project.name)}</strong><span>${escape(project.pitch)}</span></span>${arrow()}</a>`;
  }).join('\n');

  const catalogue = resolveSitePath(pages.projects.path, base);
  return `<div id="games" class="releases">${games}</div>
    <section>
      <header class="section-heading"><h2>Play in your browser</h2>${action(`${catalogue}?category=browser-games#browser-games`, 'More games')}</header>
      <div class="playable">${playable}</div>
    </section>
    <section id="tools">
      <header class="section-heading"><h2 id="tools-heading">Selected projects</h2>${action(catalogue, 'All projects')}</header>
      ${rows}
    </section>`;
}

export function renderAntistaticTrailers(): string {
  return antistaticTrailers.map(({ title, duration, video, poster }, index) => {
    const image = index === 0 ? galleryPreviewPath(poster) : poster.replace('assets/', 'assets/thumbs/');
    return `<a class="trailer" href="${escape(video)}">
      <img src="/${escape(image ?? poster)}" alt="" width="1280" height="720"${index === 0 ? ' fetchpriority="high"' : ''} />
      <span class="trailer-label">
        ${index === 0 ? '<span class="play-icon" aria-hidden="true"></span>' : ''}
        <strong>${escape(title)}</strong>
        <span class="duration">${duration}</span>
      </span>
    </a>`;
  }).join('\n');
}

export function renderProjectIntro(id: string): string {
  const project = [...releases, foodguide, vectorPose].find(item => item.id === id);
  if (!project) throw new Error(`Unknown project: ${id}`);
  return `<header class="detail-intro">
    <p class="eyebrow">${escape(project.category)}${project === antistatic ? ' · Windows &amp; Linux' : ''}</p>
    <h1>${escape(project.name)}</h1>
    <p>${escape(project.intro)}</p>
    <div class="actions">${project.links.map((item, i) => action(item.href, item.label, i === 0)).join('')}</div>
  </header>`;
}

export function renderWork(base: string): string {
  return [...releases, ...selected].map(project => `<section id="${project.id}" class="work-entry">
    <h3>${link(project.page, project.name, base)}</h3>
    <p>${escape(project.work)}</p>
    ${renderCredit(project.id, true)}
    ${project === antistatic ? link(pages.engine.path, 'Inside the engine', base) : ''}
  </section>`).join('\n');
}

type Listing = Pick<Project, 'id' | 'name' | 'description' | 'links' | 'page' | 'images'>;

function repositoryListing(repository: RepositoryProject): Listing {
  const { name, description, page, screenshot, demo } = repository;
  const links = repository.links ?? [
    { href: githubRepositoryUrl(repository), label: 'GitHub' },
    ...(demo ? [{ href: demo, label: repository.demoLabel || 'Open in browser' }] : []),
  ];
  return { name, description, page, id: repository.id ?? repository.repository, links, images: screenshot && [screenshot] };
}

function renderListing(project: Listing, base: string): string {
  const { page, name, images, id } = project;
  const title = page ? link(page, name, base) : escape(name);
  const media = images ? renderGallery(`${name} screenshot`, [images[0]], base, true) : '';
  return `<li id="${escape(id)}">
    ${media ? `<div class="repository-screenshot">${media}</div>` : ''}
    <div><h3>${title}</h3>
      <p>${escape(project.description)}</p>
      ${project === airDash || project === clicker ? renderCredit(id) : ''}
      <div class="page-actions">${project.links.map(item => link(item.href, item.label, base, name)).join(' ')}</div>
    </div>
  </li>`;
}

export function renderCatalogue(base: string): string {
  const groups = [
    { id: 'releases', title: 'Releases', projects: releases },
    ...repositoryGroups.map(({ id, title, projects }) => ({
      id, title, projects: [...(id === 'applications' ? [foodguide] : []), ...projects.map(repositoryListing)],
    })),
    { id: 'past-projects', title: 'Earlier work', projects: [airDash, clicker] },
  ];
  return `<nav class="section-nav" aria-label="Project categories">
    ${groups.map(group => link(`#${group.id}`, group.title, base)).join(' ')}
  </nav>
  <search hidden>
    <label>Search projects<input type="search" placeholder="Name or description" /></label>
    <label>Category<select><option value="">All categories</option>
      ${groups.map(group => `<option value="${group.id}">${escape(group.title)}</option>`).join('')}
    </select></label>
    <button type="button">Clear filters</button>
    <p role="status"></p>
  </search>
  ${groups.map(group => `<section class="catalogue-group" aria-labelledby="${group.id}">
    <header><h2 id="${group.id}">${escape(group.title)}</h2><a href="#open-source">Back to top ↑</a></header>
    <ul class="repository-list" role="list">${group.projects.map(project => renderListing(project, base)).join('\n')}</ul>
  </section>`).join('\n')}`;
}

// Keep old incoming bookmarks useful with native links even without scripts.
export function renderMovedLinks(page: Page, base: string): string {
  function moved(ids: string[], destination: Page, fragment?: string) {
    return ids.map(id => `<a class="moved-link" id="${id}" href="${escape(resolveSitePath(destination.path, base))}#${fragment ?? id}">Continue to ${escape(destination.label)} →</a>`).join('\n');
  }
  if (page.path === pages.home.path) {
    return [
      moved(['open-source', 'open-source-heading'], pages.projects, 'open-source'),
      moved(repositoryGroups.map(group => group.id), pages.projects),
      moved(['collaborations', 'collaborations-heading'], pages.projects, 'air-dash-online'),
      moved(['past-projects', 'clicker', 'air-dash-online'], pages.projects),
      moved(['past-projects-heading'], pages.projects, 'past-projects'),
    ].join('\n');
  }
  return moved([
    'characters', 'silicon', 'silicon-moves', 'carbon', 'carbon-moves', 'iron', 'iron-moves', 'xenon', 'xenon-moves',
    'helium', 'helium-moves', 'rhodium', 'refresh', 'rhodium-moves', 'mechanics', 'guide', 'energy', 'lag-canceling',
    'familiar', 'differences', 'shields-and-energy', 'controllers', 'control-rebinding', 'first-match', 'training', 'netplay', 'replays',
  ], pages.guide) + moved(['technical-summary'], pages.engine);
}
