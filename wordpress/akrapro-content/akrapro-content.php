<?php
/**
 * Plugin Name: Akrapro Content Endpoint
 * Description: Headless-CMS endpoint and a simple content editor for the Akrapro Next.js site.
 * Version: 1.3.0
 * Author: Akrapro
 * Requires at least: 6.2
 * Requires PHP: 8.0
 */

if (!defined('ABSPATH')) {
    exit;
}

const AKRAPRO_VERSION = '1.3.0';
const AKRAPRO_CONTENT_OPTION = 'akrapro_content_json';
const AKRAPRO_WEBHOOK_OPTION = 'akrapro_deploy_webhook';
const AKRAPRO_WEBHOOK_TOKEN_OPTION = 'akrapro_deploy_token';
const AKRAPRO_DEPLOY_STATUS_OPTION = 'akrapro_deploy_status';
const AKRAPRO_HISTORY_OPTION = 'akrapro_content_history';

/**
 * Optional shared secret for the read-only endpoint. Add this to wp-config.php:
 *
 *   define('AKRAPRO_CONTENT_TOKEN', 'a-long-random-string');
 *
 * and set the same value as WP_API_TOKEN for the static build.
 */
function akrapro_content_token_is_valid(WP_REST_Request $request): bool
{
    if (!defined('AKRAPRO_CONTENT_TOKEN') || AKRAPRO_CONTENT_TOKEN === '') {
        return true;
    }

    $token = $request->get_header('x_akrapro_token');
    if (!$token) {
        $authorization = (string) $request->get_header('authorization');
        if (stripos($authorization, 'Bearer ') === 0) {
            $token = substr($authorization, 7);
        }
    }

    return is_string($token) && $token !== '' && hash_equals(AKRAPRO_CONTENT_TOKEN, trim($token));
}

function akrapro_content_register_routes(): void
{
    register_rest_route('akrapro/v1', '/content', [
        'methods' => 'GET',
        'callback' => 'akrapro_content_get',
        'permission_callback' => 'akrapro_content_token_is_valid',
    ]);
}
add_action('rest_api_init', 'akrapro_content_register_routes');

function akrapro_content_get(WP_REST_Request $request): WP_REST_Response
{
    $raw = (string) get_option(AKRAPRO_CONTENT_OPTION, '');
    // Decode as objects (not associative arrays) so an empty object stays {}.
    $data = json_decode($raw);

    if (!($data instanceof stdClass)) {
        $data = new stdClass();
    }

    $response = rest_ensure_response($data);
    // Content must never be served from a proxy/CDN cache.
    $response->header('Cache-Control', 'no-store, max-age=0');
    return $response;
}

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

function akrapro_is_list(array $value): bool
{
    return $value === [] || array_keys($value) === range(0, count($value) - 1);
}

/** Default content shipped with the plugin (generated from lib/content.ts). */
function akrapro_content_defaults(): array
{
    static $defaults = null;
    if (is_array($defaults)) {
        return $defaults;
    }

    $defaults = [];
    $file = __DIR__ . '/defaults.json';
    if (is_readable($file)) {
        $decoded = json_decode((string) file_get_contents($file), true);
        if (is_array($decoded)) {
            $defaults = $decoded;
        }
    }

    return $defaults;
}

function akrapro_content_saved(): array
{
    $decoded = json_decode((string) get_option(AKRAPRO_CONTENT_OPTION, ''), true);
    return is_array($decoded) ? $decoded : [];
}

/** Objects merge, lists replace (same rules as lib/content.ts). */
function akrapro_merge($defaults, $saved)
{
    if (!is_array($defaults) || !is_array($saved)) {
        return $saved;
    }
    if (akrapro_is_list($defaults) || akrapro_is_list($saved)) {
        return $saved;
    }

    $result = $defaults;
    foreach ($saved as $key => $value) {
        $result[$key] = array_key_exists($key, $defaults) ? akrapro_merge($defaults[$key], $value) : $value;
    }
    return $result;
}

/** Content shown in the editor: defaults + what is saved in WordPress. */
function akrapro_content_data(): array
{
    $saved = akrapro_content_saved();
    if ($saved === []) {
        return akrapro_content_defaults();
    }
    return akrapro_merge(akrapro_content_defaults(), $saved);
}

function akrapro_get(array $data, string $path, $fallback = '')
{
    $node = $data;
    foreach (explode('.', $path) as $key) {
        if (!is_array($node) || !array_key_exists($key, $node)) {
            return $fallback;
        }
        $node = $node[$key];
    }
    return $node;
}

/** Split a textarea into an array of non-empty trimmed lines. */
function akrapro_lines($value): array
{
    $lines = preg_split('/\r\n|\r|\n/', (string) $value);
    if (!is_array($lines)) {
        return [];
    }
    $lines = array_map(static fn($line) => sanitize_text_field($line), $lines);
    return array_values(array_filter($lines, static fn($line) => $line !== ''));
}

/** Latin slug for shop product IDs (WordPress does not transliterate Cyrillic). */
function akrapro_slug(string $value): string
{
    $value = mb_strtolower(trim($value));
    $value = strtr($value, [
        'а' => 'a', 'б' => 'b', 'в' => 'v', 'г' => 'g', 'д' => 'd', 'е' => 'e',
        'ё' => 'e', 'ж' => 'zh', 'з' => 'z', 'и' => 'i', 'й' => 'y', 'к' => 'k',
        'л' => 'l', 'м' => 'm', 'н' => 'n', 'о' => 'o', 'п' => 'p', 'р' => 'r',
        'с' => 's', 'т' => 't', 'у' => 'u', 'ф' => 'f', 'х' => 'h', 'ц' => 'ts',
        'ч' => 'ch', 'ш' => 'sh', 'щ' => 'sch', 'ъ' => '', 'ы' => 'y', 'ь' => '',
        'э' => 'e', 'ю' => 'yu', 'я' => 'ya',
    ]);
    $value = preg_replace('/\s+/', '-', $value);
    $value = sanitize_key((string) $value);
    return substr($value, 0, 64);
}

function akrapro_youtube_id(string $value): string
{
    $value = trim($value);
    if (preg_match('/^[A-Za-z0-9_-]{11}$/', $value)) {
        return $value;
    }
    if (preg_match('~(?:v=|youtu\.be/|shorts/|embed/|live/)([A-Za-z0-9_-]{11})~', $value, $matches)) {
        return $matches[1];
    }
    return '';
}

function akrapro_clean_url($value): string
{
    $url = esc_url_raw(trim((string) $value));
    if ($url === '' && trim((string) $value) !== '') {
        return '';
    }
    return $url;
}

// ---------------------------------------------------------------------------
// Images: responsive sizes + WebP
// ---------------------------------------------------------------------------

function akrapro_webp_supported(): bool
{
    static $supported = null;
    if ($supported === null) {
        $supported = function_exists('wp_image_editor_supports')
            && wp_image_editor_supports(['mime_type' => 'image/webp']);
    }
    return $supported;
}

/**
 * Creates a WebP copy for the original file and every generated subsize.
 * Runs on upload, so editors do not have to think about formats.
 */
function akrapro_generate_webp(array $metadata, int $attachment_id, bool $force = false): array
{
    if ($attachment_id <= 0 || !akrapro_webp_supported() || empty($metadata['file'])) {
        return [];
    }

    $mime = (string) get_post_mime_type($attachment_id);
    if (!in_array($mime, ['image/jpeg', 'image/png'], true)) {
        return [];
    }

    $uploads = wp_get_upload_dir();
    if (!empty($uploads['error'])) {
        return [];
    }

    $base_dir = trailingslashit((string) $uploads['basedir']);
    $base_url = trailingslashit((string) $uploads['baseurl']);
    $dir = dirname($base_dir . $metadata['file']);

    $targets = ['full' => $base_dir . $metadata['file']];
    foreach (($metadata['sizes'] ?? []) as $name => $size) {
        if (!empty($size['file'])) {
            $targets[$name] = $dir . '/' . $size['file'];
        }
    }

    $webp = [];
    $max_width = (int) apply_filters('max_srcset_image_width', 2048, [
        (int) ($metadata['width'] ?? 0),
        (int) ($metadata['height'] ?? 0),
    ]);
    foreach ($targets as $name => $path) {
        if (!is_string($path) || !is_file($path)) {
            continue;
        }
        if ($name === 'full' && !empty($metadata['width']) && (int) $metadata['width'] > $max_width) {
            // The full original is never used by srcset on large images.
            continue;
        }

        $webp_path = preg_replace('/\.(jpe?g|png)$/i', '.webp', $path);
        if (!is_string($webp_path) || $webp_path === $path) {
            continue;
        }

        if ($force || !is_file($webp_path)) {
            if ($force && is_file($webp_path)) {
                @unlink($webp_path);
            }
            $editor = wp_get_image_editor($path);
            if (is_wp_error($editor)) {
                continue;
            }
            $editor->set_quality(82);
            $saved = $editor->save($webp_path, 'image/webp');
            if (is_wp_error($saved) || empty($saved['path']) || !is_file($saved['path'])) {
                continue;
            }
            $webp_path = $saved['path'];
        }

        $webp[$name] = str_replace($base_dir, $base_url, $webp_path);
    }

    if ($webp !== []) {
        update_post_meta($attachment_id, '_akrapro_webp', $webp);
    }

    return $webp;
}

