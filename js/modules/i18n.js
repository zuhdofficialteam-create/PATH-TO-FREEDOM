/**
 * i18n.js — وحدة الترجمة v9.0 (عربي فقط)
 * اللغة العربية هي اللغة الوحيدة في التطبيق
 */

const TRANSLATIONS = {
  welcome_msg: '🌙 مرحباً — مسارك بدأ الآن',
  step: 'الخطوة',
  undo: '↩ تم الإلغاء',
  mark_today: 'ظلّل اليوم',
  saved_toast: '✅ تم الحفظ التلقائي',
  import_success: '📂 تم الاستيراد بنجاح!',
  import_error: '⚠️ ملف غير صالح',
  import_json_only: '⚠️ يُسمح فقط بملفات JSON',
  grid_reset_confirm: 'هل تريد إعادة تعيين الشبكة؟',
  grid_reset_done: '🔄 تم إعادة التعيين',
  grid_already_marked: '✓ اليوم مظلّل',
  photo_uploaded: '📷 تم رفع الصورة!',
  photo_error: '⚠️ فشل رفع الصورة',
  photo_processing: '⏳ جارٍ المعالجة…',
  photo_hint: 'انقر للتغيير',
  days_done: 'أيام مكتملة',
  days_left: 'متبقية',
  streak_label: 'أيام متتالية',
  completion: 'الإنجاز',
  level_up: 'مستوى جديد!',
  badge_new: 'شارة جديدة!',
  new_level_msg: 'أصبحت',
  profile_back: 'رجوع',
  weekly_score: 'النقاط الأسبوعية',
  gate_note_saved: '✅ تم حفظ ملاحظتك',
  blog_saved: '✅ تم حفظ التدوينة',
  daily_saved: '✅ تم تسجيل يومك',
  export_done: '📦 تم التصدير بنجاح',
  export_password_q: 'هل تريد تشفير ملف النسخ الاحتياطي بكلمة مرور؟',
  export_password_enter: 'أدخل كلمة مرور للملف:',
  export_fail: '⚠️ فشل التصدير',
  import_password_enter: 'أدخل كلمة مرور ملف النسخ الاحتياطي:',
  import_wrong_password: 'كلمة المرور غير صحيحة أو الملف تالف',
  import_no_data: 'لم يتم العثور على بيانات في الملف',
  import_not_backup: 'الملف لا يبدو نسخة احتياطية صالحة من مسار التحرر',
  import_tampered: '⚠️ تحذير: تم اكتشاف تلاعب في الملف',
  import_fail: '⚠️ فشل الاستيراد',
  clear_data_confirm: 'هل أنت متأكد تمامًا من مسح جميع بياناتك؟\n\nسيتم حذف:\n• جميع تقدمك وإنجازاتك\n• صورتك الشخصية\n• إعداداتك وكلمة المرور\n• بيانات الجلسة بالكامل\n\nهذا الإجراء لا يمكن التراجع عنه!',
  clear_data_confirm2: 'تأكيد أخير: سيتم حذف جميع بياناتك بشكل نهائي. اضغط موافق للمتابعة.',
  clear_data_done: '✅ تم مسح جميع البيانات',
  clear_data_fail: '⚠️ فشل مسح البيانات',
  blog_export_done: '📄 تم تصدير المدونة',
  blog_import_done: '📂 تم استيراد المدونة',
  blog_import_error: '⚠️ فشل استيراد المدونة',
  daily_export_done: '📄 تم تصدير اليوميات',
  daily_import_done: '📂 تم استيراد اليوميات',
  triggers_export_done: '🗺️ تم تصدير خريطة المحفزات',
  triggers_import_done: '🗺️ تم استيراد خريطة المحفزات',
  triggers_import_error: '⚠️ فشل استيراد المحفزات',
  nav_group_start: 'البداية والوعي',
  nav_group_action: 'التغيير والعمل',
  nav_group_sustain: 'الاستمرار والانتصار',
  nav_1: 'البداية والالتزام',
  nav_2: 'التشخيص الصادق',
  nav_3: 'علم الدوبامين',
  nav_4: 'خطة الاستبدال',
  nav_5: 'المتتبع اليومي',
  nav_6: 'تحصين البيئة',
  nav_7: 'صفحة الإنقاذ',
  nav_8: 'شبكة الـ٣٠ يوم',
  nav_9: 'التقرير والخريطة',
  progress_label: 'تقدمك في المسار',
  hero_badge: 'مسار علمي + إسلامي مدمج · ٣٠ يوماً',
  hero_title: 'مسار التحرر',
  hero_tagline: 'من الوعي إلى التغيير — خطوة بخطوة',
  btn_start: 'ابدأ رحلتك الآن ←',
  prev: 'السابق',
  next: 'التالي',
  controls_theme: 'الثيم',
  profile_btn_label: 'الملف الشخصي',
  footer_tagline: 'الدوبامين الإسلامي — من الوعي إلى التغيير',
  footer_science: '🧠 مبني على علم النفس السلوكي',
  footer_islam: '📖 وفق المنهج الإسلامي',
  footer_copy: 'جميع الحقوق محفوظة © ZUHD Essence 2025',
  storage_export: 'تصدير الجلسة',
  storage_import: 'استيراد الجلسة',
  storage_saved: '✅ تم الحفظ',
  storage_loaded: '📂 تم التحميل',
  profile_import_session: 'استيراد الجلسة',
  profile_clear_data: 'مسح البيانات',
  profile_total_points: 'إجمالي النقاط',
  profile_streak: 'أيام متتالية',
  profile_pages: 'الصفحات المكتملة',
  profile_days_done: 'أيام مكتملة',
  profile_progress_title: 'مستوى التقدم',
  profile_grid_title: 'شبكة التتبع — ٣٠ يوم',
  profile_daily_title: 'المتابعة اليومية',
  profile_blog_title: 'مدونتك الشخصية',
  profile_badges: 'الشارات المكتسبة',
  profile_no_badges: 'لم تكسب شارات بعد — استمر في رحلتك!',
  profile_personal_info: 'المعلومات الشخصية',
  profile_reason: 'دافع التغيير',
  profile_keyword: 'الكلمة المفتاحية',
  profile_warn: 'علامة التحذير',
  profile_start_date: 'تاريخ البداية',
  profile_triggers_map: 'خريطة المحفزات',
  profile_time_triggers: 'محفزات الوقت',
  profile_place_triggers: 'محفزات المكان',
  profile_blog_empty: 'لا تدوينات بعد — اكتب أولى أفكارك!',
  gate_log_empty: 'لا يوميات بعد — سجّل يومك الأول!',
  daily_note_placeholder: 'كيف حالك اليوم؟ ما الذي حدث؟',
  blog_write_placeholder: 'اكتب تأملاتك اليوم...',
  daily_save_btn: 'تسجيل اليوم',
  blog_save_btn: 'حفظ',
  lock_password_placeholder: 'كلمة مرور قوية (4 أحرف على الأقل)',
  lock_features: '🔐 تشفير عسكري · 📵 بلا خوادم · 🧠 علم نفس + روحانية',
  profile_blog_export: 'تصدير المدونة',
  profile_blog_import: 'استيراد المدونة',
  profile_daily_export: 'تصدير اليوميات',
  profile_daily_import: 'استيراد اليوميات',
  profile_triggers_export: 'تصدير المحفزات',
  profile_triggers_import: 'استيراد المحفزات',
  map_download: 'تحميل الخريطة',
  map_hd: 'جودة عالية',
};

export const i18n = {
  load() {
    this.applyAll();
    return Promise.resolve();
  },

  init() {
    document.documentElement.lang = 'ar';
    document.documentElement.dir  = 'rtl';
  },

  setLang() { this.applyAll(); },

  t(key) {
    return TRANSLATIONS[key] ?? key;
  },

  get lang()  { return 'ar'; },
  get isRTL() { return true; },

  applyAll() {
    document.querySelectorAll('[data-i18n]').forEach(elem => {
      const key = elem.getAttribute('data-i18n');
      const tr  = this.t(key);
      if (tr && tr !== key) elem.textContent = tr;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(elem => {
      const key = elem.getAttribute('data-i18n-aria');
      const tr  = this.t(key);
      if (tr && tr !== key) elem.setAttribute('aria-label', tr);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(elem => {
      const key = elem.getAttribute('data-i18n-placeholder');
      const tr  = this.t(key);
      if (tr && tr !== key) elem.setAttribute('placeholder', tr);
    });
  },
};
