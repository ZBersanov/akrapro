# Akrapro Detailing

Одностраничный сайт детейлинг-студии Akrapro (Грозный).
Стек: **Next.js 16.5 (Turbopack)**, React 19, Tailwind CSS 3, Motion.

## Запуск

```bash
npm install
npm run dev
```

Откройте http://localhost:3100.

> Порт специально изменён с 3000. Если 3000 занят контейнером/туннелем, он
> может отдавать старую версию HTML. Для доступа через туннель прокиньте порт
> **3100** (dev) или **4300** (preview).

Production-сборка (статический экспорт в `out/`):

```bash
npm run build
npm start
```

`npm start` запускает `scripts/serve.mjs` — локальный сервер для `out` на
http://localhost:4300. `next start` для `output: "export"` не используется.

Для выкладки на хостинг:

```bash
npm run site:pack
```

Собирает `dist/akrapro-site.zip` (файлы в корне архива). Инструкция для
Handyhost/ISPmanager: `docs/deploy.md`.

## Кэш и «сломанная вёрстка после обычного обновления»

Причина такого поведения — разные cache-политики для HTML и хешированных
ассетов. После деплоя браузер/CDN мог отдать старый `index.html`, который
ссылался на уже удалённые файлы `_next/static/*`, либо наоборот — новый CSS
при старом HTML. Поэтому вёрстка ломалась, а `Ctrl + F5` (сброс кэша) помогал.

Что исправлено:

- HTML/XML/TXT отдаются с `Cache-Control: no-store, max-age=0, must-revalidate`.
- `/_next/static/*` — `public, max-age=31536000, immutable` (имена файлов
  содержат хеш).
- Шрифты и изображения кешируются отдельно, с `stale-while-revalidate`.
- `scripts/serve.mjs` поддерживает `ETag`/`304`, `HEAD`, безопасные заголовки.
- `public/_headers` (Netlify/Cloudflare Pages) и `public/.htaccess`
  (Apache/LiteSpeed) содержат те же правила для продакшена.
- Серверный HTML больше **не содержит** `opacity: 0` для контента: анимации
  включаются только после гидратации. Если JS-чанк не загрузился, страница
  всё равно остаётся читаемой, а не пустой.
- `BuildGuard` сравнивает `data-build` в HTML с версией клиента. Если через
  туннель/CDN пришёл старый HTML, он один раз перезагружает страницу с
  cache-busting-параметром. CSS дополнительно принудительно показывает старые
  inline-стили, поэтому даже при неудачной перезагрузке текст не исчезает.
- Порты изменены: dev — **3100**, preview — **4300**, чтобы не пересекаться с
  контейнером/туннелем на 3000.
- `next.config.mjs`: отключён `X-Powered-By`.

Если сайт размещён на другом сервере (nginx и т.п.), настройте те же правила:
HTML — без длинного кеша, `/_next/static/` — `immutable`.

## Если dev-сервер показывает старую вёрстку

Next.js + Turbopack может держать старый RSC/HTML после правок. Остановите
сервер и запустите:

```bash
npm run dev:clean
```

Не открывайте `out/index.html` через `file://` — используйте `npm start`.
Для проверки production-сборки удобнее `npm start`, а не dev-сервер.

## Заявка и выбор услуг

- В форме заявки можно выбрать **произвольное количество услуг** из разных
  категорий.
- На мобильных открывается аккуратный bottom-sheet с поиском, крупными
  чекбоксами и фиксированной кнопкой «Готово».
- Выбор синхронизируется между секцией «Услуги», формой заявки, мобильной CTA
  и `localStorage`.
- Перед отправкой проверяются имя, телефон и наличие хотя бы одной услуги.
- Если браузер заблокировал новую вкладку, в форме остаётся прямая ссылка на
  WhatsApp с готовым сообщением.

## Медиа

В `components/media-section.tsx` есть константа `INITIAL_VISIBLE` (по
умолчанию 3). Если роликов больше, внизу появляется кнопка «Ещё N роликов».
После раскрытия — кнопка «Свернуть» с обратной стрелкой. Количество роликов
приходит из контента/CMS, менять разметку не нужно.

## WordPress (headless CMS)

Сайт остаётся статическим: WordPress — источник контента, а при сохранении
запускается пересборка. Пошаговая инструкция:

- [docs/wordpress.md](docs/wordpress.md)

Коротко:

1. Установите плагин из `wordpress/akrapro-content/` на WordPress.
2. Заполните JSON в «Настройки → Akrapro Content».
3. Пропишите `WP_API_URL` и (опционально) `WP_API_TOKEN` в `.env.local`.
4. `npm run build` — контент подтянется автоматически (`prebuild`).
5. В настройках плагина укажите deploy webhook хостинга, чтобы сайт
   пересобирался после публикации.

Без переменных окружения сайт использует локальные данные из
`lib/content.ts`.

## Безопасность

Подробный аудит и список исправлений: [docs/security.md](docs/security.md).

- Все внешние ссылки открываются с `rel="noopener noreferrer"`.
- `window.open` очищает `opener` у новой вкладки.
- Ввод пользователя не вставляется как HTML; React экранирует значения.
- JSON-LD экранируется перед вставкой в `<script>`.
- `scripts/serve.mjs`: защита от path traversal, ограничение методов,
  `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`,
  CSP, HSTS при HTTPS.
- WordPress-плагин проверяет nonce/capability при сохранении, валидирует JSON,
  поддерживает токен доступа и не кеширует эндпоинт.
- `scripts/pull-wordpress.mjs` ограничивает размер ответа, глубину/длину
  данных, проверяет URL и игнорирует prototype-pollution ключи.
- Контент из CMS проходит проверку формы в `lib/content.ts`: при некорректной
  структуре используется локальный fallback, а не падение страницы.

## Структура

```text
app/
  layout.tsx        метаданные, viewport, JSON-LD
  page.tsx          главная страница
  globals.css       стили, шрифты, анимации
  not-found.tsx     404
components/         секции и UI-компоненты
lib/content.ts      контент по умолчанию + merge с WordPress
lib/service-catalog.ts  каталог услуг для формы
lib/selection.ts    выбранные услуги (localStorage)
scripts/serve.mjs   сервер статического экспорта
scripts/pull-wordpress.mjs  загрузка контента из WP
public/             изображения, шрифты, _headers, .htaccess
wordpress/          плагин headless-CMS
docs/wordpress.md   инструкция по WordPress
docs/security.md    аудит безопасности
```
