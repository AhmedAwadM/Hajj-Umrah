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

    await expect(page).toHaveTitle(/Hajj-Umrah_RafiQ/);
    await expect(page).toHaveTitle(/رفيق الحج والعمرة/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#tab-home')).toHaveClass(/active/);
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 12');
    await expect(page.locator('#homeDailyBadge')).toHaveText('0 / 5');

    // Verify manifest and its icons are served properly
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('Hajj-Umrah_RafiQ');
    expect(manifest.name).toContain('رفيق الحج والعمرة');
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

    const tabs = ['rituals', 'haramain', 'duas', 'schedule', 'counters', 'home'];
    for (const tab of tabs) {
      await page.locator(`.nav-item[data-tab="${tab}"]`).click();
      await expect(page.locator(`#tab-${tab}`)).toHaveClass(/active/);
    }
  });

  test('tracks Umrah rituals, Tawaf & Sai counters, Muharramat modal, and persists state', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="rituals"]').click();

    // All 12 steps should exist (starting with البداية: بسم الله)
    await expect(page.locator('#tab-rituals article.ritual-card')).toHaveCount(12);
    await expect(page.locator('#overallProgressText')).toHaveText('0 / 12');
    await expect(page.locator('#step-1')).toContainText('البداية: بسم الله');

    // Open Muharramat modal (verify title without التسعة and new items included)
    await page.locator('#btnOpenMuharramat').click();
    await expect(page.locator('#muharramatModal')).toHaveClass(/open/);
    await expect(page.locator('#muhTitle')).toHaveText('⚠️ محظورات الإحرام');
    await expect(page.locator('#muharramatModal')).toContainText('الفسوق والجدال');
    await page.locator('#muharramatModal .modal-close').click();
    await expect(page.locator('#muharramatModal')).not.toHaveClass(/open/);

    // Complete Step 1
    await page.locator('[data-complete-step="1"]').click();
    await expect(page.locator('#overallProgressText')).toHaveText('1 / 12');

    // Open Step 7 (Tawaf) via stepper and increment Tawaf 3 times
    await page.locator('#stepperStrip [data-pill-step="7"]').click();
    const tapTawaf = page.locator('#btnTapTawaf');
    await tapTawaf.click();
    await tapTawaf.click();
    await tapTawaf.click();

    // Open Step 10 (Sa'i), verify Safa/Marwa counter was removed, and increment twice
    await page.locator('#stepperStrip [data-pill-step="10"]').click();
    await expect(page.locator('#widget-safaMarwa')).toHaveCount(0);
    const tapSai = page.locator('#btnTapSai');
    await tapSai.click();
    await tapSai.click();

    // Reload and verify persistence via localStorage
    await page.reload();
    await expect(page.locator('#overallProgressText')).toHaveText('1 / 12');

    // Verify synced values on Home badges
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('#homeUmrahBadge')).toHaveText('1 / 12');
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

  test('opens Haramain (Makkah & Madinah) chooser hub, city sub-views, and About Me Blog link', async ({ page }) => {
    await page.goto('/');

    // Verify Home tiles order: Hajj -> Umrah -> Haramain -> Duas -> Schedule -> Counters -> About
    const tileTabs = await page.locator('.home-tiles-grid .home-tile').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-switch-tab'))
    );
    expect(tileTabs).toEqual(['hajj', 'rituals', 'haramain', 'duas', 'schedule', 'counters', 'about']);

    // Navigate to Haramain (Makkah & Madinah) via home tile
    await page.locator('.home-tile[data-switch-tab="haramain"]').click();
    await expect(page.locator('#tab-haramain')).toHaveClass(/active/);
    await expect(page.locator('#haramainChooser')).toHaveClass(/active/);
    await expect(page.locator('#haramainChooser .haramain-city-card')).toHaveCount(2);

    // Open Makkah sub-view and verify populated sections
    await page.locator('#haramainChooser [data-haramain-city="makkah"]').click();
    await expect(page.locator('#haramain-makkah')).toHaveClass(/active/);
    await expect(page.locator('#haramain-makkah details.virtues-section-card')).toHaveCount(4);
    await expect(page.locator('#makkah-deeds')).toContainText('طواف الوداع');
    await expect(page.locator('#makkah-etiquette')).toContainText('باب بني شيبة');

    // Switch to Madinah sub-view and verify populated sections
    await page.locator('#haramain-makkah [data-haramain-city="madinah"]').click();
    await expect(page.locator('#haramain-madinah')).toHaveClass(/active/);
    await expect(page.locator('#haramain-madinah details.virtues-section-card')).toHaveCount(4);
    await expect(page.locator('#madinah-etiquette')).toContainText('تحية المسجد');
    await expect(page.locator('#madinah-deeds')).toContainText('زيارة مسجد قباء');

    // Return to Haramain chooser
    await page.locator('#haramain-madinah [data-haramain-city="chooser"]').click();
    await expect(page.locator('#haramainChooser')).toHaveClass(/active/);

    // Check no horizontal overflow on Haramain tab
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(hasOverflow).toBeFalsy();

    // Return home and verify About Me bearded SVG icon and Blog link
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('.home-tile[data-switch-tab="about"] svg')).toBeVisible();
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
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 12');

    // Restore online state
    await context.setOffline(false);
  });
});
