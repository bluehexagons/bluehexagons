import { expect, test, type Page } from '@playwright/test';
import { antistaticTrailers } from '../../src/content/projects.ts';
import { pages } from '../../src/site.ts';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('retired Antistatic URLs open the relevant current pages', async ({ page, baseURL }) => {
    for (const [old, destination] of [
      ['etc/antistatic/', 'antistatic.html'],
      ['etc/antistatic/guide.html', 'antistatic-guide.html'],
      ['etc/antistatic/characters/carbon.html', 'antistatic-guide.html#carbon'],
      ['etc/antistatic/presskit.html', 'antistatic.html#trailers'],
      ['etc/antistatic/privacy.html', 'privacy.html#antistatic'],
    ]) {
      await page.goto(old, { waitUntil: 'commit' });
      await expect(page).toHaveURL(new URL(destination, baseURL).href);
      if (destination.includes('#')) await expect(page.locator(':target')).toBeInViewport();
    }
  });

  test('the Antistatic trailers link directly to YouTube and the guide supports direct links', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Trailers' }).click();
    const section = page.getByRole('region', { name: 'Antistatic 0.10 trailers' });
    await expect(section).toBeInViewport();
    for (const { title, video } of antistaticTrailers) {
      const link = section.getByRole('link', { name: new RegExp(title) });
      await expect(link).toHaveAttribute('href', video);
      await expect(link.locator('img')).toBeVisible();
    }
    await page.getByRole('link', { name: 'Courses and Drills' }).click();
    await expect(page.locator('#training')).toBeInViewport();
    await page.getByRole('link', { name: 'Replays', exact: true }).click();
    await expect(page.locator('#replays')).toBeInViewport();
  });

  test('navigation, project credits, resume, and gallery fallbacks remain usable', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Games by Loren Crain');
    await page.getByRole('link', { name: 'More games' }).click();
    const categories = page.getByRole('navigation', { name: 'Project categories' });
    await expect(categories.getByRole('link', { name: 'Browser games' })).toBeInViewport();
    await categories.getByRole('link', { name: 'Browser games' }).click();
    await expect(page.getByRole('heading', { name: 'Browser games' })).toBeInViewport();
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Home', exact: true }).click();
    await page.getByRole('link', { name: 'Game details' }).click();
    await expect(page.getByRole('link', { name: 'Music by kikiala' })).toHaveAttribute('href', 'https://kikiala.bandcamp.com/');
    const detailImage = page.locator('image-scroller[aria-label="End of Blackjack"] a').first();
    await expect(detailImage).toBeVisible();
    expect((await page.request.get((await detailImage.getAttribute('href'))!)).ok()).toBe(true);
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Projects' }).click();
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await page.getByRole('link', { name: 'Browser games' }).click();
    await expect(page.locator('#browser-games')).toBeInViewport();
    const repositoryImage = page.locator('image-scroller[aria-label="Go Click screenshot"] a');
    await expect(repositoryImage).toBeVisible();
    await expect(repositoryImage).toHaveAttribute('href', /\/assets\/project-screenshots\/goclick\.webp$/);
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Work samples', exact: true }).click();
    const gallery = page.locator('image-scroller').first();
    const original = gallery.locator('a').first();
    await expect(original).toBeVisible();
    const response = await page.request.get((await original.getAttribute('href'))!);
    expect(response.ok()).toBe(true);
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Résumé' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Loren Crain');
    await expect(page.getByRole('heading', { name: 'Professional experience' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('antistatic.html#characters');
    await page.getByRole('link', { name: 'Continue to Player guide' }).click();
    await expect(page).toHaveURL(/antistatic-guide\.html#characters$/);
    await page.getByRole('link', { name: 'Moves for Rhodium' }).click();
    await expect(page.locator('#rhodium-moves')).toBeInViewport();
  });
});

