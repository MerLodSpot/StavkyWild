# Ставки — архітектура та план розробки

Робочий документ і специфікація. Джерело контенту — `docs/Stavky_prezentatsiya.md`.

Мета документа: щоб за ним можна було реалізувати сайт без додаткових питань, і щоб через півроку було зрозуміло, як він працює й куди дописувати нове.

---

## 1. Узгоджені рішення

| Питання | Рішення |
|---|---|
| Формат | Багатосторінковий сайт, lazy-роути на кожен розділ |
| Контент | Markdown-файли в репозиторії, конвертуються в HTML **на етапі збірки** |
| Мови | uk (основна), en, de. Спочатку повний uk, переклади — окремим етапом |
| GPS-координати | **Не публікуємо.** Точна точка лишається тільки в цій документації, у код сайту не потрапляє |
| Карта | Статичні супутникові знімки з підписами, без інтерактивних бібліотек |
| Стиль | Науковий польовий щоденник: стримана типографіка, землисті відтінки, акцент на тексті й фото |
| Розділ «План досліджень» | Написаний, але прихований через `published: false` у frontmatter |
| Хостинг | Firebase Hosting, статична збірка з prerender (SSG) |
| Фото | Перейменовуємо змістовно. Стиснення для вебу — на боці автора, пізніше |
| Фото 12.png | Не використовуємо (скріншот Google Maps із міткою — суперечить рішенню про координати) |

---

## 2. Технічний стек

Уже в проєкті: Angular 22 (standalone, signals), TypeScript 6, SCSS, Vitest, Prettier.

Додаємо **лише в `devDependencies`** (нуль ваги в браузерному бандлі):

| Пакет | Навіщо |
|---|---|
| `markdown-it` | Парсинг markdown на збірці |
| `markdown-it-container` | Шорткоди `::: hypothesis` |
| `markdown-it-anchor` | `id` заголовкам, зміст сторінки |
| `gray-matter` | Frontmatter |
| `chokidar` | Вотчер `content/` у dev-режимі |
| `concurrently` | `npm run dev` = вотчер + `ng serve` |

Додаємо в проєкт: `@angular/ssr` — виключно заради prerender (`outputMode: 'static'`), рантайм-сервера немає.

Зовнішніх UI-бібліотек, i18n-бібліотек, карт і рантайм-парсерів markdown **не додаємо**.

---

## 3. Контент: markdown → HTML на збірці

### 3.1 Робочий процес автора

Написати `.md` → закомітити. Усе. Ніяких правок коду, щоб додати розділ, абзац чи фото.

```
content/
  uk/
    overview.md
    geology.md
    flora.md
    fauna.md
    synthesis.md
    impact.md
    research.md        ← published: false
  en/                  ← етап 9
  de/                  ← етап 9
```

### 3.2 Чому не рантайм-рендеринг

`ngx-markdown` і подібне тягне парсер у бандл (+50 КБ), змушує фетчити контент у браузері, ускладнює prerender і показує помилки лише тоді, коли сторінку відкриє читач. Тут markdown — це **формат авторства, а не формат доставки**: у браузер їде готовий HTML.

Побічний наслідок, про який треба пам'ятати при реалізації: `innerHTML` не активує Angular-директиви, тому `NgOptimizedImage` на фото всередині markdown **не спрацює** — еквівалентну розмітку емітить скрипт збірки. `NgOptimizedImage` лишається там, де є справжні шаблони: hero і галерея.

### 3.3 Frontmatter

Обов'язкові поля — `title`, `description`, `slug`, `order`. Невідоме поле або пропущене обов'язкове — помилка збірки.

```yaml
---
title: 'Геологія: біле каміння та яма-«тріщина»'
description: Гіпотези про походження світлої пористої породи на ділянці
slug: geology
order: 2
hero: pit-outcrop            # id з реєстру фото; необов'язкове
published: true              # false → немає в роутах, меню, sitemap і prerender
updated: 2026-07-14
---
```

### 3.4 Шорткоди

Синтаксис `markdown-it-container`. Список **закритий**: невідомий шорткод валить збірку, щоб друкарська помилка не перетворилась на порожній блок у продакшені.

