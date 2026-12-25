import {
  airDashGallery, antistaticGallery, characterArtwork, githubRepositoryUrl, projects, projectCredits,
  repositoryGroups, workSamples, zazzleGallery, type Project, type ProjectImage,
} from '../src/content/projects.ts';
import { additionalSkills, engineeringAreas, experience, profile, services, skills, socialLinks } from '../src/content/profile.ts';
import { pages, resolveSitePath, siteOrigin } from '../src/site.ts';
import { galleryPreviewPath } from './gallery.ts';
import { escapeHtml as escape } from './html.ts';

function link(href: string, label: string, base: string, context?: string): string {
  const path = /^(https?:|mailto:|#)/.test(href) ? href : resolveSitePath(href, base);
  return `<a href="${escape(path)}"${context ? ` aria-label="${escape(`${label}: ${context}`)}"` : ''}>${escape(label)}</a>`;
}

export function renderCredit(id: string, compact = false): string {
  const credit = projectCredits[id];
  if (!credit) throw new Error(`Unknown project credit: ${id}`);
  return `<div class="contribution${compact ? ' contribution--compact' : ''}" aria-label="Contribution credits">
    <strong>${escape(credit.label)}</strong>
    ${compact ? '' : `<p>${escape(credit.detail)}</p>`}
    ${credit.contributors?.map(person => link(person.href, person.label, '/')).join(' · ') || ''}
  </div>`;
}

function renderGallery(label: string, images: readonly ProjectImage[], base: string, compact = false): string {
  return `<image-scroller aria-label="${escape(label)}"${compact ? ' compact' : ''}>
    ${images.map(image => {
      const preview = galleryPreviewPath(image.path);
      const thumbnail = image.path.replace('assets/', 'assets/thumbs/');
      return `<a href="${escape(image.video ?? resolveSitePath(image.path, base))}">
        <img src="/${escape(thumbnail)}" alt="${escape(image.alt)}"${image.caption ? ` title="${escape(image.caption)}"` : ''}${preview ? ` data-preview="${escape(resolveSitePath(preview, base))}"` : ''} loading="lazy" decoding="async" />
        <span class="gallery-fallback-caption">${escape(image.caption ?? image.alt)}</span>
      </a>`;
    }).join('\n')}
  </image-scroller>`;
}

function renderProjectMedia(project: Project, base: string): string {
  if (!project.images) return '';
  if (project.images.length > 1) {
    return `<div class="project-gallery">${renderGallery(`${project.name} gallery`, project.images, base, true)}</div>`;
  }
  const [image] = project.images;
  const primary = project.links[0];
  return `<a class="project-image" href="${escape(/^(https?:)/.test(primary.href) ? primary.href : resolveSitePath(primary.href, base))}" aria-label="${escape(`${primary.label}: ${project.name}`)}">
    <img src="/${escape(image.path)}" alt="${escape(image.alt)}" width="960" height="540" loading="lazy" decoding="async" />
  </a>`;
}

function renderProject(project: Project, base: string, featured = false): string {
  return `<article id="${project.id}" class="project-entry">
    <div class="project-entry__body">
      <p class="eyebrow">${escape(project.category)}</p>
      <h3 class="section_title">${escape(project.name)}</h3>
      <p class="project-summary">${escape(project.description)}</p>
      ${renderCredit(project.id, !featured && project.id !== 'air-dash-online')}
      <div class="page-actions">${project.links.map(item => link(item.href, item.label, base, project.name)).join(' ')}</div>
    </div>
    ${renderProjectMedia(project, base)}
  </article>`;
}

export function renderProjects(group: string, base: string): string {
  const groups: Record<string, Project[]> = {
    games: [projects.antistatic, projects.blackjack],
    tools: [projects.foodguide],
    'vector-pose': [projects.vectorPose],
    collaborative: [projects.airDash],
    past: [projects.clicker],
  };
  if (!groups[group]) throw new Error(`Unknown project group: ${group}`);
  return groups[group].map(project => renderProject(project, base, group === 'games')).join('\n');
}

export function renderRepositoryLinks(base: string): string {
  return repositoryGroups.map(group => link(`#${group.id}`, group.title, base)).join('\n');
}

export function renderProjectRepositories(base: string): string {
  return repositoryGroups.map(group => `<article aria-labelledby="${group.id}">
    <h3 id="${group.id}" class="section_title">${escape(group.title)}</h3>
    <ul class="repository-list" role="list">${group.projects.map(project => {
    const links = project.links ?? [
      { href: githubRepositoryUrl(project), label: 'GitHub' },
      ...(project.demo ? [{ href: project.demo, label: project.demoLabel || 'Open in browser' }] : []),
    ];
    return `<li${project.id ? ` id="${escape(project.id)}"` : ''}>
      <h4>${escape(project.name)}</h4>
      <p>${escape(project.description)}</p>
      ${project.id ? renderCredit(project.id, true) : ''}
      ${project.screenshot ? `<div class="repository-screenshot">
        ${renderGallery(`${project.name} screenshot`, [project.screenshot], base, true)}
      </div>` : ''}
      <div class="page-actions">${links.map(item => link(item.href, item.label, base, project.name)).join(' ')}</div>
    </li>`;
  }).join('\n')}</ul>
  </article>`).join('\n');
}

export function renderGameLinks(project: Project, base: string): string {
  const links = project.links.filter(item => item.href.startsWith('https://'));
  return `<ul class="flex_list">${links.map(item => `<li>${link(item.href, item.label, base)}</li>`).join(' ')}</ul>`;
}

const galleries: Record<string, { label: string; images: ProjectImage[] }> = {
  antistatic: { label: projects.antistatic.name, images: antistaticGallery },
  characters: { label: 'Character artwork', images: characterArtwork },
  foodguide: { label: projects.foodguide.name, images: projects.foodguide.images },
  zazzle: { label: 'Zazzle web and editing tools', images: zazzleGallery },
  'air-dash': { label: projects.airDash.name, images: airDashGallery },
  'work-samples': { label: 'Work samples', images: workSamples },
};

export function renderNamedGallery(id: string, base: string): string {
  const gallery = galleries[id];
  if (!gallery) throw new Error(`Unknown gallery: ${id}`);
  return renderGallery(gallery.label, gallery.images, base);
}

export function renderBlackjackDetail(base: string): string {
  const project = projects.blackjack;
  return `<article id="${project.id}">
    <h3 class="section_title">${escape(project.name)}</h3>
    ${renderCredit(project.id)}
    <p class="description">${escape(project.description)}</p>
    ${renderGallery('End of Blackjack work samples', project.images, base)}
    ${renderGameLinks(project, base)}
  </article>`;
}

function skillGroups(groups: typeof skills): string {
  return groups.map(group => `<section><h3>${escape(group.title)}</h3>
    <ul>${group.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul></section>`).join('\n');
}

const selectedProjects: Project[] = [projects.antistatic, projects.blackjack, projects.basaltwater, projects.foodguide];

export function renderProfile(base: string): string {
  return `<header class="page-intro page-panel profile-heading">
    <p class="eyebrow">Profile / Resume</p><h1>${profile.name}</h1>
    <p class="profile-role">${escape(profile.role)}</p><p class="profile-location">${escape(profile.location)}</p>
    <p>${escape(profile.summary)}</p><p class="profile-availability">${escape(profile.availability)}</p>
    <ul class="profile-contact">
      ${profile.contacts.map(contact => `<li><span>${contact.label}</span> ${link(contact.href, contact.text, base)}</li>`).join('')}
      <li class="print-only"><span>Portfolio</span> ${link(`${siteOrigin}/${pages.portfolio.path}`, 'Portfolio', base)}</li>
    </ul>
    <div class="page-actions">${link(pages.portfolio.path, 'View my portfolio', base)} ${link('profile.md', 'Text / Markdown version', base)}</div>
    <p class="print-hint">Use your browser’s Print command to print this resume or save a PDF.</p>
    <nav class="section-nav" aria-label="Profile sections"><a href="#experience">Experience</a><a href="#selected-projects">Selected projects</a><a href="#skills">Skills</a><a href="#interests">Interests &amp; services</a></nav>
  </header>
  <article class="resume-section" id="experience"><h2>Professional experience</h2>
    ${experience.map(job => `<section class="experience-entry" id="${job.id}">
      <div class="experience-entry__heading"><h3>${escape(job.title)}</h3><p>${escape(job.period)}</p></div>
      <p class="experience-context">${escape(job.context)}</p><p>${escape(job.description)}</p>
      <p class="experience-contribution">${escape(job.contribution)}</p>
      ${job.id !== 'fintech' ? `<p class="screen-only">${link(`portfolio.html#${job.id}`, 'Related work samples', base)}</p>` : ''}
    </section>`).join('\n')}
  </article>
  <article class="resume-section" id="selected-projects"><h2>Selected independent work</h2>
    ${selectedProjects.map(project => `<section class="resume-project"><h3>${link(project.id === 'end-of-blackjack' ? 'portfolio.html#end-of-blackjack' : project.links[0].href, project.name, base)}</h3>
      <p>${escape(project.description)}</p>${renderCredit(project.id)}</section>`).join('\n')}
    <p class="screen-only">${link(pages.home.path, 'Explore more games and projects', base)}</p>
  </article>
  <article class="resume-section" id="skills"><h2>Skills &amp; engineering areas</h2>
    <div class="resume-skills">${skillGroups(skills)}</div>
    <ul class="engineering-areas">${engineeringAreas.map(area => `<li>${escape(area)}</li>`).join('')}</ul>
    <p>${escape(profile.agentExperience)}</p>
    <details class="additional-skills"><summary>More technologies, tools, and interests</summary><div class="resume-skills">${skillGroups(additionalSkills)}</div></details>
  </article>
  <article class="resume-section" id="interests"><h2>Work I care about</h2><p>${escape(profile.interests)}</p>
    <h3>Freelance services</h3><ul>${services.map(service => `<li>${escape(service)}</li>`).join('')}</ul>
    <p class="screen-only">${link('mailto:loren@bluehexagons.com', 'Get in touch about a role or project', base)}</p>
  </article>
  <section class="profile-elsewhere collection-header" aria-labelledby="elsewhere-heading"><h2 class="collection-heading" id="elsewhere-heading">Elsewhere</h2>
    <ul>${socialLinks.map(social => `<li>${link(social.href, `${social.label} — ${social.text}`, base)}</li>`).join('')}</ul>
  </section>`;
}

export function renderPerson(): string {
  return `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Person', name: profile.name,
    url: `${siteOrigin}/${pages.profile.path}`, jobTitle: 'Software engineer',
    sameAs: [...profile.contacts.filter(contact => contact.href.startsWith('https:')).map(contact => contact.href), 'https://bluehexagons.itch.io/'],
  }).replaceAll('<', '\\u003c')}</script>`;
}

export function renderProfileMarkdown(): string {
  return `# ${profile.name}

${profile.role}. ${profile.location}.

${profile.summary} ${profile.availability}

## Experience

${experience.map(job => `### ${job.title}\n\n${job.period} · ${job.context}\n\n${job.description}\n\n${job.contribution}`).join('\n\n')}

## Selected projects and credits

${selectedProjects.map(project => `- [${project.name}](${project.id === 'end-of-blackjack' ? 'portfolio.html#end-of-blackjack' : project.links[0].href}): ${project.description} **${project.credit.label}.** ${project.credit.detail}${project.credit.contributors ? ` ${project.credit.contributors.map(person => `[${person.label}](${person.href})`).join('; ')}.` : ''}`).join('\n')}

[Browse public repositories](index.html#open-source) or [view detailed work samples](portfolio.html).

## Engineering areas

${engineeringAreas.map(area => `- ${area}`).join('\n')}

${profile.agentExperience}

## Skills

${skills.map(group => `- ${group.title}: ${group.items.join(', ')}.`).join('\n')}

## Work I care about

${profile.interests}

## Freelance services

${services.map(service => `- ${service}`).join('\n')}

## Contact and links

${profile.contacts.map(contact => `- ${contact.label}: [${contact.text}](${contact.href})`).join('\n')}
- [Profile & resume](${pages.profile.path}) · [Portfolio](${pages.portfolio.path}) · [Games & projects](index.html)
`;
}