function akrapro_generate_webp_on_upload($metadata, $attachment_id)
{
    if (is_array($metadata)) {
        akrapro_generate_webp($metadata, (int) $attachment_id, true);
    }
    return $metadata;
}
add_filter('wp_generate_attachment_metadata', 'akrapro_generate_webp_on_upload', 20, 2);

function akrapro_webp_srcset(array $webp, array $metadata): string
{
    if ($webp === [] || empty($metadata['width'])) {
        return '';
    }

    $max_width = (int) apply_filters('max_srcset_image_width', 2048, [
        (int) $metadata['width'],
        (int) ($metadata['height'] ?? 0),
    ]);
    $candidates = [];
    if (!empty($webp['full']) && (int) $metadata['width'] <= $max_width) {
        $candidates[(int) $metadata['width']] = $webp['full'];
    }
    foreach (($metadata['sizes'] ?? []) as $name => $size) {
        if (!empty($webp[$name]) && !empty($size['width']) && (int) $size['width'] <= $max_width) {
            $candidates[(int) $size['width']] = $webp[$name];
        }
    }

    if ($candidates === []) {
        return '';
    }

    ksort($candidates);
    $parts = [];
    foreach ($candidates as $width => $url) {
        $parts[] = $url . ' ' . $width . 'w';
    }
    return implode(', ', $parts);
}

/**
 * Resolves an attachment URL to a full responsive image asset.
 * If the URL is external (YouTube poster, CDN), it stays a single image.
 */
function akrapro_image_asset($attachment_id, $fallback_url, string $size = 'large', string $sizes_attr = ''): array
{
    $url = akrapro_clean_url($fallback_url);
    $id = (int) $attachment_id;
    if ($id <= 0 && $url !== '') {
        $id = (int) attachment_url_to_postid($url);
    }

    if ($id <= 0) {
        return [
            'id' => 0,
            'src' => $url,
            'srcSet' => $url,
            'webpSrcSet' => '',
            'sizes' => $sizes_attr,
            'width' => 0,
            'height' => 0,
            'alt' => '',
        ];
    }

    $src = (string) wp_get_attachment_image_url($id, $size);
    if ($src === '') {
        $src = $url;
    }

    $srcset = (string) wp_get_attachment_image_srcset($id, $size);
    if ($srcset === '') {
        $srcset = $src;
    }

    $sizes = $sizes_attr !== '' ? $sizes_attr : (string) wp_get_attachment_image_sizes($id, $size);
    $metadata = wp_get_attachment_metadata($id);
    $metadata = is_array($metadata) ? $metadata : [];
    $webp = get_post_meta($id, '_akrapro_webp', true);
    $webp = is_array($webp) ? $webp : [];

    // Backfill older uploads progressively: at most ~8 seconds per request so
    // saving a large content form cannot hit the PHP execution limit.
    if ($webp === []) {
        static $deadline = null;
        if ($deadline === null) {
            $deadline = microtime(true) + 8.0;
        }
        if (microtime(true) < $deadline && !get_post_meta($id, '_akrapro_webp_attempted', true)) {
            $webp = akrapro_generate_webp($metadata, $id);
            update_post_meta($id, '_akrapro_webp_attempted', 1);
        }
    }

    return [
        'id' => $id,
        'src' => $src,
        'srcSet' => $srcset,
        'webpSrcSet' => akrapro_webp_srcset($webp, $metadata),
        'sizes' => $sizes,
        'width' => (int) ($metadata['width'] ?? 0),
        'height' => (int) ($metadata['height'] ?? 0),
        'alt' => (string) get_post_meta($id, '_wp_attachment_image_alt', true),
    ];
}

/** True when the image URL is one of the srcset candidates. */
function akrapro_srcset_contains(string $srcset, string $url): bool
{
    if ($srcset === '' || $url === '') {
        return false;
    }
    foreach (explode(',', $srcset) as $part) {
        $candidate = trim(explode(' ', trim($part))[0]);
        if ($candidate !== '' && $candidate === $url) {
            return true;
        }
    }
    return false;
}

/** Maps asset data to content keys (hero: '', services: 'image', posters: 'poster'). */
function akrapro_image_fields(array $asset, string $prefix = ''): array
{
    $id_key = $prefix === '' ? 'id' : $prefix . 'Id';
    $srcset_key = $prefix === '' ? 'srcSet' : $prefix . 'SrcSet';
    $webp_key = $prefix === '' ? 'webpSrcSet' : $prefix . 'WebpSrcSet';
    $sizes_key = $prefix === '' ? 'sizes' : $prefix . 'Sizes';
    $width_key = $prefix === '' ? 'width' : $prefix . 'Width';
    $height_key = $prefix === '' ? 'height' : $prefix . 'Height';

    return [
        $id_key => (int) ($asset['id'] ?? 0),
        $srcset_key => (string) ($asset['srcSet'] ?? ''),
        $webp_key => (string) ($asset['webpSrcSet'] ?? ''),
        $sizes_key => (string) ($asset['sizes'] ?? ''),
        $width_key => (int) ($asset['width'] ?? 0),
        $height_key => (int) ($asset['height'] ?? 0),
    ];
}

// ---------------------------------------------------------------------------
// Saving the form
// ---------------------------------------------------------------------------