````markdown
::: hypothesis likelihood="70" title="Природний вихід вапнякової породи"
М'які ґрунти вимивались десятиліттями, тверда карбонатна порода лишалась оголеною.
:::

::: hypothesis likelihood="10" title="Старий кар'єр"
Малоймовірно: для кар'єру очікувані рівні краї та багато битого каменю.
:::

::: warning
Точні координати ділянки не публікуються свідомо.
:::

::: note
Неправильна форма каменю не суперечить версії про вапняк.
:::

::: checklist
- [ ] Тест оцтом — чи шипить
- [ ] Тест цвяхом — чи дряпається
- [x] Виміряти площу за супутником
:::

::: cross-section
Схема перерізу схилу — рендериться як SVG із текстовим описом.
:::

::: gallery
![Будівельне сміття серед трави](litter-construction)
![Побутове сміття серед квітучої луки](litter-household)
:::
````

Таблиці, цитати, списки, посилання — звичайний markdown. У вихідному документі багато таблиць (зони, види, підсумок впливу); вони рендеряться як справжні `<table>` з `<caption>` і `<th scope>`.

`likelihood` — ціле число 0–100, показується бейджем і дублюється текстом для скрінрідерів («імовірність приблизно 70 відсотків»).

### 3.5 Фото в markdown

Пишемо короткий **id з реєстру**, без шляхів і розмірів. Текст у дужках — це `alt`, у лапках — підпис під фото.

```markdown
![Панорама: ліворуч озеро, ближче — сухий схил із чебрецем](panorama "Фото 4 — червень 2026")
```

Скрипт збірки перетворює це на:

```html
<figure class="md-figure">
  <button type="button" class="md-figure__trigger" data-lightbox="panorama"
          aria-label="Відкрити фото на весь екран: Панорама…">
    <img src="/images/panorama.jpg" alt="Панорама: ліворуч озеро, ближче — сухий схил із чебрецем"
         width="1536" height="1152" loading="lazy" decoding="async">
  </button>
  <figcaption>Фото 4 — червень 2026</figcaption>
</figure>
```

Шлях, розміри, `srcset`, обгортку й лайтбокс підставляє скрипт із реєстру. Коли фото стиснуть і з'являться WebP-варіанти — міняється реєстр, markdown не чіпається.

### 3.6 Що валідує скрипт (усе це — помилка збірки, не рантайму)

- фото згадане в markdown, але його немає в реєстрі;
- у фото порожній або відсутній `alt`;
- frontmatter неповний, має невідоме поле або `slug`, що не збігається з іменем файлу;
- невідомий шорткод або невалідний `likelihood`;
- рівні заголовків стрибають (`##` одразу після `####`) — це ламає доступність;
- локаль `en`/`de` має сторінку, якої немає в `uk`, або навпаки (перевірка вмикається на етапі 9).

---

## 4. Контракти

Це форми даних, від яких залежить усе решта. Реалізація має їх дотримуватись.

### 4.1 Реєстр фото — `src/app/core/content/photos.registry.ts`

Пишеться руками, оновлюється при додаванні фото. Єдине місце, де живуть технічні дані зображень.

```ts
export interface PhotoAsset {
  readonly id: string;          // те, що пишемо в markdown: 'panorama'
  readonly file: string;        // '/images/panorama.jpg'
  readonly width: number;       // піксельні розміри оригіналу — без них
  readonly height: number;      // верстка стрибатиме при завантаженні
  readonly srcset?: readonly ImageVariant[];   // з'явиться після стиснення
}

export interface ImageVariant {
  readonly file: string;
  readonly width: number;
  readonly format: 'webp' | 'jpeg' | 'png';
}

export const PHOTOS: Record<string, PhotoAsset> = { /* … */ };
```

### 4.2 Сторінка — результат prebuild

```ts
export interface PageMeta {
  readonly slug: string;
  readonly locale: Locale;
  readonly title: string;
  readonly description: string;
  readonly order: number;
  readonly hero?: string;        // id фото
  readonly published: boolean;
  readonly updated: string;      // ISO-дата
}

export interface Heading {
  readonly id: string;           // для якорів і змісту
  readonly level: 2 | 3;
  readonly text: string;
}

export interface PageContent {
  readonly meta: PageMeta;
  readonly html: string;         // готовий HTML, вставляється через innerHTML
  readonly headings: readonly Heading[];
  readonly photoIds: readonly string[];   // усі фото сторінки — для лайтбокса
}
```

