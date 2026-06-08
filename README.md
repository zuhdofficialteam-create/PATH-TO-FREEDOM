<div align="center">

<img src="assets/icons/zuhd-logo.png" alt="ZUHD Essence" width="90" height="90" />

# zuhd-essence-app

### مسار التحرر — ZUHD Essence

**برنامج علمي إسلامي لتحرير الإرادة خلال ٣٠ يوماً**

*A science-backed Islamic self-liberation program — 30 days, zero servers, full privacy.*

---

![Version](https://img.shields.io/badge/version-9.0.0-C9A84C?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-2ABFA3?style=flat-square)
![Offline](https://img.shields.io/badge/offline-100%25-4CAF80?style=flat-square)
![No Server](https://img.shields.io/badge/servers-none-E85C5C?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-ready-C9A84C?style=flat-square)
![i18n](https://img.shields.io/badge/i18n-AR%20%7C%20EN-2ABFA3?style=flat-square)
![Encryption](https://img.shields.io/badge/encryption-AES--GCM-4CAF80?style=flat-square)

</div>

---

## ✨ نظرة عامة — Overview

**مسار التحرر** هو تطبيق ويب من صفحة واحدة (SPA) يعمل بالكامل في المتصفح — بدون خوادم، بدون سحابة، بدون تتبع. يجمع بين علم النفس السلوكي (حلقة الدوبامين) والمنهج الإسلامي في برنامج شخصي من 9 مراحل يمتد 30 يوماً.

> **Freedom Path** is a fully offline SPA that fuses behavioral psychology with Islamic spirituality into a structured, privacy-first 30-day personal liberation program.

---

## 🔐 الأمان والخصوصية — Security & Privacy

| الميزة | التفاصيل |
|---|---|
| **التشفير** | AES-GCM 256-bit عبر Web Crypto API |
| **التخزين** | IndexedDB محلي — لا يغادر الجهاز |
| **الخوادم** | لا يوجد backend أو API خارجي |
| **الصور** | تُحوَّل إلى thumbnail 300×300 وتُخزَّن محلياً |
| **التصدير** | ملف `.zuhd` مشفّر اختيارياً مع checksum |
| **CSP** | Content-Security-Policy صارم — بدون inline scripts |

---

## 🗺️ مراحل البرنامج — Program Stages

```
١ البداية والالتزام  →  ٢ التشخيص الصادق  →  ٣ علم الدوبامين
        ↓
٤ خطة الاستبدال  →  ٥ المتتبع اليومي  →  ٦ تحصين البيئة
        ↓
٧ صفحة الإنقاذ  →  ٨ شبكة الـ٣٠ يوم  →  ٩ التقرير والخريطة
```

---

## ⚡ المميزات — Features

- **🧠 علم الدوبامين** — خريطة حلقة الإدمان + أدوات كسرها
- **📊 متتبع عادات أسبوعي** — شبكة تفاعلية قابلة للتخصيص
- **📅 شبكة الـ30 يوم** — تظليل الأيام مع streak وإحصاءات حية
- **🗺️ خريطة شخصية تفاعلية** — canvas قابل للتكبير والتحميل بجودة 4K
- **🏆 نظام نقاط وشارات** — 6 شارات + 9 إنجازات + مستويات XP
- **🚪 أبواب التطوير الشخصي** — جسد · عقل · روح · طاعة الله + أبواب مخصصة
- **✍️ مدونة شخصية** — تأملات يومية ومتابعة مستمرة
- **🆘 صفحة الإنقاذ** — بروتوكول 5 خطوات فورية للعودة بعد الانتكاسة
- **🌐 ثنائي اللغة** — عربي / إنجليزي مع تبديل فوري
- **🎨 4 ثيمات** — داكن · فاتح · أزرق · أخضر
- **📱 PWA** — قابل للتثبيت على الموبايل ويعمل offline
- **💾 تصدير/استيراد ذكي** — ملف `.zuhd` يشمل الصورة الشخصية وكامل البيانات

---

## 🏗️ هيكل المشروع — Project Structure

```
zuhd-essence-app/
├── index.html                  # SPA shell + lock screen (critical CSS inline)
├── manifest.json               # PWA manifest
├── sw.js                       # Service Worker — offline caching
│
├── css/
│   ├── auth.css                # شاشة القفل
│   ├── base.css                # reset + utilities
│   ├── components.css          # بطاقات، أزرار، toast، badges
│   ├── layout.css              # sidebar، controls-box، main
│   ├── pages.css               # تخطيط كل صفحة
│   ├── themes.css              # 4 ثيمات (CSS variables)
│   ├── fonts.css               # Cairo + Amiri (self-hosted)
│   └── responsive.css          # mobile breakpoints
│
├── js/
│   ├── main.js                 # entry point
│   ├── app-core.js             # bootstrapper
│   ├── core/
│   │   ├── config.js           # ثوابت + DEFAULT_STATE
│   │   ├── crypto-service.js   # AES-GCM + PBKDF2
│   │   ├── storage-manager.js  # IndexedDB wrapper
│   │   ├── state-manager.js    # حالة التطبيق + autosave
│   │   ├── auth-service.js     # lock/unlock + password hashing
│   │   └── event-bus.js        # pub/sub داخلي
│   └── modules/
│       ├── export-import.js    # تصدير/استيراد .zuhd
│       ├── photo-handler.js    # رفع الصور + thumbnail
│       ├── i18n.js             # نظام الترجمة
│       ├── gamification.js     # XP + badges + levels
│       ├── map-renderer.js     # خريطة canvas تفاعلية
│       ├── grid30-module.js    # شبكة الـ30 يوم
│       ├── tracker-module.js   # متتبع العادات الأسبوعي
│       ├── gates-module.js     # أبواب التطوير الشخصي
│       ├── blog-module.js      # المدونة الشخصية
│       ├── profile.js          # صفحة الملف الشخصي
│       ├── rescue-steps.js     # بروتوكول الإنقاذ
│       ├── checklists.js       # قوائم التحصين
│       ├── settings-module.js  # الإعدادات + beforeunload
│       ├── ui-controller.js    # تنقل الصفحات + sidebar
│       ├── ui-progress.js      # شريط التقدم + XP bar
│       └── particles.js        # خلفية الجسيمات
│
├── locales/
│   ├── ar.json                 # 120+ مفتاح ترجمة — عربي
│   └── en.json                 # 120+ مفتاح ترجمة — English
│
├── assets/
│   ├── icons/zuhd-logo.png     # شعار التطبيق
│   └── fonts/                  # Cairo + Amiri (woff2، self-hosted)
│
└── tests/
    ├── auth-service.test.js
    ├── crypto-service.test.js
    ├── event-bus.test.js
    └── state-manager.test.js
```

---

## 🚀 البدء السريع — Quick Start

### المتطلبات

- Node.js `>= 18.0.0`
- npm أو yarn

### التثبيت والتشغيل

```bash
# استنساخ المستودع
git clone https://github.com/YOUR_USERNAME/zuhd-essence-app.git
cd zuhd-essence-app

# تثبيت الاعتماديات (dev فقط — لا يوجد runtime dependencies)
npm install

# تشغيل بيئة التطوير
npm run dev
# → http://localhost:5173
```

### البناء للإنتاج

```bash
npm run build      # ينتج مجلد dist/
npm run preview    # معاينة build الإنتاج محلياً
```

### الاختبارات

```bash
npm test           # تشغيل جميع الاختبارات
npm run test:ui    # واجهة Vitest التفاعلية
npm run coverage   # تقرير التغطية
```

### الـ Linting والتنسيق

```bash
npm run lint       # ESLint
npm run lint:fix   # إصلاح تلقائي
npm run format     # Prettier
```

---

## 🛠️ Stack التقني — Tech Stack

| الطبقة | التقنية |
|---|---|
| **Core** | Vanilla JS (ES Modules) — بدون frameworks |
| **Build** | Vite 5 |
| **Testing** | Vitest + jsdom |
| **Crypto** | Web Crypto API (AES-GCM 256 + PBKDF2) |
| **Storage** | IndexedDB (custom wrapper) |
| **Fonts** | Cairo + Amiri — self-hosted woff2 |
| **PWA** | Service Worker + Web App Manifest |
| **Linting** | ESLint + Prettier |

---

## 📦 تنسيق ملف التصدير — Export Format (`.zuhd`)

```json
{
  "version": 9,
  "exportedAt": "2025-01-01T00:00:00.000Z",
  "appName": "مسار التحرر - ZUHD Essence",
  "checksum": "<sha256 of state>",
  "encrypted": false,
  "state": {
    "userName": "...",
    "lang": "ar",
    "theme": "dark",
    "thirtyDays": {},
    "trackerData": {},
    "gates": {},
    "blogEntries": [],
    "unlockedBadges": [],
    "_photoBase64": "<base64 jpeg thumbnail>"
  }
}
```

> عند اختيار التشفير، يُستبدل حقل `state` بـ `ciphertext + iv + saltB64`.

---

## 🤝 المساهمة — Contributing

المساهمات مرحب بها! يرجى اتباع الخطوات التالية:

1. Fork المستودع
2. أنشئ branch جديداً: `git checkout -b feature/your-feature-name`
3. أجرِ التعديلات مع الحفاظ على:
   - عدم استخدام `innerHTML` — استخدم `createElement` / `textContent`
   - احترام سياسة CSP (بدون inline styles في HTML)
   - إضافة مفاتيح الترجمة في `ar.json` و `en.json` معاً
4. تأكد من نجاح الاختبارات: `npm test`
5. افتح Pull Request مع وصف واضح

---

## 📄 الرخصة — License

```
MIT License — © 2026 ZUHD Essence
```

---

## 🔗 روابط — Links

<div align="center">

[![LinkedIn](https://img.shields.io/badge/LinkedIn-ZUHD_Essence-0077B5?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/zuhd-essence-b631393b1/)
[![YouTube](https://img.shields.io/badge/YouTube-@zuhdmind-FF0000?style=flat-square&logo=youtube)](https://www.youtube.com/@zuhdmind)
[![Instagram](https://img.shields.io/badge/Instagram-@zuhdessence-E4405F?style=flat-square&logo=instagram)](https://www.instagram.com/zuhdessence/)
[![X](https://img.shields.io/badge/X-@ZEssence3538-000000?style=flat-square&logo=x)](https://x.com/ZEssence3538)

</div>

---

<div align="center">

**مسار التحرر · ZUHD Essence**

*الدوبامين الإسلامي — من الوعي إلى التغيير*

</div>
