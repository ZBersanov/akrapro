# Akrapro — передача контекста в новый чат

Дата: 2026-12-07. Проект: `C:\Users\Zaur\akrapro`.

## Коротко

- Next.js 16.5, статический экспорт (`out/`), React 19, Tailwind, Motion.
- Dev: **http://localhost:3100** (`npm run dev`).
- Preview: **http://localhost:4300** (`npm run build && npm start`).
- Порт 3000 специально больше не используется: через контейнер/туннель он отдавал старый HTML.
- WordPress CMS: **https://cms.akrapro.ru**.
- Эндпоинт контента: **https://cms.akrapro.ru/wp-json/akrapro/v1/content**.
- Блокер «файл плагина не найден» **закрыт**: причина — ZIP с обратными слешами; пересобран `npm run wp:pack`, установлена одна копия 1.0.2.

## Что уже сделано в коде

### Контент и секции

- Удалены секции **«Студия»** и **«Процесс»** со страницы.
- Из меню/футера убран пункт «Студия».
- Порядок секций: Hero → Services → Portfolio → Media → School → Contacts.
- Секция «Преимущества» удалена полностью: компонент, данные и поля в WordPress.
- Файлы `components/manifesto.tsx` и `components/process.tsx` остались, но не используются.

### Медиа

- Все динамические картинки идут через `components/media-image.tsx`:
  `<picture>` + WebP + `srcSet`/`sizes` + `width`/`height`.
- Плагин WordPress 1.2.0+ генерирует WebP для оригинала и всех размеров,
  отдаёт `webpSrcSet`, `srcSet`, `sizes` и размеры в JSON.
- Для старых загрузок WebP создаётся пакетно при сохранении формы.
- Видео — только YouTube (обложки локальные); тяжёлые MP4 в WordPress не
  загружаем.

### Автодеплой

- Плагин 1.2.0+ шлёт webhook блокирующе, сохраняет HTTP-код и показывает
  статус в **Настройки → Akrapro Content → Деплой**.
- Есть кнопка «Проверить вебхук и запустить деплой».
- GitHub cron — только страховка; основной триггер — webhook.

### Баг с обновлением/кэшем

- HTML отдаётся с `Cache-Control: no-store, max-age=0, must-revalidate`.
- `/_next/static/*` — `immutable`.
- `scripts/serve.mjs`: ETag/304, HEAD, защита от path traversal, security-заголовки.
- `public/_headers` и `public/.htaccess` — правила для хостинга.
- Убрано скрытие контента до гидратации:
  - `Reveal` не скрывает opacity;
  - `MaskLine` — обычный видимый `span`;
  - параллакс без `clip-path: hidden`.
- CSS в `app/globals.css` принудительно показывает старые inline-стили:
  - `opacity:0.001`;
  - `translateY(110%)`;
  - `clip-path: inset(...100%...)`.
- `components/build-guard.tsx` + `lib/build.ts` + `next.config.mjs`:
  - в HTML пишется `data-build`;
  - при старом HTML и новом JS делается один cache-busting reload.

### Выбор услуг

- `components/service-picker.tsx` — мультивыбор услуг.
- Мобильный bottom-sheet, поиск, крупные чекбоксы, кнопка «Готово».
- Синхронизация с секцией услуг, формой, мобильной CTA и `localStorage`.
- Валидация имени, телефона и хотя бы одной услуги.
- Fallback, если браузер заблокировал окно WhatsApp.
- Файлы: `lib/service-catalog.ts`, `lib/selection.ts`.
- Сообщение в WhatsApp: `Нужны услуги:` и каждая услуга с новой строки
  (`• ...`), без перечисления через запятую.

### Магазин (2026-12-08)

- Новая страница **`/shop/`** (`app/shop/page.tsx`) + блок `ShopTeaser` на
  главной.
- Каталог: категории, поиск, карточки, модалка на ПК и полноэкранный оверлей
  на мобильных (`components/shop.tsx`).
- Корзина: `components/cart-provider.tsx`, `components/cart-drawer.tsx`,
  `lib/cart.ts`. Хранится в `localStorage`, счётчик в шапке, шторка на всех
  страницах.
- Оформление: имя, телефон, самовывоз/доставка по Грозному, адрес доставки,
  комментарий. WhatsApp-сообщение собирает `lib/shop.ts`.
- Меню: пункт «Магазин» добавляется автоматически, даже если в CMS его нет
  (`withShopNav` в `lib/content.ts`).
- Товары: раздел `shop` в контенте и CMS. Демо-товары лежат в `lib/content.ts`,
  изображения — `public/images/shop/*.svg` (заменяются из медиатеки WP).
- CMS 1.3.0: магазин, поиск по полям, сворачиваемые разделы и позиции,
  перемещение/дублирование, бэкапы (5 версий), экспорт JSON, `Ctrl+S`.