test('home links lead to releases, playable games, and selected projects', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Explore game' }).click();
  await expect(page).toHaveURL(/antistatic\.html$/);
  // Until the stylesheet applies, the page also has a moved link ending in this name.
  await page.getByRole('link', { name: 'Inside the engine', exact: true }).click();
  await expect(page.locator('#netcode')).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Try the demo' })).toHaveAttribute('href', 'https://bluehexagons.itch.io/end-of-blackjack');
  await expect(page.locator('.playable a')).toHaveCount(3);
  await page.locator('#vector-pose').click();
  await expect(page.getByRole('link', { name: 'Open in browser' })).toHaveAttribute('href', 'https://bluehexagons.github.io/vector-pose/');
});

test('catalogue filters work together and survive navigation and reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'More games' }).click();
  const query = page.getByRole('searchbox', { name: 'Search projects' });
  const category = page.getByRole('combobox', { name: 'Category' });
  const entries = page.locator('.repository-list > li:visible');
  await expect(query).toBeInViewport({ ratio: 1 });
  await expect(category).toBeInViewport({ ratio: 1 });
  await expect(category).toHaveValue('browser-games');
  await expect(entries).toHaveCount(10);
  await query.fill('snake');
  await expect(entries).toHaveCount(2);
  await expect(page).toHaveURL(/category=browser-games&q=snake$/);
  await page.reload();
  await expect(entries).toHaveCount(2);
  await category.selectOption('creative-tools');
  await expect(page.locator('search [role="status"]')).toContainText('No projects match');
  await expect(page.locator('.catalogue-group:visible')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(query).toBeFocused();
  await expect(entries).toHaveCount(43);
  await expect(page).toHaveURL(/projects\.html$/);
  await query.fill("DON'T STARVE crock");
  await expect(entries).toHaveCount(1);
  await entries.getByRole('link', { name: 'Don’t Starve Food Guide', exact: true }).click();
  await expect(page).toHaveURL(/foodguide\.html$/);
  await page.goBack();
  await expect(query).toHaveValue("DON'T STARVE crock");
  await expect(entries).toHaveCount(1);
  await page.getByRole('link', { name: 'Back to top' }).click();
  await expect(page.locator('.site-nav')).toBeInViewport({ ratio: 1 });
  await expect(entries).toHaveCount(1);
  await query.fill('dont starve crock');
  await expect(entries).toHaveCount(1);
});

test('old bookmarks redirect to the exact section under the hosting base', async ({ page, baseURL }) => {
  for (const [old, destination] of [
    ['./#browser-games', 'projects.html#browser-games'],
    ['antistatic.html#technical-summary', 'antistatic-engine.html#technical-summary'],
    ['antistatic.html#rhodium-moves', 'antistatic-guide.html#rhodium-moves'],
  ]) {
    await page.goto(old, { waitUntil: 'commit' });
    await expect(page).toHaveURL(new URL(destination, baseURL).href);
    await expect(page.locator(':target')).toBeInViewport();
  }
  await page.goto('./');
  await page.evaluate(() => { location.hash = 'open-source'; });
  await expect(page).toHaveURL(new URL('projects.html#open-source', baseURL).href);
});

test('pages render Fira Sans from the preloaded subsets alone', async ({ page }) => {
  const fonts = new Set<string>();
  page.on('request', request => {
    if (request.url().endsWith('.woff2')) fonts.add(request.url().match(/fira-sans-[a-z]+-\d+/)![0]);
  });
  for (const { path } of Object.values(pages)) {
    await page.goto(path || './');
    await page.evaluate(() => document.fonts.ready);
    expect([...fonts].sort(), path).toEqual(['fira-sans-basic-400', 'fira-sans-basic-700', 'fira-sans-titles-800']);
  }
});

test('late font subsets do not make a slow page fetch the complete files too', async ({ page }) => {
  const complete: string[] = [];
  page.on('request', request => {
    if (/fira-sans-latin-/.test(request.url())) complete.push(request.url());
  });
  // Outlast the short wait allowed by font-display: optional.
  await page.route(/fira-sans-(basic|titles)-/, async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
  });
  for (const path of ['./', 'basaltwater.html']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(complete, path).toEqual([]);
  }
});

