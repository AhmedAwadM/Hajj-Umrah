/* ============================================================
   رفيق الحج والعمرة — Interactive Logic, Smart Counters & Bridge
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'umrah_guide_state_v1';

  const STEP_META = [
    { id: 1, short: 'البداية', title: '1. البداية: بسم الله' },
    { id: 2, short: 'الاستعداد', title: '2. الاستعداد قبل الإحرام' },
    { id: 3, short: 'الإحرام', title: '3. الإحرام والنية من الميقات' },
    { id: 4, short: 'التلبية', title: '4. التلبية' },
    { id: 5, short: 'دخول مكة', title: '5. دخول مكة والاغتسال' },
    { id: 6, short: 'المسجد الحرام', title: '6. دخول المسجد الحرام ورؤية الكعبة' },
    { id: 7, short: 'الطواف 7', title: '7. الطواف بالبيت العتيق (7 أشواط)' },
    { id: 8, short: 'الركعتان', title: '8. صلاة ركعتي الطواف' },
    { id: 9, short: 'زمزم', title: '9. الشرب من ماء زمزم' },
    { id: 10, short: 'السعي 7', title: '10. السعي بين الصفا والمروة (7 أشواط)' },
    { id: 11, short: 'التحلل', title: '11. التحلل (الحلق أو التقصير)' },
    { id: 12, short: 'صفحة جديدة', title: '12. بداية صفحة جديدة مع الله' }
  ];

  const COUNTER_CONFIG = {
    talbiyah: { max: 0, step: 1, label: 'التلبية' },
    tawaf: { max: 7, step: 1, label: 'أشواط الطواف' },
    tawafDhikr: { max: 0, step: 1, label: 'الذكر في الطواف' },
    zamzam: { max: 3, step: 1, label: 'شرب ماء زمزم' },
    sai: { max: 7, step: 1, label: 'أشواط السعي' },
    dailyDhikr: { max: 0, step: 1, label: 'الذكر اليومي' },
    dailySalawat: { max: 0, step: 1, label: 'الصلاة على النبي ﷺ' },
    duhaPrayer: { max: 8, step: 2, label: 'صلاة الضحى' },
    qiyamPrayer: { max: 0, step: 2, label: 'ركعات القيام' }
  };

  const TASBIH_PRESETS = [
    { name: 'الباقيات الصالحات', text: 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر، ولا حول ولا قوة إلا بالله' },
    { name: 'الاستغفار', text: 'أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه' },
    { name: 'الصلاة على النبي ﷺ', text: 'اللهم صلِّ وسلم وبارك على نبينا محمد وعلى آله وصحبه أجمعين' },
    { name: 'دعوة ذي النون', text: 'لا إله إلا أنت سبحانك إني كنت من الظالمين' },
    { name: 'التهليل', text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير' },
    { name: 'سبحان الله وبحمده', text: 'سبحان الله وبحمده، سبحان الله العظيم' }
  ];

  const CURATED_DUAS = [
    {
      id: 'd1',
      category: 'من القرآن الكريم',
      text: '﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾'
    },
    {
      id: 'd2',
      category: 'من القرآن الكريم',
      text: '﴿رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ﴾'
    },
    {
      id: 'd3',
      category: 'من القرآن الكريم',
      text: '﴿رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا﴾'
    },
    {
      id: 'd4',
      category: 'من القرآن الكريم',
      text: '﴿رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ ۝ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ﴾'
    },
    {
      id: 'd5',
      category: 'من القرآن الكريم',
      text: '﴿لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ﴾'
    },
    {
      id: 'd6',
      category: 'من السنة النبوية الصحيحة',
      text: '«يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين»'
    },
    {
      id: 'd7',
      category: 'من السنة النبوية الصحيحة',
      text: '«اللهم إني أسألك من الخير كله عاجله وآجله ما علمت منه وما لم أعلم، وأعوذ بك من الشر كله عاجله وآجله ما علمت منه وما لم أعلم»'
    },
    {
      id: 'd8',
      category: 'من السنة النبوية الصحيحة',
      text: '«اللهم أصلح لي ديني الذي هو عصمة أمري، وأصلح لي دنياي التي فيها معاشي، وأصلح لي آخرتي التي فيها معادي، واجعل الحياة زيادة لي في كل خير، واجعل الموت راحة لي من كل شر»'
    },
    {
      id: 'd9',
      category: 'من السنة النبوية الصحيحة',
      text: '«اللهم إنك عفو تحب العفو فاعف عني»'
    },
    {
      id: 'd10',
      category: 'من السنة النبوية الصحيحة',
      text: '«يا مقلب القلوب ثبت قلبي على دينك، اللهم مصرف القلوب صرف قلوبنا على طاعتك»'
    },
    {
      id: 'd11',
      category: 'من السنة النبوية الصحيحة',
      text: '«اللهم إني أسألك الهدى والتقى والعفاف والغنى»'
    },
    {
      id: 'd12',
      category: 'من السنة النبوية الصحيحة',
      text: '«اللهم اغفر لي ذنبي كله دقه وجله، وأوله وآخره، وعلانيته وسره»'
    }
  ];

  const DEFAULT_STATE = {
    activeTab: 'home',
    activeStep: 1,
    completedSteps: {},
    checks: {},
    counters: {
      talbiyah: 0,
      tawaf: 0,
      tawafDhikr: 0,
      zamzam: 0,
      sai: 0,
      dailyDhikr: 0,
      dailySalawat: 0,
      duhaPrayer: 0,
      qiyamPrayer: 0
    },
    dailyBlocksDone: {},
    dailyChecks: {},
    jamaahPrayers: {
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false
    },
    rawatib: {
      fajr_before: false,
      dhuhr_before: false,
      dhuhr_after: false,
      maghrib_after: false,
      isha_after: false
    },
    customDeeds: [],
    quran: {
      todayQuarters: 0,
      khatmahQuarters: 0,
      dailyGoal: 8
    },
    lastActiveCounter: 'tawaf',
    tasbih: {
      presetIndex: 0,
      count: 0,
      target: 33,
      total: 0
    },
    intention: {
      mode: 'self',
      behalfName: ''
    },
    gender: 'all',
    theme: 'light',
    fontSize: 'font-md',
    vibrate: true,
    soundClick: false,
    keepScreenOn: false,
    volumeKeyCounter: false,
    installBannerDismissed: false,
    people: [],
    wishes: [],
    customResources: [],
    curatedCounts: {}
  };

  let state = loadState();
  let wakeLockSentinel = null;
  let toastTimer = null;
  let diagramScale = 1;
  let deferredInstallPrompt = null;
  let audioCtx = null;

  // ---------------- Bridge & Persistence ----------------
  function hasAndroidBridge() {
    return typeof window.AndroidBridge !== 'undefined' && window.AndroidBridge !== null;
  }

  function loadState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}

    if (!raw && hasAndroidBridge() && typeof window.AndroidBridge.loadBackupState === 'function') {
      try {
        const backup = window.AndroidBridge.loadBackupState();
        if (backup && backup.length > 2) raw = backup;
      } catch (e) {}
    }

    if (!raw) return structuredCloneFallback(DEFAULT_STATE);

    try {
      const parsed = JSON.parse(raw);
      return deepMerge(structuredCloneFallback(DEFAULT_STATE), parsed);
    } catch (e) {
      return structuredCloneFallback(DEFAULT_STATE);
    }
  }

  function saveState() {
    const json = JSON.stringify(state);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (e) {}
    if (hasAndroidBridge() && typeof window.AndroidBridge.saveBackupState === 'function') {
      try {
        window.AndroidBridge.saveBackupState(json);
      } catch (e) {}
    }
  }

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function deepMerge(target, source) {
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        if (
          source[key] &&
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          target[key] &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key])
        ) {
          deepMerge(target[key], source[key]);
        } else {
          target[key] = source[key];
        }
      }
    }
    return target;
  }

  // ---------------- Feedback: Haptics, Soft Sound & Toast ----------------
  function playSoftClick(type) {
    if (!state.soundClick) return;
    try {
      const AudioContextCls = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCls) return;
      if (!audioCtx) audioCtx = new AudioContextCls();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const playTone = (freq, startOffset, dur, gainPeak) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.01);
      };

      if (type === 'complete') {
        playTone(587.33, 0, 0.14, 0.08);
        playTone(880.0, 0.11, 0.22, 0.09);
      } else if (type === 'step') {
        playTone(660, 0, 0.08, 0.06);
      } else {
        playTone(520, 0, 0.045, 0.05);
      }
    } catch (e) {}
  }

  function triggerVibrate(type) {
    playSoftClick(type);
    if (!state.vibrate) return;
    if (hasAndroidBridge() && typeof window.AndroidBridge.vibrate === 'function') {
      try {
        window.AndroidBridge.vibrate(type || 'tap');
        return;
      } catch (e) {}
    }
    if (navigator.vibrate) {
      if (type === 'complete') navigator.vibrate([50, 70, 110]);
      else if (type === 'step') navigator.vibrate(40);
      else navigator.vibrate(20);
    }
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  // ---------------- Keep Screen On ----------------
  async function applyKeepScreenOn(enabled, announce) {
    state.keepScreenOn = !!enabled;
    const btn = document.getElementById('btnKeepScreen');
    const opt = document.getElementById('optKeepScreen');
    if (btn) btn.classList.toggle('active', state.keepScreenOn);
    if (opt) opt.checked = state.keepScreenOn;

    if (hasAndroidBridge() && typeof window.AndroidBridge.setKeepScreenOn === 'function') {
      try {
        window.AndroidBridge.setKeepScreenOn(state.keepScreenOn);
      } catch (e) {}
    } else if ('wakeLock' in navigator) {
      try {
        if (state.keepScreenOn) {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
        } else if (wakeLockSentinel) {
          await wakeLockSentinel.release();
          wakeLockSentinel = null;
        }
      } catch (e) {}
    }

    if (announce) {
      showToast(state.keepScreenOn ? '☀️ تم تفعيل إبقاء الشاشة مضاءة' : 'تم إيقاف إبقاء الشاشة مضاءة');
    }
    saveState();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.keepScreenOn && !hasAndroidBridge()) {
      applyKeepScreenOn(true, false);
    }
  });

  // ---------------- Theme, Font & Gender ----------------
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    const isDark = state.theme === 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#09111E' : '#132844');

    const opt = document.getElementById('optDarkMode');
    if (opt) opt.checked = isDark;

    if (hasAndroidBridge() && typeof window.AndroidBridge.setThemeColors === 'function') {
      try {
        window.AndroidBridge.setThemeColors(isDark);
      } catch (e) {}
    }
    saveState();
  }

  function applyFontSize(fs) {
    const valid = ['font-sm', 'font-md', 'font-lg', 'font-xl'];
    state.fontSize = valid.includes(fs) ? fs : 'font-md';
    document.body.classList.remove(...valid);
    document.body.classList.add(state.fontSize);

    document.querySelectorAll('[data-set-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setFont === state.fontSize);
    });
    saveState();
  }

  function applyGender(g) {
    const valid = ['all', 'male', 'female'];
    state.gender = valid.includes(g) ? g : 'all';
    document.body.classList.remove('mode-male', 'mode-female');
    if (state.gender === 'male') document.body.classList.add('mode-male');
    if (state.gender === 'female') document.body.classList.add('mode-female');

    document.querySelectorAll('.gender-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gender === state.gender);
    });
    renderTawafContext();
    renderSaiContext();
    saveState();
  }

  // ---------------- Tabs & Navigation ----------------
  function showHaramainCity(city) {
    const target = city === 'makkah' ? 'haramain-makkah' : city === 'madinah' ? 'haramain-madinah' : 'haramainChooser';
    document.querySelectorAll('.haramain-city-view').forEach((view) => {
      view.classList.toggle('active', view.id === target);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchTab(tabName) {
    const normalized = tabName === 'virtues' ? 'haramain' : tabName;
    const validTabs = ['home', 'hajj', 'rituals', 'haramain', 'duas', 'schedule', 'counters', 'about'];
    const targetTab = validTabs.includes(normalized) ? normalized : 'home';
    state.activeTab = targetTab;
    if (targetTab === 'haramain') {
      showHaramainCity('chooser');
    }
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === 'tab-' + targetTab);
    });
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === targetTab);
    });
    renderHomeBadges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    saveState();
  }

  function renderHomeBadges() {
    let umrahDone = 0;
    STEP_META.forEach((s) => {
      if (state.completedSteps[s.id]) umrahDone++;
    });
    let dailyDone = 0;
    for (let i = 1; i <= 5; i++) {
      if (state.dailyBlocksDone[i]) dailyDone++;
    }
    const totalDuas = (state.people ? state.people.length : 0) + (state.wishes ? state.wishes.length : 0);
    const tawaf = state.counters.tawaf || 0;
    const sai = state.counters.sai || 0;

    const uEl = document.getElementById('homeUmrahBadge');
    const dEl = document.getElementById('homeDailyBadge');
    const cEl = document.getElementById('homeCountersBadge');
    const duaEl = document.getElementById('homeDuasBadge');

    if (uEl) uEl.textContent = `${umrahDone} / ${STEP_META.length}`;
    if (dEl) dEl.textContent = `${dailyDone} / 5`;
    if (cEl) cEl.textContent = `${tawaf}/7 • ${sai}/7`;
    if (duaEl) duaEl.textContent = `دعواتي: ${totalDuas}`;
  }

  // ---------------- Stepper & Ritual Cards ----------------
  function buildStepperStrip() {
    const strip = document.getElementById('stepperStrip');
    if (!strip) return;
    strip.innerHTML = '';
    STEP_META.forEach((step) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'step-pill';
      btn.dataset.pillStep = String(step.id);
      btn.innerHTML = `<span class="step-pill-num">${toArabicDigits(step.id)}</span><span>${step.short}</span>`;
      btn.addEventListener('click', () => jumpToStep(step.id));
      strip.appendChild(btn);
    });
  }

  function expandStep(stepId, shouldScroll) {
    state.activeStep = stepId;
    document.querySelectorAll('.ritual-card').forEach((card) => {
      const id = Number(card.dataset.step);
      const isActive = id === stepId;
      card.classList.toggle('expanded', isActive);
      card.classList.toggle('active-ritual', isActive);
    });

    // Update smart active counter based on step
    const stepToCounter = { 4: 'talbiyah', 7: 'tawaf', 9: 'zamzam', 10: 'sai' };
    if (stepToCounter[stepId]) {
      state.lastActiveCounter = stepToCounter[stepId];
    }

    renderStepStates();
    saveState();

    if (shouldScroll) {
      const target = document.getElementById('step-' + stepId);
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
      const activePill = document.querySelector(`.step-pill[data-pill-step="${stepId}"]`);
      if (activePill) {
        activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }

  function jumpToStep(stepId) {
    state.activeStep = stepId;
    if (state.activeTab !== 'rituals') {
      switchTab('rituals');
      setTimeout(() => expandStep(stepId, true), 30);
    } else {
      expandStep(stepId, true);
    }
  }

  function toggleCompleteStep(stepId, forceValue) {
    const nextVal = typeof forceValue === 'boolean' ? forceValue : !state.completedSteps[stepId];
    state.completedSteps[stepId] = nextVal;
    triggerVibrate(nextVal ? 'step' : 'tap');

    // Keep Step 8 two-rakah checkbox in sync with step completion button
    if (stepId === 8) {
      state.checks.tawaf_two_rakahs = nextVal;
      const cb = document.querySelector('input[data-check="tawaf_two_rakahs"]');
      if (cb) {
        cb.checked = nextVal;
        const item = cb.closest('.check-item');
        if (item) item.classList.toggle('checked', nextVal);
      }
    }

    if (nextVal && stepId === 3) {
      showToast('تم تفعيل حالة الإحرام — انتبه لمحظورات الإحرام');
    } else if (nextVal && stepId === 8) {
      showToast('🕌 تقبّل الله ركعتي الطواف!');
    } else if (nextVal && stepId === 11) {
      triggerVibrate('complete');
      showToast('🕋 تقبّل الله عمرتك وغفر ذنبك — انتقل الآن لبداية صفحة جديدة!');
    } else if (nextVal && stepId === 12) {
      triggerVibrate('complete');
      showToast('✨ تقبّل الله عمرتك وبارك لك في صفحتك الجديدة مع الله!');
    }

    renderStepStates();
    saveState();
  }

  function renderStepStates() {
    let doneCount = 0;
    STEP_META.forEach((step) => {
      const isDone = !!state.completedSteps[step.id];
      if (isDone) doneCount++;

      const card = document.getElementById('step-' + step.id);
      if (card) {
        card.classList.toggle('completed-ritual', isDone);
        const numEl = card.querySelector('.ritual-num');
        if (numEl) numEl.textContent = isDone ? '✓' : toArabicDigits(step.id);

        const doneBtn = card.querySelector(`[data-complete-step="${step.id}"]`);
        if (doneBtn) {
          doneBtn.classList.toggle('btn-done', isDone || step.id === 12);
          doneBtn.classList.toggle('btn-outline', !isDone && step.id !== 12);
        }
      }

      const pill = document.querySelector(`.step-pill[data-pill-step="${step.id}"]`);
      if (pill) {
        pill.classList.toggle('done', isDone);
        pill.classList.toggle('active', state.activeStep === step.id);
        const pNum = pill.querySelector('.step-pill-num');
        if (pNum) pNum.textContent = isDone ? '✓' : toArabicDigits(step.id);
      }
    });

    // Overall Progress Bar
    const totalSteps = STEP_META.length;
    const progressText = document.getElementById('overallProgressText');
    const progressBar = document.getElementById('overallProgressBar');
    const stageTitle = document.getElementById('currentStageTitle');
    if (progressText) progressText.textContent = `${toArabicDigits(doneCount)} / ${totalSteps}`;
    if (progressBar) progressBar.style.width = `${(doneCount / totalSteps) * 100}%`;

    const activeMeta = STEP_META.find((s) => s.id === state.activeStep) || STEP_META[0];
    if (stageTitle) {
      stageTitle.textContent = doneCount === totalSteps ? 'أتممت مناسك العمرة وبداية الصفحة الجديدة بحمد الله ✨' : activeMeta.title;
    }

    // Live Ihram Status Badge
    const badge = document.getElementById('ihramStatusBadge');
    const badgeText = document.getElementById('ihramStatusText');
    if (badge && badgeText) {
      badge.classList.remove('state-ihram', 'state-done');
      if (state.completedSteps[11]) {
        badge.classList.add('state-done');
        badgeText.textContent = 'أتممت العمرة وتحلّلت بحمد الله ✨';
      } else if (state.completedSteps[3] || state.counters.talbiyah > 0 || state.counters.tawaf > 0 || state.counters.sai > 0) {
        badge.classList.add('state-ihram');
        badgeText.textContent = 'محرم الآن — اضغط لمراجعة محظورات الإحرام';
      } else {
        badgeText.textContent = 'قبل الإحرام — أنت حلال الآن';
      }
    }

    // Celebration Banner in Step 11
    const cel = document.getElementById('umrahCelebration');
    if (cel) cel.style.display = state.completedSteps[11] ? 'block' : 'none';
    renderHomeBadges();
  }

  // ---------------- Smart Counters ----------------
  function initLapDots() {
    document.querySelectorAll('[data-dots]').forEach((container) => {
      const key = container.dataset.dots;
      const max = Number(container.dataset.max);
      container.innerHTML = '';
      for (let i = 1; i <= max; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'lap-dot';
        dot.textContent = toArabicDigits(i);
        dot.dataset.dotIndex = String(i);
        dot.title = `تعيين العداد إلى ${i}`;
        dot.addEventListener('click', () => {
          setCounter(key, i);
        });
        container.appendChild(dot);
      }
    });
  }

  function setCounter(key, newVal) {
    const cfg = COUNTER_CONFIG[key];
    if (!cfg) return;
    let val = Math.max(0, newVal);
    if (cfg.max > 0) val = Math.min(cfg.max, val);
    const oldVal = state.counters[key] || 0;
    if (val === oldVal) return;

    state.counters[key] = val;
    state.lastActiveCounter = key;

    // Undo step auto-completion if user decrements Tawaf/Sa'i back below 7
    if (key === 'tawaf' && val < 7 && oldVal === 7) {
      state.completedSteps[7] = false;
    }
    if (key === 'sai' && val < 7 && oldVal === 7) {
      state.completedSteps[10] = false;
    }

    // Celebrations & auto step completion
    if (key === 'dailySalawat' && val > 0 && !state.dailyChecks.core_salawat) {
      setDailyCheckSynced('core_salawat', true);
    }

    if (cfg.max > 0 && val === cfg.max) {
      triggerVibrate('complete');
      if (key === 'tawaf') {
        state.completedSteps[7] = true;
        showToast('🕋 تقبّل الله! أتممت 7 أشواط طواف — غطّ كتفيك وصلِّ الركعتين');
      } else if (key === 'sai') {
        state.completedSteps[10] = true;
        showToast('⛰️ تقبّل الله! أتممت 7 أشواط سعي عند المروة — توجه للتحلل');
      } else if (key === 'zamzam') {
        showToast('💧 هنيئاً مريئاً! لا تنسَ دعاء زمزم والسنة المنسية');
      } else if (key === 'duhaPrayer') {
        showToast('☀️ ما شاء الله! أتممت 8 ركعات من صلاة الضحى!');
      }
    } else {
      triggerVibrate('tap');
    }

    renderAllCounters();
    renderStepStates();
    saveState();
  }

  function incrementCounter(key) {
    const cfg = COUNTER_CONFIG[key];
    if (!cfg) return;
    const step = cfg.step || 1;
    const curr = state.counters[key] || 0;
    if (cfg.max > 0 && curr >= cfg.max) {
      showToast(`أتممت ${cfg.label} (${toArabicDigits(cfg.max)}/${toArabicDigits(cfg.max)}) بحمد الله!`);
      triggerVibrate('step');
      return;
    }
    setCounter(key, curr + step);
  }

  function decrementCounter(key) {
    const cfg = COUNTER_CONFIG[key];
    if (!cfg) return;
    const step = cfg.step || 1;
    const curr = state.counters[key] || 0;
    if (curr <= 0) return;
    setCounter(key, Math.max(0, curr - step));
  }

  function resetCounter(key) {
    const cfg = COUNTER_CONFIG[key];
    if (!cfg) return;
    if ((state.counters[key] || 0) === 0) return;
    if ((state.counters[key] || 0) >= 2) {
      const ok = window.confirm(`هل تريد تصفير عداد "${cfg.label}"؟`);
      if (!ok) return;
    }
    state.counters[key] = 0;
    if (key === 'tawaf') state.completedSteps[7] = false;
    if (key === 'sai') state.completedSteps[10] = false;
    triggerVibrate('tap');
    renderAllCounters();
    renderStepStates();
    saveState();
    showToast(`تم تصفير عداد ${cfg.label}`);
  }

  function renderAllCounters() {
    Object.keys(COUNTER_CONFIG).forEach((key) => {
      const val = state.counters[key] || 0;
      const max = COUNTER_CONFIG[key].max;

      document.querySelectorAll(`[data-sync="${key}"]`).forEach((el) => {
        el.textContent = toArabicDigits(val);
      });

      document.querySelectorAll(`[data-dots="${key}"]`).forEach((container) => {
        container.querySelectorAll('.lap-dot').forEach((dot) => {
          const idx = Number(dot.dataset.dotIndex);
          dot.classList.toggle('done', idx <= val);
          dot.classList.toggle('current', idx === val + 1 && val < max);
        });
      });

      ['widget-' + key, 'hub-' + key].forEach((wid) => {
        const el = document.getElementById(wid);
        if (el && max > 0) {
          el.classList.toggle('counter-done', val >= max);
        }
      });
    });

    renderTawafContext();
    renderSaiContext();
    renderHomeBadges();
  }

  function renderTawafContext() {
    const val = state.counters.tawaf || 0;
    const banner = document.getElementById('tawafContextBanner');
    const hubHint = document.getElementById('hubTawafHint');
    const hajarTitle = document.getElementById('tawafHajarTitle');
    const hajarText = document.getElementById('tawafHajarText');
    const tapBtn = document.getElementById('btnTapTawaf');

    const isFemale = state.gender === 'female';
    let title = '';
    let desc = '';
    let cls = 'context-banner';

    if (val === 0) {
      cls += ' gold-banner';
      title = '🟢 الشوط 1 (البداية من الحجر الأسود / الضوء الأخضر)';
      desc = isFemale
        ? 'اجعلي الكعبة عن يسارك، واستقبلي الحجر الأسود بالذكر الكامل، ثم ابدئي الشوط الأول.'
        : 'اجعل الكعبة عن يسارك، وكبّر بالذكر الكامل عند الحجر الأسود. تذكّر للرجل: الاضطباع (إظهار الكتف الأيمن) وسُنة الرمل (الإسراع مع تقارب الخطى) في الأشواط 1، 2، 3.';
      if (tapBtn) tapBtn.textContent = '+ أتممت الشوط 1';
    } else if (val >= 1 && val <= 2) {
      cls += ' gold-banner';
      const lap = val + 1;
      title = isFemale
        ? `🕋 أنتِ في الشوط ${toArabicDigits(lap)} من 7`
        : `🏃 أنت في الشوط ${toArabicDigits(lap)} من 7 — سُنة الرمل + الاضطباع`;
      desc = 'عند محاذاة الحجر الأسود: «بسم الله والله أكبر». وبين الركن اليماني والحجر الأسود: «ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار».';
      if (tapBtn) tapBtn.textContent = `+ أتممت الشوط ${toArabicDigits(lap)}`;
    } else if (val >= 3 && val <= 6) {
      const lap = val + 1;
      title = isFemale
        ? `🕋 أنتِ في الشوط ${toArabicDigits(lap)} من 7`
        : `🚶 أنت في الشوط ${toArabicDigits(lap)} من 7 — مشي عادي (مع الاضطباع)`;
      desc =
        lap === 7
          ? 'هذا هو الشوط السابع والأخير! أكثر من الدعاء والباقيات الصالحات، وعند الحجر الأسود كبّر «الله أكبر».'
          : 'انتهت أشواط الرمل الثلاثة؛ امشِ مشياً عادياً وأكثر من الدعاء والقرآن والذكر.';
      if (tapBtn) tapBtn.textContent = `+ أتممت الشوط ${toArabicDigits(lap)}`;
    } else {
      cls += ' success-banner';
      title = '✅ أتممت الأشواط السبعة بحمد الله!';
      desc = isFemale
        ? 'توجّهي الآن لصلاة ركعتي الطواف خلف مقام إبراهيم أو في أي مكان بالمسجد الحرام.'
        : 'فكّ الاضطباع وغطِّ كتفيك الآن، ثم توجه لصلاة ركعتي الطواف خلف مقام إبراهيم أو في أي مكان بالمسجد الحرام.';
      if (tapBtn) tapBtn.textContent = '✓ اكتمل الطواف (7 / 7)';
    }

    if (banner) {
      banner.className = cls;
      banner.innerHTML = `<div class="context-banner-title">${title}</div><div>${desc}</div>`;
    }
    if (hubHint) hubHint.textContent = title;

    if (hajarTitle && hajarText) {
      if (val === 0) {
        hajarTitle.textContent = 'عند محاذاة الحجر الأسود (في الشوط الأول)';
        hajarText.textContent = '«بسم الله والله أكبر، اللهم إيماناً بك ووفاءً بعهدك وتصديقاً بكتابك واتباعاً لسنة نبيك محمد صلى الله عليه وسلم»';
      } else {
        hajarTitle.textContent = `عند محاذاة الحجر الأسود (الشوط ${toArabicDigits(Math.min(val + 1, 7))})`;
        hajarText.textContent = '«بسم الله والله أكبر» (أو «الله أكبر»)';
      }
    }
  }

  function renderSaiContext() {
    const val = state.counters.sai || 0;
    const dirBox = document.getElementById('saiDirectionBox');
    const banner = document.getElementById('saiContextBanner');
    const hubHint = document.getElementById('hubSaiHint');
    const tapBtn = document.getElementById('btnTapSai');
    const ayahCard = document.getElementById('saiFirstLapAyah');

    const isFemale = state.gender === 'female';
    let cls = 'context-banner';
    let title = '';
    let desc = '';

    if (val < 7) {
      const lap = val + 1;
      const isOdd = lap % 2 === 1;
      const from = isOdd ? 'الصفا' : 'المروة';
      const to = isOdd ? 'المروة' : 'الصفا';

      if (dirBox) {
        dirBox.innerHTML = `<span>الشوط ${toArabicDigits(lap)} من 7:</span> <strong>${from}</strong> <span class="sai-arrow">⟵</span> <strong>${to}</strong>`;
      }
      if (tapBtn) tapBtn.textContent = `+ وصلت إلى ${to} (أتممت الشوط ${toArabicDigits(lap)})`;

      if (lap === 1) {
        cls += ' gold-banner';
        title = '🟢 الشوط الأول: اقرأ آية الصفا والمروة (في هذا الشوط فقط)';
        desc = 'قل «نبدأ بما بدأ الله به»، ثم اصعد الصفا واستقبل القبلة وكرر التكبير والذكر والدعاء 3 مرات، ثم اتجه نحو المروة.';
      } else if (lap === 7) {
        cls += ' gold-banner';
        title = '🏁 الشوط السابع والأخير (الصفا ⟵ المروة)';
        desc = 'عند وصولك إلى المروة تكون قد أتممت السعي كاملاً بحمد الله! تذكّر دعاء بين العلمين الأخضرين.';
      } else {
        title = `⛰️ الشوط ${toArabicDigits(lap)} (${from} ⟵ ${to})`;
        desc = isFemale
          ? `استقبلي القبلة على ${from} وكرري الذكر والدعاء 3 مرات (دون قراءة الآية)، ثم سيري نحو ${to} واذكري الله.`
          : `استقبل القبلة على ${from} وكرر الذكر والدعاء 3 مرات (دون قراءة الآية)، وأسرع (هرولة) بين العلمين الأخضرين مع دعاء ابن مسعود.`;
      }

      if (hubHint) hubHint.textContent = `الشوط ${toArabicDigits(lap)}: ${from} ⟵ ${to}`;
    } else {
      cls += ' success-banner';
      if (dirBox) {
        dirBox.innerHTML = `<span>✅ أتممت السعي كاملاً عند <strong>المروة</strong> (7 / 7)</span>`;
      }
      title = '✅ أتممت أشواط السعي السبعة بحمد الله!';
      desc = 'توجه الآن للخطوة التالية: التحلل من الإحرام (الحلق أو التقصير).';
      if (tapBtn) tapBtn.textContent = '✓ اكتمل السعي (7 / 7)';
      if (hubHint) hubHint.textContent = '✅ اكتمل السعي عند المروة (7 / 7)';
    }

    if (banner) {
      banner.className = cls;
      banner.innerHTML = `<div class="context-banner-title">${title}</div><div>${desc}</div>`;
    }
    if (ayahCard) {
      ayahCard.style.opacity = val === 0 ? '1' : '0.72';
    }
  }

  // ---------------- Intention Selector ----------------
  function renderIntention() {
    const mode = state.intention.mode || 'self';
    const name = (state.intention.behalfName || '').trim();
    const wrap = document.getElementById('behalfInputWrap');
    const input = document.getElementById('behalfNameInput');
    const label = document.getElementById('intentionLabel');
    const text = document.getElementById('intentionDhikrText');
    const note = document.getElementById('intentionNote');

    document.querySelectorAll('[data-intention]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.intention === mode);
    });

    if (wrap) wrap.style.display = mode === 'other' ? 'block' : 'none';
    if (input && input.value !== state.intention.behalfName) {
      input.value = state.intention.behalfName || '';
    }

    if (mode === 'self') {
      if (label) label.textContent = 'ذكر عقد النية عند الميقات (عن النفس)';
      if (text) text.textContent = '«لبيك اللهم عمرة عن نفسي لا رياء فيها ولا سمعة، فإن حبسني حابس فمحِلِّي حيث حبستني»';
      if (note) note.textContent = 'ينوي بقلبه ويتلفظ بهذا عند الميقات أو عند محاذاته في الطائرة.';
    } else {
      const displayName = name || 'فلان / فلانة';
      if (label) label.textContent = 'ذكر عقد النية عند الميقات (عن الغير: ميت أو عاجز عجزاً مزمناً)';
      if (text) text.textContent = `«لبيك اللهم بعمرة عن ${displayName}»`;
      if (note) note.textContent = 'تُجزئ العمرة عن الغير للميت أو للعاجز عجزاً مزمناً لا يُرجى برؤه (ولا يُجمع بين نيتين لميتين في عمرة واحدة).';
    }
  }

  // ---------------- Free Tasbih ----------------
  function renderTasbih() {
    const presetsEl = document.getElementById('tasbihPresets');
    if (presetsEl && presetsEl.children.length === 0) {
      TASBIH_PRESETS.forEach((p, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'preset-chip';
        b.dataset.presetIdx = String(idx);
        b.textContent = p.name;
        b.addEventListener('click', () => {
          state.tasbih.presetIndex = idx;
          state.tasbih.count = 0;
          renderTasbih();
          saveState();
        });
        presetsEl.appendChild(b);
      });
    }

    document.querySelectorAll('[data-preset-idx]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.presetIdx) === state.tasbih.presetIndex);
    });

    document.querySelectorAll('[data-tasbih-target]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.tasbihTarget) === state.tasbih.target);
    });

    const preset = TASBIH_PRESETS[state.tasbih.presetIndex] || TASBIH_PRESETS[0];
    const txt = document.getElementById('activeTasbihText');
    const countVal = document.getElementById('tasbihCountVal');
    const targetVal = document.getElementById('tasbihTargetVal');
    const totalVal = document.getElementById('tasbihTotalVal');

    if (txt) txt.textContent = `«${preset.text}»`;
    if (countVal) countVal.textContent = toArabicDigits(state.tasbih.count);
    if (targetVal) {
      targetVal.textContent = state.tasbih.target > 0 ? `من ${toArabicDigits(state.tasbih.target)}` : 'عدّ مفتوح';
    }
    if (totalVal) totalVal.textContent = toArabicDigits(state.tasbih.total);
  }

  function tapTasbih() {
    state.tasbih.count += 1;
    state.tasbih.total += 1;
    state.lastActiveCounter = 'tasbih';

    if (state.tasbih.target > 0 && state.tasbih.count === state.tasbih.target) {
      triggerVibrate('complete');
      showToast(`✨ تقبّل الله! أتممت ${toArabicDigits(state.tasbih.target)} من الذكر`);
    } else {
      triggerVibrate('tap');
    }
    renderTasbih();
    saveState();
  }

  // ---------------- Personal Dua Lists & Curated Duas ----------------
  function renderPersonalLists() {
    renderList('people', 'peopleList', 'peopleStats', 'لم تُضف أسماء بعد — أضف من تحب الدعاء لهم حتى لا تنساهم.');
    renderList('wishes', 'wishesList', 'wishesStats', 'لم تُضف دعوات بعد — اكتب حاجاتك من خيري الدنيا والآخرة.');
    renderHomeBadges();
  }

  function renderList(listKey, containerId, statsId, emptyText) {
    const items = state[listKey] || [];
    const container = document.getElementById(containerId);
    const stats = document.getElementById(statsId);
    if (!container) return;

    const prayedCount = items.filter((i) => i.prayed).length;
    if (stats) stats.textContent = `دُعي لـ ${toArabicDigits(prayedCount)} / ${toArabicDigits(items.length)}`;

    if (items.length === 0) {
      container.innerHTML = `<p style="margin:6px 0 0;font-size:0.84rem;color:var(--text-muted);text-align:center;">${emptyText}</p>`;
      return;
    }

    container.innerHTML = '';
    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'personal-item' + (item.prayed ? ' prayed' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!item.prayed;
      cb.addEventListener('change', () => {
        item.prayed = cb.checked;
        triggerVibrate('tap');
        renderPersonalLists();
        saveState();
      });

      const span = document.createElement('span');
      span.className = 'personal-text';
      span.textContent = item.text;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del-btn';
      del.textContent = '✕';
      del.title = 'حذف';
      del.addEventListener('click', () => {
        state[listKey] = state[listKey].filter((x) => x.id !== item.id);
        renderPersonalLists();
        saveState();
      });

      row.appendChild(cb);
      row.appendChild(span);
      row.appendChild(del);
      container.appendChild(row);
    });
  }

  function addPersonalItem(listKey, rawText) {
    const text = (rawText || '').trim();
    if (!text) return;
    const exists = (state[listKey] || []).some((x) => x.text === text);
    if (exists) {
      showToast('موجود بالفعل في القائمة');
      return;
    }
    state[listKey].push({ id: Date.now() + Math.random(), text, prayed: false });
    triggerVibrate('tap');
    renderPersonalLists();
    saveState();
  }

  function renderCuratedDuas() {
    const container = document.getElementById('curatedDuasContainer');
    if (!container) return;
    container.innerHTML = '';

    CURATED_DUAS.forEach((dua) => {
      const count = state.curatedCounts[dua.id] || 0;
      const card = document.createElement('div');
      card.className = 'dhikr-card emerald-dhikr';
      card.innerHTML = `
        <div class="dhikr-label">
          <span>${dua.category}</span>
          <div style="display:flex;gap:5px;">
            <button type="button" class="copy-mini-btn" data-add-dua-wish="${dua.id}">+ لقائمتي</button>
            <button type="button" class="copy-mini-btn" data-copy-text="${escapeAttr(dua.text)}">نسخ</button>
          </div>
        </div>
        <p class="dhikr-text">${dua.text}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);">
          <button type="button" class="btn btn-primary" style="padding:6px 14px;font-size:0.82rem;" data-curated-inc="${dua.id}">
            + تكرار الدعاء (${toArabicDigits(count)})
          </button>
          ${count > 0 ? `<button type="button" class="copy-mini-btn" data-curated-reset="${dua.id}">تصفير ↺</button>` : ''}
        </div>
      `;
      container.appendChild(card);
    });
  }

  function renderCustomResources() {
    const container = document.getElementById('customResourcesList');
    if (!container) return;
    container.innerHTML = '';

    (state.customResources || []).forEach((res) => {
      const wrap = document.createElement('div');
      wrap.style.display = 'flex';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '6px';
      wrap.style.marginBottom = '10px';

      const link = document.createElement('a');
      link.className = 'resource-card external-link';
      link.style.flex = '1';
      link.style.marginBottom = '0';
      link.href = res.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.innerHTML = `
        <div class="resource-icon book">🔗</div>
        <div class="resource-info">
          <strong>${escapeHtml(res.title)}</strong>
          <span>${escapeHtml(res.url)}</span>
        </div>
        <span style="color:var(--emerald);font-weight:800;">↗</span>
      `;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del-btn';
      del.textContent = '✕';
      del.title = 'حذف الرابط';
      del.addEventListener('click', () => {
        state.customResources = state.customResources.filter((r) => r.id !== res.id);
        renderCustomResources();
        saveState();
      });

      wrap.appendChild(link);
      wrap.appendChild(del);
      container.appendChild(wrap);
    });
  }

  // ---------------- Daily Schedule & Quran Quarter Counter ----------------
  function formatArabicDecimal(num) {
    const rounded = Math.round(num * 100) / 100;
    return String(rounded);
  }

  function formatQuartersArabic(n) {
    if (n === 1) return 'ربع واحد';
    if (n === 2) return 'ربعان';
    const mod100 = n % 100;
    if (mod100 >= 3 && mod100 <= 10) return `${n} أرباع`;
    if (mod100 >= 11 && mod100 <= 99) return `${n} ربعاً`;
    return `${n} ربع`;
  }

  function addQuranQuarters(delta) {
    const oldToday = state.quran.todayQuarters || 0;
    const oldKhatmah = state.quran.khatmahQuarters || 0;
    const nextToday = Math.max(0, oldToday + delta);
    const actualDelta = nextToday - oldToday;
    const nextKhatmah = Math.max(0, Math.min(240, oldKhatmah + actualDelta));

    state.quran.todayQuarters = nextToday;
    state.quran.khatmahQuarters = nextKhatmah;
    state.lastActiveCounter = 'quran';

    if (nextToday > 0 && !state.dailyChecks.core_quran_page) {
      setDailyCheckSynced('core_quran_page', true);
    }

    const goal = state.quran.dailyGoal || 0;
    if (delta > 0 && oldKhatmah < 240 && nextKhatmah >= 240) {
      triggerVibrate('complete');
      showToast('✨ مبارك! أتممت ختمة كاملة للقرآن الكريم (240 ربعاً / 30 جزءاً)!');
    } else if (delta > 0 && goal > 0 && oldToday < goal && nextToday >= goal) {
      triggerVibrate('complete');
      showToast(`📖 ما شاء الله! أتممت وردك القرآني اليومي (${formatQuartersArabic(goal)})`);
    } else {
      triggerVibrate('tap');
    }

    renderQuranQuarter();
    saveState();
  }

  function renderQuranQuarter() {
    const today = state.quran.todayQuarters || 0;
    const khatmah = state.quran.khatmahQuarters || 0;
    const goal = state.quran.dailyGoal || 0;

    const fracEl = document.getElementById('quranTodayFraction');
    const qEl = document.getElementById('quranTodayQuarters');
    const hEl = document.getElementById('quranTodayHizb');
    const jEl = document.getElementById('quranTodayJuz');
    const kText = document.getElementById('quranKhatmahText');
    const kBar = document.getElementById('quranKhatmahBar');
    const widget = document.getElementById('widget-quranQuarter');

    if (fracEl) {
      fracEl.textContent = goal > 0 ? `${today} / ${goal}` : `${today}`;
    }
    if (qEl) qEl.textContent = toArabicDigits(today);
    if (hEl) hEl.textContent = formatArabicDecimal(today / 4);
    if (jEl) jEl.textContent = formatArabicDecimal(today / 8);

    if (kText) {
      kText.textContent = `${toArabicDigits(khatmah)} / 240 ربعاً (${formatArabicDecimal(khatmah / 8)} جزء)`;
    }
    if (kBar) {
      kBar.style.width = `${Math.min(100, (khatmah / 240) * 100)}%`;
    }
    if (widget) {
      widget.classList.toggle('counter-done', goal > 0 && today >= goal);
    }

    document.querySelectorAll('[data-quran-goal]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.quranGoal) === goal);
    });
  }

  function renderDailySchedule() {
    let doneCount = 0;
    for (let i = 1; i <= 5; i++) {
      const done = !!state.dailyBlocksDone[i];
      if (done) doneCount++;
      const card = document.querySelector(`[data-schedule-block="${i}"]`);
      if (card) card.classList.toggle('schedule-done', done);
      const cb = document.querySelector(`input[data-schedule-done="${i}"]`);
      if (cb) cb.checked = done;
    }

    const txt = document.getElementById('dailyProgressText');
    const bar = document.getElementById('dailyProgressBar');
    const sum = document.getElementById('dailyScheduleSummary');
    if (txt) txt.textContent = `${toArabicDigits(doneCount)} / 5`;
    if (bar) bar.style.width = `${(doneCount / 5) * 100}%`;
    if (sum) {
      if (doneCount === 5) sum.textContent = 'ما شاء الله! أتممت جدول يومك كاملاً — تقبّل الله منك ✨';
      else if (doneCount >= 3) sum.textContent = 'همة عالية! واصل استغلال بقية يومك في الطاعة';
      else sum.textContent = 'ابدأ يومك ببركة الفجر والذكر والقرآن';
    }
    renderHomeBadges();
  }

  function setDailyCheckSynced(key, checked) {
    state.dailyChecks[key] = !!checked;
    const cb = document.querySelector(`input[data-daily-check="${key}"]`);
    if (cb) {
      cb.checked = !!checked;
      const item = cb.closest('.check-item');
      if (item) item.classList.toggle('checked', !!checked);
    }
    renderDailyExtras();
  }

  function renderDailyExtras() {
    // 1. Jamaah 5 prayers
    const jKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    let jCount = 0;
    jKeys.forEach((k) => {
      const done = !!(state.jamaahPrayers && state.jamaahPrayers[k]);
      if (done) jCount++;
      const btn = document.querySelector(`[data-jamaah="${k}"]`);
      if (btn) btn.classList.toggle('done', done);
    });
    const jBadge = document.getElementById('jamaahCountBadge');
    if (jBadge) jBadge.textContent = `${jCount} / 5`;
    const jWrap = document.getElementById('jamaahWrap');
    if (jWrap) jWrap.classList.toggle('checked', jCount === 5);

    // 2. Essentials 3 core goals
    let essDone = 0;
    if (jCount === 5) essDone++;
    if (state.dailyChecks.core_salawat) essDone++;
    if (state.dailyChecks.core_quran_page) essDone++;
    const essBadge = document.getElementById('essentialsProgressBadge');
    if (essBadge) essBadge.textContent = `${essDone} / 3`;

    // 3. Sadaqah Makkah & Madinah
    let sadDone = 0;
    if (state.dailyChecks.sadaqah_makkah) sadDone++;
    if (state.dailyChecks.sadaqah_madinah) sadDone++;
    const sadBadge = document.getElementById('sadaqahBadge');
    if (sadBadge) sadBadge.textContent = `${sadDone} / 2`;

    // 4. 12 Rawatib rak'ahs
    const rawatibMap = {
      fajr_before: 2,
      dhuhr_before: 4,
      dhuhr_after: 2,
      maghrib_after: 2,
      isha_after: 2
    };
    let rawatibRakahs = 0;
    Object.keys(rawatibMap).forEach((k) => {
      const done = !!(state.rawatib && state.rawatib[k]);
      if (done) rawatibRakahs += rawatibMap[k];
      const cb = document.querySelector(`input[data-rawatib="${k}"]`);
      if (cb) {
        cb.checked = done;
        const item = cb.closest('.check-item');
        if (item) item.classList.toggle('checked', done);
      }
    });
    const rawBadge = document.getElementById('rawatibCountBadge');
    if (rawBadge) rawBadge.textContent = `${rawatibRakahs} / 12`;
  }

  function renderCustomDeeds() {
    const list = state.customDeeds || [];
    const container = document.getElementById('customDeedsList');
    const stats = document.getElementById('customDeedsStats');
    if (!container) return;

    const doneCount = list.filter((d) => d.done).length;
    if (stats) stats.textContent = `${doneCount} / ${list.length}`;

    if (list.length === 0) {
      container.innerHTML = '<p style="margin:6px 0 0;font-size:0.84rem;color:var(--text-muted);text-align:center;">لم تُضف طاعات خاصة بعد — أضف أي طاعة بالاسم أو اختر من القوالب السريعة أعلاه.</p>';
      return;
    }

    container.innerHTML = '';
    list.forEach((deed) => {
      const card = document.createElement('div');
      card.className = 'custom-deed-item' + (deed.done ? ' done' : '');

      const top = document.createElement('div');
      top.className = 'custom-deed-top';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!deed.done;
      cb.addEventListener('change', () => {
        deed.done = cb.checked;
        triggerVibrate(deed.done ? 'step' : 'tap');
        renderCustomDeeds();
        saveState();
      });

      const nameEl = document.createElement('span');
      nameEl.className = 'custom-deed-name';
      nameEl.textContent = deed.name;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'del-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'حذف الطاعة';
      delBtn.addEventListener('click', () => {
        state.customDeeds = state.customDeeds.filter((x) => x.id !== deed.id);
        renderCustomDeeds();
        saveState();
      });

      top.appendChild(cb);
      top.appendChild(nameEl);
      top.appendChild(delBtn);
      card.appendChild(top);

      if (deed.type === 'counter') {
        const ctrl = document.createElement('div');
        ctrl.className = 'custom-deed-controls';

        const badge = document.createElement('span');
        badge.className = 'custom-deed-badge';
        badge.textContent = deed.target > 0 ? `${deed.count} / ${deed.target}` : `${deed.count}`;

        const btns = document.createElement('div');
        btns.className = 'mini-counter-btns';

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.className = 'btn btn-primary';
        incBtn.style.padding = '5px 12px';
        incBtn.style.fontSize = '0.82rem';
        incBtn.textContent = '+1';
        incBtn.addEventListener('click', () => {
          deed.count = (deed.count || 0) + 1;
          if (deed.target > 0 && deed.count === deed.target) {
            deed.done = true;
            triggerVibrate('complete');
            showToast(`✨ تقبّل الله! أتممت "${deed.name}" (${deed.target})`);
          } else {
            triggerVibrate('tap');
          }
          renderCustomDeeds();
          saveState();
        });

        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.className = 'btn btn-outline';
        decBtn.style.padding = '5px 10px';
        decBtn.style.fontSize = '0.82rem';
        decBtn.textContent = '−';
        decBtn.addEventListener('click', () => {
          if ((deed.count || 0) <= 0) return;
          deed.count -= 1;
          if (deed.target > 0 && deed.count < deed.target) deed.done = false;
          triggerVibrate('tap');
          renderCustomDeeds();
          saveState();
        });

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn btn-outline';
        resetBtn.style.padding = '5px 9px';
        resetBtn.style.fontSize = '0.82rem';
        resetBtn.textContent = '↺';
        resetBtn.title = 'تصفير';
        resetBtn.addEventListener('click', () => {
          deed.count = 0;
          deed.done = false;
          triggerVibrate('tap');
          renderCustomDeeds();
          saveState();
        });

        btns.appendChild(incBtn);
        btns.appendChild(decBtn);
        btns.appendChild(resetBtn);
        ctrl.appendChild(badge);
        ctrl.appendChild(btns);
        card.appendChild(ctrl);
      }

      container.appendChild(card);
    });
  }

  function addCustomDeed(rawName, type, rawTarget) {
    const name = (rawName || '').trim();
    if (!name) {
      showToast('اكتب اسم الطاعة أولاً');
      return false;
    }
    const exists = (state.customDeeds || []).some((d) => d.name === name);
    if (exists) {
      showToast('هذه الطاعة موجودة بالفعل في جدولك');
      return false;
    }
    const mode = type === 'counter' ? 'counter' : 'check';
    const parsedTarget = Math.max(0, parseInt(rawTarget, 10) || 0);
    state.customDeeds.push({
      id: Date.now() + Math.random(),
      name,
      type: mode,
      target: mode === 'counter' ? parsedTarget : 0,
      count: 0,
      done: false
    });
    triggerVibrate('step');
    renderCustomDeeds();
    saveState();
    showToast(`✓ أُضيفت طاعة "${name}" إلى جدولك`);
    return true;
  }

  function initDailyScheduleCheckboxes() {
    document.querySelectorAll('input[data-daily-check]').forEach((cb) => {
      const key = cb.dataset.dailyCheck;
      cb.checked = !!state.dailyChecks[key];
      const item = cb.closest('.check-item');
      if (item) item.classList.toggle('checked', cb.checked);

      cb.addEventListener('change', () => {
        state.dailyChecks[key] = cb.checked;
        if (item) item.classList.toggle('checked', cb.checked);
        triggerVibrate('tap');

        // Keep Period 5 Maghrib/Isha sunnah synced with the 12 Rawatib card
        if (key === 'maghrib_after_sunnah') state.rawatib.maghrib_after = cb.checked;
        if (key === 'isha_sunnah') state.rawatib.isha_after = cb.checked;

        // Auto-mark period complete if all its sub-checkboxes are checked
        const card = cb.closest('[data-schedule-block]');
        if (card) {
          const blockId = Number(card.dataset.scheduleBlock);
          const allSubs = Array.from(card.querySelectorAll('input[data-daily-check]'));
          if (allSubs.length > 0 && allSubs.every((x) => x.checked)) {
            state.dailyBlocksDone[blockId] = true;
            renderDailySchedule();
          }
        }
        renderDailyExtras();
        saveState();
      });
    });

    // Jamaah 5 prayer pills
    document.querySelectorAll('[data-jamaah]').forEach((btn) => {
      const k = btn.dataset.jamaah;
      btn.addEventListener('click', () => {
        state.jamaahPrayers[k] = !state.jamaahPrayers[k];
        const allFive = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].every((x) => state.jamaahPrayers[x]);
        if (allFive) {
          triggerVibrate('complete');
          showToast('🕌 ما شاء الله! أتممت الصلوات الخمس في جماعة!');
        } else {
          triggerVibrate('tap');
        }
        renderDailyExtras();
        saveState();
      });
    });

    // 12 Rawatib checkboxes
    document.querySelectorAll('input[data-rawatib]').forEach((cb) => {
      const k = cb.dataset.rawatib;
      cb.addEventListener('change', () => {
        state.rawatib[k] = cb.checked;
        if (k === 'maghrib_after') setDailyCheckSynced('maghrib_after_sunnah', cb.checked);
        if (k === 'isha_after') setDailyCheckSynced('isha_sunnah', cb.checked);

        const allDone = ['fajr_before', 'dhuhr_before', 'dhuhr_after', 'maghrib_after', 'isha_after'].every(
          (x) => state.rawatib[x]
        );
        if (allDone && cb.checked) {
          triggerVibrate('complete');
          showToast('🏠 ما شاء الله! أتممت 12 ركعة من السنن الرواتب — بنى الله لك بيتاً في الجنة!');
        } else {
          triggerVibrate('tap');
        }
        renderDailyExtras();
        saveState();
      });
    });

    document.querySelectorAll('input[data-schedule-done]').forEach((cb) => {
      const blockId = Number(cb.dataset.scheduleDone);
      cb.addEventListener('change', () => {
        state.dailyBlocksDone[blockId] = cb.checked;
        triggerVibrate(cb.checked ? 'step' : 'tap');
        renderDailySchedule();
        saveState();
      });
    });
  }

  function resetDailySchedule() {
    const ok = window.confirm('هل تريد بدء يوم جديد وتصفير جدول اليوم والأهداف والرواتب والعدادات اليومية؟ (سيُحتفظ بالختمة التراكمية وأسماء طاعاتك الخاصة ومناسك العمرة وقائمة الدعوات)');
    if (!ok) return;

    state.dailyBlocksDone = {};
    state.dailyChecks = {};
    state.jamaahPrayers = { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };
    state.rawatib = { fajr_before: false, dhuhr_before: false, dhuhr_after: false, maghrib_after: false, isha_after: false };
    state.quran.todayQuarters = 0;
    state.counters.dailyDhikr = 0;
    state.counters.dailySalawat = 0;
    state.counters.duhaPrayer = 0;
    state.counters.qiyamPrayer = 0;

    // Keep user's custom deeds template intact, only reset today's progress
    (state.customDeeds || []).forEach((d) => {
      d.count = 0;
      d.done = false;
    });

    document.querySelectorAll('input[data-daily-check]').forEach((cb) => {
      cb.checked = false;
      const item = cb.closest('.check-item');
      if (item) item.classList.remove('checked');
    });

    renderDailySchedule();
    renderDailyExtras();
    renderCustomDeeds();
    renderQuranQuarter();
    renderAllCounters();
    saveState();
    showToast('🌅 تم تصفير جدول اليوم — بارك الله في يومك الجديد!');
  }

  // ---------------- Checkboxes ----------------
  function initCheckboxes() {
    document.querySelectorAll('input[data-check]').forEach((cb) => {
      const key = cb.dataset.check;
      cb.checked = !!state.checks[key];
      const item = cb.closest('.check-item');
      if (item) item.classList.toggle('checked', cb.checked);

      cb.addEventListener('change', () => {
        state.checks[key] = cb.checked;
        if (item) item.classList.toggle('checked', cb.checked);
        if (key === 'tawaf_two_rakahs') {
          state.completedSteps[8] = cb.checked;
          renderStepStates();
          if (cb.checked) showToast('🕌 تقبّل الله ركعتي الطواف!');
        }
        triggerVibrate('tap');
        saveState();
      });
    });
  }

  // ---------------- Modals & Lightbox ----------------
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function closeAnyOpenModal() {
    const open = document.querySelector('.modal-backdrop.open');
    if (open) {
      open.classList.remove('open');
      return true;
    }
    return false;
  }

  // ---------------- Copy Utility ----------------
  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('✓ تم النسخ');
    } catch (e) {
      showToast('تعذّر النسخ تلقائياً');
    }
  }

  // ---------------- Reset Umrah Journey ----------------
  function resetUmrahJourney() {
    const ok = window.confirm('هل تريد بدء عمرة جديدة وتصفير المناسك والعدادات؟ (سيتم الاحتفاظ بقوائم دعواتك وروابطك)');
    if (!ok) return;

    state.completedSteps = {};
    state.checks = {};
    state.activeStep = 1;
    const umrahCounters = ['talbiyah', 'tawaf', 'tawafDhikr', 'zamzam', 'sai'];
    umrahCounters.forEach((k) => {
      state.counters[k] = 0;
    });
    document.querySelectorAll('input[data-check]').forEach((cb) => {
      cb.checked = false;
      const item = cb.closest('.check-item');
      if (item) item.classList.remove('checked');
    });

    closeModal('settingsModal');
    renderAllCounters();
    renderStepStates();
    jumpToStep(1);
    saveState();
    showToast('🔄 تم تصفير رحلة العمرة — تقبّل الله منك مقدماً!');
  }

  // ---------------- Helpers ----------------
  function toArabicDigits(n) {
    return String(n);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  // ---------------- Event Wiring ----------------
  function bindEvents() {
    // Header buttons
    document.getElementById('btnThemeToggle')?.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      showToast(state.theme === 'dark' ? '🌙 تم تفعيل الوضع الليلي للحرم' : '☀️ تم تفعيل الوضع النهاري');
    });

    document.getElementById('btnFontCycle')?.addEventListener('click', () => {
      const order = ['font-sm', 'font-md', 'font-lg', 'font-xl'];
      const next = order[(order.indexOf(state.fontSize) + 1) % order.length];
      applyFontSize(next);
      const names = { 'font-sm': 'صغير', 'font-md': 'عادي', 'font-lg': 'كبير', 'font-xl': 'أكبر' };
      showToast(`حجم الخط: ${names[next]}`);
    });

    document.getElementById('btnKeepScreen')?.addEventListener('click', () => {
      applyKeepScreenOn(!state.keepScreenOn, true);
    });

    document.getElementById('btnSettings')?.addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('ihramStatusBadge')?.addEventListener('click', () => openModal('muharramatModal'));
    document.getElementById('btnOpenMuharramat')?.addEventListener('click', () => openModal('muharramatModal'));

    // Gender switch
    document.querySelectorAll('.gender-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyGender(btn.dataset.gender));
    });

    // Bottom navigation
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Quick jump chips & switch-tab buttons
    document.addEventListener('click', (e) => {
      const jumpBtn = e.target.closest('[data-jump-step]');
      if (jumpBtn) {
        jumpToStep(Number(jumpBtn.dataset.jumpStep));
        return;
      }

      const switchBtn = e.target.closest('[data-switch-tab]');
      if (switchBtn) {
        switchTab(switchBtn.dataset.switchTab);
        return;
      }

      const toggleStepEl = e.target.closest('[data-toggle-step]');
      if (toggleStepEl) {
        const stepId = Number(toggleStepEl.dataset.toggleStep);
        const card = document.getElementById('step-' + stepId);
        if (card && card.classList.contains('expanded')) {
          card.classList.remove('expanded');
        } else {
          expandStep(stepId, false);
        }
        return;
      }

      const completeBtn = e.target.closest('[data-complete-step]');
      if (completeBtn) {
        toggleCompleteStep(Number(completeBtn.dataset.completeStep));
        return;
      }

      const nextBtn = e.target.closest('[data-next-step]');
      if (nextBtn) {
        const nextId = Number(nextBtn.dataset.nextStep);
        if (nextId > 1) state.completedSteps[nextId - 1] = true;
        expandStep(nextId, true);
        return;
      }

      // Counter controls
      const incBtn = e.target.closest('[data-inc]');
      if (incBtn) {
        incBtn.classList.remove('pulse');
        void incBtn.offsetWidth;
        incBtn.classList.add('pulse');
        incrementCounter(incBtn.dataset.inc);
        return;
      }

      const decBtn = e.target.closest('[data-dec]');
      if (decBtn) {
        decrementCounter(decBtn.dataset.dec);
        return;
      }

      const resetBtn = e.target.closest('[data-reset]');
      if (resetBtn) {
        resetCounter(resetBtn.dataset.reset);
        return;
      }

      // Copy buttons
      const copyTextBtn = e.target.closest('[data-copy-text]');
      if (copyTextBtn) {
        copyToClipboard(copyTextBtn.dataset.copyText);
        return;
      }

      const copyTargetBtn = e.target.closest('[data-copy-target]');
      if (copyTargetBtn) {
        const target = document.getElementById(copyTargetBtn.dataset.copyTarget);
        if (target) copyToClipboard(target.textContent.trim());
        return;
      }

      // Curated duas counters & add to wishes
      const curInc = e.target.closest('[data-curated-inc]');
      if (curInc) {
        const id = curInc.dataset.curatedInc;
        state.curatedCounts[id] = (state.curatedCounts[id] || 0) + 1;
        triggerVibrate('tap');
        renderCuratedDuas();
        saveState();
        return;
      }

      const curReset = e.target.closest('[data-curated-reset]');
      if (curReset) {
        const id = curReset.dataset.curatedReset;
        state.curatedCounts[id] = 0;
        renderCuratedDuas();
        saveState();
        return;
      }

      const addDuaWish = e.target.closest('[data-add-dua-wish]');
      if (addDuaWish) {
        const found = CURATED_DUAS.find((d) => d.id === addDuaWish.dataset.addDuaWish);
        if (found) {
          addPersonalItem('wishes', found.text);
          showToast('✓ أُضيف الدعاء إلى قائمة "بماذا أدعو"');
        }
        return;
      }

      // Haramain city chooser (Makkah / Madinah / back to chooser)
      const haramainBtn = e.target.closest('[data-haramain-city]');
      if (haramainBtn) {
        showHaramainCity(haramainBtn.dataset.haramainCity);
        return;
      }

      // Virtues section quick-jump pills
      const virtueBtn = e.target.closest('[data-virtue-target]');
      if (virtueBtn) {
        const targetId = virtueBtn.dataset.virtueTarget;
        document.querySelectorAll('[data-virtue-target]').forEach((b) => {
          b.classList.toggle('active', b === virtueBtn);
        });
        const card = document.getElementById(targetId);
        if (card) {
          card.open = true;
          const y = card.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
        return;
      }

      // Close modal buttons
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
        return;
      }

      // External links in Android WebView -> open natively
      const extLink = e.target.closest('a.external-link');
      if (extLink && hasAndroidBridge() && typeof window.AndroidBridge.openExternalUrl === 'function') {
        e.preventDefault();
        window.AndroidBridge.openExternalUrl(extLink.href);
        return;
      }
    });

    // Backdrop click closes modal
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });

    // Intention buttons & input
    document.querySelectorAll('[data-intention]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.intention.mode = btn.dataset.intention;
        renderIntention();
        saveState();
      });
    });

    document.getElementById('behalfNameInput')?.addEventListener('input', (e) => {
      state.intention.behalfName = e.target.value;
      renderIntention();
      saveState();
    });

    // Free Tasbih controls
    const tasbihCircle = document.getElementById('tasbihCircleBtn');
    tasbihCircle?.addEventListener('click', tapTasbih);
    tasbihCircle?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tapTasbih();
      }
    });
    document.getElementById('tasbihDecBtn')?.addEventListener('click', () => {
      if (state.tasbih.count > 0) {
        state.tasbih.count -= 1;
        state.tasbih.total = Math.max(0, state.tasbih.total - 1);
        renderTasbih();
        saveState();
      }
    });
    document.getElementById('tasbihResetBtn')?.addEventListener('click', () => {
      state.tasbih.count = 0;
      renderTasbih();
      saveState();
      showToast('تم تصفير دورة المسبحة');
    });
    document.querySelectorAll('[data-tasbih-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tasbih.target = Number(btn.dataset.tasbihTarget);
        renderTasbih();
        saveState();
      });
    });

    // Personal lists inputs & quick chips
    const inpPerson = document.getElementById('inputPerson');
    document.getElementById('btnAddPerson')?.addEventListener('click', () => {
      addPersonalItem('people', inpPerson.value);
      inpPerson.value = '';
    });
    inpPerson?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addPersonalItem('people', inpPerson.value);
        inpPerson.value = '';
      }
    });
    document.querySelectorAll('[data-quick-person]').forEach((btn) => {
      btn.addEventListener('click', () => addPersonalItem('people', btn.dataset.quickPerson));
    });

    const inpWish = document.getElementById('inputWish');
    document.getElementById('btnAddWish')?.addEventListener('click', () => {
      addPersonalItem('wishes', inpWish.value);
      inpWish.value = '';
    });
    inpWish?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addPersonalItem('wishes', inpWish.value);
        inpWish.value = '';
      }
    });
    document.querySelectorAll('[data-quick-wish]').forEach((btn) => {
      btn.addEventListener('click', () => addPersonalItem('wishes', btn.dataset.quickWish));
    });

    // Escape key closes any open modal/lightbox
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAnyOpenModal();
    });

    // Custom resources
    document.getElementById('btnAddResource')?.addEventListener('click', () => {
      const titleEl = document.getElementById('resTitleInput');
      const urlEl = document.getElementById('resUrlInput');
      const title = (titleEl.value || '').trim();
      let url = (urlEl.value || '').trim();
      if (!title || !url) {
        showToast('أدخل العنوان والرابط معاً');
        return;
      }
      if (/^(javascript|data|vbscript):/i.test(url)) {
        showToast('الرجاء إدخال رابط ويب صحيح يبدأ بـ https://');
        return;
      }
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('invalid');
        url = parsed.href;
      } catch (err) {
        showToast('صيغة الرابط غير صحيحة');
        return;
      }
      state.customResources.push({ id: Date.now(), title, url });
      titleEl.value = '';
      urlEl.value = '';
      renderCustomResources();
      saveState();
      showToast('✓ تم حفظ الرابط');
    });

    // Diagram Lightbox & Zoom
    const lbImg = document.getElementById('lightboxImg');
    const openDiagram = () => {
      diagramScale = 1;
      const srcImg = document.querySelector('#openDiagramBtn img');
      if (lbImg) {
        if (srcImg && !lbImg.getAttribute('src')) lbImg.src = srcImg.src;
        lbImg.style.transform = 'scale(1)';
      }
      openModal('diagramModal');
    };
    const diagramBtn = document.getElementById('openDiagramBtn');
    diagramBtn?.addEventListener('click', openDiagram);
    diagramBtn?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDiagram();
      }
    });
    document.getElementById('btnZoomIn')?.addEventListener('click', () => {
      diagramScale = Math.min(2.6, diagramScale + 0.35);
      if (lbImg) lbImg.style.transform = `scale(${diagramScale})`;
    });
    document.getElementById('btnZoomOut')?.addEventListener('click', () => {
      diagramScale = Math.max(1, diagramScale - 0.35);
      if (lbImg) lbImg.style.transform = `scale(${diagramScale})`;
    });
    document.getElementById('btnZoomReset')?.addEventListener('click', () => {
      diagramScale = 1;
      if (lbImg) lbImg.style.transform = 'scale(1)';
    });

    // Settings Modal Toggles
    document.getElementById('optDarkMode')?.addEventListener('change', (e) => {
      applyTheme(e.target.checked ? 'dark' : 'light');
    });
    document.getElementById('optKeepScreen')?.addEventListener('change', (e) => {
      applyKeepScreenOn(e.target.checked, true);
    });
    const optVib = document.getElementById('optVibrate');
    if (optVib) {
      optVib.checked = !!state.vibrate;
      optVib.addEventListener('change', (e) => {
        state.vibrate = e.target.checked;
        saveState();
      });
    }

    const optSound = document.getElementById('optSoundClick');
    if (optSound) {
      optSound.checked = !!state.soundClick;
      optSound.addEventListener('change', (e) => {
        state.soundClick = e.target.checked;
        saveState();
        if (state.soundClick) playSoftClick('step');
        showToast(state.soundClick ? '🔊 تم تفعيل صوت النقرة الخفيفة' : 'تم إيقاف صوت النقرة');
      });
    }

    // Install banner & iOS guide buttons
    document.getElementById('btnIosGuide')?.addEventListener('click', () => openModal('iosInstallModal'));
    document.getElementById('btnSettingsIosGuide')?.addEventListener('click', () => {
      closeModal('settingsModal');
      openModal('iosInstallModal');
    });
    document.getElementById('btnDismissInstall')?.addEventListener('click', () => {
      state.installBannerDismissed = true;
      document.getElementById('installBanner')?.classList.remove('visible');
      saveState();
    });

    const triggerPwaInstall = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('✅ جارٍ تثبيت «رفيق الحج والعمرة» على جهازك');
          document.getElementById('installBanner')?.classList.remove('visible');
        }
      } catch (e) {}
      deferredInstallPrompt = null;
      const b1 = document.getElementById('btnPwaInstall');
      const b2 = document.getElementById('btnSettingsPwaInstall');
      if (b1) b1.style.display = 'none';
      if (b2) b2.style.display = 'none';
    };

    document.getElementById('btnPwaInstall')?.addEventListener('click', triggerPwaInstall);
    document.getElementById('btnSettingsPwaInstall')?.addEventListener('click', triggerPwaInstall);

    const optVol = document.getElementById('optVolumeKey');
    if (optVol) {
      optVol.checked = !!state.volumeKeyCounter;
      optVol.addEventListener('change', (e) => {
        state.volumeKeyCounter = e.target.checked;
        if (hasAndroidBridge() && typeof window.AndroidBridge.setVolumeKeyCounterEnabled === 'function') {
          window.AndroidBridge.setVolumeKeyCounterEnabled(state.volumeKeyCounter);
        }
        saveState();
        showToast(state.volumeKeyCounter ? '🔊 تم تفعيل العدّ بأزرار الصوت' : 'تم إيقاف العدّ بأزرار الصوت');
      });
    }

    document.querySelectorAll('[data-set-font]').forEach((btn) => {
      btn.addEventListener('click', () => applyFontSize(btn.dataset.setFont));
    });

    document.getElementById('btnExportDuas')?.addEventListener('click', () => {
      const lines = ['=== قائمة دعواتي للعمرة ===', '', '• لمن أدعو:'];
      if (state.people.length === 0) lines.push('(فارغة)');
      else state.people.forEach((p, i) => lines.push(`${i + 1}. ${p.text}${p.prayed ? ' ✓' : ''}`));
      lines.push('', '• بماذا أدعو:');
      if (state.wishes.length === 0) lines.push('(فارغة)');
      else state.wishes.forEach((w, i) => lines.push(`${i + 1}. ${w.text}${w.prayed ? ' ✓' : ''}`));
      copyToClipboard(lines.join('\n'));
    });

    document.getElementById('btnResetAllJourney')?.addEventListener('click', resetUmrahJourney);
    document.getElementById('btnStartNewUmrah')?.addEventListener('click', resetUmrahJourney);
    document.getElementById('btnStartNewUmrahFinal')?.addEventListener('click', resetUmrahJourney);

    // Daily Schedule & Quran Quarter controls
    document.getElementById('btnResetDailySchedule')?.addEventListener('click', resetDailySchedule);
    document.getElementById('btnQuranInc')?.addEventListener('click', () => addQuranQuarters(1));
    document.getElementById('btnQuranDec')?.addEventListener('click', () => addQuranQuarters(-1));
    document.getElementById('btnQuranResetToday')?.addEventListener('click', () => {
      if ((state.quran.todayQuarters || 0) === 0) return;
      if (window.confirm('هل تريد تصفير أرباع اليوم فقط؟ (ستبقى الختمة التراكمية محفوظة)')) {
        state.quran.todayQuarters = 0;
        renderQuranQuarter();
        saveState();
        showToast('تم تصفير أرباع اليوم');
      }
    });
    document.getElementById('btnQuranResetKhatmah')?.addEventListener('click', () => {
      if ((state.quran.khatmahQuarters || 0) === 0) return;
      if (window.confirm('هل تريد تصفير عداد الختمة التراكمية (من 240 ربعاً) للبدء بختمة جديدة؟')) {
        state.quran.khatmahQuarters = 0;
        renderQuranQuarter();
        saveState();
        showToast('✨ تم تصفير الختمة — تقبّل الله تلاوتك!');
      }
    });
    document.querySelectorAll('[data-quran-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quran.dailyGoal = Number(btn.dataset.quranGoal);
        renderQuranQuarter();
        saveState();
      });
    });
    document.querySelectorAll('[data-quran-add]').forEach((btn) => {
      btn.addEventListener('click', () => addQuranQuarters(Number(btn.dataset.quranAdd)));
    });
    document.querySelectorAll('[data-daily-dhikr-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.dailyDhikrAdd);
        setCounter('dailyDhikr', (state.counters.dailyDhikr || 0) + delta);
      });
    });
    document.querySelectorAll('[data-salawat-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.salawatAdd);
        setCounter('dailySalawat', (state.counters.dailySalawat || 0) + delta);
      });
    });

    // Custom Deeds (إضافة طاعة) form
    let selectedDeedType = 'check';
    const deedNameInput = document.getElementById('inputDeedName');
    const deedTargetInput = document.getElementById('inputDeedTarget');
    const deedTargetWrap = document.getElementById('deedTargetWrap');

    document.querySelectorAll('[data-deed-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDeedType = btn.dataset.deedType;
        document.querySelectorAll('[data-deed-type]').forEach((b) => {
          b.classList.toggle('active', b.dataset.deedType === selectedDeedType);
        });
        if (deedTargetWrap) deedTargetWrap.style.display = selectedDeedType === 'counter' ? 'flex' : 'none';
      });
    });

    const submitDeed = () => {
      const ok = addCustomDeed(
        deedNameInput ? deedNameInput.value : '',
        selectedDeedType,
        deedTargetInput ? deedTargetInput.value : 0
      );
      if (ok) {
        if (deedNameInput) deedNameInput.value = '';
        if (deedTargetInput) deedTargetInput.value = '';
      }
    };

    document.getElementById('btnAddCustomDeed')?.addEventListener('click', submitDeed);
    deedNameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitDeed();
    });

    document.querySelectorAll('[data-quick-deed-name]').forEach((btn) => {
      btn.addEventListener('click', () => {
        addCustomDeed(btn.dataset.quickDeedName, btn.dataset.quickDeedType, btn.dataset.quickDeedTarget);
      });
    });
  }

  // ---------------- Native Android Hardware Hooks ----------------
  window.UmrahApp = {
    handleVolumeKey: function (delta) {
      let targetKey = state.lastActiveCounter || 'tawaf';
      if (state.activeTab === 'rituals') {
        const map = { 4: 'talbiyah', 7: 'tawaf', 9: 'zamzam', 10: 'sai' };
        if (map[state.activeStep]) targetKey = map[state.activeStep];
      } else if (state.activeTab === 'schedule') {
        targetKey = state.lastActiveCounter === 'quran' ? 'quran' : 'dailyDhikr';
      }

      if (targetKey === 'quran') {
        addQuranQuarters(delta > 0 ? 1 : -1);
        showToast(`أرباع اليوم: ${formatQuartersArabic(state.quran.todayQuarters)}`);
        return;
      }

      if (targetKey === 'tasbih') {
        if (delta > 0) tapTasbih();
        else if (state.tasbih.count > 0) {
          state.tasbih.count -= 1;
          state.tasbih.total = Math.max(0, state.tasbih.total - 1);
          renderTasbih();
          saveState();
        }
        showToast(`المسبحة: ${toArabicDigits(state.tasbih.count)}`);
        return;
      }

      if (!COUNTER_CONFIG[targetKey]) {
        targetKey = 'tawaf';
      }

      if (delta > 0) incrementCounter(targetKey);
      else decrementCounter(targetKey);

      const cfg = COUNTER_CONFIG[targetKey];
      const val = state.counters[targetKey] || 0;
      const suffix = cfg.max > 0 ? ` / ${toArabicDigits(cfg.max)}` : '';
      showToast(`${cfg.label}: ${toArabicDigits(val)}${suffix}`);
    },

    handleBackPress: function () {
      if (closeAnyOpenModal()) return 'handled';
      if (state.activeTab === 'haramain') {
        const chooser = document.getElementById('haramainChooser');
        if (chooser && !chooser.classList.contains('active')) {
          showHaramainCity('chooser');
          return 'handled';
        }
      }
      if (state.activeTab !== 'home') {
        switchTab('home');
        return 'handled';
      }
      return 'exit';
    }
  };

  // ---------------- PWA Offline Service Worker & Install Banner ----------------
  function registerServiceWorker() {
    const isHttp = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isHttp || hasAndroidBridge() || !('serviceWorker' in navigator)) return;

    let reloading = false;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloading) {
        reloading = true;
        window.location.reload();
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          try { Promise.resolve(reg.update()).catch(() => {}); } catch (e) {}
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && !navigator.serviceWorker.controller) {
                showToast('✅ تم حفظ الدليل للعمل بدون إنترنت داخل الحرم');
              }
            });
          });
        })
        .catch(() => {});
    });
  }

  function setupInstallExperience() {
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;

    const settingsInstall = document.getElementById('settingsInstallSection');
    if (hasAndroidBridge()) {
      if (settingsInstall) settingsInstall.style.display = 'none';
      return;
    }

    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);

    const banner = document.getElementById('installBanner');
    const titleEl = document.getElementById('installBannerTitle');
    const subEl = document.getElementById('installBannerSub');
    const btnIos = document.getElementById('btnIosGuide');
    const btnApk = document.getElementById('btnApkDownload');
    const btnPwa = document.getElementById('btnPwaInstall');
    const btnSettingsPwa = document.getElementById('btnSettingsPwaInstall');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnPwa) btnPwa.style.display = 'inline-flex';
      if (btnSettingsPwa) btnSettingsPwa.style.display = 'inline-flex';
      if (banner && !isStandalone && !state.installBannerDismissed) {
        banner.classList.add('visible');
      }
    });

    if (isStandalone || state.installBannerDismissed || !banner) return;

    if (isIOS) {
      if (titleEl) titleEl.textContent = '🍏 ثبّت «رفيق الحج والعمرة» على الآيفون بدون App Store';
      if (subEl) subEl.textContent = 'اضغط زر المشاركة (⬆️) في Safari ثم «إضافة إلى الشاشة الرئيسية» للعمل بدون إنترنت';
      if (btnIos) btnIos.style.display = 'inline-flex';
      if (btnApk) btnApk.style.display = 'none';
      banner.classList.add('visible');
    } else if (isAndroid) {
      if (titleEl) titleEl.textContent = '🤖 متاح كتطبيق أندرويد مستقل (APK) أو PWA';
      if (subEl) subEl.textContent = 'تطبيق APK يضيف الاهتزاز، إبقاء الشاشة مضاءة، والعدّ بأزرار الصوت';
      if (btnApk) btnApk.style.display = 'inline-flex';
      banner.classList.add('visible');
    } else {
      if (titleEl) titleEl.textContent = '📱 يعمل على الآيفون والأندرويد بدون إنترنت';
      if (subEl) subEl.textContent = 'افتحه على الآيفون وأضفه للشاشة الرئيسية، أو حمّل ملف APK للأندرويد';
      if (btnIos) btnIos.style.display = 'inline-flex';
      if (btnApk) btnApk.style.display = 'inline-flex';
      banner.classList.add('visible');
    }
  }

  // ---------------- Initialization ----------------
  function init() {
    buildStepperStrip();
    initLapDots();
    initCheckboxes();
    initDailyScheduleCheckboxes();
    bindEvents();
    registerServiceWorker();
    setupInstallExperience();

    // Show Android-only Volume Key setting when inside native Android app
    if (hasAndroidBridge()) {
      const volRow = document.getElementById('rowVolumeCounter');
      if (volRow) volRow.style.display = 'flex';
      if (typeof window.AndroidBridge.setVolumeKeyCounterEnabled === 'function') {
        window.AndroidBridge.setVolumeKeyCounterEnabled(!!state.volumeKeyCounter);
      }
    }

    applyTheme(state.theme);
    applyFontSize(state.fontSize);
    applyGender(state.gender);
    applyKeepScreenOn(state.keepScreenOn, false);
    renderIntention();
    renderAllCounters();
    renderQuranQuarter();
    renderDailySchedule();
    renderDailyExtras();
    renderCustomDeeds();
    renderTasbih();
    renderPersonalLists();
    renderCuratedDuas();
    renderCustomResources();
    const initialStep = Math.min(STEP_META.length, Math.max(1, Number(state.activeStep) || 1));
    expandStep(initialStep, false);
    renderHomeBadges();
    switchTab('home');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