function akrapro_build_from_post(): array
{
    $post = isset($_POST['akrapro']) && is_array($_POST['akrapro']) ? wp_unslash($_POST['akrapro']) : [];
    $data = akrapro_content_data();

    // --- Контакты ---------------------------------------------------------
    $site = isset($data['site']) && is_array($data['site']) ? $data['site'] : [];
    foreach (['name', 'shortName', 'tagline', 'city', 'address', 'addressShort', 'phone', 'hours', 'coordinates'] as $key) {
        if (isset($post['site'][$key])) {
            $site[$key] = sanitize_text_field($post['site'][$key]);
        }
    }

    $phone = (string) ($site['phone'] ?? '');
    $digits = preg_replace('/[^0-9+]/', '', $phone);
    if ($digits !== '') {
        $site['phoneHref'] = 'tel:' . $digits;
    }

    $whatsapp = preg_replace('/[^0-9]/', '', (string) ($post['site']['whatsapp'] ?? ($site['whatsapp'] ?? '')));
    if ($whatsapp !== '') {
        $site['whatsapp'] = $whatsapp;
    }

    $address = (string) ($site['address'] ?? '');
    if ($address !== '') {
        $site['mapUrl'] = 'https://yandex.ru/maps/?text=' . rawurlencode($address);
        $site['mapEmbed'] = 'https://yandex.ru/map-widget/v1/?text=' . rawurlencode($address) . '&z=16';
    }
    $data['site'] = $site;

    // --- Первый экран -----------------------------------------------------
    $hero = isset($data['hero']) && is_array($data['hero']) ? $data['hero'] : [];
    foreach (['eyebrow', 'lead', 'primary', 'secondary', 'note'] as $key) {
        if (isset($post['hero'][$key])) {
            $hero[$key] = sanitize_text_field($post['hero'][$key]);
        }
    }
    if (isset($post['hero']['title'])) {
        $hero['title'] = akrapro_lines($post['hero']['title']);
    }
    if (isset($post['hero']['image'])) {
        $image = is_array($hero['image'] ?? null) ? $hero['image'] : [];
        $src = akrapro_clean_url($post['hero']['image']['src'] ?? '');
        $attachment_id = (int) ($post['hero']['image']['id'] ?? 0);
        $legacy_srcset = sanitize_text_field($post['hero']['image']['srcSet'] ?? '');
        $asset = null;

        if ($src !== '' || $attachment_id > 0) {
            $asset = akrapro_image_asset($attachment_id, $src, '2048x2048', '100vw');
            if ($asset['id'] === 0 && $legacy_srcset !== '' && akrapro_srcset_contains($legacy_srcset, $asset['src'])) {
                $asset['srcSet'] = $legacy_srcset;
            }
            $image = array_merge($image, [
                'id' => $asset['id'],
                'src' => $asset['src'],
                'srcSet' => $asset['srcSet'],
                'webpSrcSet' => $asset['webpSrcSet'],
                'sizes' => '100vw',
                'width' => $asset['width'],
                'height' => $asset['height'],
            ]);
        }

        if (isset($post['hero']['image']['alt'])) {
            $image['alt'] = sanitize_text_field($post['hero']['image']['alt']);
        } elseif ($asset && empty($image['alt'])) {
            $image['alt'] = $asset['alt'];
        }

        $hero['image'] = $image;
    }
    if (isset($post['hero']['facts'])) {
        $hero['facts'] = akrapro_collect_facts($post['hero']['facts'], true);
    }
    $data['hero'] = $hero;

    // --- Услуги -----------------------------------------------------------
    if (isset($post['services']) && is_array($post['services'])) {
        $groups = [];
        foreach ($post['services'] as $row) {
            if (!is_array($row)) {
                continue;
            }
            $title = sanitize_text_field($row['title'] ?? '');
            if ($title === '') {
                continue;
            }
            $items = [];
            foreach ((array) ($row['items'] ?? []) as $item) {
                $name = sanitize_text_field($item['name'] ?? '');
                if ($name === '') {
                    continue;
                }
                $items[] = [
                    'name' => $name,
                    'price' => sanitize_text_field($item['price'] ?? ''),
                ];
            }
            $id = sanitize_key($row['id'] ?? '');
            $asset = akrapro_image_asset(
                $row['imageId'] ?? 0,
                $row['image'] ?? '',
                'large',
                '(min-width: 1024px) 48vw, 100vw'
            );
            $groups[] = array_merge([
                'id' => $id !== '' ? $id : 'group-' . (count($groups) + 1),
                'index' => sprintf('%02d', count($groups) + 1),
                'tag' => sanitize_text_field($row['tag'] ?? ''),
                'title' => $title,
                'summary' => sanitize_text_field($row['summary'] ?? ''),
                'image' => $asset['src'],
                'imageAlt' => sanitize_text_field($row['imageAlt'] ?? '') ?: $asset['alt'],
                'items' => $items,
            ], akrapro_image_fields($asset, 'image'));
        }
        if ($groups !== []) {
            $data['services'] = $groups;
        }
    }

    // --- Работы -----------------------------------------------------------
    if (isset($post['works']) && is_array($post['works'])) {
        $works = [];
        foreach ($post['works'] as $row) {
            if (!is_array($row)) {
                continue;
            }
            $asset = akrapro_image_asset($row['id'] ?? 0, $row['src'] ?? '', 'large');
            if ($asset['id'] === 0 && !empty($row['srcSet']) && akrapro_srcset_contains((string) $row['srcSet'], $asset['src'])) {
                $asset['srcSet'] = sanitize_text_field($row['srcSet']);
            }
            if ($asset['src'] === '') {
                continue;
            }
            $size = (string) ($row['size'] ?? '');
            if (!in_array($size, ['lg:col-span-4', 'lg:col-span-5', 'lg:col-span-7'], true)) {
                $size = 'lg:col-span-5';
            }
            $works[] = array_merge([
                'index' => sprintf('%02d', count($works) + 1),
                'src' => $asset['src'],
                'alt' => sanitize_text_field($row['alt'] ?? '') ?: $asset['alt'],
                'tag' => sanitize_text_field($row['tag'] ?? ''),
                'title' => sanitize_text_field($row['title'] ?? ''),
                'meta' => sanitize_text_field($row['meta'] ?? ''),
                'size' => $size,
            ], akrapro_image_fields($asset));
        }
        if ($works !== []) {
            $data['works'] = $works;
        }
    }

    // --- Медиа ------------------------------------------------------------
    $media = isset($data['media']) && is_array($data['media']) ? $data['media'] : [];
    foreach (['eyebrow', 'lead'] as $key) {
        if (isset($post['media'][$key])) {
            $media[$key] = sanitize_text_field($post['media'][$key]);
        }
    }
    if (isset($post['media']['title'])) {
        $media['title'] = akrapro_lines($post['media']['title']);
    }
    if (isset($post['media']['featured'])) {
        $featured = is_array($media['featured'] ?? null) ? $media['featured'] : [];
        $id = akrapro_youtube_id((string) ($post['media']['featured']['url'] ?? ''));
        if ($id !== '') {
            $featured['id'] = $id;
            $featured['title'] = sanitize_text_field($post['media']['featured']['title'] ?? '');
            $featured['note'] = sanitize_text_field($post['media']['featured']['note'] ?? '');
            $poster = akrapro_clean_url($post['media']['featured']['poster'] ?? '');
            $poster_id = (int) ($post['media']['featured']['posterId'] ?? 0);
            $poster = $poster !== '' ? $poster : 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg';
            $asset = akrapro_image_asset($poster_id, $poster, 'large', '100vw');
            $featured = array_merge($featured, [
                'poster' => $asset['src'],
                'posterAlt' => $featured['title'],
            ], akrapro_image_fields($asset, 'poster'));
            $media['featured'] = $featured;
        }
    }
    if (isset($post['media']['episodes']) && is_array($post['media']['episodes'])) {
        $episodes = [];
        foreach ($post['media']['episodes'] as $row) {
            $id = akrapro_youtube_id((string) ($row['url'] ?? ''));
            if ($id === '') {
                continue;
            }
            $poster = akrapro_clean_url($row['poster'] ?? '');
            $poster_id = (int) ($row['posterId'] ?? 0);
            $poster = $poster !== '' ? $poster : 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg';
            $asset = akrapro_image_asset($poster_id, $poster, 'large', '(min-width: 1024px) 33vw, 50vw');
            $episodes[] = array_merge([
                'id' => $id,
                'title' => sanitize_text_field($row['title'] ?? ''),
                'note' => sanitize_text_field($row['note'] ?? ''),
                'poster' => $asset['src'],
                'posterAlt' => sanitize_text_field($row['title'] ?? ''),
            ], akrapro_image_fields($asset, 'poster'));
        }
        $media['episodes'] = $episodes;
    }
    $data['media'] = $media;

    // --- Школа ------------------------------------------------------------
    $school = isset($data['school']) && is_array($data['school']) ? $data['school'] : [];
    foreach (['eyebrow', 'lead', 'alt'] as $key) {
        if (isset($post['school'][$key])) {
            $school[$key] = sanitize_text_field($post['school'][$key]);
        }
    }
    if (isset($post['school']['title'])) {
        $school['title'] = akrapro_lines($post['school']['title']);
    }
    if (isset($post['school']['image'])) {
        $image = akrapro_clean_url($post['school']['image']);
        $image_id = (int) ($post['school']['imageId'] ?? 0);
        if ($image !== '' || $image_id > 0) {
            $asset = akrapro_image_asset($image_id, $image, 'full', '100vw');
            $school['image'] = $asset['src'];
            $school = array_merge($school, akrapro_image_fields($asset, 'image'));
            if (!empty($asset['alt']) && empty($school['alt'])) {
                $school['alt'] = $asset['alt'];
            }
        }
    }
    if (isset($post['school']['courses']) && is_array($post['school']['courses'])) {
        $courses = [];
        foreach ($post['school']['courses'] as $row) {
            if (!is_array($row)) {
                continue;
            }
            $title = sanitize_text_field($row['title'] ?? '');
            if ($title === '') {
                continue;
            }
            $asset = akrapro_image_asset(
                $row['imageId'] ?? 0,
                $row['image'] ?? '',
                'large',
                '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
            );
            $courses[] = array_merge([
                'index' => sprintf('%02d', count($courses) + 1),
                'title' => $title,
                'image' => $asset['src'],
                'price' => sanitize_text_field($row['price'] ?? ''),
                'duration' => sanitize_text_field($row['duration'] ?? ''),
                'points' => akrapro_lines($row['points'] ?? ''),
            ], akrapro_image_fields($asset, 'image'));
        }
        if ($courses !== []) {
            $school['courses'] = $courses;
        }
    }
    $data['school'] = $school;

    // --- Магазин ----------------------------------------------------------
    $shop = isset($data['shop']) && is_array($data['shop']) ? $data['shop'] : [];
    foreach (['eyebrow', 'lead', 'pickupNote', 'deliveryNote'] as $key) {
        if (isset($post['shop'][$key])) {
            $shop[$key] = sanitize_text_field($post['shop'][$key]);
        }
    }
    if (isset($post['shop']['title'])) {
        $shop['title'] = akrapro_lines($post['shop']['title']);
    }
    if (isset($post['shop']['productsPresent'])) {
        $products = [];
        $seen = [];
        foreach ((array) ($post['shop']['products'] ?? []) as $row) {
            if (!is_array($row)) {
                continue;
            }

            $title = sanitize_text_field($row['title'] ?? '');
            if ($title === '') {
                continue;
            }

            $id = akrapro_slug((string) ($row['id'] ?? ''));
            if ($id === '') {
                $id = akrapro_slug($title);
            }
            if ($id === '') {
                $id = 'product-' . (count($products) + 1);
            }
            $base_id = $id;
            $suffix = 2;
            while (in_array($id, $seen, true)) {
                $id = $base_id . '-' . $suffix++;
            }
            $seen[] = $id;

            $asset = akrapro_image_asset(
                $row['imageId'] ?? 0,
                $row['image'] ?? '',
                'large',
                '(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw'
            );
            $image = $asset['src'] !== '' ? $asset['src'] : '/og.jpg';
            $image_alt = sanitize_text_field($row['imageAlt'] ?? '');
            if ($image_alt === '') {
                $image_alt = $asset['alt'] !== '' ? $asset['alt'] : $title;
            }

            $gallery = [];
            foreach ((array) ($row['gallery'] ?? []) as $photo) {
                if (!is_array($photo)) {
                    continue;
                }
                $photo_asset = akrapro_image_asset($photo['id'] ?? 0, $photo['src'] ?? '', 'large');
                if ($photo_asset['src'] === '') {
                    continue;
                }
                $gallery[] = [
                    'src' => $photo_asset['src'],
                    'srcSet' => $photo_asset['srcSet'],
                    'webpSrcSet' => $photo_asset['webpSrcSet'],
                    'width' => (int) ($photo_asset['width'] ?? 0),
                    'height' => (int) ($photo_asset['height'] ?? 0),
                    'alt' => sanitize_text_field($photo['alt'] ?? '') ?: $image_alt,
                ];
            }

            $products[] = array_merge([
                'id' => $id,
                'title' => $title,
                'category' => sanitize_text_field($row['category'] ?? ''),
                'price' => (int) round((float) ($row['price'] ?? 0)),
                'oldPrice' => (int) round((float) ($row['oldPrice'] ?? 0)),
                'badge' => sanitize_text_field($row['badge'] ?? ''),
                'description' => sanitize_textarea_field($row['description'] ?? ''),
                'specs' => akrapro_lines($row['specs'] ?? ''),
                'image' => $image,
                'imageAlt' => $image_alt,
                'gallery' => $gallery,
            ], akrapro_image_fields($asset, 'image'));
        }
        $shop['products'] = $products;
    }
    $data['shop'] = $shop;

    // --- Прочее -----------------------------------------------------------
    if (isset($post['marquee'])) {
        $marquee = akrapro_lines($post['marquee']);
        if ($marquee !== []) {
            $data['marquee'] = $marquee;
        }
    }
    if (isset($post['trust'])) {
        $trust = akrapro_lines($post['trust']);
        if ($trust !== []) {
            $data['trust'] = $trust;
        }
    }
    if (isset($post['ytChannel'])) {
        $yt = akrapro_clean_url($post['ytChannel']);
        if ($yt !== '') {
            $data['ytChannel'] = $yt;
        }
    }
    if (isset($post['nav']) && is_array($post['nav'])) {
        $nav = [];
        foreach ($post['nav'] as $row) {
            $label = sanitize_text_field($row['label'] ?? '');
            $href = sanitize_text_field($row['href'] ?? '');
            if ($label === '' || $href === '') {
                continue;
            }
            $nav[] = ['label' => $label, 'href' => $href];
        }
        if ($nav !== []) {
            $data['nav'] = $nav;
        }
    }

    return $data;
}