Генерується `src/app/core/content/generated/uk/geology.ts` → `export default { … } satisfies PageContent`.

### 4.3 Маніфест — `generated/manifest.ts`

З нього будуються роути, меню, sitemap і список для prerender. Містить **лише опубліковані** сторінки.

```ts
export const MANIFEST: Record<Locale, readonly PageMeta[]>;
```

### 4.4 Локалі

```ts
export type Locale = 'uk' | 'en' | 'de';
export const DEFAULT_LOCALE: Locale = 'uk';
export const LOCALE_NAMES: Record<Locale, string> = {
  uk: 'Українська', en: 'English', de: 'Deutsch',
};
```

---

## 5. Структура проєкту

```
content/                      ← markdown, джерело правди для тексту
scripts/
  build-content.mjs           markdown → HTML-модулі + маніфест + валідація
  watch-content.mjs           те саме у вотч-режимі для dev

src/app/
  core/
    models/                   Photo, PageMeta, PageContent, Heading, Locale
    content/
      photos.registry.ts      технічні дані фото (пишеться руками)
      generated/              ← результат prebuild, у .gitignore
    services/
      content.service.ts      lazy-import сторінки за (locale, slug)
      locale.service.ts       поточна мова, перемикання, збереження вибору
      lightbox.service.ts     стан галереї (сигнали)
      seo.service.ts          title, description, hreflang, OG-теги

  layout/
    header/                   навігація з маніфесту + перемикач мов
    footer/
    skip-link/

  shared/
    ui/
      markdown-page/          рендерить згенерований HTML + вішає лайтбокс
      table-of-contents/      із headings сторінки
      lightbox/               нативний <dialog>
      photo-card/             для галереї (тут працює NgOptimizedImage)
    styles/
      _markdown.scss          стилі згенерованого HTML і шорткодів

  features/
    page/                     ОДИН компонент на всі markdown-розділи
    gallery/                  збирається з реєстру фото, не з markdown
    not-found/

  styles/
    _tokens.scss
    _mixins.scss
```

Ключове: **сім feature-компонентів не потрібні**. Розділи не відрізняються нічим, крім тексту, а текст тепер приходить із markdown. Восьмий розділ = новий `.md`-файл, і більше нічого.

### 5.1 Як лайтбокс працює поверх innerHTML

Angular-директиви на вставленому HTML не працюють, тому `markdown-page` після рендеру робить DOM-enhancement: знаходить `button[data-lightbox]` у своєму хості й вішає обробник, який відкриває `LightboxService` з `photoIds` сторінки.

Важливо: кнопки вже є в згенерованому HTML, тому розмітка семантична й фокусована **до** будь-якого JS. Якщо enhancement не відпрацює, фото просто не відкриється на весь екран — сторінка лишається читабельною і доступною. Це деградація, а не поломка.

---

## 6. Маршрутизація та i18n

```
/                   → редирект на /uk
/:lang              → overview
/:lang/:slug        → сторінка з маніфесту (geology, flora, fauna, …)
/:lang/gallery      → галерея (окремий компонент, не з markdown)
```

- `:lang` і `:slug` валідуються резолвером за маніфестом; невідомі → 404, без тихого фолбеку.
- `published: false` — сторінки немає в маніфесті, отже немає ні в роутах, ні в меню, ні в sitemap, ні в prerender. Щоб опублікувати — змінити одне поле у frontmatter.
- Перемикач мов зберігає поточний розділ: `/uk/geology` → `/de/geology`. Це звичайні `<a>` з `hreflang`, працюють без JS.
- Вибір мови зберігається в `localStorage`; на `/` спрацьовує редирект на збережену або на `uk`.
- У бандл потрапляє лише та сторінка й та мова, яку читають зараз (динамічний імпорт → окремий чанк).

---

## 7. Зображення

На час розробки працюємо з оригіналами як є (~13 МБ). Стиснення й WebP автор робить пізніше; реєстр до цього готовий — заповниться поле `srcset`, markdown не зміниться.

**Перейменування** (поточна нумерація плутана — `6.jpg` і `6.png` це різні фото):

