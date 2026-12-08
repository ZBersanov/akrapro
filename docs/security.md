# Аудит безопасности Akrapro

Дата: 2026-12-08. Аудит статического сайта (Next.js `output: "export"`) и
подключения headless WordPress. Ничего не устанавливалось; исправлены только
небезопасные решения в коде.

## Что было исправлено

| Риск | Где | Исправление |
| --- | --- | --- |
| Path traversal / чтение файлов вне `out/` | `scripts/serve.mjs` | `path.resolve` + проверка префикса, запрет `..`, `\`, `%00`, dot-сегментов, `lstat` (без symlink), белый список расширений |
| Падение сервера на битом URL | `scripts/serve.mjs` | `decodeURIComponent`/`new URL` в `try/catch`, ответ 400 |
| Любые методы, включая POST/PUT | `scripts/serve.mjs` | Разрешены только `GET`/`HEAD`, остальные — 405 |
| Утечка лишних заголовков/технологий | `next.config.mjs`, `serve.mjs` | `poweredByHeader: false`, только нужные заголовки |
| Отсутствие защитных заголовков | `serve.mjs`, `public/_headers`, `public/.htaccess` | CSP, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP, HSTS при HTTPS |
| Устаревший HTML после деплоя (сломанная вёрстка) | кэш-политика | HTML — `no-store`, хешированные `_next/static` — `immutable`, шрифты/картинки — отдельные TTL |
| XSS через JSON-LD | `app/layout.tsx` | Экранирование `<`, `>`, `&`, U+2028/U+2029 перед вставкой в `<script>` |
| `window.open` оставлял `opener` | `components/booking-form.tsx` | `popup.opener = null`; при блокировке — прямая ссылка на WhatsApp |
| Небезопасные внешние ссылки | все компоненты | `rel="noopener noreferrer"` для `target="_blank"` |
| Некорректный/вредоносный JSON из CMS | `scripts/pull-wordpress.mjs` | Лимит размера, глубины и длины, проверка URL (только `https:`/локальные пути), `tel:`, `whatsapp`, YouTube ID, запрет prototype-pollution |
| Падение страницы из-за битой структуры CMS | `lib/content.ts` | Проверка формы данных по локальному шаблону, fallback на безопасные значения |
| Подмена данных при сохранении в WP | `wordpress/akrapro-content` | Nonce, `manage_options`, валидация JSON, опциональный токен, `no-store` у эндпоинта |
| Доступ к экспорту/восстановлению бэкапа | `wordpress/akrapro-content` | `manage_options` + nonce для `admin-post`; история — отдельная опция без autoload |
| Подмена/раздувание корзины | `lib/cart.ts` | только `id` и количество, лимиты 40 позиций / 99 шт., валидация ID и очистка localStorage |
| XSS через JSON-LD магазина | `app/shop/page.tsx` | то же экранирование `<`, `>`, `&`, U+2028/U+2029, что и в layout |
| Утечка секретов | `.env.example`, `.gitignore` | `.env*` игнорируется, кроме `.env.example`; токен не попадает в клиентский бандл |
| Спам/мусор в заявке | `components/booking-form.tsx` | Honeypot, проверка имени/телефона, ограничения длины, обязательная услуга |

## Что осталось на стороне эксплуатации

Это не ошибки кода, а требования к окружению:

1. **HTTPS обязателен.** HSTS включается только на HTTPS-ответах; настройте
   редирект с HTTP на уровне хостинга.
2. **CSP с `'unsafe-inline'`.** Next.js static export вставляет inline-скрипты
   гидратации, поэтому строгий CSP без `'unsafe-inline'` сломает сайт. При
   переходе на динамический хостинг (Node/Vercel) можно перейти на nonce/hash.
   Текущий CSP всё равно запрещает `object-src`, `frame-ancestors`, внешние
   скрипты и ограничивает `connect-src`/`form-action`.
3. **WordPress.** Обновляйте ядро/плагины, включите 2FA, ограничьте `/wp-admin`,
   держите `WP_API_TOKEN` в секрете. Плагин контента — единственная точка,
   которую нужно поддерживать.
4. **Форма.** Заявка уходит в WhatsApp с клиента; серверной валидации и
   rate-limit нет by design. Если появится приём заявок на сервере, добавьте
   серверную валидацию, CSRF-защиту и лимиты.
5. **Зависимости.** Регулярно запускайте `npm audit` и обновляйте Next.js.
   В рамках этой задачи ничего не устанавливалось.

## Проверки

- `npm run typecheck` — без ошибок.
- `npm run build` — статический экспорт собирается, включая `/shop/`.
- `php -l wordpress/akrapro-content/akrapro-content.php` — без ошибок.
- Проверены: обычное обновление, повторная загрузка, отключённые JS-чанки,
  `prefers-reduced-motion`, path traversal, заголовки кэша/безопасности,
  мобильный выбор услуг (320/390 px), раскрытие/сворачивание медиа, 404,
  отправка формы и fallback при блокировке popup.
- Магазин: корзина в `localStorage`, оформление в WhatsApp с адресом доставки,
  JSON-LD `ItemList`/`Product`, поиск и категории.
