/**
 * app-core.js — الوحدة الرئيسية v11.0 (عربي فقط + ميزات ملف شخصي موسّعة)
 * يُحمَّل بعد فتح القفل فقط — لا تأثير على التحميل الأولي
 */

import { StateManager }     from './core/state-manager.js';
import { EventBus }         from './core/event-bus.js';
import { EVENTS }           from './core/config.js';
import { AUTH_EVENTS, lockApp } from './core/auth-service.js';
import { i18n }             from './modules/i18n.js';
import { initUI, showPage, initTheme, initLang, startMotivationalMessages } from './modules/ui-controller.js';
import { buildTracker }     from './modules/tracker-module.js';
import { buildGrid, setStartDate } from './modules/grid30-module.js';
import { buildChecklists }  from './modules/checklists.js';
import { buildRescueSteps } from './modules/rescue-steps.js';
import { initPhotoUpload }  from './modules/photo-handler.js';
import { initInputSync, restoreInputs } from './modules/input-sync.js';
import { updatePointsDisplay, renderBadges, checkBadges } from './modules/gamification.js';
import { updateProgress }   from './modules/ui-progress.js';
import { whenIdle }         from './utils/throttle.js';
import { $ }                from './utils/dom-utils.js';
import { initProfile, openProfile, closeProfile,
         exportBlog, importBlog,
         exportDailyFollowUp, importDailyFollowUp,
         exportTriggers, importTriggers,
         downloadMapHD } from './modules/profile.js';
import { buildGates, initCustomGateForm } from './modules/gates-module.js';
import { initBlog, renderBlog, renderDailyFollowUp } from './modules/blog-module.js';
import { initExportImport } from './modules/export-import.js';
import { initSettings } from './modules/settings-module.js';
import { MapRenderer }  from './modules/map-renderer.js';

window._grid30 = { setStartDate };

export async function initApp() {
  // ١. تهيئة الحالة
  await StateManager.init();
  const s = StateManager.get();

  // ٢. اللغة العربية دائماً
  i18n.init();
  await i18n.load();
  initTheme();
  initLang();

  // ٣. ربط UI
  initUI();
  initProfile();
  initExportImport();
  initSettings();

  // ٤. بناء المكونات
  requestAnimationFrame(() => {
    buildTracker();
    buildGrid();
    buildChecklists();
    buildRescueSteps();
    buildGates();
    initCustomGateForm();
  });

  // ٥. استعادة البيانات
  restoreInputs();
  initInputSync();
  initPhotoUpload();

  // ٦. المدونة والمتابعة
  initBlog();
  renderBlog('profile-blog-entries');
  renderDailyFollowUp('profile-daily-entries');

  // ٧. تحديث النقاط والتقدم
  updatePointsDisplay();
  updateProgress();
  renderBadges();
  checkBadges();

  // ٨. علامات nav
  s.completedPages.forEach(p => $(`nc-${p}`)?.classList.add('done'));

  // ٩. تهيئة الخريطة التفاعلية — lazy بعد بناء DOM بالكامل
  requestAnimationFrame(() => {
    MapRenderer.init();

    // تحديث الخريطة عند الانتقال لصفحة 9 (خريطة المسار)
    EventBus.on(EVENTS.PAGE_CHANGED, (pageNum) => {
      if (pageNum === 9) {
        requestAnimationFrame(() => MapRenderer.refresh());
      }
    });

    // تحديث الخريطة عند تغيير بيانات المستخدم
    EventBus.on(EVENTS.STATE_CHANGED, () => MapRenderer.refresh());
  });

  // تحديث حجم الخريطة عند تغيير النافذة
  window.addEventListener('resize', MapRenderer.handleResize, { passive: true });

  // ✅ FIX: تحديث cache الإحصاء في localStorage لشاشة القفل
  // (حتى تُعرض الـ streak والأيام النظيفة قبل فتح القفل)
  function _syncStatsCache() {
    try {
      const s = StateManager.get();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let streak = 0, cleanDays = 0;
      const thirtyDays = s.thirtyDays || {};
      // احسب streak
      let cursor = new Date(today);
      while (true) {
        const key = cursor.toISOString().split('T')[0];
        if (thirtyDays[key]) { streak++; cursor.setDate(cursor.getDate() - 1); }
        else break;
      }
      // احسب الأيام النظيفة (إجمالي)
      cleanDays = Object.values(thirtyDays).filter(Boolean).length;
      localStorage.setItem('masar-stats-cache', JSON.stringify({ streak, cleanDays }));
    } catch (_) {}
  }
  _syncStatsCache(); // مرة عند الفتح
  EventBus.on(EVENTS.STATE_CHANGED, _syncStatsCache); // وعند كل تغيير

  // ١٠. الانتقال للصفحة المحفوظة
  showPage(s.currentPage > 1 ? s.currentPage : 1);

  // ١٠. ربط أزرار ملف شخصي — مدونة
  _bindProfileBtn('btn-export-blog', async () => {
    exportBlog();
    EventBus.emit(EVENTS.TOAST, i18n.t('blog_export_done'));
  });

  _bindProfileBtn('btn-import-blog', async () => {
    try {
      const count = await importBlog();
      renderBlog('profile-blog-entries');
      EventBus.emit(EVENTS.TOAST, `${i18n.t('blog_import_done')} (${count})`);
    } catch (e) {
      if (e.message !== 'Cancelled') EventBus.emit(EVENTS.TOAST, i18n.t('blog_import_error'));
    }
  });

  // ١١. ربط أزرار اليوميات
  _bindProfileBtn('btn-export-daily', async () => {
    exportDailyFollowUp();
    EventBus.emit(EVENTS.TOAST, i18n.t('daily_export_done'));
  });

  _bindProfileBtn('btn-import-daily', async () => {
    try {
      const count = await importDailyFollowUp();
      renderDailyFollowUp('profile-daily-entries');
      EventBus.emit(EVENTS.TOAST, `${i18n.t('daily_import_done')} (${count})`);
    } catch (e) {
      if (e.message !== 'Cancelled') EventBus.emit(EVENTS.TOAST, i18n.t('triggers_import_error'));
    }
  });

  // ١٢. ربط أزرار خريطة المحفزات
  _bindProfileBtn('btn-export-triggers', async () => {
    exportTriggers();
    EventBus.emit(EVENTS.TOAST, i18n.t('triggers_export_done'));
  });

  _bindProfileBtn('btn-import-triggers', async () => {
    try {
      await importTriggers();
      EventBus.emit(EVENTS.TOAST, i18n.t('triggers_import_done'));
    } catch (e) {
      if (e.message !== 'Cancelled') EventBus.emit(EVENTS.TOAST, i18n.t('triggers_import_error'));
    }
  });

  // ١٣. زر تحميل الخريطة بجودة عالية
  _bindProfileBtn('btn-download-map-hd', () => {
    downloadMapHD(3);
    EventBus.emit(EVENTS.TOAST, '🖼️ جارٍ تحميل الخريطة...');
  });
}

function _bindProfileBtn(id, handler) {
  document.getElementById(id)?.addEventListener('click', handler);
}