| Зараз | Стане | id в markdown | Що на фото |
|---|---|---|---|
| `4.jpg` | `panorama.jpg` | `panorama` | Загальна панорама урочища |
| `5.jpg` | `limestone-sample.jpg` | `limestone-sample` | Зразок білого пористого каменю |
| `6.png` | `pit-outcrop.png` | `pit-outcrop` | Яма з виходом великого світлого каменю |
| `1.jpg` | `vegetation-1.jpg` | `vegetation-1` | Рослинність у місці знахідки мушель |
| `2.jpg` | `vegetation-2.jpg` | `vegetation-2` | Те саме, друге фото |
| `3.jpg` | `snail-shells.jpg` | `snail-shells` | Скупчення мушель равликів |
| `7.jpg` | `litter-construction.jpg` | `litter-construction` | Будівельне сміття |
| `6.jpg` | `litter-household.jpg` | `litter-household` | Побутове сміття серед луки |
| `8.jpg` | `tires-in-pit.jpg` | `tires-in-pit` | Шини в ямі |
| `9.png` | `map-satellite.png` | `map-satellite` | Супутниковий знімок території |
| `10.png` | `map-boundaries.png` | `map-boundaries` | Межі та площа (≈4,49 га) |
| `11.png` | `map-finds.png` | `map-finds` | Карта знахідок |
| `12.png` | — | — | Не використовується |

Оригінали лишаються в `docs/` як архів. У `public/images/` кладемо перейменовані копії.

---

## 8. Дизайн-токени

Попередня палітра, остаточно перевіряється на контраст на етапі 3. Усі пари з текстом мають давати щонайменше 4.5:1.

| Токен | Значення | Роль |
|---|---|---|
| `--color-paper` | `#FAF7F2` | Тло |
| `--color-ink` | `#1C1A17` | Основний текст |
| `--color-muted` | `#5C5852` | Підписи, метадані |
| `--color-sage` | `#4A5D45` | Акцент, посилання, заголовки |
| `--color-limestone` | `#D9D2C5` | Межі, тло карток |
| `--color-clay` | `#8C5A3B` | Попередження, бейджі гіпотез |

Типографіка: **serif для прози** (системний стек — Charter, Georgia), sans для інтерфейсу. Веб-шрифти не підключаємо — це вага й ще один зовнішній запит. Ширина колонки тексту — 65–75 символів.

Темна тема — поки що ні (див. відкриті питання).

---

## 9. Доступність (WCAG AA — обов'язкова умова)

- Семантичні лендмарки, коректна ієрархія заголовків (скрипт стежить, щоб рівні не стрибали), skip-link.
- `alt` обов'язковий — фото без опису валить збірку.
- Лайтбокс — нативний `<dialog>`: focus trap, повернення фокуса на кнопку-джерело, Esc, навігація стрілками.
- `prefers-reduced-motion` вимикає анімації.
- Схема перерізу схилу — SVG із `role="img"` і текстовим описом, а не ASCII в `<pre>`.
- Бейдж імовірності гіпотези дублюється текстом для скрінрідерів.
- Перевірка axe на кожному маршруті в тестах (етап 8).

---

## 10. Збірка, конфіги, деплой

### 10.1 npm-скрипти

```json
{
  "content:build": "node scripts/build-content.mjs",
  "content:watch": "node scripts/watch-content.mjs",
  "dev": "concurrently \"npm:content:watch\" \"ng serve\"",
  "prebuild": "npm run content:build",
  "pretest": "npm run content:build",
  "build": "ng build",
  "deploy": "npm run build && firebase deploy --only hosting"
}
```

`prebuild` і `pretest` гарантують, що згенерований контент завжди свіжий — забути перегенерувати неможливо.

### 10.2 Prerender

`angular.json`: `"outputMode": "static"`. Параметризовані роути (`/:lang/:slug`) прередеряться через `app.routes.server.ts` — `RenderMode.Prerender` + `getPrerenderParams`, який читає маніфест. Тобто список сторінок для prerender ніде не дублюється: він виводиться з контенту.

Побічний результат — `sitemap.xml` і `robots.txt` генеруються з того самого маніфесту.

### 10.3 Firebase Hosting — `firebase.json`

