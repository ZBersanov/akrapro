=== Akrapro Content Endpoint ===
Contributors: akrapro
Tags: headless, cms, rest-api, content
Requires at least: 6.2
Tested up to: 6.8
Requires PHP: 8.0
Stable tag: 1.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Minimal headless-CMS endpoint for the Akrapro Next.js site.

== Description ==

Adds a read-only REST endpoint at `/wp-json/akrapro/v1/content`, a simple
content editor (text, prices, images from the media library, YouTube videos)
and a raw JSON mode for advanced use.

The Next.js site downloads this JSON at build time (`npm run build` / `npm run
wp:pull`). Saving content can trigger a deploy webhook.

== Installation ==

1. Upload the `akrapro-content` folder to `/wp-content/plugins/`.
2. Activate the plugin in WordPress.
3. Open Settings → Akrapro Content.
4. Optional: define `AKRAPRO_CONTENT_TOKEN` in `wp-config.php`.
5. Set `WP_API_URL` and `WP_API_TOKEN` in the Next.js `.env.local`.

== Changelog ==

= 1.3.0 =
* New shop section: products, prices, categories, gallery, pickup/delivery notes.
* Admin redesign: sticky section sidebar, search across fields and values, collapsible sections and repeaters, quick links, item move/duplicate actions, unsaved-changes indicator.
* Automatic backups: last 5 versions, one-click restore.
* Export the whole content as a JSON file.
* Save with Ctrl+S / Cmd+S.

= 1.2.0 =
* WebP generation for uploaded JPEG/PNG (original + all generated sizes).
* Responsive image data in JSON: srcSet, sizes, width/height, webpSrcSet.
* Media picker stores the attachment ID, so replacing a photo cannot keep the old srcset.
* Deploy webhook is now blocking, reports the HTTP status and retries transient failures.
* Added “Проверить вебхук и запустить деплой” button and last-run status.

= 1.1.1 =
* Deploy settings moved to their own option group so saving them cannot touch content.
* Deploy webhook/token can be set in wp-config.php (AKRAPRO_DEPLOY_WEBHOOK, AKRAPRO_DEPLOY_TOKEN).

= 1.1.0 =
* Simple content editor: fields, repeaters, media library picker, YouTube links.
* Raw JSON mode kept as a fallback.
* Deploy webhook can send an Authorization token (GitHub repository_dispatch).
* Bundled defaults.json so the editor works before the first save.

= 1.0.2 =
* Keep an empty object `{}` as an object (previously it was saved as `[]`).

= 1.0.1 =
* Safe empty JSON default (`{}`) so saving the form cannot hide all services.

= 1.0.0 =
* Initial release.
