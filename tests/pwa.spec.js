// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Hajj-Umrah_RafiQ v2.0.0 — Full Production QA Suite', () => {
  test('loads app shell with Haram Navy & Champagne theme, Arabic RTL, valid manifest, and zero overflow across viewports & font scales', async ({ page, request }) => {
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
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#132844');
    await expect(page.locator('#tab-home')).toHaveClass(/active/);
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 12');
    await expect(page.locator('#homeDailyBadge')).toHaveText('0 / 5');

    // Verify Haram Navy CSS token is applied in Light & Dark modes
    const lightPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--emerald').trim().toUpperCase()
    );
    expect(lightPrimary).toBe('#1E3A5F');

    await page.locator('#btnThemeToggle').click();
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#09111E');
    const darkBg = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase()
    );
    expect(darkBg).toBe('#0B111B');
    await page.locator('#btnThemeToggle').click();

    // Verify manifest and all icons load properly
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('Hajj-Umrah_RafiQ');
    expect(manifest.theme_color).toBe('#132844');
    expect(manifest.background_color).toBe('#F6F7F9');
    expect(manifest.dir).toBe('rtl');
    expect(manifest.lang).toBe('ar');
    for (const icon of manifest.icons) {
      const iconUrl = icon.src.replace(/^\.\//, '/');
      const iconRes = await request.get(iconUrl);
      expect(iconRes.ok(), `Icon should load: ${iconUrl}`).toBeTruthy();
    }

    // Verify zero horizontal overflow across small iPhone SE (320px/375px), Android (390px), and Desktop (1280px), even at font-xl!
    await page.locator('#btnSettings').click();
    await page.locator('[data-set-font="font-xl"]').click();
    await page.locator('#settingsModal .modal-close').click();

    for (const vp of [
      { width: 360, height: 740 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(hasOverflow, `No horizontal overflow at ${vp.width}x${vp.height} with font-xl`).toBeFalsy();
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('iOS Safari UX: shows iOS install guide, hides Android APK banner button, and enforces >=16px input font-size to prevent viewport auto-zoom', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto('/');

    await expect(page.locator('#installBanner')).toHaveClass(/visible/);
    await expect(page.locator('#btnIosGuide')).toBeVisible();
    await expect(page.locator('#btnApkDownload')).toBeHidden();

    // Open and close iOS Safari Install Guide modal
    await page.locator('#btnIosGuide').click();
    await expect(page.locator('#iosInstallModal')).toHaveClass(/open/);
    await page.locator('#iosInstallModal .modal-close').click();
    await expect(page.locator('#iosInstallModal')).not.toHaveClass(/open/);

    // Verify every text/url/number input has computed font-size >= 16px so iOS Safari never auto-zooms
    const inputSizes = await page.locator('input[type="text"], input[type="url"], input[type="number"]').evaluateAll((inputs) =>
      inputs.map((el) => ({ id: el.id, px: parseFloat(getComputedStyle(el).fontSize) }))
    );
    expect(inputSizes.length).toBeGreaterThan(0);
    for (const item of inputSizes) {
      expect(item.px, `Input #${item.id} must be >= 16px on iOS`).toBeGreaterThanOrEqual(16);
    }

    await context.close();
  });

  test('Android APK Native Bridge: syncs system bars, volume-key counter across steps, backup state, external links, and hierarchical back navigation', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();

    await page.addInitScript(() => {
      window.__bridgeCalls = {
        themes: [],
        keepScreen: [],
        volumeEnabled: [],
        vibrations: [],
        externalUrls: [],
        backups: [],
      };
      // @ts-ignore
      window.AndroidBridge = {
        isAndroidApp: () => true,
        setThemeColors: (isDark) => window.__bridgeCalls.themes.push(isDark),
        setKeepScreenOn: (en) => window.__bridgeCalls.keepScreen.push(en),
        setVolumeKeyCounterEnabled: (en) => window.__bridgeCalls.volumeEnabled.push(en),
        vibrate: (p) => window.__bridgeCalls.vibrations.push(p),
        openExternalUrl: (u) => window.__bridgeCalls.externalUrls.push(u),
        saveBackupState: (json) => window.__bridgeCalls.backups.push(json),
        loadBackupState: () => '',
      };
    });

    await page.goto('/');

    // Inside APK: install banner and settings install section are hidden, volume counter setting is shown
    await expect(page.locator('#installBanner')).not.toHaveClass(/visible/);
    await page.locator('#btnSettings').click();
    await expect(page.locator('#settingsInstallSection')).toBeHidden();
    await expect(page.locator('#rowVolumeCounter')).toBeVisible();
    await page.locator('#rowVolumeCounter .switch').click();

    // Hardware back #1 closes open settingsModal
    const back1 = await page.evaluate(() => window.UmrahApp.handleBackPress());
    expect(back1).toBe('handled');
    await expect(page.locator('#settingsModal')).not.toHaveClass(/open/);

    // Navigate to Haramain -> Makkah sub-view, verify hierarchical back press returns to Haramain chooser first, then Home, then 'exit'
    await page.locator('.nav-item[data-tab="haramain"]').click();
    await page.locator('#haramainChooser [data-haramain-city="makkah"]').click();
    await expect(page.locator('#haramain-makkah')).toHaveClass(/active/);

    const backToChooser = await page.evaluate(() => window.UmrahApp.handleBackPress());
    expect(backToChooser).toBe('handled');
    await expect(page.locator('#haramainChooser')).toHaveClass(/active/);
    await expect(page.locator('#tab-haramain')).toHaveClass(/active/);

    const backToHome = await page.evaluate(() => window.UmrahApp.handleBackPress());
    expect(backToHome).toBe('handled');
    await expect(page.locator('#tab-home')).toHaveClass(/active/);

    const backExit = await page.evaluate(() => window.UmrahApp.handleBackPress());
    expect(backExit).toBe('exit');

    // Volume-key counter mapping on Rituals Step 7 (Tawaf) & Step 4 (Talbiyah)
    await page.locator('.nav-item[data-tab="rituals"]').click();
    await page.locator('#stepperStrip [data-pill-step="4"]').click();
    await page.evaluate(() => window.UmrahApp.handleVolumeKey(1));
    await expect(page.locator('#widget-talbiyah [data-sync="talbiyah"]')).toHaveText('1');

    await page.locator('#stepperStrip [data-pill-step="7"]').click();
    await page.evaluate(() => window.UmrahApp.handleVolumeKey(1));
    await page.evaluate(() => window.UmrahApp.handleVolumeKey(1));
    await expect(page.locator('#widget-tawaf [data-sync="tawaf"]')).toHaveText('2');
    await page.evaluate(() => window.UmrahApp.handleVolumeKey(-1));
    await expect(page.locator('#widget-tawaf [data-sync="tawaf"]')).toHaveText('1');

    // External link click inside APK routes to AndroidBridge.openExternalUrl
    await page.locator('.nav-item[data-tab="home"]').click();
    await page.locator('.home-tile[data-switch-tab="about"]').click();
    await page.locator('#tab-about a[href="https://ahmedawadm.github.io/Ahmed_Awad/"]').click();

    // Theme & keep-screen-on sync with native bridge
    await page.locator('#btnThemeToggle').click();
    await page.locator('#btnKeepScreen').click();

    const calls = await page.evaluate(() => window.__bridgeCalls);
    expect(calls.themes).toContain(true);
    expect(calls.keepScreen).toContain(true);
    expect(calls.volumeEnabled).toContain(true);
    expect(calls.externalUrls).toContain('https://ahmedawadm.github.io/Ahmed_Awad/');
    expect(calls.backups.length).toBeGreaterThan(0);

    await context.close();
  });

  test('navigates across all 6 bottom tabs cleanly', async ({ page }) => {
    await page.goto('/');

    const tabs = ['rituals', 'haramain', 'duas', 'schedule', 'counters', 'home'];
    for (const tab of tabs) {
      await page.locator(`.nav-item[data-tab="${tab}"]`).click();
      await expect(page.locator(`#tab-${tab}`)).toHaveClass(/active/);
    }
  });

  test('Umrah 12-step journey: intention self/other, gender filter, Tawaf auto-complete & reset regression, two-rakah sync, diagram lightbox, celebration, and journey reset', async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept());

    await page.goto('/');
    await page.locator('.nav-item[data-tab="rituals"]').click();

    await expect(page.locator('#tab-rituals article.ritual-card')).toHaveCount(12);
    await expect(page.locator('#overallProgressText')).toHaveText('0 / 12');
    await expect(page.locator('#step-1')).toContainText('البداية: بسم الله');

    // Gender filter hides opposite-gender items cleanly
    await page.locator('.gender-btn[data-gender="female"]').click();
    await expect(page.locator('body')).toHaveClass(/mode-female/);
    await page.locator('.gender-btn[data-gender="male"]').click();
    await expect(page.locator('body')).toHaveClass(/mode-male/);
    await page.locator('.gender-btn[data-gender="all"]').click();

    // Muharramat modal
    await page.locator('#btnOpenMuharramat').click();
    await expect(page.locator('#muharramatModal')).toHaveClass(/open/);
    await expect(page.locator('#muhTitle')).toHaveText('⚠️ محظورات الإحرام');
    await expect(page.locator('#muharramatModal')).toContainText('الفسوق والجدال');
    await page.keyboard.press('Escape');
    await expect(page.locator('#muharramatModal')).not.toHaveClass(/open/);

    // Step 3: Intention Self vs Other + live Ihram badge
    await page.locator('#stepperStrip [data-pill-step="3"]').click();
    await page.locator('[data-intention="other"]').click();
    await page.locator('#behalfNameInput').fill('جدي رحمه الله');
    await expect(page.locator('#intentionDhikrText')).toContainText('جدي رحمه الله');
    await page.locator('[data-complete-step="3"]').click();
    await expect(page.locator('#ihramStatusBadge')).toHaveClass(/state-ihram/);

    // Step 7: Tawaf 7/7 auto-completes Step 7, and Reset (↺) un-completes Step 7!
    await page.locator('#stepperStrip [data-pill-step="7"]').click();
    for (let i = 0; i < 7; i++) {
      await page.locator('#btnTapTawaf').click();
    }
    await expect(page.locator('#step-7')).toHaveClass(/completed-ritual/);

    // Diagram Lightbox open, zoom, and close
    await page.locator('#openDiagramBtn').click();
    await expect(page.locator('#diagramModal')).toHaveClass(/open/);
    await page.locator('#btnZoomIn').click();
    await page.locator('#btnZoomReset').click();
    await page.locator('#diagramModal .modal-close').click();
    await expect(page.locator('#diagramModal')).not.toHaveClass(/open/);

    // Reset Tawaf counter -> must clear Step 7 completion
    await page.locator('#widget-tawaf [data-reset="tawaf"]').click();
    await expect(page.locator('#widget-tawaf [data-sync="tawaf"]')).toHaveText('0');
    await expect(page.locator('#step-7')).not.toHaveClass(/completed-ritual/);

    // Increment Tawaf 3 times & Sa'i twice for Home badge sync check
    await page.locator('#btnTapTawaf').click();
    await page.locator('#btnTapTawaf').click();
    await page.locator('#btnTapTawaf').click();

    // Step 8: Two-rakah checkbox syncs with step 8 completion
    await page.locator('#stepperStrip [data-pill-step="8"]').click();
    await page.locator('input[data-check="tawaf_two_rakahs"]').check();
    await expect(page.locator('#step-8')).toHaveClass(/completed-ritual/);

    // Step 10: Sa'i
    await page.locator('#stepperStrip [data-pill-step="10"]').click();
    await expect(page.locator('#widget-safaMarwa')).toHaveCount(0);
    await page.locator('#btnTapSai').click();
    await page.locator('#btnTapSai').click();

    // Step 11: Tahallul shows celebration & updates Ihram status to done
    await page.locator('#stepperStrip [data-pill-step="11"]').click();
    await page.locator('[data-complete-step="11"]').click();
    await expect(page.locator('#ihramStatusBadge')).toHaveClass(/state-done/);
    await expect(page.locator('#umrahCelebration')).toBeVisible();

    // Reload and verify persistence
    await page.reload();
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('#homeUmrahBadge')).toHaveText('3 / 12');
    await expect(page.locator('#homeCountersBadge')).toContainText('3/7');
    await expect(page.locator('#homeCountersBadge')).toContainText('2/7');

    // Add a personal dua, then reset Umrah journey -> dua must survive while Umrah resets to 0 / 12
    await page.locator('.nav-item[data-tab="duas"]').click();
    await page.locator('[data-quick-person="الوالدان"]').click();
    await page.locator('#btnSettings').click();
    await page.locator('#btnResetAllJourney').click();
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 12');
    await expect(page.locator('#homeDuasBadge')).toHaveText('دعواتي: 1');
  });

  test('Counters & Free Tasbih hub: presets, targets, keyboard access, decrement, reset, and persistence', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="counters"]').click();

    // Switch preset and target
    await page.locator('[data-preset-idx="1"]').click();
    await page.locator('[data-tasbih-target="100"]').click();
    await expect(page.locator('#tasbihTargetVal')).toHaveText('من 100');

    const circle = page.locator('#tasbihCircleBtn');
    await circle.click();
    await circle.click();
    await circle.focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('#tasbihCountVal')).toHaveText('3');
    await expect(page.locator('#tasbihTotalVal')).toHaveText('3');

    await page.locator('#tasbihDecBtn').click();
    await expect(page.locator('#tasbihCountVal')).toHaveText('2');

    await page.reload();
    await page.locator('.nav-item[data-tab="counters"]').click();
    await expect(page.locator('#tasbihCountVal')).toHaveText('2');
    await expect(page.locator('#tasbihTotalVal')).toHaveText('2');

    await page.locator('#tasbihResetBtn').click();
    await expect(page.locator('#tasbihCountVal')).toHaveText('0');
  });

  test('Duas & Library: personal lists, check/delete, curated duas counter, and custom resources with XSS guard', async ({ page }) => {
    await page.goto('/');
    await page.locator('.nav-item[data-tab="duas"]').click();

    // Personal recipient & wish + prayed checkbox + delete
    await page.locator('#inputPerson').fill('أمي وأبي');
    await page.locator('#btnAddPerson').click();
    await expect(page.locator('#peopleStats')).toHaveText('دُعي لـ 0 / 1');
    await page.locator('#peopleList input[type="checkbox"]').check();
    await expect(page.locator('#peopleStats')).toHaveText('دُعي لـ 1 / 1');

    await page.locator('#inputWish').fill('القبول والتوفيق والبركة');
    await page.locator('#btnAddWish').click();
    await expect(page.locator('#tab-duas')).toContainText('القبول والتوفيق والبركة');

    // Curated Duas: increment counter & "+ لقائمتي"
    await page.locator('[data-curated-inc="d1"]').click();
    await expect(page.locator('[data-curated-inc="d1"]')).toContainText('(1)');
    await page.locator('[data-add-dua-wish="d1"]').click();
    await expect(page.locator('#wishesStats')).toHaveText('دُعي لـ 0 / 2');

    // Custom resource: blocks javascript: URLs and accepts valid https URLs
    await page.locator('#tab-duas details.sub-accordion summary').click();
    await page.locator('#resTitleInput').fill('رابط ضار');
    await page.locator('#resUrlInput').fill('javascript:alert(1)');
    await page.locator('#btnAddResource').click();
    await expect(page.locator('#customResourcesList a')).toHaveCount(0);

    await page.locator('#resTitleInput').fill('موقع الحرمين');
    await page.locator('#resUrlInput').fill('alharamain.gov.sa');
    await page.locator('#btnAddResource').click();
    await expect(page.locator('#customResourcesList a')).toHaveCount(1);
    await expect(page.locator('#customResourcesList a')).toHaveAttribute('href', 'https://alharamain.gov.sa/');

    // Delete custom resource
    await page.locator('#customResourcesList .del-btn').click();
    await expect(page.locator('#customResourcesList a')).toHaveCount(0);
  });

  test('Daily Schedule: 5 Jamaah prayers, Salawat, Quran quarters & Khatmah, Sadaqah, 12 Rawatib sync, custom deeds, and daily reset', async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept());

    await page.goto('/');
    await page.locator('.nav-item[data-tab="schedule"]').click();

    // 1. All 5 Jamaah prayers -> 5 / 5
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      await page.locator(`[data-jamaah="${p}"]`).click();
    }
    await expect(page.locator('#jamaahCountBadge')).toHaveText('5 / 5');

    // 2. Salawat +10 -> auto-checks core_salawat
    await page.locator('[data-salawat-add="10"]').click();
    await expect(page.locator('[data-sync="dailySalawat"]')).toHaveText('10');

    // 3. Quran quarters (+1, +4) -> auto-checks core_quran_page -> Essentials becomes 3 / 3!
    await page.locator('#btnQuranInc').click();
    await page.locator('[data-quran-add="4"]').click();
    await expect(page.locator('#quranTodayQuarters')).toHaveText('5');
    await expect(page.locator('#quranKhatmahText')).toContainText('5 / 240');
    await expect(page.locator('#essentialsProgressBadge')).toHaveText('3 / 3');

    // 4. Sadaqah 2 / 2
    await page.locator('input[data-daily-check="sadaqah_makkah"]').check();
    await page.locator('input[data-daily-check="sadaqah_madinah"]').check();
    await expect(page.locator('#sadaqahBadge')).toHaveText('2 / 2');

    // 5. 12 Rawatib -> checking maghrib_after syncs with Period 5 maghrib_after_sunnah
    for (const r of ['fajr_before', 'dhuhr_before', 'dhuhr_after', 'maghrib_after', 'isha_after']) {
      await page.locator(`input[data-rawatib="${r}"]`).check();
    }
    await expect(page.locator('#rawatibCountBadge')).toHaveText('12 / 12');
    await expect(page.locator('input[data-daily-check="maghrib_after_sunnah"]')).toBeChecked();

    // 6. Custom deed with counter & target=2 -> reaching 2 auto-completes it
    await page.locator('[data-deed-type="counter"]').click();
    await page.locator('#inputDeedName').fill('تسبيح خاص');
    await page.locator('#inputDeedTarget').fill('2');
    await page.locator('#btnAddCustomDeed').click();
    await page.locator('#customDeedsList .btn-primary').click();
    await page.locator('#customDeedsList .btn-primary').click();
    await expect(page.locator('#customDeedsStats')).toHaveText('1 / 1');

    // 7. Reset daily schedule -> resets today's counters & blocks, preserves Khatmah (5 / 240) and custom deed template!
    await page.locator('#btnResetDailySchedule').click();
    await expect(page.locator('#quranTodayQuarters')).toHaveText('0');
    await expect(page.locator('#quranKhatmahText')).toContainText('5 / 240');
    await expect(page.locator('#customDeedsStats')).toHaveText('0 / 1');
  });

  test('Hajj page, Haramain (Makkah & Madinah) hub with repeating Umrah & Wadaa, and About Me social links', async ({ page }) => {
    await page.goto('/');

    // Verify Home tiles order: Hajj -> Umrah -> Haramain -> Duas -> Schedule -> Counters -> About
    const tileTabs = await page.locator('.home-tiles-grid .home-tile').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-switch-tab'))
    );
    expect(tileTabs).toEqual(['hajj', 'rituals', 'haramain', 'duas', 'schedule', 'counters', 'about']);

    // Open Hajj page
    await page.locator('.home-tile[data-switch-tab="hajj"]').click();
    await expect(page.locator('#tab-hajj')).toHaveClass(/active/);
    await expect(page.locator('#tab-hajj')).toContainText('قريباً بإذن الله');
    await page.locator('#tab-hajj .back-home-btn').click();

    // Navigate to Haramain -> Makkah & Madinah
    await page.locator('.home-tile[data-switch-tab="haramain"]').click();
    await expect(page.locator('#tab-haramain')).toHaveClass(/active/);
    await expect(page.locator('#haramainChooser')).toHaveClass(/active/);

    await page.locator('#haramainChooser [data-haramain-city="makkah"]').click();
    await expect(page.locator('#haramain-makkah')).toHaveClass(/active/);
    await expect(page.locator('#haramain-makkah details.virtues-section-card')).toHaveCount(4);
    await expect(page.locator('#makkah-deeds')).toContainText('إن أراد تكرار العمرة');
    await expect(page.locator('#makkah-deeds')).toContainText('طواف الوداع');
    await expect(page.locator('#makkah-etiquette')).toContainText('باب بني شيبة');

    await page.locator('#haramain-makkah [data-haramain-city="madinah"]').click();
    await expect(page.locator('#haramain-madinah')).toHaveClass(/active/);
    await expect(page.locator('#haramain-madinah details.virtues-section-card')).toHaveCount(4);
    await expect(page.locator('#madinah-etiquette')).toContainText('تحية المسجد');
    await expect(page.locator('#madinah-deeds')).toContainText('زيارة مسجد قباء');

    await page.locator('#haramain-madinah [data-haramain-city="chooser"]').click();
    await expect(page.locator('#haramainChooser')).toHaveClass(/active/);

    // About Me page & Blog link
    await page.locator('.nav-item[data-tab="home"]').click();
    await expect(page.locator('.home-tile[data-switch-tab="about"] svg')).toBeVisible();
    await page.locator('.home-tile[data-switch-tab="about"]').click();
    await expect(page.locator('#tab-about')).toHaveClass(/active/);
    await expect(page.locator('#tab-about a.social-card')).toHaveCount(4);

    const blogLink = page.locator('#tab-about a[href="https://ahmedawadm.github.io/Ahmed_Awad/"]');
    await expect(blogLink).toBeVisible();
    await expect(blogLink).toContainText('مدونتي الشخصية (Blog)');
  });

  test('works 100% offline via Service Worker cache', async ({ page, context }) => {
    await page.goto('/');

    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg && reg.active);
    });
    expect(swReady).toBeTruthy();

    await page.reload();
    const isControlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    expect(isControlled).toBeTruthy();

    await context.setOffline(true);
    await page.reload();

    await expect(page.locator('#tab-home')).toHaveClass(/active/);
    await expect(page.locator('#homeUmrahBadge')).toHaveText('0 / 12');

    await context.setOffline(false);
  });
});