- Архивы: `wordpress/akrapro-content-1.3.0.zip` и `-flat.zip`.

### Медиа

- `components/media-section.tsx`.
- Показывает 3 ролика, затем кнопка «Ещё N роликов».
- После раскрытия — «Свернуть» со стрелкой вверх.

### Безопасность

- JSON-LD экранируется.
- Все `target="_blank"` — с `rel="noopener noreferrer"`.
- `window.open` очищает `opener`.
- CMS-данные валидируются в `scripts/pull-wordpress.mjs` и `lib/content.ts`.
- WordPress-плагин: nonce, `manage_options`, проверка JSON, опциональный токен.
- Подробный отчёт: `docs/security.md`.

### WordPress

- Плагин: `wordpress/akrapro-content/akrapro-content.php`.
- Версия в проекте: **1.1.1**.
- Что нового в 1.1.1: обычная форма редактирования (тексты, цены, картинки из
  медиатеки, YouTube), `defaults.json`, `admin.js` / `admin.css`, JSON остался
  расширенным режимом. Webhook умеет отправлять `Authorization` для GitHub.
- Архивы собираются скриптом: `npm run wp:pack` → `wordpress/akrapro-content-1.1.1.zip` и `wordpress/akrapro-content-1.1.1-flat.zip`.
- Копия на рабочем столе: `C:\Users\Zaur\Desktop\akrapro-content-1.1.1.zip`.
- В ZIP должно быть (разделитель только `/`):
  ```text
  akrapro-content/
    akrapro-content.php
    admin.js
    admin.css
    defaults.json
    readme.txt
    index.php
  ```
- `docs/wordpress.md` — инструкция по CMS.
- `docs/auto-deploy.md` — автодеплой GitHub Actions + FTP.

## Текущее состояние CMS

- WordPress установлен на `https://cms.akrapro.ru`.
- Плагин **Akrapro Content Endpoint 1.0.2** активен, в списке одна копия.
- Эндпоинт: `GET https://cms.akrapro.ru/wp-json/akrapro/v1/content` → **200 `{}`**.
- `AKRAPRO_CONTENT_TOKEN` в `wp-config.php` **закомментирован** → эндпоинт публичный.
- `.env.local` существует: `C:\Users\Zaur\akrapro\.env.local`.
  - `WP_API_URL=https://cms.akrapro.ru/wp-json/akrapro/v1/content`
  - `WP_API_TOKEN=...` (64 символа, значение не публиковать; сейчас сервером не используется).
- `{}` в настройках плагина = «использовать локальный контент из `lib/content.ts`».
- В 1.0.2 исправлен баг 1.0.0/1.0.1, когда `{}` сохранялся как `[]`:
  - `json_decode` без `assoc`;
  - корень обязан быть объектом `{...}`, массив `[]` отклоняется;
  - пустой объект сохраняется как `{}`.


## Диагностика 2026-12-07 (новый чат): причина найдена

### Причина №1 — битые ZIP (подтверждено)

Все архивы, лежавшие на рабочем столе и в `wordpress/`, были собраны
PowerShell 5.1 / .NET Framework и содержали **обратные слеши** в путях:

```text
akrapro-content\akrapro-content.php
```

Спецификация ZIP требует `/`. WordPress распаковывает такой архив в один файл
со странным именем, папку плагина не создаёт → «файл плагина не найден».

Что сделано:

- добавлен `scripts/pack-plugin.mjs` (`npm run wp:pack`) — собирает ZIP с
  правильными путями `/` и проверяет структуру;
- пересобраны `wordpress/akrapro-content-1.0.2.zip` и
  `wordpress/akrapro-content-1.0.2-flat.zip`;
- копии обновлены на рабочем столе;
- добавлен `scripts/wp-doctor.mjs` (`npm run wp:doctor`) — проверяет архивы,
  эндпоинт и совпадение токена.

### Состояние сервера на момент диагностики

- `GET https://cms.akrapro.ru/wp-json/akrapro/v1/content` → **401
  `rest_forbidden`**. Значит плагин **активен** и включён
  `AKRAPRO_CONTENT_TOKEN` (иначе был бы `404 rest_no_route`).
- Токен из `.env.local` сервер **не принимает** (тот же 401) → значения в
  `.env.local` и `wp-config.php` разные.
- `wp-content/plugins/akrapro-content/akrapro-content.php` и
  `plugins/akrapro-content.php` отдают **404**. То есть по документированному
  пути файлов нет: плагин либо лежит в `mu-plugins`, либо залит вручную под
  другим именем, либо в списке осталась битая запись от неудачных ZIP.
