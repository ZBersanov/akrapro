# Автодеплой через GitHub Actions + FTP (Handyhost)

Сайт остаётся на Handyhost, домен не меняется. GitHub собирает проект и
заливает `out/` по FTP, когда контент в WordPress изменился.

## Как это работает

Workflow `.github/workflows/deploy.yml`:

- запускается при `push` в `main`, по кнопке, по webhook из WordPress и по
  расписанию каждые 10 минут;
- забирает контент из WordPress (`npm run wp:pull`);
- по расписанию собирает и деплоит **только если контент изменился**
  (сравнивается `lib/wp.generated.json`);
- собирает `npm run build` и синхронизирует `out/` в корень сайта по FTP;
- коммитит обновлённый `lib/wp.generated.json`, чтобы следующая проверка
  знала, что контент уже выложен.

## 1. Репозиторий

1. Создайте пустой репозиторий на GitHub (можно приватный).
2. В папке проекта:

   ```powershell
   cd C:\Users\Zaur\akrapro
   git init
   git add .
   git commit -m "Akrapro site"
   git branch -M main
   git remote add origin https://github.com/USER/REPO.git
   git push -u origin main
   ```

`.env.local`, `node_modules`, `.next`, `out`, `dist` уже в `.gitignore`.

## 2. Секреты репозитория

GitHub → репозиторий → **Settings → Secrets and variables → Actions → New
repository secret**:

| Секрет | Значение |
| --- | --- |
| `FTP_SERVER` | FTP-хост из ISPmanager (обычно домен или IP) |
| `FTP_USERNAME` | FTP-логин |
| `FTP_PASSWORD` | FTP-пароль |
| `FTP_SERVER_DIR` | путь до корня сайта **с ведущим и завершающим слешем**, например `/www/akrapro.ru/` |
| `WP_API_URL` | `https://cms.akrapro.ru/wp-json/akrapro/v1/content` |
| `WP_API_TOKEN` | только если включён токен в `wp-config.php` |

`FTP_SERVER_DIR` уточните в ISPmanager → FTP/Файловый менеджер: откройте корень
сайта и посмотрите путь.

## 3. Первый запуск

Actions → **Build and deploy** → **Run workflow** (ветка `main`).

Убедитесь, что:

- шаг **Deploy to Handyhost over FTP** прошёл без ошибок;
- на сайте обновился `data-build` (исходный код страницы) и контент;
- `lib/wp.generated.json` закоммитился ботом (иначе следующий запуск по
  расписанию снова соберёт сайт — не страшно, но лишние минуты).

## 4. Мгновенный деплой после сохранения в WordPress

Расписание GitHub может задерживаться и даже пропускать запуски, поэтому
основной триггер — webhook из WordPress.

> Нужен плагин **1.2.0+**: он проверяет ответ GitHub, повторяет запрос при
> сбое и показывает статус последнего запуска.

1. Создайте GitHub **fine-grained token**: Settings → Developer settings →
   Personal access tokens → Fine-grained tokens.
   - Repository access: только этот репозиторий;
   - Permissions → Repository permissions → **Contents: Read and write**.
2. В WordPress: **Настройки → Akrapro Content → Деплой**:
   - Deploy webhook: `https://api.github.com/repos/ZBersanov/akrapro/dispatches`
   - Токен webhook: сам токен.
3. Нажмите **«Проверить вебхук и запустить деплой»**. Плагин покажет HTTP-код
   ответа GitHub и сохранит статус последнего запуска.
4. Сохраняйте контент — плагин отправит `repository_dispatch` с типом
   `content-updated`, и сборка начнётся сразу.

Что означают коды:

- **204 / 200** — GitHub принял запрос, запуск появится в Actions.
- **401 / 403** — токен неверный, просрочен или без права `Contents: write`.
- **404** — ошибка в URL webhook (проверьте `USER/REPO`).
- **0** — сеть/фаервол хостинга не пустил запрос; смотрите сообщение в статусе.

Токен хранится в базе WordPress. Если это нежелательно — задайте константы
`AKRAPRO_DEPLOY_WEBHOOK` и `AKRAPRO_DEPLOY_TOKEN` в `wp-config.php` (они важнее
полей формы).

> Сайт статический: после сохранения в CMS изменения появятся только после
> завершения сборки и FTP-деплоя (обычно 1–3 минуты).

### Если форма «Деплой» не сохраняется

Добавьте в `wp-config.php` (до строки `/* That's all, stop editing! */`):

```php
define( 'AKRAPRO_DEPLOY_WEBHOOK', 'https://api.github.com/repos/ZBersanov/akrapro/dispatches' );
define( 'AKRAPRO_DEPLOY_TOKEN', 'github_pat_...' );
```

Константы важнее полей формы: плагин использует их, даже если поля пустые.
Форму после этого можно не трогать.

## 5. Если что-то не так

- **FTP: 530 Login incorrect** — проверьте логин/пароль и что FTP включён в
  ISPmanager.
- **Timeout (control socket)** — FTP-сервер не ответил вовремя. В workflow
  таймаут увеличен до 180 секунд и добавлен автоматический повтор. Если
  повторяется, проверьте пассивный режим и лимит одновременных соединений на
  хостинге.
- **Файлы не появляются** — проверьте `FTP_SERVER_DIR` (слеши!) и права на
  запись в корень.
- **Старая вёрстка на сайте** — жёсткое обновление `Ctrl+F5`; заголовки
  проверяются в `docs/deploy.md`.
- **Сборка падает на `npm ci`** — в репозитории должен быть
  `package-lock.json` (он есть).
- **Контент не обновился** — посмотрите лог `npm run wp:pull` в Actions:
  возможно, снова включён токен и `WP_API_TOKEN` не задан/не совпадает.
- **Изменения в CMS не появляются** — откройте **Настройки → Akrapro Content →
  Деплой** и нажмите «Проверить вебхук». Если статус не 204/200, проблема в
  токене или URL. Если статус успешный, откройте Actions → **Build and deploy**
  и проверьте, что запуск с событием `repository_dispatch` завершился успешно.
- **Нет запусков по расписанию** — это нормально для GitHub: cron не гарантирует
  точное время и может пропускать запуски. Полагайтесь на webhook или кнопку
  **Run workflow**.