```json
{
  "hosting": {
    "public": "dist/StavkyWild/browser",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }],
    "headers": [
      { "source": "**/*.@(js|css|woff2)",
        "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
      { "source": "**/*.@(jpg|png|webp)",
        "headers": [{ "key": "Cache-Control", "value": "public, max-age=604800" }] },
      { "source": "/index.html",
        "headers": [{ "key": "Cache-Control", "value": "no-cache" }] }
    ]
  }
}
```

Хешовані ассети кешуються назавжди, `index.html` — ніколи. Rewrite потрібен для прямих заходів на `/uk/geology`.

---

## 11. Тестування

| Що | Чим |
|---|---|
| Скрипт збірки контенту | Vitest: кожне правило валідації має тест на позитивний і негативний випадок |
| Шорткоди | Snapshot-тести згенерованого HTML |
| Сервіси | Vitest: content, locale, lightbox |
| Компоненти | Smoke-тести рендеру + поведінка лайтбокса (фокус, Esc) |
| Доступність | axe на кожному маршруті |
| Продуктивність | Lighthouse на зібраній статиці |

---

## 12. Розкладка вихідного документа по файлах

Як `docs/Stavky_prezentatsiya.md` перетворюється на `content/uk/*.md`:

| Розділ джерела | Файл | Примітки |
|---|---|---|
| Вступ, 1 «Загальний вигляд», 1.1 карти, 1.2 карта знахідок | `overview.md` | Координати **вирізаємо**. Площа й дата фото — окремими бейджами |
| 2 «Геологія» | `geology.md` | Гіпотези → `::: hypothesis`, тести → `::: checklist`, ASCII-схема → `::: cross-section` |
| 3 «Рослинний світ» | `flora.md` | Таблиця видів лишається таблицею; 3.3 «що пошукати» → список |
| 4 «Тваринний світ» | `fauna.md` | Чотири гіпотези → `::: hypothesis` |
| 5 «Синтез» | `synthesis.md` | Короткий розділ, висновок |
| 6 «Антропогенний вплив» | `impact.md` | Фото сміття → `::: gallery`; підсумкова таблиця лишається |
| 7 «План досліджень» | `research.md` | `published: false` |
| 8 «Джерела фотографій» | — | Не переносимо, його роль виконує галерея |

---

## 13. Порядок робіт

| # | Етап | Результат |
|---|---|---|
| 1 | Медіа | Перейменовані фото в `public/images/`, `photos.registry.ts` із розмірами |
| 2 | Конвеєр контенту | `build-content.mjs`: markdown → модулі, маніфест, шорткоди, валідація, вотчер + тести |
| 3 | Фундамент | Моделі, дизайн-токени, глобальні стилі, `_markdown.scss` |
| 4 | Роутинг і layout | Локалі, резолвери за маніфестом, lazy-роути, header/footer/skip-link, перемикач мов |
| 5 | Контент uk | Презентація розкладена на 7 `.md` за таблицею з розділу 12 |
| 6 | Сторінка й галерея | `page`-компонент, зміст, галерея, лайтбокс |
| 7 | SEO і деплой | Prerender, hreflang, sitemap, `firebase.json` |
| 8 | Якість | Тести, axe-аудит усіх маршрутів, Lighthouse |
| 9 | Переклади | `content/en/`, `content/de/` — після затвердження uk |

---

## 14. Як додати щось потім

- **Новий абзац, факт, результат тесту** → правка `.md`, коміт.
- **Нове фото** → покласти в `public/images/`, додати запис у `photos.registry.ts` (id, файл, розміри), згадати `![alt](id)` у markdown.
- **Новий розділ** → створити `content/uk/новий.md` із frontmatter. Роут, пункт меню, sitemap і prerender з'являться самі.
- **Опублікувати план досліджень** → `published: true` у `research.md`.
- **Стиснути фото** → замінити файли в `public/images/`, заповнити `srcset` у реєстрі. Markdown не чіпається.
- **Нова мова** → додати локаль у `Locale`, створити `content/xx/` з тими самими slug'ами. Скрипт перевірить паритет.

---

## 15. Відкриті питання (не блокують старт)

- Домен для Firebase Hosting.
- Темна тема — робимо чи ні.
- Чи потрібен спосіб надіслати нове спостереження (форма / пошта). Поки що ні.