- WordPress свежий (один пост «Привет, мир!», медиа нет), PHP 8.4.28, nginx.
- `npm run wp:doctor` сейчас: архив OK, плагин активен, токен НЕ совпадает.

## Итог: блокер закрыт (2026-12-07)

- Все 7 копий плагина удалены, установлена и активирована одна **1.0.2**.
- Проверено по HTTP:
  - `/wp-content/plugins/akrapro-content/akrapro-content.php` → 200;
  - `/wp-content/plugins/akrapro-content/readme.txt` → 200, `Stable tag: 1.0.2`;
  - `/wp-json/akrapro/v1/content` → **200 `{}`**, `Cache-Control: no-store, max-age=0`.
- Токен сейчас **отключён** (строка `AKRAPRO_CONTENT_TOKEN` в `wp-config.php`
  закомментирована), эндпоинт публичный — это ожидаемо.
- `npm run wp:doctor` → «Итог: всё в порядке».
- `npm run wp:pull` → `lib/wp.generated.json` = `{}` (сайт использует локальный контент).
- `npm run build` → успешно, `out/` пересобран.

Важно: `{}` означает «использовать контент из `lib/content.ts`». Чтобы менять
контент, впишите JSON в «Настройки → Akrapro Content» (см. §4 в
`docs/wordpress.md`). Массивы заменяют списки целиком.

### Полный контент из WordPress

- `npm run wp:template` → `wordpress/content-template.json`: весь контент
  (тексты, цены, картинки, видео, курсы) в одном JSON.
- Проверка round-trip: сборка с этим JSON и сборка с `{}` дают **идентичный
  HTML** (кроме `data-build` и хеша JS-чанка) — значит ни одно поле не теряется
  и не искажается.
- Схема полей и правила для картинок/видео: `docs/wordpress.md` §8.

### Плагин 1.1.1: форма вместо JSON

- «Настройки → Akrapro Content» теперь открывается **формой**: контакты,
  первый экран, преимущества, услуги и цены, работы, медиа, школа, меню.
- Картинки выбираются из медиатеки WordPress (`wp.media`), YouTube — ссылкой
  или ID, обложка подставляется автоматически.
- Повторители «Добавить/Удалить» для услуг, позиций, работ, роликов, курсов,
  цифр, меню.
- JSON остался внизу страницы как «расширенный режим»; форма и JSON пишут в
  одну опцию `akrapro_content_json`.
- `defaults.json` внутри плагина: форма показывает полный контент сразу, до
  первого сохранения.