test('the skip link moves keyboard focus past primary navigation', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the printable profile keeps project credits and full web addresses', async ({ page }) => {
  await page.goto('profile.html');
  const portfolio = page.locator('.profile-contact .print-only');
  await expect(portfolio).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(portfolio).toBeVisible();
  await expect(page.locator('.site-nav')).toBeHidden();
  await expect(page.getByText('Related work samples').first()).toBeHidden();
  await expect(page.getByRole('link', { name: 'Music by kikiala' })).toBeVisible();
  const addresses = await page.locator('.profile-contact a[href^="https:"]').evaluateAll(links =>
    links.map(link => getComputedStyle(link, '::after').content.replaceAll('"', '')));
  expect(addresses).toContain('https://bluehexagons.com/portfolio.html');
  expect(addresses).toContain('https://github.com/bluehexagons');
});

test('project galleries browse images and open the original in the viewer', async ({ page }) => {
  const originals: string[] = [];
  page.on('request', request => {
    if (/\/assets\/bluehexagons\/(early_prototype_card_game\.png|end_of_blackjack\.jpg)$/.test(request.url())) originals.push(request.url());
  });
  await page.goto('end-of-blackjack.html');
  const gallery = page.getByRole('region', { name: 'End of Blackjack' });
  await gallery.getByRole('button', { name: 'Next image', exact: true }).click();
  const stage = gallery.getByRole('link', { name: /^Enlarge image 2:/ });
  await expect(stage.locator('img')).toHaveAttribute('src', /early_prototype_card_game\.png\.preview-[\da-f]{12}\.webp$/);
  await expect.poll(() => stage.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect(originals).toEqual([]);
  await stage.click();
  const dialog = page.getByRole('dialog', { name: 'End of Blackjack — enlarged view' });
  await expect(dialog.getByRole('link', { name: 'Open original image (opens in a new tab)' })).toHaveAttribute('href', /\/assets\/bluehexagons\/early_prototype_card_game\.png$/);
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1966);
  expect(originals).toEqual([await stage.getAttribute('href')]);
  await dialog.getByRole('button', { name: 'Close enlarged view' }).click();
  await expect(stage).toBeFocused();
});

test('galleries keep the first image and wait to load others until they are near', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/_immutable/images/')) requests.push(request.url());
  });
  await page.goto('projects.html');
  const stages = page.locator('image-scroller .gallery__image');
  await expect(stages.first()).toHaveJSProperty('complete', true);
  await expect(stages.first()).toHaveAttribute('fetchpriority', 'high');
  await page.waitForLoadState('networkidle');
  // The catalogue uses catalogue-sized files, once each, and leaves the rest of the page alone.
  expect(new Set(requests).size).toBe(requests.length);
  expect(requests.filter(url => !/\/icon-[^/]+\.png$|\.small-[^/]+\.webp$/.test(url))).toEqual([]);
  expect(requests.length).toBeLessThan(await stages.count());
  await stages.last().scrollIntoViewIfNeeded();
  await expect.poll(() => stages.last().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test('a missing preview falls back to the original without losing the gallery controls', async ({ page }) => {
  // Delay scripts so the static image fails before the gallery can listen for errors.
  await page.route('**/end_of_blackjack.jpg.preview-*.webp', route => route.fulfill({ status: 404 }));
  await page.route('**/*.js', async route => {
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>('.gallery__stage img')?.complete);
    await route.continue();
  });
  await page.goto('end-of-blackjack.html');
  const gallery = page.getByRole('region', { name: 'End of Blackjack' });
  const stage = gallery.getByRole('link', { name: /^Enlarge image 1:/ });
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator('img')).toHaveAttribute('src', /\/assets\/bluehexagons\/end_of_blackjack\.jpg$/);
  await expect.poll(() => stage.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(gallery.getByRole('status')).toBeHidden();
  await stage.press('ArrowRight');
  await expect(gallery.getByRole('link', { name: /^Enlarge image 2:/ })).toBeFocused();
});

