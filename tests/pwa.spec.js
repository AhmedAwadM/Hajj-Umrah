// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('رفيق الحج والعمرة — PWA E2E Suite', () => {
  test('loads app shell with Arabic RTL, valid manifest, and zero runtime errors', async ({ page, request }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#tab-home')).toHaveClass(/active/);
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 11');
    await expect(page.locator('#homeDailyBadge')).toHaveText('0 / 5');

    // Verify manifest and its icons are served properly
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = await manifestRes.json();
    expect(manifest.dir).toBe('rtl');
    expect(manifest.lang).toBe('ar');
    for (const icon of manifest.icons) {
      const iconUrl = icon.src.replace(/^\.\//, '/');
      const iconRes = await request.get(iconUrl);
      expect(iconRes.ok(), `Icon should load: ${iconUrl}`).toBeTruthy();
    }

    // Check mobile layout has no horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(hasOverflow).toBeFalsy();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('navigates across all bottom tabs cleanly', async ({ page }) => {
    await page.goto('/');

    const tabs = ['rituals', 'schedule', 'counters', 'duas', 'home'];
    for (const tab of tabs) {
      await page.locator(`.nav-item[data-tab="${tab}"]`).click();
      await expect(page.locator(`#tab-${tab}`)).toHaveClass(/active/);
    }
  });

  test('tracks Umrah rituals, Tawaf & Sai counters, Muharramat modal, and persists state', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="rituals"]').click();

    // All 11 steps should exist
    await expect(page.locator('#tab-rituals article.ritual-card')).toHaveCount(11);
    await expect(page.locator('#overallProgressText')).toHaveText('0 / 11');

    // Open Muharramat modal
    await page.locator('#btnOpenMuharramat').click();
    await expect(page.locator('#muharramatModal')).toHaveClass(/open/);
    await page.locator('#muharramatModal .modal-close').click();
    await expect(page.locator('#muharramatModal')).not.toHaveClass(/open/);

    // Complete Step 1
    await page.locator('[data-complete-step="1"]').click();
    await expect(page.locator('#overallProgressText')).toHaveText('1 / 11');

    // Open Step 6 (Tawaf) via stepper and increment Tawaf 3 times
    await page.locator('#stepperStrip [data-step="6"], #stepperStrip button').nth(5).click();
    const tapTawaf = page.locator('#btnTapTawaf');
    await tapTawaf.click();
    await tapTawaf.click();
    await tapTawaf.click();

    // Open Step 9 (Sa'i) and increment twice
    await page.locator('#stepperStrip [data-step="9"], #stepperStrip button').nth(8).click();
    const tapSai = page.locator('#btnTapSai');
    await tapSai.click();
    await tapSai.click();

    // Reload and verify persistence via localStorage
    await page.reload();
    await expect(page.locator('#overallProgressText')).toHaveText('1 / 11');

    // Verify synced values on Home badges
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('#homeUmrahBadge')).toHaveText('1 / 11');
    await expect(page.locator('#homeCountersBadge')).toContainText('3/7');
    await expect(page.locator('#homeCountersBadge')).toContainText('2/7');
  });

  test('updates Tasbih counter in Counters hub and persists across reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="counters"]').click();

    const circle = page.locator('#tasbihCircleBtn');
    await circle.click();
    await circle.click();
    await circle.click();

    await expect(page.locator('#tasbihCountVal')).toHaveText('3');
    await expect(page.locator('#tasbihTotalVal')).toHaveText('3');

    await page.reload();
    await expect(page.locator('#tasbihCountVal')).toHaveText('3');
    await expect(page.locator('#tasbihTotalVal')).toHaveText('3');
  });

  test('adds personal dua recipients and wishes and persists them', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="duas"]').click();

    await page.locator('#inputPerson').fill('أمي وأبي');
    await page.locator('#btnAddPerson').click();
    await expect(page.locator('#tab-duas')).toContainText('أمي وأبي');

    await page.locator('#inputWish').fill('القبول والتوفيق والبركة');
    await page.locator('#btnAddWish').click();
    await expect(page.locator('#tab-duas')).toContainText('القبول والتوفيق والبركة');

    await page.reload();
    await expect(page.locator('#tab-duas')).toContainText('أمي وأبي');
    await expect(page.locator('#tab-duas')).toContainText('القبول والتوفيق والبركة');
  });

  test('tracks Quran quarters in Daily Schedule and persists across reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="schedule"]').click();

    const quranInc = page.locator('#btnQuranInc');
    await quranInc.click();
    await quranInc.click();

    await expect(page.locator('#quranTodayQuarters')).toHaveText('2');
    await expect(page.locator('#quranKhatmahText')).toContainText('2 / 240');

    await page.reload();
    await expect(page.locator('#quranTodayQuarters')).toHaveText('2');
    await expect(page.locator('#quranKhatmahText')).toContainText('2 / 240');
  });

  test('supports theme toggle, font scaling, and settings modal', async ({ page }) => {
    await page.goto('/');

    // Toggle theme
    const initialTheme = await page.locator('html').getAttribute('data-theme');
    await page.locator('#btnThemeToggle').click();
    const toggledTheme = await page.locator('html').getAttribute('data-theme');
    expect(toggledTheme).not.toBe(initialTheme);

    // Cycle font size
    await page.locator('#btnFontCycle').click();

    // Open and close Settings modal
    await page.locator('#btnSettings').click();
    await expect(page.locator('#settingsModal')).toHaveClass(/open/);
    await page.locator('#settingsModal .modal-close').click();
    await expect(page.locator('#settingsModal')).not.toHaveClass(/open/);
  });

  test('opens Virtues, Etiquette & Prohibitions (8 sections) with quick-jump pills and About Me Blog link', async ({ page }) => {
    await page.goto('/');

    // Navigate to Virtues, Etiquette & Prohibitions tab via home tile
    await page.locator('.home-tile[data-switch-tab="virtues"]').click();
    await expect(page.locator('#tab-virtues')).toHaveClass(/active/);

    // Verify all 8 sections and 8 quick-jump pills exist
    await expect(page.locator('#tab-virtues details.virtues-section-card')).toHaveCount(8);
    await expect(page.locator('#tab-virtues [data-virtue-target]')).toHaveCount(8);

    const targets = [
      'v-hajj',
      'v-umrah',
      'v-makkah',
      'v-madinah',
      'v-haram-etiquette',
      'v-nabawi-etiquette',
      'v-haramain-prohibitions',
      'v-ihram-prohibitions',
    ];

    for (const target of targets) {
      const pill = page.locator(`#tab-virtues [data-virtue-target="${target}"]`);
      await pill.click();
      await expect(pill).toHaveClass(/active/);
      await expect(page.locator(`#${target}`)).toHaveAttribute('open', '');
    }

    // Check no horizontal overflow on Virtues tab
    const hasVirtuesOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(hasVirtuesOverflow).toBeFalsy();

    // Return home and open About Me tab to verify Blog link
    await page.locator('.nav-item[data-tab="home"]').click();
    await page.locator('.home-tile[data-switch-tab="about"]').click();
    await expect(page.locator('#tab-about')).toHaveClass(/active/);

    const blogLink = page.locator('#tab-about a[href="https://ahmedawadm.github.io/Ahmed_Awad/"]');
    await expect(blogLink).toBeVisible();
    await expect(blogLink).toContainText('مدونتي الشخصية (Blog)');
    await expect(blogLink).toHaveAttribute('target', '_blank');
  });

  test('works 100% offline via Service Worker cache', async ({ page, context }) => {
    await page.goto('/');

    // Wait for Service Worker to register and become active
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg && reg.active);
    });
    expect(swReady).toBeTruthy();

    // Reload once so the active Service Worker controls the page
    await page.reload();
    const isControlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    expect(isControlled).toBeTruthy();

    // Go offline and reload
    await context.setOffline(true);
    await page.reload();

    await expect(page.locator('#tab-home')).toHaveClass(/active/);
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 11');

    // Restore online state
    await context.setOffline(false);
  });
});