- Проверено локально: `php -l`, рендер страницы (310 input'ов, div-баланс),
  round-trip формы: 4 услуги, 8 работ, 4 ролика, 6 курсов без потерь.

### Автодеплой (GitHub Actions + FTP)

- `.github/workflows/deploy.yml`: push в `main`, ручной запуск, webhook
  `repository_dispatch` и проверка каждые 10 минут.
- По расписанию деплой только если изменился `lib/wp.generated.json`.
- Нужны секреты: `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`,
  `FTP_SERVER_DIR`, `WP_API_URL`, при токене — `WP_API_TOKEN`.
- Мгновенный запуск после сохранения: webhook
  `https://api.github.com/repos/USER/REPO/dispatches` + GitHub-токен в поле
  «Токен webhook».
- Альтернатива, если форма «Деплой» капризничает: константы в `wp-config.php`
  ```php
  define( 'AKRAPRO_DEPLOY_WEBHOOK', 'https://api.github.com/repos/ZBersanov/akrapro/dispatches' );
  define( 'AKRAPRO_DEPLOY_TOKEN', 'github_pat_...' );
  ```
  Константы важнее полей формы.
- Инструкция: `docs/auto-deploy.md`.


### Осталось (не блокеры)

1. Загрузить свежий `dist/akrapro-site.zip` на Handyhost:
   ISPmanager → Файловый менеджер → корень сайта → загрузить → «Распаковать».
   Пошагово: `docs/deploy.md`.
2. Если нужен токен: раскомментировать `define( 'AKRAPRO_CONTENT_TOKEN', ... );`
   в `wp-config.php` и вписать **то же** значение в `WP_API_TOKEN` в `.env.local`.
3. Безопасность: `wp-config.php` ранее публиковался — сменить пароль БД и
   сгенерировать новые ключи/соли (`AUTH_KEY` … `NONCE_SALT`).
   Инструкция: `docs/wordpress.md`, §7.
4. Deploy webhook в настройках плагина пока пустой — заполнить, когда появится
   хостинг с автосборкой.

### Уборка проекта (2026-12-07)

Удалены `qa-temp.mjs`, `qa2-temp.mjs`, `tsconfig.tsbuildinfo`, из
`devDependencies` убран `playwright-core` (использовался только этими
скриптами). ZIP-логика вынесена в `scripts/lib/zip.mjs`, общий для
`wp:pack` и `site:pack`. `out/` и `.next/` — генерируемые артефакты,
в `.gitignore`.



## Что делать после установки плагина

1. Настройки → Akrapro Content.
2. В поле JSON ввести ровно:
   ```json
   {}
   ```
3. Сохранить. Поле должно остаться `{}`.
4. Deploy webhook пока оставить пустым.

### Токен

Самый быстрый путь — временно отключить токен:

В `wp-config.php` закомментировать:
```php
// define( 'AKRAPRO_CONTENT_TOKEN', '...' );
```

Тогда эндпоинт снова публичный, `wp:pull` работает без 401.

Если оставлять токен — значение в `wp-config.php` должно **точно** совпадать с `WP_API_TOKEN` из `.env.local` (64 символа, без пробелов).

Проверка с токеном:
```powershell
$token = ((Get-Content C:\Users\Zaur\akrapro\.env.local | Where-Object { $_ -like 'WP_API_TOKEN=*' }) -replace '^WP_API_TOKEN=','')
Invoke-RestMethod -Uri 'https://cms.akrapro.ru/wp-json/akrapro/v1/content' -Headers @{ 'X-Akrapro-Token' = $token }
```

## Команды

```powershell
cd C:\Users\Zaur\akrapro

# получить контент из WordPress
npm run wp:pull

# пересобрать ZIP плагина (правильные пути "/")
npm run wp:pack

# диагностика: архивы + эндпоинт + токен
npm run wp:doctor

# экспорт текущего контента в JSON-шаблон для WordPress
npm run wp:template

# локальная разработка
npm run dev
# http://localhost:3100

# production-сборка
npm run build

# упаковать out/ для хостинга → dist/akrapro-site.zip
npm run site:pack

# локальный preview
npm start
# http://localhost:4300

# проверка типов
npm run typecheck
```

## Важные файлы

```text
app/page.tsx                 секции страницы
app/shop/page.tsx            страница магазина
app/layout.tsx               metadata, JSON-LD, BuildGuard, CartProvider
app/globals.css              стили, анимации, stale-HTML repair
components/service-picker.tsx
components/booking-form.tsx
components/shop.tsx          каталог и карточка товара
components/shop-teaser.tsx   блок магазина на главной
components/cart-provider.tsx состояние корзины
components/cart-drawer.tsx   шторка корзины и заказ в WhatsApp
components/media-section.tsx
components/reveal.tsx
components/build-guard.tsx
lib/content.ts               контент + merge WordPress
lib/cart.ts                  корзина (localStorage)
lib/shop.ts                  цены и текст заказа
lib/build.ts                 BUILD_ID
lib/service-catalog.ts
lib/selection.ts
scripts/serve.mjs            сервер out/
scripts/pull-wordpress.mjs   загрузка контента из WP
scripts/pack-plugin.mjs      сборка ZIP плагина (npm run wp:pack)
scripts/pack-site.mjs        ZIP статического сайта для хостинга (npm run site:pack)
scripts/export-content.mjs   JSON-шаблон контента для WP (npm run wp:template)
scripts/lib/zip.mjs          общий ZIP-писатель (пути через "/")
scripts/wp-doctor.mjs        диагностика WP (npm run wp:doctor)
wordpress/content-template.json  полный контент сайта для вставки в WP
wordpress/akrapro-content/admin.js|css  форма редактирования в WP
wordpress/akrapro-content/defaults.json контент по умолчанию для формы
.github/workflows/deploy.yml автодеплой GitHub Actions → FTP
docs/auto-deploy.md          настройка автодеплоя
docs/deploy.md               ручной деплой на Handyhost / ISPmanager
docs/wordpress.md            CMS, форма, JSON, безопасность
docs/security.md
public/_headers
public/.htaccess
.env.local                   URL CMS + токен (не коммитить)
out/                         готовая статическая сборка
```

## Важно по безопасности

- `wp-config.php` с паролем БД и солями был опубликован в чате.
- Нужно сменить пароль пользователя БД в панели хостинга и обновить `DB_PASSWORD`.
- Нужно сгенерировать новые ключи/соли WordPress и заменить блок `AUTH_KEY` … `NONCE_SALT`.
- Не публиковать `wp-config.php` и `.env.local`.
- Старая версия сайта на хостинге не обновится сама: после `npm run build` нужно загрузить `out/` на хостинг.

## Как продолжить в новом чате OpenCode

Откройте новый чат и напишите:

```text
Прочитай C:\Users\Zaur\akrapro\docs\HANDOFF.md и продолжи с текущего места.
Сейчас блокер: WordPress пишет «файл плагина не найден».
```

Или приложите содержимое этого файла. Новый чат не видит историю текущего, поэтому
этот файл — единственный источник контекста.

