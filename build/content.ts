import {
  airDashGallery, antistaticArchive, antistaticGallery, characterArtwork, projects, projectCredits,
  workSamples, zazzleGallery, type Project, type ProjectImage,
} from '../src/content/projects.ts';
import { additionalSkills, emailContact, engineeringAreas, experience, profile, services, skills, socialLinks } from '../src/content/profile.ts';
import { pages, resolveSitePath, siteOrigin } from '../src/site.ts';
import { imageVariantPath } from './gallery.ts';
import { escapeHtml as escape } from './html.ts';

export function link(href: string, label: string, base: string, context?: string): string {
  const path = /^(https?:|mailto:|#)/.test(href) ? href : resolveSitePath(href, base);
  const anchor = `<a href="${escape(path)}"${context ? ` aria-label="${escape(`${label}: ${context}`)}"` : ''}>${escape(label)}</a>`;
  // Cloudflare can rewrite both mailto URLs and the email-like parts of federated handles.
  if (href.startsWith('mailto:') || /@[^@\s]+@[^@\s]+/.test(label)) {
    return `<!--email_off-->${anchor}<!--/email_off-->`;
  }
  return anchor;
}

export function renderCredit(id: string, compact = false): string {
  const credit = projectCredits[id];
  if (!credit) throw new Error(`Unknown project credit: ${id}`);
  return `<div role="group" class="contribution${compact ? ' contribution--compact' : ''}" aria-label="Contribution credits">
    <strong>${escape(credit.label)}</strong>
    ${compact ? '' : `<p>${escape(credit.detail)}</p>`}
    ${credit.contributors?.map(person => link(person.href, person.label, '/')).join(' · ') || ''}
  </div>`;
}

/** Set `priority` on a gallery visible when its page opens. Others load as they approach the viewport. */
export function renderGallery(label: string, images: readonly ProjectImage[], base: string, { compact = false, priority = false } = {}): string {
  const first = images[0];
  const single = images.length === 1;
  // Catalogue screenshots are at most 24rem wide until they are enlarged.
  const stageSize = compact && single ? 'small' : 'preview';

  function item(image: ProjectImage, stage = false) {
    const preview = imageVariantPath(image.path, stageSize);
    const target = image.video ?? resolveSitePath(image.path, base);
    // The upgraded component keeps this stage image, even on a slow connection.
    const source = stage ? preview : imageVariantPath(image.path, 'thumb');
    // A video link hides the original's address. Animations need a still for reduced motion.
    const data = [
      ['preview', preview],
      ...(image.video ? [['original', image.path]] : []),
      ...(/\.gif$/i.test(image.path) ? [['still', imageVariantPath(image.path, 'thumb')]] : []),
    ].map(([name, path]) => `data-${name}="${escape(resolveSitePath(path, base))}"`).join(' ');
    return `<a class="${stage ? 'gallery__stage' : 'gallery__thumbnail'}" href="${escape(target)}">
      <img src="/${escape(source)}" alt="${escape(image.alt)}"${image.caption ? ` title="${escape(image.caption)}"` : ''} ${data} ${stage && priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />
    </a>`;
  }

  const caption = escape(first.caption ?? first.alt);
  return `<image-scroller aria-label="${escape(label)}"${compact ? ' compact' : ''}>
    <div class="gallery">
      ${compact ? '' : `<div class="gallery__heading"><span class="gallery__label">${escape(label)}</span></div>`}
      <div class="gallery__media">${item(first, true)}</div>
      ${compact && single ? '' : `<div class="gallery__details">
        <p class="gallery__caption">${single ? '' : `Image 1 of ${images.length}. `}${caption}</p>
        ${single ? '' : '<span class="gallery__navigation" aria-hidden="true"></span>'}
      </div>`}
      ${single ? '' : `<div class="gallery__thumbnails">${images.map(image => item(image)).join('')}</div>`}
    </div>
  </image-scroller>`;
}

const galleries: Record<string, { label: string; images: ProjectImage[]; compact?: boolean; priority?: boolean }> = {
  antistatic: { label: 'Antistatic 0.10 screenshots', images: antistaticGallery, compact: true },
  'antistatic-archive': { label: 'Earlier Antistatic builds', images: antistaticArchive },
  blackjack: { label: projects.blackjack.name, images: projects.blackjack.images, priority: true },
  'vector-pose': { label: projects.vectorPose.name, images: projects.vectorPose.images, priority: true },
  characters: { label: 'Character artwork', images: characterArtwork },
  foodguide: { label: projects.foodguide.name, images: projects.foodguide.images, priority: true },
  zazzle: { label: 'Zazzle web and editing tools', images: zazzleGallery },
  'air-dash': { label: projects.airDash.name, images: airDashGallery },
  'work-samples': { label: 'Work samples', images: workSamples },
};

export function renderNamedGallery(id: string, base: string): string {
  const gallery = galleries[id];
  if (!gallery) throw new Error(`Unknown gallery: ${id}`);
  return renderGallery(gallery.label, gallery.images, base, gallery);
}

function skillGroups(groups: typeof skills): string {
  return groups.map(group => `<section><h3>${escape(group.title)}</h3>
    <ul>${group.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul></section>`).join('\n');
}

const selectedProjects: (Project & { page: string })[] = [projects.antistatic, projects.blackjack, projects.basaltwater, projects.foodguide];

export function renderProfile(base: string): string {
  return `<header class="page-intro page-panel profile-heading">
    <p class="eyebrow">Profile / Resume</p><h1>${profile.name}</h1>
    <p class="profile-role">${escape(profile.role)}</p><p class="profile-location">${escape(profile.location)}</p>
    <p>${escape(profile.summary)}</p><p class="profile-availability">${escape(profile.availability)}</p>
    <ul class="profile-contact">
      ${profile.contacts.map(contact => `<li><span>${contact.label}</span> ${link(contact.href, contact.text, base)}</li>`).join('')}
      <li class="print-only"><span>Portfolio</span> ${link(`${siteOrigin}/${pages.portfolio.path}`, 'Portfolio', base)}</li>
    </ul>
    <div class="page-actions">${link(pages.portfolio.path, 'View work samples', base)} ${link('profile.md', 'Text / Markdown version', base)}</div>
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
    ${selectedProjects.map(project => `<section class="resume-project"><h3>${link(project.page, project.name, base)}</h3>
      <p>${escape(project.description)}</p>${renderCredit(project.id)}</section>`).join('\n')}
    <p class="screen-only">${link(pages.projects.path, 'Explore more games and projects', base)}</p>
  </article>
  <article class="resume-section" id="skills"><h2>Skills &amp; engineering areas</h2>
    <div class="resume-skills">${skillGroups(skills)}</div>
    <ul class="engineering-areas">${engineeringAreas.map(area => `<li>${escape(area)}</li>`).join('')}</ul>
    <p>${escape(profile.agentExperience)}</p>
    <details class="additional-skills"><summary>More technologies, tools, and interests</summary><div class="resume-skills">${skillGroups(additionalSkills)}</div></details>
  </article>
  <article class="resume-section" id="interests"><h2>Work I care about</h2><p>${escape(profile.interests)}</p>
    <h3>Freelance services</h3><ul>${services.map(service => `<li>${escape(service)}</li>`).join('')}</ul>
    <p class="screen-only">${link(emailContact.href, 'Get in touch about a role or project', base)}</p>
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

${selectedProjects.map(project => `- [${project.name}](${project.page}): ${project.description} **${project.credit.label}.** ${project.credit.detail}${project.credit.contributors ? ` ${project.credit.contributors.map(person => `[${person.label}](${person.href})`).join('; ')}.` : ''}`).join('\n')}

[Browse all projects](projects.html) or [view detailed work samples](portfolio.html).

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