test('repository screenshots enlarge in place with the single-image gallery viewer', async ({ page }) => {
  await page.goto('projects.html#open-source');
  const gallery = page.getByRole('region', { name: 'Go Click screenshot', exact: true });
  const stage = gallery.getByRole('link', { name: /^Enlarge image 1: Go Click/ });
  await expect(stage).toHaveAttribute('aria-haspopup', 'dialog');
  await stage.click();

  const dialog = page.getByRole('dialog', { name: 'Go Click screenshot — enlarged view' });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/#open-source$/);
  await expect(dialog.getByRole('img', { name: /^Go Click/ })).toHaveJSProperty('complete', true);
  await expect(dialog.getByRole('link', { name: 'Open original image (opens in a new tab)' })).toHaveAttribute('href', /\/assets\/project-screenshots\/goclick\.webp$/);
  await expect(dialog.getByRole('group', { name: 'Browse enlarged images' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close enlarged view' }).click();
  await expect(stage).toBeFocused();
});

test('gallery keyboard navigation and modal focus work together', async ({ page }) => {
  await page.goto('antistatic-guide.html');
  const gallery = page.locator('image-scroller[aria-label="Character artwork"]');
  const first = gallery.getByRole('button', { name: 'Show image 1: Silicon', exact: true });
  await first.focus();
  await first.press('ArrowRight');
  await expect(gallery.getByRole('button', { name: 'Show image 2: Carbon', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(gallery.getByRole('button', { name: 'Show image 6: Rhodium', exact: true })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-pressed', 'true');

  const stage = gallery.getByRole('link', { name: 'Enlarge image 1: Silicon', exact: true });
  await stage.click();
  const dialog = gallery.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Close enlarged view' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('link', { name: 'Open original image (opens in a new tab)' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await dialog.getByRole('button', { name: 'Next image' }).click();
  await expect(dialog.getByText('Image 2 of 6. Carbon', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(gallery.getByRole('link', { name: 'Enlarge image 2: Carbon', exact: true })).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('0.10 trailers open the right player only on request and return focus on close', async ({ page }) => {
  const requests: string[] = [];
  await page.route('https://www.youtube-nocookie.com/embed/**', async route => {
    requests.push(new URL(route.request().url()).pathname);
    await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Video fixture</title>' });
  });
  await page.goto('antistatic.html');
  const trailers = page.getByRole('region', { name: 'Antistatic 0.10 trailers' });
  const videos = [
    ['Release trailer', 'yfAsj7hwDug'], ['Feature overview', '_Hz_YC2hBZA'],
    ['Teaser trailer', '_JfMRdzcdmc'], ['Vertical teaser', 'O0_uwSSEsc0'],
  ];
  await expect(trailers.getByRole('link')).toHaveCount(videos.length);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(requests).toEqual([]);
  for (const [index, [name, id]] of videos.entries()) {
    const link = trailers.getByRole('link', { name: new RegExp(name) });
    await link.press('Enter');
    const player = page.getByRole('dialog', { name });
    const close = player.getByRole('button', { name: 'Close trailer' });
    await expect(close).toBeFocused();
    await expect(player.getByRole('link', { name: /YouTube/ })).toHaveAttribute('href', (await link.getAttribute('href'))!);
    await expect(player.locator('iframe')).toHaveAttribute('title', `YouTube player: ${name}`);
    await expect.poll(() => requests[index]).toBe(`/embed/${id}`);
    await expect(player.locator('iframe')).toBeInViewport({ ratio: 0.99 });
    if (index % 2) await close.click();
    else await page.keyboard.press('Escape');
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(link).toBeFocused();
  }
  expect(requests).toHaveLength(videos.length);
});

test('video playback loads only on activation and stops when changing images', async ({ page }) => {
  let playerRequests = 0;
  await page.route('https://www.youtube-nocookie.com/embed/**', async route => {
    playerRequests++;
    await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Video fixture</title>' });
  });
  await page.goto('antistatic.html');
  await page.locator('.archive summary').click();
  const gallery = page.locator('image-scroller[aria-label="Earlier Antistatic builds"]');
  await gallery.getByRole('button', { name: 'Show video 2:', exact: false }).click();
  await expect(gallery.locator('iframe')).toHaveCount(0);
  expect(playerRequests).toBe(0);
  await gallery.getByRole('button', { name: 'Play video', exact: true }).click();
  await expect(gallery.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/GtGyPGYhTdE\?/);
  await expect.poll(() => playerRequests).toBe(1);
  await gallery.getByRole('button', { name: 'Next image', exact: true }).click();
  await expect(gallery.locator('iframe')).toHaveCount(0);
  await expect(gallery.getByRole('link', { name: /^Enlarge image 3:/ })).toBeVisible();
  await gallery.getByRole('button', { name: /^Show video 2:/ }).click();
  await gallery.getByRole('button', { name: 'Play video', exact: true }).click();
  await expect(gallery.locator('iframe')).toBeVisible();
  await page.locator('.archive summary').click();
  await expect(gallery.locator('iframe')).toHaveCount(0);
});

test('keyboard navigation keeps focus when video controls disappear', async ({ page }) => {
  await page.goto('antistatic.html');
  await page.locator('.archive summary').click();
  const gallery = page.locator('image-scroller[aria-label="Earlier Antistatic builds"]');
  await gallery.getByRole('button', { name: /^Show video 2:/ }).click();
  await gallery.getByRole('button', { name: 'Play video', exact: true }).press('ArrowRight');
  const image = gallery.getByRole('link', { name: /^Enlarge image 3:/ });
  await expect(image).toBeFocused();
  await image.press('Enter');
  const dialog = gallery.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Previous image' }).click();
  await dialog.getByRole('button', { name: 'Play video' }).press('ArrowLeft');
  await expect(dialog.getByRole('link', { name: /^Open original image/ })).toBeFocused();
});

test('Air Dash Online loads the animation only when selected and motion is enabled', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('.gif')) requests.push(new URL(request.url()).pathname);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('portfolio.html#air-dash-online');
  const gallery = page.locator('image-scroller[aria-label="Air Dash Online"]');
  const animation = gallery.getByRole('button', { name: /^Show image 2:/ });
  await animation.scrollIntoViewIfNeeded();
  await expect(animation.locator('img')).toHaveJSProperty('complete', true);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain('/_immutable/images/ado/');
  await animation.click();
  const stage = gallery.getByRole('link', { name: /^Enlarge image 2:/ });
  await expect(stage.locator('img')).toHaveAttribute('src', /\/ado\/.+\.gif\.thumb-[\da-f]{12}\.webp$/);
  await stage.click();
  const viewer = gallery.getByRole('dialog');
  await expect(viewer.locator('img')).toHaveAttribute('src', /\/ado\/.+\.gif\.thumb-[\da-f]{12}\.webp$/);
  await expect(viewer.getByRole('link', { name: /Open original image/ })).toHaveAttribute('href', /\/assets\/ado\/.+\.gif$/);
  expect(requests).toHaveLength(1);

  await viewer.getByRole('button', { name: 'Close enlarged view' }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(gallery.locator('.gallery__image')).toHaveAttribute('src', /\/ado\/.+\.gif\.preview-[\da-f]{12}\.webp$/);
  await expect.poll(() => requests.length).toBe(2);
  await stage.click();
  await expect(viewer.locator('img')).toHaveAttribute('src', /\/ado\/.+\.gif\.preview-[\da-f]{12}\.webp$/);
  await viewer.getByRole('button', { name: 'Close enlarged view' }).click();
  // The much larger original is available from its link and never loads by itself.
  expect(requests).toHaveLength(2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(stage.locator('img')).toHaveAttribute('src', /\/ado\/.+\.gif\.thumb-[\da-f]{12}\.webp$/);
});

test('guide links reveal nested moves on click, reload, and history navigation', async ({ page }) => {
  await page.goto('antistatic-guide.html');
  await page.getByRole('link', { name: 'Moves for Rhodium' }).click();
  const moves = page.locator('#rhodium-moves');
  await expect(moves).toBeInViewport();
  await page.reload();
  await expect(moves).toBeInViewport();
  for (const name of ['Show less character details', 'Show less Rhodium moves']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'true');
  }
  await page.getByRole('navigation', { name: 'Player guide topics' }).getByRole('link', { name: 'Lag-canceling' }).click();
  await expect(page.locator('#lag-canceling')).toBeInViewport();
  await page.goBack();
  await expect(moves).toBeInViewport();
});

test('fragment links reveal collapsed destinations, including the current fragment', async ({ page }) => {
  await page.goto('antistatic-guide.html#refresh');
  const target = page.locator('#refresh');
  const section = page.locator('expandable-section').filter({ has: target }).last();
  const toggle = section.getByRole('button', { name: /^Show (more|less) character details$/, exact: true });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(target).toBeInViewport();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // A same-hash link generates no hashchange event; its click must still reveal.
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '#refresh';
    link.textContent = 'Revisit refresh';
    document.body.append(link);
  });
  await page.getByRole('link', { name: 'Revisit refresh' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(target).toBeInViewport();
});

async function expandableFixture(page: Page) {
  await page.goto('portfolio.html');
  await page.evaluate(async () => {
    await customElements.whenDefined('expandable-section');
    const section = document.createElement('expandable-section');
    section.id = 'resize-fixture';
    section.setAttribute('aria-label', 'Show more test content');
    const content = document.createElement('div');
    content.id = 'resize-content';
    content.style.height = '400px';
    section.append(content);
    document.body.append(section);
  });
  const section = page.locator('#resize-fixture');
  const toggle = section.getByRole('button', { name: /^Show (more|less)/, includeHidden: true });
  return { section, toggle, content: page.locator('#resize-content') };
}

test('expandable controls reset their labels when content fits, then overflows again', async ({ page }) => {
  const { toggle, content } = await expandableFixture(page);
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Show less test content');
  await content.evaluate(element => { element.style.height = '20px'; });
  await expect(toggle).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAttribute('aria-label', 'Show more test content');
  await content.evaluate(element => { element.style.height = '400px'; });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAccessibleName('Show more test content');
});

for (const control of ['.expand_toggle', '.expand_collapse']) {
  test(`resizing preserves keyboard position when ${control} disappears`, async ({ page }) => {
    const { section, toggle, content } = await expandableFixture(page);
    await content.evaluate(element => {
      const link = document.createElement('a');
      link.href = '#main-content';
      link.textContent = 'Continue reading';
      element.append(link);
    });
    await toggle.click();
    await section.locator(control).focus();
    await expect(section.locator(control)).toBeFocused();
    await content.evaluate(element => { element.style.height = '20px'; });
    await expect(toggle).toBeHidden();
    await expect(section.locator('.expandable-content')).toBeFocused();
    await page.keyboard.press('Tab');
    const link = content.getByRole('link', { name: 'Continue reading' });
    await expect(link).toBeFocused();
    // Further content updates must leave an existing reader's focus alone.
    await content.evaluate(element => { element.style.height = '30px'; });
    await expect(link).toBeFocused();
  });
}

test('expandable sections preserve controls and keep resizing after reattachment', async ({ page }) => {
  const { section, toggle, content } = await expandableFixture(page);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const controls = await toggle.getAttribute('aria-controls');
  await section.evaluate(async element => {
    element.remove();
    element.setAttribute('aria-label', 'Show more updated content');
    element.append(document.createTextNode('Updated while detached.'));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    document.body.append(element);
  });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveAttribute('aria-controls', controls!);
  await expect(toggle).toHaveAccessibleName('Show less updated content');
  await content.evaluate(element => { element.style.height = '650px'; });
  await expect.poll(() => section.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThan(650);
  await content.evaluate(element => { element.style.height = '20px'; });
  await expect(toggle).toBeHidden();
  await content.evaluate(element => { element.style.height = '400px'; });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAccessibleName('Show more updated content');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`long sections keep the main control in place and return focus when collapsed (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('antistatic-guide.html#guide');
    const section = page.locator('expandable-section').filter({ has: page.locator('#energy') });
    const toggle = section.getByRole('button', { name: /^Show (more|less) game guide$/, exact: true });
    const collapse = section.getByRole('button', { name: 'Collapse section and return to start: game guide', exact: true });
    await toggle.scrollIntoViewIfNeeded();
    const start = await toggle.evaluate(element => element.getBoundingClientRect().top);
    expect(await toggle.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => section.evaluate(element => element.shadowRoot!.querySelector('.expandable-content')!.getAnimations().length)).toBe(0);
    expect(Math.abs(await toggle.evaluate(element => element.getBoundingClientRect().top) - start)).toBeLessThan(2);
    await expect(toggle).toBeInViewport();
    await expect(toggle).toBeFocused();
    await expect(collapse).toHaveAttribute('aria-controls', (await toggle.getAttribute('aria-controls'))!);
    await expect(collapse).toHaveAttribute('aria-expanded', 'true');
    expect(await collapse.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    if (reducedMotion === 'reduce') {
      expect(await section.evaluate(element => getComputedStyle(element.shadowRoot!.querySelector('.expandable-content')!).transitionDuration)).toBe('0s');
    }
    await collapse.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(toggle).toBeInViewport();
    await expect(collapse).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('collapsing a nested section leaves its parent open', async ({ page }) => {
  await page.goto('antistatic-guide.html#refresh');
  const parent = page.locator('expandable-section').filter({ has: page.locator('#refresh') });
  const parentToggle = parent.getByRole('button', { name: 'Show less character details', exact: true });
  const childToggle = parent.getByRole('button', { name: /^Show (more|less) Silicon moves$/, exact: true });
  await childToggle.click();
  await expect(childToggle).toHaveAttribute('aria-expanded', 'true');
  await parent.getByRole('button', { name: 'Collapse section and return to start: Silicon moves', exact: true }).click();
  await expect(childToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(childToggle).toBeFocused();
  await expect(childToggle).toBeInViewport();
  await expect(parentToggle).toHaveAttribute('aria-expanded', 'true');
});

test('keyboard focus reveals clipped content without moving focus to the controls', async ({ page }) => {
  const { toggle, content } = await expandableFixture(page);
  await content.evaluate(element => {
    const link = document.createElement('a');
    link.href = '#main-content';
    link.textContent = 'Clipped destination';
    link.style.cssText = 'display: block; margin-top: 250px';
    element.append(link);
  });
  const link = content.getByRole('link', { name: 'Clipped destination' });
  await link.focus();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
});

test('printing reveals all expandable content and preserves screen state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('antistatic-guide.html');
  await page.getByRole('button', { name: 'Show more character details', exact: true }).click();
  await page.getByRole('button', { name: 'Show more Carbon moves', exact: true }).click();
  const sections = page.locator('expandable-section');
  const screenState = await sections.evaluateAll(elements => elements.map(element =>
    element.shadowRoot!.querySelector('.expand_toggle')!.getAttribute('aria-expanded')));
  expect(screenState).toContain('true');
  expect(screenState).toContain('false');

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.expand_toggle:visible, .expand_collapse:visible')).toHaveCount(0);
  for (const section of await sections.all()) {
    await expect.poll(() => section.evaluate(element => {
      const content = element.shadowRoot!.querySelector<HTMLElement>('.expandable-content')!;
      const style = getComputedStyle(content);
      return {
        maxHeight: style.maxHeight,
        overflow: style.overflow,
        clipped: content.clientHeight < content.scrollHeight - 1,
        fade: getComputedStyle(content, '::after').display,
      };
    })).toEqual({ maxHeight: 'none', overflow: 'visible', clipped: false, fade: 'none' });
  }

  await page.emulateMedia({ media: 'screen' });
  await expect.poll(() => sections.evaluateAll(elements => elements.map(element =>
    element.shadowRoot!.querySelector('.expand_toggle')!.getAttribute('aria-expanded')))).toEqual(screenState);
  await expect(page.getByRole('button', { name: 'Show less Carbon moves', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show more game guide', exact: true })).toBeVisible();
  await expect.poll(() => page.locator('expandable-section[aria-label="Show more game guide"]').evaluate(element => {
    const content = element.shadowRoot!.querySelector<HTMLElement>('.expandable-content')!;
    return content.clientHeight < content.scrollHeight;
  })).toBe(true);
});
