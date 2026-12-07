# Деплой на Handyhost (ISPmanager)

Сайт — статический экспорт Next.js. На хостинг выкладываются **готовые файлы
из `out/`**, Node.js на сервере не нужен.

## 1. Собрать

```powershell
cd C:\Users\Zaur\akrapro
npm run build       # prebuild подтянет контент из WordPress, затем next build
npm run site:pack   # упакует out/ в dist/akrapro-site.zip
```

`npm run site:pack` кладёт файлы **в корень архива** (не в папку `out/`),
поэтому архив можно распаковать прямо в корень сайта.

## 2. Что выкладывать

Содержимое `out/`:

```text
index.html            главная
404.html              страница 404
404/                  служебные файлы 404
_not-found/           служебные файлы Next.js
_next/                JS/CSS/шрифты сборки (хешированные имена)
images/               картинки
fonts/                шрифты
icon.svg  og.jpg
robots.txt  sitemap.xml
index.txt  __next.*.txt   RSC-пейлоады Next.js (нужны для навигации)
.htaccess             кэш + security-заголовки (Apache/LiteSpeed)
_headers              то же для Netlify/Cloudflare Pages (на ISPmanager не нужен)
```

Не загружать: `node_modules/`, `.next/`, `out/` как папку, `.env*`,
`wordpress/`, `docs/`, `scripts/`, `package*.json`.

## 3. Куда загружать

ISPmanager → **Сайты** → нужный сайт → **Файловый менеджер**
(или FTP/SFTP; данные доступа — в панели, раздел FTP).

Корень сайта на Handyhost обычно:

```text
/www/<домен>        (например /www/akrapro.ru)
```

В файловом менеджере это выглядит как папка домена. `index.html` должен лежать
**прямо в корне** — тогда `https://akrapro.ru/` его отдаст.

Если в корне уже лежит старый сайт (`index.php`, старая статика) — сначала
сделайте бэкап и удалите старое, иначе останутся лишние файлы.

## 4. Порядок

1. **Бэкап**: ISPmanager → Резервные копии (или скачать текущий корень).
2. Загрузить `dist/akrapro-site.zip` в корень сайта.
3. Выделить архив → **Распаковать** (Extract) → подтвердить перезапись.
4. Включить показ скрытых файлов и проверить, что `.htaccess` на месте.
5. Удалить архив с сервера.
6. Права: папки `755`, файлы `644` (обычно выставляются сами).
7. Открыть сайт с `Ctrl+F5`: главная, картинки, шрифты, 404
   (`https://akrapro.ru/нет-такой-страницы`).

## 5. Проверка заголовков

Важно, чтобы HTML **не кэшировался надолго** (иначе после деплоя видна старая
вёрстка):

```powershell
curl.exe -I https://akrapro.ru/
curl.exe -I https://akrapro.ru/_next/static/chunks/<любой-файл>.js
```

Ожидаемо:

- HTML — `Cache-Control: no-store, max-age=0, must-revalidate`
  (это задаёт `.htaccess`);
- `/_next/static/*` — `public, max-age=31536000, immutable`.

Если Handyhost отдаёт статику через nginx и `.htaccess` не применяется
(заголовков нет или HTML кэшируется), напишите в поддержку: попросите
`Cache-Control: no-cache` для `*.html` и `immutable` для `/_next/static/`.

## 6. Обновление сайта

Повторить шаги 1–4: собрать, упаковать, загрузить новый архив, распаковать,
удалить архив. Старые хешированные файлы в `_next/static` можно не чистить —
они не мешают, но раз в несколько месяцев корень можно почистить и залить
заново.
