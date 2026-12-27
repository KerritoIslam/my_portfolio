import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

async function gotoHome(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
}

async function scrollThroughPage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.72));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 55));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(350);
}

test.describe('portfolio', () => {
  test('loads cleanly without console errors, broken images or horizontal overflow', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);

    await expect(page.locator('h1')).toContainText('Amour');
    await expect(page).toHaveTitle(/Amour Mohamed Islam/);

    await scrollThroughPage(page);
    await page.waitForTimeout(600);

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);

    const brokenImages = await page.evaluate(() =>
      Array.from(document.images)
        .filter((image) => image.complete && image.naturalWidth === 0)
        .map((image) => image.src),
    );
    expect(brokenImages).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('navigation scrollspy and scroll progress follow the page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Desktop navigation is hidden on mobile');

    await gotoHome(page);
    const anyActiveAtTop = await page.locator('#nav-links a.is-active').count();
    expect(anyActiveAtTop).toBeLessThanOrEqual(1);

    await page.locator('#work').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await expect(page.locator('#nav-links a[href="#work"]')).toHaveClass(/is-active/);
    await expect(page.locator('#nav-links a[href="#work"]')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#site-header')).toHaveClass(/is-scrolled/);

    await page.evaluate(() => {
      const section = document.getElementById('ai');
      if (section) window.scrollTo(0, section.offsetTop + 120);
    });
    await page.waitForTimeout(500);
    await expect(page.locator('#nav-links a[href="#ai"]')).toHaveClass(/is-active/);

    const progress = await page.evaluate(() => {
      const el = document.getElementById('scroll-progress');
      if (!el) return 0;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return matrix.a;
    });
    expect(progress).toBeGreaterThan(0.2);
    expect(progress).toBeLessThanOrEqual(1);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    await expect(page.locator('#nav-links a[href="#contact"]')).toHaveClass(/is-active/);
  });

  test('mobile menu opens, traps focus, closes on Escape and navigates', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile navigation is only used on narrow screens');

    await gotoHome(page);
    const toggle = page.locator('#menu-toggle');
    const firstLink = page.locator('.nav-links a[href="#about"]');
    const lastLink = page.locator('.nav-links a[href="#contact"]');

    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.kunai')).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-label', 'Close navigation');
    await expect(page.locator('body')).toHaveClass(/nav-open/);

    const navBox = await page.locator('#primary-nav').boundingBox();
    expect(navBox).not.toBeNull();
    expect(navBox!.height).toBeGreaterThan(600);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('body')).not.toHaveClass(/nav-open/);
    await expect(toggle).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(firstLink).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(lastLink).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(firstLink).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.nav-links a[href="#work"]').click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('body')).not.toHaveClass(/nav-open/);

    await expect
      .poll(async () => page.evaluate(() => Math.round(document.getElementById('work')!.getBoundingClientRect().top)))
      .toBeLessThan(240);
    const workTop = await page.evaluate(() => Math.round(document.getElementById('work')!.getBoundingClientRect().top));
    expect(workTop).toBeGreaterThan(20);
  });

  test('capabilities tabs switch with click and keyboard', async ({ page }) => {
    await gotoHome(page);
    const archTab = page.locator('#cap-tab-architecture');

    await archTab.click();
    await expect(archTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cap-panel-architecture')).toBeVisible();
    await expect(page.locator('#cap-panel-mobile')).toBeHidden();
    await expect(page.locator('#cap-tab-mobile')).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#cap-tab-mobile')).toHaveAttribute('tabindex', '-1');

    await archTab.focus();
    await page.keyboard.press('ArrowDown');
    const dataTab = page.locator('#cap-tab-data');
    await expect(dataTab).toBeFocused();
    await expect(dataTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cap-panel-data')).toBeVisible();
    await expect(page.locator('#cap-panel-architecture')).toBeHidden();

    await page.keyboard.press('End');
    const deliveryTab = page.locator('#cap-tab-delivery');
    await expect(deliveryTab).toBeFocused();
    await expect(deliveryTab).toHaveAttribute('aria-selected', 'true');
    const deliveryPanel = page.locator('#cap-panel-delivery');
    await expect(deliveryPanel).toBeVisible();

    await deliveryTab.click();
    await expect(deliveryPanel).toBeVisible();
    await expect(deliveryPanel.locator('.btn[href="https://www.brainerx.com"]')).toBeVisible();
    await expect(deliveryPanel.locator('.course-card')).toHaveCount(6);
    await expect(deliveryPanel.locator('.course-card[href="https://github.com/KerritoIslam/Dart_Fundamentals"]')).toBeVisible();
    await expect(deliveryPanel.locator('a[href="https://github.com/KerritoIslam/flutter_static"]')).toBeVisible();
    await expect(deliveryPanel.locator('a[href="https://github.com/KerritoIslam/Flutter-Dynamic-UI"]')).toBeVisible();
    await deliveryPanel.locator('.course-grid').scrollIntoViewIfNeeded();
    await expect
      .poll(async () =>
        deliveryPanel
          .locator('.course-card img')
          .evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)),
      )
      .toBe(true);

    await page.keyboard.press('Home');
    await expect(page.locator('#cap-tab-mobile')).toBeFocused();
    await expect(page.locator('#cap-panel-mobile')).toBeVisible();
  });

  test('Walsey pipeline tabs support click and arrow keys', async ({ page }) => {
    await gotoHome(page);
    const parseTab = page.locator('#pipe-tab-parse');

    await parseTab.click();
    await expect(parseTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#pipe-panel-parse')).toBeVisible();
    await expect(page.locator('#pipe-panel-capture')).toBeHidden();

    await parseTab.focus();
    await page.keyboard.press('ArrowRight');
    const executeTab = page.locator('#pipe-tab-execute');
    await expect(executeTab).toBeFocused();
    await expect(executeTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#pipe-panel-execute')).toBeVisible();
    await expect(page.locator('#pipe-panel-parse')).toBeHidden();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#pipe-tab-capture')).toBeFocused();
    await expect(page.locator('#pipe-panel-capture')).toBeVisible();
  });

  test('project filters narrow the grid and reset cleanly', async ({ page }) => {
    await gotoHome(page);
    const cards = page.locator('.project-card:visible');

    await expect(cards).toHaveCount(9);

    const rndChip = page.locator('.filter-chip[data-filter="rnd"]');
    await rndChip.click();
    await expect(rndChip).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(2);
    await expect(page.locator('.project-card[data-project="walsey"]')).toBeVisible();
    await expect(page.locator('.project-card[data-project="apexrl"]')).toBeVisible();
    await expect(page.locator('.project-card[data-project="amerli"]')).toBeHidden();

    const publishedChip = page.locator('.filter-chip[data-filter="published"]');
    await publishedChip.click();
    await expect(cards).toHaveCount(1);
    await expect(page.locator('.project-card[data-project="amerli"]')).toBeVisible();
    await expect(rndChip).toHaveAttribute('aria-pressed', 'false');
    await expect(publishedChip).toHaveAttribute('aria-pressed', 'true');

    const allChip = page.locator('.filter-chip[data-filter="all"]');
    await allChip.click();
    await expect(cards).toHaveCount(9);
    await expect(allChip).toHaveAttribute('aria-pressed', 'true');
  });

  test('project dialog cycles, traps focus, closes with Escape and restores focus', async ({ page }) => {
    await gotoHome(page);
    const trigger = page.locator('.project-card[data-project="amerli"] .project-open');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();

    const dialog = page.locator('#project-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/is-dialog-open/);
    await expect(page.locator('#dialog-index')).toHaveText('01 / 09');
    await expect(page.locator('#dialog-title')).toHaveText('Amerli');
    await expect(page.locator('#dialog-close')).toBeFocused();

    const panel = await page.locator('.dialog-panel').boundingBox();
    const viewport = page.viewportSize();
    expect(panel).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(panel!.width).toBeLessThanOrEqual(viewport!.width);
    expect(panel!.height).toBeLessThanOrEqual(viewport!.height);

    await page.locator('#dialog-next').click();
    await expect(page.locator('#dialog-index')).toHaveText('02 / 09');
    await expect(page.locator('#dialog-title')).toHaveText('Walsey');
    await expect(page.locator('#dialog-content .dialog-note-box')).toContainText(
      /no LEDDMX frame has been transmitted to hardware/i,
    );

    await page.locator('#dialog-next').click();
    await expect(page.locator('#dialog-index')).toHaveText('03 / 09');
    await expect(page.locator('#dialog-title')).toHaveText('APEX RL');

    await page.locator('#dialog-prev').click();
    await page.locator('#dialog-prev').click();
    await expect(page.locator('#dialog-index')).toHaveText('01 / 09');
    await expect(page.locator('#dialog-title')).toHaveText('Amerli');

    for (let i = 0; i < 14; i += 1) {
      await page.keyboard.press('Tab');
      const focusInside = await page.evaluate(() => {
        const el = document.getElementById('project-dialog');
        return !!el && el.contains(document.activeElement);
      });
      expect(focusInside).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/is-dialog-open/);
    await expect(trigger).toBeFocused();
  });

  test('dialog backdrop closes the dialog', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Pointer backdrop click is covered on desktop');

    await gotoHome(page);
    const trigger = page.locator('.project-card[data-project="growpath"] .project-open');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await expect(page.locator('#project-dialog')).toBeVisible();
    await expect(page.locator('#dialog-title')).toHaveText('GrowPath');

    await page.mouse.click(6, 300);
    await expect(page.locator('#project-dialog')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('copy email confirms and writes the address to the clipboard', async ({ page, context }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Clipboard permissions are validated on desktop');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await gotoHome(page);
    const copyButton = page.locator('#copy-email');
    await copyButton.scrollIntoViewIfNeeded();
    await copyButton.click();

    await expect(page.locator('#copy-email .copy-label')).toHaveText('Copied to clipboard');
    await expect(copyButton).toHaveClass(/is-copied/);
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe('mi.amour@esi-sba.dz');
  });

  test('custom kunai cursor follows fine pointers', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Fine pointer cursor is desktop-only');

    await gotoHome(page);
    await expect(page.locator('.kunai')).toHaveCount(1);
    await expect(page.locator('#cursor-wind')).toHaveCount(1);
    await expect(page.locator('body')).toHaveClass(/has-custom-cursor/);

    await page.mouse.move(300, 260, { steps: 10 });
    await page.waitForTimeout(250);
    await expect
      .poll(async () => parseFloat(await page.locator('.kunai').evaluate((el) => getComputedStyle(el).opacity)))
      .toBeGreaterThan(0.5);

    await page.mouse.move(400, 300);
    await page.mouse.move(1000, 380, { steps: 6 });
    await page.waitForTimeout(40);
    const windPainted = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('#cursor-wind');
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return 0;
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let hits = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) hits += 1;
      }
      return hits;
    });
    expect(windPainted).toBeGreaterThan(0);

    await page.mouse.move(500, 380);
    await page.mouse.move(1000, 380, { steps: 12 });
    await page.waitForTimeout(120);
    const readKunaiAngle = () =>
      page.locator('.kunai').evaluate((el) => {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        return Math.atan2(matrix.b, matrix.a);
      });
    const movingAngle = await readKunaiAngle();
    await page.waitForTimeout(500);
    const restedAngle = await readKunaiAngle();
    expect(Math.abs(movingAngle)).toBeLessThan(0.45);
    expect(Math.abs(restedAngle - movingAngle)).toBeLessThan(0.2);
    expect(Math.abs(restedAngle)).toBeLessThan(0.45);

    const trigger = page.locator('.project-card[data-project="amerli"] .project-open');
    await trigger.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await trigger.click();
    const dialog = page.locator('#project-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.locator('#project-dialog > .kunai')).toHaveCount(1);
    await expect(page.locator('#project-dialog > #cursor-wind')).toHaveCount(1);

    await page.mouse.move(760, 420, { steps: 6 });
    await expect
      .poll(async () => parseFloat(await page.locator('.kunai').evaluate((el) => getComputedStyle(el).opacity)))
      .toBeGreaterThan(0.5);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('body > .kunai')).toHaveCount(1);
    await expect(page.locator('body > #cursor-wind')).toHaveCount(1);
  });

  test('APEX RL lab toggles telemetry, pauses, resumes and completes a lap', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Long-running animation is verified once on desktop');
    test.setTimeout(60_000);

    await gotoHome(page);
    await page.locator('.ai-panel--rl').scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);

    const play = page.locator('[data-rl-play]');
    const sensors = page.locator('[data-rl-sensors]');
    const racingLine = page.locator('[data-rl-racingline]');
    const checkpoints = page.locator('[data-rl-checkpoints]');

    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect(play).toContainText('Pause');

    await sensors.click();
    await expect(sensors).toHaveAttribute('aria-pressed', 'false');
    await racingLine.click();
    await expect(racingLine).toHaveAttribute('aria-pressed', 'true');
    await checkpoints.click();
    await expect(checkpoints).toHaveAttribute('aria-pressed', 'true');

    await expect(page.locator('#rl-obs-values')).toContainText(/s0/);
    await expect(page.locator('#rl-obs-values')).toContainText(/s6/);
    await expect(page.locator('#rl-obs-values')).toContainText(/v/);

    await expect
      .poll(async () => Number(await page.locator('#rl-speed').textContent()))
      .toBeGreaterThan(0);

    await play.click();
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    await expect(play).toContainText('Play');
    const frozenSpeed = await page.locator('#rl-speed').textContent();
    await expect(page.locator('#rl-lap')).toHaveText('01');
    await page.waitForTimeout(900);
    await expect(page.locator('#rl-speed')).toHaveText(frozenSpeed ?? '');

    await play.click();
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect(play).toContainText('Pause');

    await expect(page.locator('#rl-lap')).not.toHaveText('01', { timeout: 32_000 });
    await expect(page.locator('#rl-speed')).not.toHaveText(frozenSpeed ?? '', { timeout: 4_000 });
  });

  test('reduced motion shows static content and disables animation', async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Reduced-motion context is validated once on desktop');

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);

    await expect(page.locator('[data-reveal]:not(.is-visible)')).toHaveCount(0);
    await expect(page.locator('.kunai')).toHaveCount(0);
    await expect(page.locator('#cursor-wind')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/has-custom-cursor/);

    const tickerAnimation = await page.evaluate(
      () => getComputedStyle(document.querySelector('.ticker-track')!).animationName,
    );
    expect(tickerAnimation === 'none' || tickerAnimation === '').toBeTruthy();

    const hero = await page.evaluate(() => ({
      opacity: getComputedStyle(document.querySelector('.hero-title')!).opacity,
      transform: getComputedStyle(document.querySelector('.hero-title')!).transform,
    }));
    expect(hero.opacity).toBe('1');
    expect(hero.transform).toBe('none');

    await page.locator('.ai-panel--rl').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const play = page.locator('[data-rl-play]');
    await expect(play).toBeDisabled();
    await expect(play).toContainText('Play');
    await expect(page.locator('#rl-canvas')).toBeVisible();

    const speed = await page.locator('#rl-speed').textContent();
    const lap = await page.locator('#rl-lap').textContent();
    expect(Number(speed)).toBeGreaterThan(0);
    await page.waitForTimeout(2200);
    await expect(page.locator('#rl-speed')).toHaveText(speed ?? '');
    await expect(page.locator('#rl-lap')).toHaveText(lap ?? '');

    expect(errors).toEqual([]);
    await context.close();
  });

  test('axe scan reports no accessibility violations', async ({ page }) => {
    const errors = collectErrors(page);
    await gotoHome(page);
    await scrollThroughPage(page);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
  });
});