function akrapro_collect_facts($rows, bool $withAnimate): array
{
    $facts = [];
    foreach ((array) $rows as $row) {
        if (!is_array($row)) {
            continue;
        }
        $label = sanitize_text_field($row['label'] ?? '');
        if ($label === '') {
            continue;
        }
        $fact = [
            'value' => (int) ($row['value'] ?? 0),
            'suffix' => sanitize_text_field($row['suffix'] ?? ''),
            'label' => $label,
        ];
        if ($withAnimate) {
            $fact['animate'] = !empty($row['animate']);
        } else {
            $fact['note'] = sanitize_text_field($row['note'] ?? '');
        }
        $facts[] = $fact;
    }
    return $facts;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function akrapro_content_sanitize_json($value)
{
    if (isset($_POST['akrapro_mode']) && $_POST['akrapro_mode'] === 'form') {
        return (string) wp_json_encode(
            akrapro_build_from_post(),
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );
    }

    $value = is_string($value) ? wp_unslash($value) : '';

    if (strlen($value) > 2 * 1024 * 1024) {
        add_settings_error(
            AKRAPRO_CONTENT_OPTION,
            'akrapro_content_too_large',
            'JSON слишком большой (максимум 2 МБ).'
        );
        return (string) get_option(AKRAPRO_CONTENT_OPTION, '');
    }

    $decoded = json_decode($value);
    if (json_last_error() !== JSON_ERROR_NONE) {
        add_settings_error(
            AKRAPRO_CONTENT_OPTION,
            'akrapro_content_invalid',
            'Некорректный JSON: ' . esc_html(json_last_error_msg())
        );
        return (string) get_option(AKRAPRO_CONTENT_OPTION, '');
    }

    if (!($decoded instanceof stdClass)) {
        add_settings_error(
            AKRAPRO_CONTENT_OPTION,
            'akrapro_content_not_object',
            'Корневой элемент JSON должен быть объектом: { ... }, а не массивом [ ... ].'
        );
        return (string) get_option(AKRAPRO_CONTENT_OPTION, '');
    }

    return (string) wp_json_encode(
        $decoded,
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
}

function akrapro_content_register_settings(): void
{
    register_setting('akrapro_content', AKRAPRO_CONTENT_OPTION, [
        'type' => 'string',
        'sanitize_callback' => 'akrapro_content_sanitize_json',
        'default' => '',
    ]);

    register_setting('akrapro_deploy', AKRAPRO_WEBHOOK_OPTION, [
        'type' => 'string',
        'sanitize_callback' => 'esc_url_raw',
        'default' => '',
    ]);

    register_setting('akrapro_deploy', AKRAPRO_WEBHOOK_TOKEN_OPTION, [
        'type' => 'string',
        'sanitize_callback' => 'sanitize_text_field',
        'default' => '',
    ]);
}
add_action('admin_init', 'akrapro_content_register_settings');

function akrapro_content_admin_menu(): void
{
    add_options_page(
        'Akrapro Content',
        'Akrapro Content',
        'manage_options',
        'akrapro-content',
        'akrapro_content_render_page'
    );
}
add_action('admin_menu', 'akrapro_content_admin_menu');

function akrapro_content_admin_assets(string $hook): void
{
    if ($hook !== 'settings_page_akrapro-content') {
        return;
    }
    wp_enqueue_media();
    wp_enqueue_style('akrapro-admin', plugins_url('admin.css', __FILE__), [], AKRAPRO_VERSION);
    wp_enqueue_script('akrapro-admin', plugins_url('admin.js', __FILE__), [], AKRAPRO_VERSION, true);
}
add_action('admin_enqueue_scripts', 'akrapro_content_admin_assets');

// ---------------------------------------------------------------------------
// Rendering helpers
// ---------------------------------------------------------------------------

function akrapro_name(string $base, string $rel): string
{
    return $base . '[' . implode('][', explode('.', $rel)) . ']';
}

function akrapro_attr(string $base, string $rel): string
{
    return 'name="' . esc_attr(akrapro_name($base, $rel)) . '" data-rel="' . esc_attr($rel) . '"';
}

function akrapro_field_text(string $base, string $rel, string $label, $value, string $hint = ''): void
{
    echo '<p class="akr-field"><label>' . esc_html($label) . '</label>';
    echo '<input type="text" class="regular-text" ' . akrapro_attr($base, $rel) . ' value="' . esc_attr((string) $value) . '">';
    if ($hint !== '') {
        echo '<span class="description">' . esc_html($hint) . '</span>';
    }
    echo '</p>';
}

function akrapro_field_number(string $base, string $rel, string $label, $value): void
{
    echo '<p class="akr-field"><label>' . esc_html($label) . '</label>';
    echo '<input type="number" class="small-text" ' . akrapro_attr($base, $rel) . ' value="' . esc_attr((string) $value) . '">';
    echo '</p>';
}

function akrapro_field_textarea(string $base, string $rel, string $label, $value, string $hint = ''): void
{
    echo '<p class="akr-field"><label>' . esc_html($label) . '</label>';
    echo '<textarea rows="4" class="large-text" ' . akrapro_attr($base, $rel) . '>' . esc_textarea((string) $value) . '</textarea>';
    if ($hint !== '') {
        echo '<span class="description">' . esc_html($hint) . '</span>';
    }
    echo '</p>';
}

function akrapro_field_lines(string $base, string $rel, string $label, $value, string $hint = ''): void
{
    $lines = is_array($value) ? implode("\n", $value) : (string) $value;
    akrapro_field_textarea($base, $rel, $label, $lines, $hint !== '' ? $hint : 'Одна строка — один элемент.');
}

function akrapro_field_checkbox(string $base, string $rel, string $label, bool $checked): void
{
    echo '<p class="akr-field akr-check"><label>';
    echo '<input type="hidden" ' . akrapro_attr($base, $rel) . ' value="0">';
    echo '<input type="checkbox" ' . akrapro_attr($base, $rel) . ' value="1" ' . checked($checked, true, false) . '>';
    echo ' ' . esc_html($label) . '</label></p>';
}

function akrapro_field_select(string $base, string $rel, string $label, $value, array $options): void
{
    echo '<p class="akr-field"><label>' . esc_html($label) . '</label>';
    echo '<select ' . akrapro_attr($base, $rel) . '>';
    foreach ($options as $optionValue => $optionLabel) {
        echo '<option value="' . esc_attr($optionValue) . '" ' . selected($value, $optionValue, false) . '>' . esc_html($optionLabel) . '</option>';
    }
    echo '</select></p>';
}

function akrapro_field_image(string $base, string $rel, string $label, $value, string $hint = '', string $idRel = '', $idValue = 0): void
{
    $value = (string) $value;
    echo '<div class="akr-field akr-field-image"><label>' . esc_html($label) . '</label>';
    echo '<input type="text" class="regular-text akr-url" ' . akrapro_attr($base, $rel) . ' data-id-rel="' . esc_attr($idRel) . '" value="' . esc_attr($value) . '"> ';
    echo '<button type="button" class="button akr-media" data-rel="' . esc_attr($rel) . '"' . ($idRel !== '' ? ' data-id-rel="' . esc_attr($idRel) . '"' : '') . '>Выбрать из медиатеки</button>';
    if ($hint !== '') {
        echo '<span class="description">' . esc_html($hint) . '</span>';
    }
    if ($idRel !== '') {
        echo '<input type="hidden" ' . akrapro_attr($base, $idRel) . ' value="' . esc_attr((string) $idValue) . '">';
    }
    echo '<img class="akr-preview" src="' . esc_url($value) . '" alt=""' . ($value === '' ? ' style="display:none"' : '') . '>';
    echo '</div>';
}

function akrapro_rep_open(string $name, string $title, string $addText): void
{
    echo '<div class="akr-rep" data-name="' . esc_attr($name) . '">';
    echo '<h3>' . esc_html($title) . '</h3>';
    echo '<div class="akr-items">';
}

function akrapro_item_head(string $title): void
{
    echo '<div class="akr-item-head">';
    echo '<button type="button" class="akr-item-toggle" aria-expanded="true">';
    echo '<span class="akr-item-caret" aria-hidden="true">▾</span>';
    echo '<strong class="akr-item-title">' . esc_html($title) . '</strong>';
    echo '<span class="akr-item-preview"></span>';
    echo '</button>';
    echo '<span class="akr-item-actions">';
    echo '<button type="button" class="button-link akr-up" title="Переместить выше" aria-label="Переместить выше">↑</button>';
    echo '<button type="button" class="button-link akr-down" title="Переместить ниже" aria-label="Переместить ниже">↓</button>';
    echo '<button type="button" class="button-link akr-duplicate" title="Дублировать">Дублировать</button>';
    echo '<button type="button" class="button-link akr-remove">Удалить</button>';
    echo '</span></div>';
}

function akrapro_rep_template(string $title, callable $render, string $addText): void
{
    echo '</div>';
    echo '<button type="button" class="button button-secondary akr-add">' . esc_html($addText) . '</button>';
    echo '<template class="akr-tpl"><div class="akr-item">';
    akrapro_item_head($title);
    echo '<div class="akr-item-body">';
    $render('__BASE__');
    echo '</div></div></template>';
    echo '</div>';
}

function akrapro_item_open(string $title): void
{
    echo '<div class="akr-item">';
    akrapro_item_head($title);
    echo '<div class="akr-item-body">';
}

function akrapro_item_close(): void
{
    echo '</div></div>';
}

function akrapro_section_open(string $id, string $title, string $description = ''): void
{
    echo '<section class="akr-section" id="akrapro-section-' . esc_attr($id) . '" data-akr-section="' . esc_attr($id) . '" data-akr-title="' . esc_attr($title) . '">';
    echo '<div class="akr-section-head"><h2>' . esc_html($title) . '</h2>';
    echo '<button type="button" class="button-link akr-collapse" aria-expanded="true">Свернуть</button></div>';
    if ($description !== '') {
        echo '<p class="akr-section-desc">' . esc_html($description) . '</p>';
    }
    echo '<div class="akr-section-body">';
}

function akrapro_section_close(): void
{
    echo '</div></section>';
}

// ---------------------------------------------------------------------------
// Admin page
// ---------------------------------------------------------------------------

function akrapro_content_render_page(): void
{
    if (!current_user_can('manage_options')) {
        return;
    }

    $data = akrapro_content_data();
    $site = is_array($data['site'] ?? null) ? $data['site'] : [];
    $hero = is_array($data['hero'] ?? null) ? $data['hero'] : [];
    $media = is_array($data['media'] ?? null) ? $data['media'] : [];
    $school = is_array($data['school'] ?? null) ? $data['school'] : [];
    $shop = is_array($data['shop'] ?? null) ? $data['shop'] : [];

    $sections = [
        'contacts' => 'Контакты',
        'hero' => 'Первый экран',
        'services' => 'Услуги и цены',
        'works' => 'Работы',
        'media' => 'Медиа',
        'school' => 'Школа',
        'shop' => 'Магазин',
        'other' => 'Прочее',
        'deploy' => 'Деплой',
        'backup' => 'Резервные копии',
        'json' => 'JSON',
    ];

    echo '<div class="wrap akrapro-admin">';
    echo '<h1>Akrapro Content</h1>';
    settings_errors(AKRAPRO_CONTENT_OPTION);

    if (isset($_GET['akrapro_restored'])) {
        echo '<div class="notice notice-success is-dismissible"><p>Резервная копия восстановлена. Проверьте контент и деплой.</p></div>';
    }

    echo '<p class="akr-intro">Меняйте текст, цены, картинки и товары. После сохранения запускается деплой, если он настроен. Разделы можно сворачивать, а сверху есть поиск по полям и значениям.</p>';
    echo '<p class="akr-tip">Совет: начните с поиска — например, введите «керамика», «телефон» или «45 000», чтобы сразу найти нужное.</p>';

    echo '<div class="akr-layout">';

    echo '<aside class="akr-sidebar" aria-label="Разделы контента">';
    echo '<div class="akr-sidebar-title">Разделы</div><nav>';
    foreach ($sections as $id => $title) {
        echo '<a href="#akrapro-section-' . esc_attr($id) . '">' . esc_html($title) . '</a>';
    }
    echo '</nav><div class="akr-sidebar-help"><strong>Массивы заменяются целиком.</strong><br>Удалённая услуга, работа или товар исчезнет с сайта. JSON внизу — резервный режим.</div></aside>';

    echo '<div class="akr-main">';

    echo '<div class="akr-topbar">';
    echo '<div class="akr-topbar-row">';
    echo '<label class="akr-search"><span class="screen-reader-text">Найти поле или значение</span>';
    echo '<input type="search" id="akr-search" placeholder="Найти поле, цену или текст…" autocomplete="off"></label>';
    echo '<div class="akr-topbar-actions">';
    echo '<button type="button" class="button" data-akr-expand-all>Развернуть все</button>';
    echo '<button type="button" class="button" data-akr-collapse-all>Свернуть все</button>';
    echo '<span class="akr-dirty-label">Все изменения сохранены</span>';
    echo '<button type="submit" class="button button-primary" form="akrapro-content-form">Сохранить</button>';
    echo '</div></div><div class="akr-quick">';
    $quick = [
        'contacts' => 'Телефон и адрес',
        'services' => 'Услуги и цены',
        'works' => 'Работы',
        'shop' => 'Товары',
        'deploy' => 'Деплой',
    ];
    foreach ($quick as $id => $label) {
        echo '<button type="button" class="button-link" data-akr-goto="' . esc_attr($id) . '">' . esc_html($label) . '</button>';
    }
    echo '</div></div>';

    echo '<p class="akr-no-results">Ничего не найдено. Попробуйте другое слово или очистите поиск.</p>';

    echo '<form method="post" action="options.php" class="akrapro-form" id="akrapro-content-form">';
    settings_fields('akrapro_content');
    echo '<input type="hidden" name="akrapro_mode" value="form">';
    echo '<input type="hidden" name="' . esc_attr(AKRAPRO_CONTENT_OPTION) . '" value="">';

    // Контакты
    akrapro_section_open('contacts', 'Контакты', 'Название, адрес, телефон, WhatsApp и часы работы.');
    akrapro_field_text('akrapro', 'site.name', 'Название', $site['name'] ?? '');
    akrapro_field_text('akrapro', 'site.tagline', 'Подзаголовок', $site['tagline'] ?? '');
    akrapro_field_text('akrapro', 'site.address', 'Адрес', $site['address'] ?? '');
    akrapro_field_text('akrapro', 'site.addressShort', 'Адрес коротко', $site['addressShort'] ?? '');
    akrapro_field_text('akrapro', 'site.phone', 'Телефон', $site['phone'] ?? '');
    akrapro_field_text('akrapro', 'site.hours', 'Часы работы', $site['hours'] ?? '');
    akrapro_field_text('akrapro', 'site.whatsapp', 'WhatsApp (только цифры)', $site['whatsapp'] ?? '');
    echo '<p class="description">Ссылка для звонка и карта пересчитываются из телефона и адреса автоматически.</p>';
    akrapro_section_close();

    // Первый экран
    akrapro_section_open('hero', 'Первый экран', 'Заголовок, описание, кнопки, картинка и цифры.');
    akrapro_field_text('akrapro', 'hero.eyebrow', 'Надзаголовок', $hero['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'hero.title', 'Заголовок (строка = перенос)', $hero['title'] ?? []);
    akrapro_field_textarea('akrapro', 'hero.lead', 'Описание', $hero['lead'] ?? '');
    akrapro_field_text('akrapro', 'hero.primary', 'Кнопка 1', $hero['primary'] ?? '');
    akrapro_field_text('akrapro', 'hero.secondary', 'Кнопка 2', $hero['secondary'] ?? '');
    akrapro_field_text('akrapro', 'hero.note', 'Подпись под кнопками', $hero['note'] ?? '');
    $heroImage = is_array($hero['image'] ?? null) ? $hero['image'] : [];
    akrapro_field_image('akrapro', 'hero.image.src', 'Картинка', $heroImage['src'] ?? '', 'JPEG/PNG или WebP. Для hero лучше 1920×1080. WebP создаётся автоматически.', 'hero.image.id', $heroImage['id'] ?? 0);
    echo '<input type="hidden" ' . akrapro_attr('akrapro', 'hero.image.srcSet') . ' value="' . esc_attr($heroImage['srcSet'] ?? '') . '">';
    akrapro_field_text('akrapro', 'hero.image.alt', 'Описание картинки', $heroImage['alt'] ?? '');

    akrapro_rep_open('hero.facts', 'Цифры на первом экране', 'Добавить цифру');
    foreach ((array) ($hero['facts'] ?? []) as $i => $fact) {
        $base = 'akrapro[hero][facts][' . $i . ']';
        akrapro_item_open('Цифра ' . ($i + 1));
        akrapro_field_number($base, 'value', 'Значение', $fact['value'] ?? 0);
        akrapro_field_text($base, 'suffix', 'Суффикс', $fact['suffix'] ?? '');
        akrapro_field_text($base, 'label', 'Подпись', $fact['label'] ?? '');
        akrapro_field_checkbox($base, 'animate', 'Анимировать', !empty($fact['animate']));
        akrapro_item_close();
    }
    akrapro_rep_template('Цифра', static function (string $base): void {
        akrapro_field_number($base, 'value', 'Значение', 0);
        akrapro_field_text($base, 'suffix', 'Суффикс', '');
        akrapro_field_text($base, 'label', 'Подпись', '');
        akrapro_field_checkbox($base, 'animate', 'Анимировать', true);
    }, 'Добавить цифру');
    akrapro_section_close();

    // Услуги
    akrapro_section_open('services', 'Услуги и цены', 'Группы услуг и позиции с ценами. Порядок в форме = порядок на сайте.');
    akrapro_rep_open('services', 'Группы услуг', 'Добавить группу');
    foreach ((array) ($data['services'] ?? []) as $i => $group) {
        $base = 'akrapro[services][' . $i . ']';
        akrapro_item_open('Группа ' . ($i + 1));
        echo '<input type="hidden" ' . akrapro_attr($base, 'id') . ' value="' . esc_attr((string) ($group['id'] ?? '')) . '">';
        akrapro_field_text($base, 'tag', 'Категория', $group['tag'] ?? '');
        akrapro_field_text($base, 'title', 'Название группы', $group['title'] ?? '');
        akrapro_field_text($base, 'summary', 'Короткое описание', $group['summary'] ?? '');
        akrapro_field_image($base, 'image', 'Картинка', $group['image'] ?? '', 'WebP создаётся автоматически.', 'imageId', $group['imageId'] ?? 0);
        akrapro_field_text($base, 'imageAlt', 'Описание фото', $group['imageAlt'] ?? '');

        akrapro_rep_open('items', 'Позиции и цены', 'Добавить позицию');
        foreach ((array) ($group['items'] ?? []) as $j => $item) {
            $itemBase = $base . '[items][' . $j . ']';
            akrapro_item_open('Позиция ' . ($j + 1));
            akrapro_field_text($itemBase, 'name', 'Название', $item['name'] ?? '');
            akrapro_field_text($itemBase, 'price', 'Цена', $item['price'] ?? '');
            akrapro_item_close();
        }
        akrapro_rep_template('Позиция', static function (string $itemBase): void {
            akrapro_field_text($itemBase, 'name', 'Название', '');
            akrapro_field_text($itemBase, 'price', 'Цена', '');
        }, 'Добавить позицию');

        akrapro_item_close();
    }
    akrapro_rep_template('Группа', static function (string $base): void {
        echo '<input type="hidden" ' . akrapro_attr($base, 'id') . ' value="">';
        akrapro_field_text($base, 'tag', 'Категория', '');
        akrapro_field_text($base, 'title', 'Название группы', '');
        akrapro_field_text($base, 'summary', 'Короткое описание', '');
        akrapro_field_image($base, 'image', 'Картинка', '', '', 'imageId', 0);
        akrapro_field_text($base, 'imageAlt', 'Описание фото', '');
        akrapro_rep_open('items', 'Позиции и цены', 'Добавить позицию');
        akrapro_rep_template('Позиция', static function (string $itemBase): void {
            akrapro_field_text($itemBase, 'name', 'Название', '');
            akrapro_field_text($itemBase, 'price', 'Цена', '');
        }, 'Добавить позицию');
    }, 'Добавить группу');
    akrapro_section_close();

    // Работы
    akrapro_section_open('works', 'Работы (портфолио)', 'Фото, подписи и ширина плитки.');
    akrapro_rep_open('works', 'Работы', 'Добавить работу');
    foreach ((array) ($data['works'] ?? []) as $i => $work) {
        $base = 'akrapro[works][' . $i . ']';
        akrapro_item_open('Работа ' . ($i + 1));
        akrapro_field_image($base, 'src', 'Фото', $work['src'] ?? '', 'WebP создаётся автоматически.', 'id', $work['id'] ?? 0);
        echo '<input type="hidden" ' . akrapro_attr($base, 'srcSet') . ' value="' . esc_attr($work['srcSet'] ?? '') . '">';
        akrapro_field_text($base, 'title', 'Название', $work['title'] ?? '');
        akrapro_field_text($base, 'tag', 'Категория', $work['tag'] ?? '');
        akrapro_field_text($base, 'meta', 'Подпись', $work['meta'] ?? '');
        akrapro_field_text($base, 'alt', 'Описание фото', $work['alt'] ?? '');
        akrapro_field_select($base, 'size', 'Ширина плитки', $work['size'] ?? 'lg:col-span-5', [
            'lg:col-span-4' => 'Узкая',
            'lg:col-span-5' => 'Средняя',
            'lg:col-span-7' => 'Широкая',
        ]);
        akrapro_item_close();
    }
    akrapro_rep_template('Работа', static function (string $base): void {
        akrapro_field_image($base, 'src', 'Фото', '', 'WebP создаётся автоматически.', 'id', 0);
        echo '<input type="hidden" ' . akrapro_attr($base, 'srcSet') . ' value="">';
        akrapro_field_text($base, 'title', 'Название', '');
        akrapro_field_text($base, 'tag', 'Категория', '');
        akrapro_field_text($base, 'meta', 'Подпись', '');
        akrapro_field_text($base, 'alt', 'Описание фото', '');
        akrapro_field_select($base, 'size', 'Ширина плитки', 'lg:col-span-5', [
            'lg:col-span-4' => 'Узкая',
            'lg:col-span-5' => 'Средняя',
            'lg:col-span-7' => 'Широкая',
        ]);
    }, 'Добавить работу');
    akrapro_section_close();

    // Медиа
    akrapro_section_open('media', 'Медиа (видео)', 'YouTube-ссылки и обложки. Большой ролик и лента.');
    akrapro_field_text('akrapro', 'media.eyebrow', 'Надзаголовок', $media['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'media.title', 'Заголовок', $media['title'] ?? []);
    akrapro_field_textarea('akrapro', 'media.lead', 'Описание', $media['lead'] ?? '');
    $featured = is_array($media['featured'] ?? null) ? $media['featured'] : [];
    echo '<h3>Большой ролик</h3>';
    akrapro_field_text('akrapro', 'media.featured.url', 'Ссылка YouTube или ID', $featured['id'] ?? '');
    akrapro_field_text('akrapro', 'media.featured.title', 'Название', $featured['title'] ?? '');
    akrapro_field_text('akrapro', 'media.featured.note', 'Подпись', $featured['note'] ?? '');
    akrapro_field_image('akrapro', 'media.featured.poster', 'Обложка', $featured['poster'] ?? '', 'Пусто — возьмётся обложка YouTube. WebP создаётся автоматически.', 'posterId', $featured['posterId'] ?? 0);

    akrapro_rep_open('media.episodes', 'Ролики в ленте', 'Добавить ролик');
    foreach ((array) ($media['episodes'] ?? []) as $i => $episode) {
        $base = 'akrapro[media][episodes][' . $i . ']';
        akrapro_item_open('Ролик ' . ($i + 1));
        akrapro_field_text($base, 'url', 'Ссылка YouTube или ID', $episode['id'] ?? '');
        akrapro_field_text($base, 'title', 'Название', $episode['title'] ?? '');
        akrapro_field_text($base, 'note', 'Подпись', $episode['note'] ?? '');
        akrapro_field_image($base, 'poster', 'Обложка', $episode['poster'] ?? '', '', 'posterId', $episode['posterId'] ?? 0);
        akrapro_item_close();
    }
    akrapro_rep_template('Ролик', static function (string $base): void {
        akrapro_field_text($base, 'url', 'Ссылка YouTube или ID', '');
        akrapro_field_text($base, 'title', 'Название', '');
        akrapro_field_text($base, 'note', 'Подпись', '');
        akrapro_field_image($base, 'poster', 'Обложка', '', '', 'posterId', 0);
    }, 'Добавить ролик');
    akrapro_section_close();

    // Школа
    akrapro_section_open('school', 'Школа', 'Курсы, цены, длительность и что входит.');
    akrapro_field_text('akrapro', 'school.eyebrow', 'Надзаголовок', $school['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'school.title', 'Заголовок', $school['title'] ?? []);
    akrapro_field_textarea('akrapro', 'school.lead', 'Описание', $school['lead'] ?? '');
    akrapro_field_image('akrapro', 'school.image', 'Картинка блока', $school['image'] ?? '', 'WebP создаётся автоматически.', 'imageId', $school['imageId'] ?? 0);
    akrapro_field_text('akrapro', 'school.alt', 'Описание картинки', $school['alt'] ?? '');

    akrapro_rep_open('school.courses', 'Курсы', 'Добавить курс');
    foreach ((array) ($school['courses'] ?? []) as $i => $course) {
        $base = 'akrapro[school][courses][' . $i . ']';
        akrapro_item_open('Курс ' . ($i + 1));
        akrapro_field_text($base, 'title', 'Название курса', $course['title'] ?? '');
        akrapro_field_text($base, 'price', 'Цена', $course['price'] ?? '');
        akrapro_field_text($base, 'duration', 'Длительность', $course['duration'] ?? '');
        akrapro_field_image($base, 'image', 'Фото курса', $course['image'] ?? '', 'WebP создаётся автоматически.', 'imageId', $course['imageId'] ?? 0);
        akrapro_field_lines($base, 'points', 'Что входит (строка = пункт)', $course['points'] ?? []);
        akrapro_item_close();
    }
    akrapro_rep_template('Курс', static function (string $base): void {
        akrapro_field_text($base, 'title', 'Название курса', '');
        akrapro_field_text($base, 'price', 'Цена', '');
        akrapro_field_text($base, 'duration', 'Длительность', '');
        akrapro_field_image($base, 'image', 'Фото курса', '', 'WebP создаётся автоматически.', 'imageId', 0);
        akrapro_field_lines($base, 'points', 'Что входит (строка = пункт)', []);
    }, 'Добавить курс');
    akrapro_section_close();

    // Магазин
    akrapro_section_open('shop', 'Магазин', 'Товары, цены, фото и галерея. Категории создаются из поля «Категория».');
    akrapro_field_text('akrapro', 'shop.eyebrow', 'Надзаголовок', $shop['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'shop.title', 'Заголовок (строка = перенос)', $shop['title'] ?? []);
    akrapro_field_textarea('akrapro', 'shop.lead', 'Описание', $shop['lead'] ?? '');
    akrapro_field_text('akrapro', 'shop.pickupNote', 'Самовывоз', $shop['pickupNote'] ?? '');
    akrapro_field_text('akrapro', 'shop.deliveryNote', 'Доставка', $shop['deliveryNote'] ?? '');
    echo '<input type="hidden" name="akrapro[shop][productsPresent]" value="1">';

    akrapro_rep_open('shop.products', 'Товары', 'Добавить товар');
    foreach ((array) ($shop['products'] ?? []) as $i => $product) {
        $base = 'akrapro[shop][products][' . $i . ']';
        akrapro_item_open('Товар ' . ($i + 1));
        akrapro_field_text($base, 'title', 'Название', $product['title'] ?? '');
        akrapro_field_text($base, 'id', 'ID для ссылки', $product['id'] ?? '', 'Латиницей, без пробелов. Если пусто — создастся из названия. Меняйте только если уверены.');
        akrapro_field_text($base, 'category', 'Категория', $product['category'] ?? '', 'Например: Автохимия, Аксессуары, Материалы, Сертификаты.');
        akrapro_field_number($base, 'price', 'Цена, ₽', $product['price'] ?? 0);
        akrapro_field_number($base, 'oldPrice', 'Старая цена, ₽', $product['oldPrice'] ?? 0);
        akrapro_field_text($base, 'badge', 'Бейдж', $product['badge'] ?? '', 'Например: Хит, Новинка. Пусто — без бейджа.');
        akrapro_field_textarea($base, 'description', 'Описание', $product['description'] ?? '');
        akrapro_field_lines($base, 'specs', 'Характеристики (строка = пункт)', $product['specs'] ?? []);
        akrapro_field_image($base, 'image', 'Главное фото', $product['image'] ?? '', 'WebP создаётся автоматически.', 'imageId', $product['imageId'] ?? 0);
        akrapro_field_text($base, 'imageAlt', 'Описание фото', $product['imageAlt'] ?? '');

        akrapro_rep_open('gallery', 'Галерея', 'Добавить фото');
        foreach ((array) ($product['gallery'] ?? []) as $j => $photo) {
            $photoBase = $base . '[gallery][' . $j . ']';
            akrapro_item_open('Фото ' . ($j + 1));
            akrapro_field_image($photoBase, 'src', 'Фото', $photo['src'] ?? '', '', 'id', $photo['id'] ?? 0);
            akrapro_field_text($photoBase, 'alt', 'Описание', $photo['alt'] ?? '');
            akrapro_item_close();
        }
        akrapro_rep_template('Фото', static function (string $photoBase): void {
            akrapro_field_image($photoBase, 'src', 'Фото', '', '', 'id', 0);
            akrapro_field_text($photoBase, 'alt', 'Описание', '');
        }, 'Добавить фото');

        akrapro_item_close();
    }
    akrapro_rep_template('Товар', static function (string $base): void {
        akrapro_field_text($base, 'title', 'Название', '');
        akrapro_field_text($base, 'id', 'ID для ссылки', '', 'Латиницей, без пробелов. Если пусто — создастся из названия.');
        akrapro_field_text($base, 'category', 'Категория', '', 'Например: Автохимия, Аксессуары, Материалы, Сертификаты.');
        akrapro_field_number($base, 'price', 'Цена, ₽', 0);
        akrapro_field_number($base, 'oldPrice', 'Старая цена, ₽', 0);
        akrapro_field_text($base, 'badge', 'Бейдж', '', 'Например: Хит, Новинка.');
        akrapro_field_textarea($base, 'description', 'Описание', '');
        akrapro_field_lines($base, 'specs', 'Характеристики (строка = пункт)', []);
        akrapro_field_image($base, 'image', 'Главное фото', '', 'WebP создаётся автоматически.', 'imageId', 0);
        akrapro_field_text($base, 'imageAlt', 'Описание фото', '');
        akrapro_rep_open('gallery', 'Галерея', 'Добавить фото');
        akrapro_rep_template('Фото', static function (string $photoBase): void {
            akrapro_field_image($photoBase, 'src', 'Фото', '', '', 'id', 0);
            akrapro_field_text($photoBase, 'alt', 'Описание', '');
        }, 'Добавить фото');
    }, 'Добавить товар');
    akrapro_section_close();

    // Прочее
    akrapro_section_open('other', 'Прочее', 'Бегущая строка, преимущества, YouTube-канал и меню.');
    echo '<p class="description">Пункт «Магазин» добавляется на сайт автоматически, даже если его нет в списке меню ниже.</p>';
    akrapro_field_lines('akrapro', 'marquee', 'Бегущая строка', $data['marquee'] ?? []);
    akrapro_field_lines('akrapro', 'trust', 'Преимущества в футере', $data['trust'] ?? []);
    akrapro_field_text('akrapro', 'ytChannel', 'Ссылка на YouTube-канал', $data['ytChannel'] ?? '');

    akrapro_rep_open('nav', 'Меню', 'Добавить пункт');
    foreach ((array) ($data['nav'] ?? []) as $i => $navItem) {
        $base = 'akrapro[nav][' . $i . ']';
        akrapro_item_open('Пункт ' . ($i + 1));
        akrapro_field_text($base, 'label', 'Название', $navItem['label'] ?? '');
        akrapro_field_text($base, 'href', 'Ссылка', $navItem['href'] ?? '', 'Например #services');
        akrapro_item_close();
    }
    akrapro_rep_template('Пункт', static function (string $base): void {
        akrapro_field_text($base, 'label', 'Название', '');
        akrapro_field_text($base, 'href', 'Ссылка', '');
    }, 'Добавить пункт');
    akrapro_section_close();

    submit_button('Сохранить контент');
    echo '</form>';

    // Deploy settings
    akrapro_section_open('deploy', 'Деплой', 'Webhook, токен и статус последнего запуска.');
    echo '<p class="description">Если форма не сохраняется, задайте константы <code>AKRAPRO_DEPLOY_WEBHOOK</code> и <code>AKRAPRO_DEPLOY_TOKEN</code> в <code>wp-config.php</code> — они важнее полей ниже.</p>';

    $deploy_webhook = defined('AKRAPRO_DEPLOY_WEBHOOK')
        ? (string) AKRAPRO_DEPLOY_WEBHOOK
        : (string) get_option(AKRAPRO_WEBHOOK_OPTION, '');

    if ($deploy_webhook === '') {
        echo '<div class="notice notice-warning inline"><p><strong>Автодеплой не настроен.</strong> Изменения уйдут на сайт только после ручного запуска GitHub Actions или по расписанию.</p></div>';
    } else {
        echo '<p class="description">Текущий webhook: <code>' . esc_html($deploy_webhook) . '</code></p>';
    }

    echo '<form method="post" action="options.php">';
    settings_fields('akrapro_deploy');
    echo '<p class="akr-field"><label>Deploy webhook</label>';
    echo '<input type="url" class="regular-text" name="' . esc_attr(AKRAPRO_WEBHOOK_OPTION) . '" value="' . esc_attr((string) get_option(AKRAPRO_WEBHOOK_OPTION, '')) . '" placeholder="https://api.github.com/repos/USER/REPO/dispatches">';
    echo '<span class="description">Необязательно. Вызывается после сохранения контента.</span></p>';
    echo '<p class="akr-field"><label>Токен webhook</label>';
    echo '<input type="text" class="regular-text" name="' . esc_attr(AKRAPRO_WEBHOOK_TOKEN_OPTION) . '" value="' . esc_attr((string) get_option(AKRAPRO_WEBHOOK_TOKEN_OPTION, '')) . '">';
    echo '<span class="description">Для GitHub: fine-grained token с правом <code>Contents: Read and write</code>. Уходит в заголовке Authorization.</span></p>';
    submit_button('Сохранить деплой');
    echo '</form>';

    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" style="margin-top:10px">';
    wp_nonce_field('akrapro_test_deploy');
    echo '<input type="hidden" name="action" value="akrapro_test_deploy">';
    submit_button('Проверить вебхук и запустить деплой', 'secondary', 'submit', false);
    echo '</form>';

    $status = get_option(AKRAPRO_DEPLOY_STATUS_OPTION, []);
    if (is_array($status) && !empty($status['time'])) {
        $code = (int) ($status['code'] ?? 0);
        $ok = $code >= 200 && $code < 300;
        $attempts = (int) ($status['attempts'] ?? 1);
        echo '<p class="description" style="margin-top:10px"><strong>Последний запуск:</strong> ' .
            esc_html(wp_date('d.m.Y H:i', (int) $status['time'])) .
            ' — ' . ($ok ? 'успешно' : 'ошибка') .
            ($code > 0 ? ' (HTTP ' . $code . ')' : '') .
            ($attempts > 1 ? ', попыток: ' . $attempts : '') .
            '</p>';
        $message = (string) ($status['message'] ?? '');
        if ($message !== '') {
            echo '<p class="description" style="max-width:720px;overflow-wrap:anywhere">' . esc_html($message) . '</p>';
        }
    }

    echo '<p class="description">Вебхук — основной триггер. Расписание GitHub может задерживаться, поэтому после сохранения проверьте, что запуск появился в Actions.</p>';
    akrapro_section_close();

    // Резервные копии
    akrapro_section_open('backup', 'Резервные копии', 'Скачайте JSON или восстановите предыдущую версию.');
    $export_url = wp_nonce_url(admin_url('admin-post.php?action=akrapro_export'), 'akrapro_export');
    echo '<p><a class="button" href="' . esc_url($export_url) . '" data-akr-ignore-dirty>Скачать копию JSON</a></p>';

    $history = get_option(AKRAPRO_HISTORY_OPTION, []);
    if (is_array($history) && $history !== []) {
        echo '<p class="description">Сохраняются последние 5 версий. Восстановление заменит текущий контент и запустит деплой.</p>';
        echo '<div class="akr-history">';
        foreach ($history as $index => $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $time = (int) ($entry['time'] ?? 0);
            $json = (string) ($entry['json'] ?? '');
            $restore_url = wp_nonce_url(
                add_query_arg(
                    ['action' => 'akrapro_restore_backup', 'index' => (int) $index],
                    admin_url('admin-post.php')
                ),
                'akrapro_restore_backup'
            );
            echo '<div class="akr-history-row"><span>' . esc_html($time ? wp_date('d.m.Y H:i', $time) : '—') . ' · ' . esc_html(size_format(strlen($json))) . '</span>';
            echo '<a class="button button-small" href="' . esc_url($restore_url) . '" data-akr-ignore-dirty onclick="return confirm(\'Восстановить эту версию? Текущий контент будет заменён.\')">Восстановить</a></div>';
        }
        echo '</div>';
    } else {
        echo '<p class="description">Пока нет сохранённых версий. Первая появится после следующего сохранения.</p>';
    }
    akrapro_section_close();

    // Advanced JSON
    akrapro_section_open('json', 'JSON (расширенный режим)', 'Резервный вариант: весь контент одним документом.');
    echo '<form method="post" action="options.php">';
    settings_fields('akrapro_content');
    echo '<input type="hidden" name="akrapro_mode" value="json">';
    echo '<textarea name="' . esc_attr(AKRAPRO_CONTENT_OPTION) . '" rows="24" class="large-text code" spellcheck="false">';
    echo esc_textarea((string) wp_json_encode(akrapro_content_data(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    echo '</textarea>';
    submit_button('Сохранить JSON');
    echo '</form>';
    akrapro_section_close();

    echo '</div>'; // .akr-main
    echo '</div>'; // .akr-layout
    echo '</div>'; // .wrap
}

// ---------------------------------------------------------------------------
// Deploy webhook
// ---------------------------------------------------------------------------

function akrapro_dispatch_deploy(): array
{
    $webhook = defined('AKRAPRO_DEPLOY_WEBHOOK')
        ? (string) AKRAPRO_DEPLOY_WEBHOOK
        : esc_url_raw((string) get_option(AKRAPRO_WEBHOOK_OPTION, ''));

    if ($webhook === '') {
        return ['code' => 0, 'message' => 'Webhook не настроен'];
    }

    $headers = [
        'Content-Type' => 'application/json',
        'Accept' => 'application/vnd.github+json',
        'User-Agent' => 'Akrapro-WordPress/1.0',
    ];

    $token = defined('AKRAPRO_DEPLOY_TOKEN')
        ? (string) AKRAPRO_DEPLOY_TOKEN
        : (string) get_option(AKRAPRO_WEBHOOK_TOKEN_OPTION, '');
    if ($token !== '') {
        $headers['Authorization'] = 'Bearer ' . $token;
    }

    $response = wp_remote_post($webhook, [
        'timeout' => 10,
        'blocking' => true,
        'headers' => $headers,
        'body' => wp_json_encode([
            'event_type' => 'content-updated',
            'client_payload' => [
                'source' => 'akrapro-wordpress',
            ],
        ]),
    ]);

    if (is_wp_error($response)) {
        return ['code' => 0, 'message' => $response->get_error_message()];
    }

    $code = (int) wp_remote_retrieve_response_code($response);
    $body = trim((string) wp_remote_retrieve_body($response));
    if ($body === '') {
        $body = $code >= 200 && $code < 300 ? 'Запрос принят GitHub' : 'Пустой ответ';
    }

    return ['code' => $code, 'message' => substr($body, 0, 300)];
}

function akrapro_content_trigger_deploy($old_value, $value): void
{
    if ($old_value === $value) {
        return;
    }

    // Keep the last 5 versions so a bad save can be rolled back from the form.
    if (is_string($old_value) && trim($old_value) !== '' && $old_value !== '{}') {
        $history = get_option(AKRAPRO_HISTORY_OPTION, []);
        if (!is_array($history)) {
            $history = [];
        }
        array_unshift($history, ['time' => time(), 'json' => $old_value]);
        update_option(AKRAPRO_HISTORY_OPTION, array_slice($history, 0, 5), false);
    }

    $result = akrapro_dispatch_deploy();
    $attempts = 1;

    // GitHub can briefly return 5xx / drop the connection. One retry is enough.
    if ($result['code'] === 0 || $result['code'] >= 500) {
        $result = akrapro_dispatch_deploy();
        $attempts = 2;
    }

    update_option(
        AKRAPRO_DEPLOY_STATUS_OPTION,
        [
            'time' => time(),
            'code' => $result['code'],
            'message' => $result['message'],
            'attempts' => $attempts,
        ],
        false
    );
}
add_action('update_option_' . AKRAPRO_CONTENT_OPTION, 'akrapro_content_trigger_deploy', 10, 2);

function akrapro_export_content(): void
{
    if (!current_user_can('manage_options')) {
        wp_die('Недостаточно прав');
    }

    check_admin_referer('akrapro_export');
    nocache_headers();
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="akrapro-content-' . gmdate('Y-m-d-His') . '.json"');

    echo wp_json_encode(
        akrapro_content_data(),
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}
add_action('admin_post_akrapro_export', 'akrapro_export_content');

function akrapro_restore_backup(): void
{
    if (!current_user_can('manage_options')) {
        wp_die('Недостаточно прав');
    }

    check_admin_referer('akrapro_restore_backup');

    $index = isset($_GET['index']) ? (int) $_GET['index'] : -1;
    $history = get_option(AKRAPRO_HISTORY_OPTION, []);
    if (is_array($history) && isset($history[$index]) && is_array($history[$index]) && isset($history[$index]['json'])) {
        $json = (string) $history[$index]['json'];
        if (json_decode($json) instanceof stdClass) {
            update_option(AKRAPRO_CONTENT_OPTION, $json);
        }
    }

    wp_safe_redirect(
        add_query_arg(
            ['page' => 'akrapro-content', 'akrapro_restored' => '1'],
            admin_url('options-general.php')
        )
    );
    exit;
}
add_action('admin_post_akrapro_restore_backup', 'akrapro_restore_backup');

function akrapro_test_deploy(): void
{
    if (!current_user_can('manage_options')) {
        wp_die('Недостаточно прав');
    }

    check_admin_referer('akrapro_test_deploy');

    $result = akrapro_dispatch_deploy();
    update_option(
        AKRAPRO_DEPLOY_STATUS_OPTION,
        [
            'time' => time(),
            'code' => $result['code'],
            'message' => $result['message'],
            'attempts' => 1,
        ],
        false
    );

    wp_safe_redirect(
        add_query_arg(
            [
                'page' => 'akrapro-content',
                'akrapro_deploy_test' => $result['code'] >= 200 && $result['code'] < 300 ? 'ok' : 'fail',
            ],
            admin_url('options-general.php')
        )
    );
    exit;
}
add_action('admin_post_akrapro_test_deploy', 'akrapro_test_deploy');
