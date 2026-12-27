import { expect, test } from '@playwright/test';
import { pages } from '../../src/site.ts';

// End on Work samples for the enlarged gallery checks below.
const paths = [...Object.values(pages).filter(page => page !== pages.portfolio), pages.portfolio].map(page => page.path || './');

for (const viewport of [
  { width: 320, height: 568 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1920, height: 1080 },
]) {
  test(`public pages reflow at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const path of paths) {
      await page.goto(path);
      const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
      for (const link of await navigation.getByRole('link').all()) {
        const bounds = await link.boundingBox();
        expect(bounds, path).not.toBeNull();
        expect(bounds!.height, `${path}: navigation touch target`).toBeGreaterThanOrEqual(44);
        expect(bounds!.x, path).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width, path).toBeLessThanOrEqual(viewport.width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
      const clippedText = await page.locator('main').evaluate(main =>
        [...main.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, li, dt, dd')]
          .filter(element => !element.classList.contains('visually-hidden') && element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 2)
          .map(element => element.textContent!.trim().slice(0, 80)));
      expect(clippedText, `${path}: clipped text`).toEqual([]);
    }
  });
}

test('footer text has balanced insets and links fit at double text size', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  const footer = page.getByRole('contentinfo');
  const insets = await footer.evaluate(panel => {
    // Measure the visible text independently of the larger link targets.
    const range = document.createRange();
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    const lines: DOMRect[] = [];
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent?.trim()) continue;
      range.selectNodeContents(walker.currentNode);
      lines.push(range.getBoundingClientRect());
    }
    const bounds = panel.getBoundingClientRect();
    return {
      top: Math.min(...lines.map(rect => rect.top)) - bounds.top,
      bottom: bounds.bottom - Math.max(...lines.map(rect => rect.bottom)),
    };
  });
  expect(Math.abs(insets.top - insets.bottom)).toBeLessThanOrEqual(4);

  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const links = footer.getByRole('navigation').getByRole('link');
  await expect(links).toHaveCount(5);
  const panel = (await footer.boundingBox())!;
  for (const link of await links.all()) {
    const box = (await link.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(panel.x);
    expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
  }
});

test('project filters have room for enlarged text inside their padding', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('projects.html');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect(page.getByRole('searchbox')).toBeVisible();
  const clipped = await page.locator('search :is(input, select, button)').evaluateAll(controls =>
    controls.filter(control => {
      const style = getComputedStyle(control);
      const height = control.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      return height < parseFloat(style.fontSize);
    }).map(control => control.tagName));
  expect(clipped).toEqual([]);
});

test('the Antistatic archive fits a phone and works without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
  const external: string[] = [];
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(baseURL!)) return route.continue();
    external.push(url);
    return route.abort();
  });
  const expectNoOverflow = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  };
  try {
    await page.goto('etc/antistatic/presskit.html');
    await expectNoOverflow();
    await expect(page.getByRole('link', { name: 'Watch the archived trailer on YouTube' })).toBeVisible();
    const navigation = page.getByRole('navigation', { name: 'Antistatic archive' });
    await navigation.getByRole('link', { name: 'Guide', exact: true }).click();
    await expect(page).toHaveURL(/\/etc\/antistatic\/guide\.html$/);
    const keyNames = page.locator('details').filter({ hasText: 'Key names' });
    await expect(keyNames).toHaveJSProperty('open', false);
    await keyNames.locator('summary').press('Enter');
    await expect(keyNames).toHaveJSProperty('open', true);
    const examples = page.locator('pre');
    await expect(examples).toHaveCount(6);
    await expectNoOverflow();
    expect(await examples.evaluateAll(blocks =>
      blocks.every(block => block.scrollWidth <= block.clientWidth),
    )).toBe(true);
    await page.getByRole('link', { name: 'Carbon', exact: true }).click();
    await expect(page).toHaveURL(/\/etc\/antistatic\/characters\/carbon\.html$/);
    await expectNoOverflow();
    await navigation.getByRole('link', { name: 'Purchase', exact: true }).click();
    await expect(page).toHaveURL(/\/etc\/antistatic\/buy\.html$/);
    await expectNoOverflow();
    expect(external).toEqual([]);
  } finally {
    await page.close();
  }
});

test.describe('phone interactions', () => {
  test.use({ isMobile: true, hasTouch: true });

  test('trailer posters stay separate and the vertical player fits after rotation', async ({ page }) => {
    await page.route('https://www.youtube-nocookie.com/embed/**', route => route.fulfill({ body: 'Video fixture' }));
    await page.goto('antistatic.html');
    for (const viewport of [{ width: 800, height: 940 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      const title = page.getByRole('heading', { level: 1 });
      expect((await title.boundingBox())!.height).toBeLessThan(70);
      const posters = page.locator('.trailer');
      const [first, second] = await posters.evaluateAll(links => links.map(link => link.getBoundingClientRect().toJSON()));
      expect(first.right <= second.left || first.bottom <= second.top).toBe(true);
      // The 0.10 lettering runs just below the middle of the release poster.
      const poster = (await posters.first().locator('img').boundingBox())!;
      const caption = (await posters.first().locator('.trailer-label').boundingBox())!;
      expect(caption.y).toBeGreaterThan(poster.y + poster.height * 0.65);
    }
    await page.getByRole('link', { name: /Vertical teaser/ }).tap();
    const player = page.getByRole('dialog', { name: 'Vertical teaser' });
    for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
      await page.setViewportSize(viewport);
      await expect(player.getByRole('button', { name: 'Close trailer' })).toBeInViewport({ ratio: 0.99 });
      await expect(player.locator('iframe')).toBeInViewport({ ratio: 0.99 });
    }
  });

  test('native touch separates image swipes, page scrolling, and pinch zoom', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('antistatic-guide.html');
    const gallery = page.locator('image-scroller[aria-label="Character artwork"]');
    const stage = gallery.locator('.gallery__stage');
    await stage.scrollIntoViewIfNeeded();
    const client = await page.context().newCDPSession(page);
    const gesture = async (frames: { x: number; y: number; id?: number }[][]) => {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: frames[0] });
      for (const touches of frames.slice(1)) {
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touches });
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    let bounds = (await stage.boundingBox())!;
    const startScroll = await page.evaluate(() => scrollY);
    await gesture(Array.from({ length: 7 }, (_, step) => [{
      x: bounds.x + bounds.width * (0.8 - step * 0.1), y: bounds.y + bounds.height / 2,
    }]));
    await expect(gallery.locator('.gallery__counter')).toHaveText('02 / 06');
    await expect(gallery.getByRole('dialog')).not.toBeVisible();
    expect(Math.abs(await page.evaluate(() => scrollY) - startScroll)).toBeLessThan(2);

    const beforeScroll = await page.evaluate(() => scrollY);
    bounds = (await stage.boundingBox())!;
    await gesture(Array.from({ length: 7 }, (_, step) => [{
      x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height * 0.8 - step * 20,
    }]));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(beforeScroll + 50);
    await expect(gallery.locator('.gallery__counter')).toHaveText('02 / 06');

    await stage.scrollIntoViewIfNeeded();
    bounds = (await stage.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await gesture([30, 40, 50, 60, 70, 80].map(offset => [
      { x: x - offset, y, id: 1 }, { x: x + offset, y, id: 2 },
    ]));
    await expect.poll(() => page.evaluate(() => visualViewport!.scale)).toBeGreaterThan(1.1);
    await expect(gallery.locator('.gallery__counter')).toHaveText('02 / 06');
    await expect(gallery.getByRole('dialog')).not.toBeVisible();
    await client.detach();
  });

  test('larger text reflows and keeps the gallery description and Close control usable', async ({ page }) => {
    for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
      await page.setViewportSize(viewport);
      for (const path of paths) {
        await page.goto(path);
        await page.evaluate(async () => {
          document.documentElement.style.fontSize = '200%';
          await document.fonts.ready;
        });
        const clipped = await page.locator('nav a, main h1, main h2, main h3, main h4, main p, main li').evaluateAll(elements =>
          elements.filter(element => !element.classList.contains('visually-hidden') && element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 2)
            .map(element => element.textContent!.trim().slice(0, 80)));
        expect(clipped, `${path} at ${viewport.width}px with larger text`).toEqual([]);
      }
      const gallery = page.locator('image-scroller[aria-label="Zazzle web and editing tools"]');
      await gallery.getByRole('link', { name: /^Enlarge image 1:/ }).click();
      const dialog = gallery.getByRole('dialog');
      const caption = dialog.getByRole('region', { name: 'Image description' });
      expect(await caption.evaluate(element => element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight)))
        .toBeGreaterThanOrEqual(2);
      const close = dialog.getByRole('button', { name: 'Close enlarged view' });
      await expect(close).toBeInViewport();
      await close.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Previous image', exact: true })).toBeFocused();
      await expect(caption).toBeInViewport();
      const original = dialog.getByRole('link', { name: 'Open original image (opens in a new tab)' });
      await original.focus();
      await expect(original).toBeInViewport();
      await expect(close).toBeInViewport();
      await original.press('Tab');
      await expect(close).toBeFocused();
      await close.click();
      await expect(dialog).not.toBeVisible();
    }
  });

  test('the enlarged viewer uses landscape height and keeps controls reachable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('portfolio.html');
    const gallery = page.locator('image-scroller[aria-label="Zazzle web and editing tools"]');
    const stage = gallery.getByRole('link', { name: /^Enlarge image 1:/ });
    await stage.click();
    const dialog = gallery.getByRole('dialog');
    const close = dialog.getByRole('button', { name: 'Close enlarged view' });
    await expect(close).toBeFocused();

    for (const viewport of [{ width: 844, height: 390 }, { width: 667, height: 375 }, { width: 568, height: 282 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await expect(close).toBeInViewport();
      await expect(close).toBeFocused();
      const bounds = await dialog.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height);
      if (viewport.width > viewport.height) {
        expect(await dialog.locator('.viewer__image_wrap').evaluate(element => element.clientHeight))
          .toBeGreaterThan(viewport.height * 0.75);
        await expect(dialog.getByRole('button', { name: 'Previous image', exact: true })).toBeInViewport();
        await expect(dialog.getByRole('button', { name: 'Next image', exact: true })).toBeInViewport();
        const caption = dialog.getByRole('region', { name: 'Image description' });
        const captionScrolls = await caption.evaluate(element => element.scrollHeight > element.clientHeight);
        await close.press('Tab');
        if (captionScrolls) {
          await expect(caption).toBeFocused();
          await caption.press('PageDown');
          await expect.poll(() => caption.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
          const description = await caption.textContent();
          await caption.press('End');
          await expect(caption).toHaveText(description!);
        } else {
          await expect(dialog.getByRole('button', { name: 'Previous image', exact: true })).toBeFocused();
        }
      }
      await dialog.getByRole('button', { name: 'Next image', exact: true }).click();
      await expect(dialog.locator('.viewer__caption')).toContainText('Image');
      expect(await dialog.locator('.viewer__caption').evaluate(element => element.scrollTop)).toBe(0);
      await expect(dialog.getByRole('link', { name: 'Open original image (opens in a new tab)' })).toBeInViewport();
      await close.focus();
    }
    await close.click();
    await expect(dialog).not.toBeVisible();
    await expect(gallery.locator('.gallery__stage')).toBeFocused();
  });
});

test('primary navigation stays put across layouts and font availability', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 950 });
    const positions = async (path: string) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      return page.locator('.site-nav img, .site-nav nav a').evaluateAll(elements => elements.map(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x, y, width, height];
      }));
    };

    await page.route('**/*.woff2', route => route.abort());
    const first = await positions('./');
    await page.unroute('**/*.woff2');
    for (const path of ['projects.html', 'portfolio.html', 'profile.html', 'antistatic.html']) {
      expect(await positions(path), path).toEqual(first);
    }
  }
});

test('slow scripts do not push the catalogue or gallery content down the page', async ({ page }) => {
  for (const [path, selector] of [
    ['projects.html', '#releases, #antistatic, #end-of-blackjack'],
    ['antistatic.html', '.release-notes image-scroller, .page-actions'],
    ['end-of-blackjack.html', 'image-scroller, .project-notes'],
    ['vector-pose.html', 'image-scroller, .project-notes'],
  ]) {
    const gate = Promise.withResolvers<void>();
    await page.route('**/*.js', async route => {
      await gate.promise;
      await route.continue();
    });
    await page.goto(path, { waitUntil: 'commit' });
    const positions = () => page.locator(selector).evaluateAll(els => els.map(el => {
      const { y, height } = el.getBoundingClientRect();
      return [y, height];
    }));
    // The page can still report its old layout just after Playwright changes the size.
    const resize = async (width: number) => {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(width => innerWidth === width, width);
    };
    const dimensions = new Map<number, number[][]>();
    try {
      await page.locator('image-scroller:not(:defined)').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [390, 1280]) {
        await resize(width);
        const before = await positions();
        expect(before.length, path).toBeGreaterThan(1);
        dimensions.set(width, before);
      }
    } finally {
      gate.resolve();
    }
    await page.waitForLoadState();
    await page.locator('image-scroller:defined').first().waitFor();
    await page.unroute('**/*.js');
    for (const [width, before] of dimensions) {
      await resize(width);
      expect(await positions(), `${path} at ${width}px`).toEqual(before);
    }
  }
});
