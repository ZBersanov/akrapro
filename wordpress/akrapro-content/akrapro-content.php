<?php
/**
 * Plugin Name: Akrapro Content Endpoint
 * Description: Headless-CMS endpoint and a simple content editor for the Akrapro Next.js site.
 * Version: 1.1.1
 * Author: Akrapro
 * Requires at least: 6.2
 * Requires PHP: 8.0
 */

if (!defined('ABSPATH')) {
    exit;
}

const AKRAPRO_VERSION = '1.1.1';
const AKRAPRO_CONTENT_OPTION = 'akrapro_content_json';
const AKRAPRO_WEBHOOK_OPTION = 'akrapro_deploy_webhook';
const AKRAPRO_WEBHOOK_TOKEN_OPTION = 'akrapro_deploy_token';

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
        if ($src !== '') {
            $image['src'] = $src;
            $srcSet = akrapro_clean_url($post['hero']['image']['srcSet'] ?? '');
            $image['srcSet'] = $srcSet !== '' ? $srcSet : $src;
        }
        if (isset($post['hero']['image']['alt'])) {
            $image['alt'] = sanitize_text_field($post['hero']['image']['alt']);
        }
        if (empty($image['sizes'])) {
            $image['sizes'] = '100vw';
        }
        $hero['image'] = $image;
    }
    if (isset($post['hero']['facts'])) {
        $hero['facts'] = akrapro_collect_facts($post['hero']['facts'], true);
    }
    $data['hero'] = $hero;

    // --- Преимущества -----------------------------------------------------
    $advantages = isset($data['advantages']) && is_array($data['advantages']) ? $data['advantages'] : [];
    foreach (['eyebrow', 'lead'] as $key) {
        if (isset($post['advantages'][$key])) {
            $advantages[$key] = sanitize_text_field($post['advantages'][$key]);
        }
    }
    if (isset($post['advantages']['title'])) {
        $advantages['title'] = akrapro_lines($post['advantages']['title']);
    }
    if (isset($post['advantages']['points'])) {
        $advantages['points'] = akrapro_lines($post['advantages']['points']);
    }
    if (isset($post['advantages']['stats'])) {
        $advantages['stats'] = akrapro_collect_stats($post['advantages']['stats']);
    }
    $data['advantages'] = $advantages;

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
            $groups[] = [
                'id' => $id !== '' ? $id : 'group-' . (count($groups) + 1),
                'index' => sprintf('%02d', count($groups) + 1),
                'tag' => sanitize_text_field($row['tag'] ?? ''),
                'title' => $title,
                'summary' => sanitize_text_field($row['summary'] ?? ''),
                'image' => akrapro_clean_url($row['image'] ?? ''),
                'items' => $items,
            ];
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
            $src = akrapro_clean_url($row['src'] ?? '');
            if ($src === '') {
                continue;
            }
            $srcSet = akrapro_clean_url($row['srcSet'] ?? '');
            $size = (string) ($row['size'] ?? '');
            if (!in_array($size, ['lg:col-span-4', 'lg:col-span-5', 'lg:col-span-7'], true)) {
                $size = 'lg:col-span-5';
            }
            $works[] = [
                'index' => sprintf('%02d', count($works) + 1),
                'src' => $src,
                'srcSet' => $srcSet !== '' ? $srcSet : $src,
                'alt' => sanitize_text_field($row['alt'] ?? ''),
                'tag' => sanitize_text_field($row['tag'] ?? ''),
                'title' => sanitize_text_field($row['title'] ?? ''),
                'meta' => sanitize_text_field($row['meta'] ?? ''),
                'size' => $size,
            ];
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
            $featured['poster'] = $poster !== '' ? $poster : 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg';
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
            $episodes[] = [
                'id' => $id,
                'title' => sanitize_text_field($row['title'] ?? ''),
                'note' => sanitize_text_field($row['note'] ?? ''),
                'poster' => $poster !== '' ? $poster : 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg',
            ];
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
        if ($image !== '') {
            $school['image'] = $image;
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
            $courses[] = [
                'index' => sprintf('%02d', count($courses) + 1),
                'title' => $title,
                'image' => akrapro_clean_url($row['image'] ?? ''),
                'price' => sanitize_text_field($row['price'] ?? ''),
                'duration' => sanitize_text_field($row['duration'] ?? ''),
                'points' => akrapro_lines($row['points'] ?? ''),
            ];
        }
        if ($courses !== []) {
            $school['courses'] = $courses;
        }
    }
    $data['school'] = $school;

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

function akrapro_collect_stats($rows): array
{
    $stats = [];
    foreach ((array) $rows as $row) {
        if (!is_array($row)) {
            continue;
        }
        $label = sanitize_text_field($row['label'] ?? '');
        if ($label === '') {
            continue;
        }
        $stats[] = [
            'value' => (int) ($row['value'] ?? 0),
            'suffix' => sanitize_text_field($row['suffix'] ?? ''),
            'label' => $label,
            'note' => sanitize_text_field($row['note'] ?? ''),
        ];
    }
    return $stats;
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

function akrapro_field_image(string $base, string $rel, string $label, $value, string $hint = '', string $sync = '', $syncValue = ''): void
{
    $value = (string) $value;
    echo '<div class="akr-field akr-field-image"><label>' . esc_html($label) . '</label>';
    echo '<input type="text" class="regular-text akr-url" ' . akrapro_attr($base, $rel) . ' value="' . esc_attr($value) . '"> ';
    echo '<button type="button" class="button akr-media" data-rel="' . esc_attr($rel) . '"' . ($sync !== '' ? ' data-sync="' . esc_attr($sync) . '"' : '') . '>Выбрать из медиатеки</button>';
    if ($hint !== '') {
        echo '<span class="description">' . esc_html($hint) . '</span>';
    }
    if ($sync !== '') {
        echo '<input type="hidden" ' . akrapro_attr($base, $sync) . ' value="' . esc_attr((string) $syncValue) . '">';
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

function akrapro_rep_template(string $title, callable $render, string $addText): void
{
    echo '</div>';
    echo '<button type="button" class="button button-secondary akr-add">' . esc_html($addText) . '</button>';
    echo '<template class="akr-tpl"><div class="akr-item"><div class="akr-item-head"><strong>' . esc_html($title) . '</strong>';
    echo '<button type="button" class="button-link akr-remove">Удалить</button></div>';
    echo '<div class="akr-item-body">';
    $render('__BASE__');
    echo '</div></div></template>';
    echo '</div>';
}

function akrapro_item_open(string $title): void
{
    echo '<div class="akr-item"><div class="akr-item-head"><strong>' . esc_html($title) . '</strong>';
    echo '<button type="button" class="button-link akr-remove">Удалить</button></div>';
    echo '<div class="akr-item-body">';
}

function akrapro_item_close(): void
{
    echo '</div></div>';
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
    $advantages = is_array($data['advantages'] ?? null) ? $data['advantages'] : [];
    $media = is_array($data['media'] ?? null) ? $data['media'] : [];
    $school = is_array($data['school'] ?? null) ? $data['school'] : [];

    echo '<div class="wrap akrapro-admin">';
    echo '<h1>Akrapro Content</h1>';
    settings_errors(AKRAPRO_CONTENT_OPTION);
    echo '<p>Меняйте текст, цены, картинки и ролики. После сохранения запускается деплой, если он настроен.</p>';

    echo '<form method="post" action="options.php" class="akrapro-form">';
    settings_fields('akrapro_content');
    echo '<input type="hidden" name="akrapro_mode" value="form">';
    echo '<input type="hidden" name="' . esc_attr(AKRAPRO_CONTENT_OPTION) . '" value="">';

    // Контакты
    echo '<div class="akr-section"><h2>Контакты</h2>';
    akrapro_field_text('akrapro', 'site.name', 'Название', $site['name'] ?? '');
    akrapro_field_text('akrapro', 'site.tagline', 'Подзаголовок', $site['tagline'] ?? '');
    akrapro_field_text('akrapro', 'site.address', 'Адрес', $site['address'] ?? '');
    akrapro_field_text('akrapro', 'site.addressShort', 'Адрес коротко', $site['addressShort'] ?? '');
    akrapro_field_text('akrapro', 'site.phone', 'Телефон', $site['phone'] ?? '');
    akrapro_field_text('akrapro', 'site.hours', 'Часы работы', $site['hours'] ?? '');
    akrapro_field_text('akrapro', 'site.whatsapp', 'WhatsApp (только цифры)', $site['whatsapp'] ?? '');
    echo '<p class="description">Ссылка для звонка и карта пересчитываются из телефона и адреса автоматически.</p>';
    echo '</div>';

    // Первый экран
    echo '<div class="akr-section"><h2>Первый экран</h2>';
    akrapro_field_text('akrapro', 'hero.eyebrow', 'Надзаголовок', $hero['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'hero.title', 'Заголовок (строка = перенос)', $hero['title'] ?? []);
    akrapro_field_textarea('akrapro', 'hero.lead', 'Описание', $hero['lead'] ?? '');
    akrapro_field_text('akrapro', 'hero.primary', 'Кнопка 1', $hero['primary'] ?? '');
    akrapro_field_text('akrapro', 'hero.secondary', 'Кнопка 2', $hero['secondary'] ?? '');
    akrapro_field_text('akrapro', 'hero.note', 'Подпись под кнопками', $hero['note'] ?? '');
    $heroImage = is_array($hero['image'] ?? null) ? $hero['image'] : [];
    akrapro_field_image('akrapro', 'hero.image.src', 'Картинка', $heroImage['src'] ?? '', 'При замене обновляется и srcSet.', 'hero.image.srcSet', $heroImage['srcSet'] ?? '');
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
    echo '</div>';

    // Преимущества
    echo '<div class="akr-section"><h2>Преимущества</h2>';
    akrapro_field_text('akrapro', 'advantages.eyebrow', 'Надзаголовок', $advantages['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'advantages.title', 'Заголовок', $advantages['title'] ?? []);
    akrapro_field_textarea('akrapro', 'advantages.lead', 'Описание', $advantages['lead'] ?? '');
    akrapro_field_lines('akrapro', 'advantages.points', 'Пункты', $advantages['points'] ?? []);
    akrapro_rep_open('advantages.stats', 'Показатели', 'Добавить показатель');
    foreach ((array) ($advantages['stats'] ?? []) as $i => $stat) {
        $base = 'akrapro[advantages][stats][' . $i . ']';
        akrapro_item_open('Показатель ' . ($i + 1));
        akrapro_field_number($base, 'value', 'Значение', $stat['value'] ?? 0);
        akrapro_field_text($base, 'suffix', 'Суффикс', $stat['suffix'] ?? '');
        akrapro_field_text($base, 'label', 'Подпись', $stat['label'] ?? '');
        akrapro_field_text($base, 'note', 'Пояснение', $stat['note'] ?? '');
        akrapro_item_close();
    }
    akrapro_rep_template('Показатель', static function (string $base): void {
        akrapro_field_number($base, 'value', 'Значение', 0);
        akrapro_field_text($base, 'suffix', 'Суффикс', '');
        akrapro_field_text($base, 'label', 'Подпись', '');
        akrapro_field_text($base, 'note', 'Пояснение', '');
    }, 'Добавить показатель');
    echo '</div>';

    // Услуги
    echo '<div class="akr-section"><h2>Услуги и цены</h2>';
    akrapro_rep_open('services', 'Группы услуг', 'Добавить группу');
    foreach ((array) ($data['services'] ?? []) as $i => $group) {
        $base = 'akrapro[services][' . $i . ']';
        akrapro_item_open('Группа ' . ($i + 1));
        echo '<input type="hidden" ' . akrapro_attr($base, 'id') . ' value="' . esc_attr((string) ($group['id'] ?? '')) . '">';
        akrapro_field_text($base, 'tag', 'Категория', $group['tag'] ?? '');
        akrapro_field_text($base, 'title', 'Название группы', $group['title'] ?? '');
        akrapro_field_text($base, 'summary', 'Короткое описание', $group['summary'] ?? '');
        akrapro_field_image($base, 'image', 'Картинка', $group['image'] ?? '');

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
        akrapro_field_image($base, 'image', 'Картинка', '');
        akrapro_rep_open('items', 'Позиции и цены', 'Добавить позицию');
        akrapro_rep_template('Позиция', static function (string $itemBase): void {
            akrapro_field_text($itemBase, 'name', 'Название', '');
            akrapro_field_text($itemBase, 'price', 'Цена', '');
        }, 'Добавить позицию');
    }, 'Добавить группу');
    echo '</div>';

    // Работы
    echo '<div class="akr-section"><h2>Работы (портфолио)</h2>';
    akrapro_rep_open('works', 'Работы', 'Добавить работу');
    foreach ((array) ($data['works'] ?? []) as $i => $work) {
        $base = 'akrapro[works][' . $i . ']';
        akrapro_item_open('Работа ' . ($i + 1));
        akrapro_field_image($base, 'src', 'Фото', $work['src'] ?? '', '', 'srcSet', $work['srcSet'] ?? '');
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
        akrapro_field_image($base, 'src', 'Фото', '', '', 'srcSet', '');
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
    echo '</div>';

    // Медиа
    echo '<div class="akr-section"><h2>Медиа (видео)</h2>';
    akrapro_field_text('akrapro', 'media.eyebrow', 'Надзаголовок', $media['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'media.title', 'Заголовок', $media['title'] ?? []);
    akrapro_field_textarea('akrapro', 'media.lead', 'Описание', $media['lead'] ?? '');
    $featured = is_array($media['featured'] ?? null) ? $media['featured'] : [];
    echo '<h3>Большой ролик</h3>';
    akrapro_field_text('akrapro', 'media.featured.url', 'Ссылка YouTube или ID', $featured['id'] ?? '');
    akrapro_field_text('akrapro', 'media.featured.title', 'Название', $featured['title'] ?? '');
    akrapro_field_text('akrapro', 'media.featured.note', 'Подпись', $featured['note'] ?? '');
    akrapro_field_image('akrapro', 'media.featured.poster', 'Обложка', $featured['poster'] ?? '', 'Пусто — возьмётся обложка YouTube.');

    akrapro_rep_open('media.episodes', 'Ролики в ленте', 'Добавить ролик');
    foreach ((array) ($media['episodes'] ?? []) as $i => $episode) {
        $base = 'akrapro[media][episodes][' . $i . ']';
        akrapro_item_open('Ролик ' . ($i + 1));
        akrapro_field_text($base, 'url', 'Ссылка YouTube или ID', $episode['id'] ?? '');
        akrapro_field_text($base, 'title', 'Название', $episode['title'] ?? '');
        akrapro_field_text($base, 'note', 'Подпись', $episode['note'] ?? '');
        akrapro_field_image($base, 'poster', 'Обложка', $episode['poster'] ?? '');
        akrapro_item_close();
    }
    akrapro_rep_template('Ролик', static function (string $base): void {
        akrapro_field_text($base, 'url', 'Ссылка YouTube или ID', '');
        akrapro_field_text($base, 'title', 'Название', '');
        akrapro_field_text($base, 'note', 'Подпись', '');
        akrapro_field_image($base, 'poster', 'Обложка', '');
    }, 'Добавить ролик');
    echo '</div>';

    // Школа
    echo '<div class="akr-section"><h2>Школа</h2>';
    akrapro_field_text('akrapro', 'school.eyebrow', 'Надзаголовок', $school['eyebrow'] ?? '');
    akrapro_field_lines('akrapro', 'school.title', 'Заголовок', $school['title'] ?? []);
    akrapro_field_textarea('akrapro', 'school.lead', 'Описание', $school['lead'] ?? '');
    akrapro_field_image('akrapro', 'school.image', 'Картинка блока', $school['image'] ?? '');
    akrapro_field_text('akrapro', 'school.alt', 'Описание картинки', $school['alt'] ?? '');

    akrapro_rep_open('school.courses', 'Курсы', 'Добавить курс');
    foreach ((array) ($school['courses'] ?? []) as $i => $course) {
        $base = 'akrapro[school][courses][' . $i . ']';
        akrapro_item_open('Курс ' . ($i + 1));
        akrapro_field_text($base, 'title', 'Название курса', $course['title'] ?? '');
        akrapro_field_text($base, 'price', 'Цена', $course['price'] ?? '');
        akrapro_field_text($base, 'duration', 'Длительность', $course['duration'] ?? '');
        akrapro_field_image($base, 'image', 'Фото курса', $course['image'] ?? '');
        akrapro_field_lines($base, 'points', 'Что входит (строка = пункт)', $course['points'] ?? []);
        akrapro_item_close();
    }
    akrapro_rep_template('Курс', static function (string $base): void {
        akrapro_field_text($base, 'title', 'Название курса', '');
        akrapro_field_text($base, 'price', 'Цена', '');
        akrapro_field_text($base, 'duration', 'Длительность', '');
        akrapro_field_image($base, 'image', 'Фото курса', '');
        akrapro_field_lines($base, 'points', 'Что входит (строка = пункт)', []);
    }, 'Добавить курс');
    echo '</div>';

    // Прочее
    echo '<div class="akr-section"><h2>Прочее</h2>';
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
    echo '</div>';

    submit_button('Сохранить контент');
    echo '</form>';

    // Deploy settings
    echo '<div class="akr-section"><h2>Деплой</h2>';
    echo '<p class="description">Если форма не сохраняется, задайте константы <code>AKRAPRO_DEPLOY_WEBHOOK</code> и <code>AKRAPRO_DEPLOY_TOKEN</code> в <code>wp-config.php</code> — они важнее полей ниже.</p>';
    echo '<form method="post" action="options.php">';
    settings_fields('akrapro_deploy');
    echo '<p class="akr-field"><label>Deploy webhook</label>';
    echo '<input type="url" class="regular-text" name="' . esc_attr(AKRAPRO_WEBHOOK_OPTION) . '" value="' . esc_attr((string) get_option(AKRAPRO_WEBHOOK_OPTION, '')) . '" placeholder="https://api.github.com/repos/USER/REPO/dispatches">';
    echo '<span class="description">Необязательно. Вызывается после сохранения контента.</span></p>';
    echo '<p class="akr-field"><label>Токен webhook</label>';
    echo '<input type="text" class="regular-text" name="' . esc_attr(AKRAPRO_WEBHOOK_TOKEN_OPTION) . '" value="' . esc_attr((string) get_option(AKRAPRO_WEBHOOK_TOKEN_OPTION, '')) . '">';
    echo '<span class="description">Для GitHub: personal access token с правом contents: write. Уходит в заголовке Authorization.</span></p>';
    submit_button('Сохранить деплой');
    echo '</form></div>';

    // Advanced JSON
    echo '<div class="akr-section akr-advanced">';
    echo '<h2>JSON (расширенный режим)</h2>';
    echo '<p class="description">Резервный вариант: весь контент одним документом. Используйте, если формы не хватает.</p>';
    echo '<form method="post" action="options.php">';
    settings_fields('akrapro_content');
    echo '<input type="hidden" name="akrapro_mode" value="json">';
    echo '<textarea name="' . esc_attr(AKRAPRO_CONTENT_OPTION) . '" rows="24" class="large-text code" spellcheck="false">';
    echo esc_textarea((string) wp_json_encode(akrapro_content_data(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    echo '</textarea>';
    submit_button('Сохранить JSON');
    echo '</form></div>';

    echo '</div>';
}

// ---------------------------------------------------------------------------
// Deploy webhook
// ---------------------------------------------------------------------------

function akrapro_content_trigger_deploy($old_value, $value): void
{
    if ($old_value === $value) {
        return;
    }

    $webhook = defined('AKRAPRO_DEPLOY_WEBHOOK')
        ? (string) AKRAPRO_DEPLOY_WEBHOOK
        : esc_url_raw((string) get_option(AKRAPRO_WEBHOOK_OPTION, ''));
    if (!$webhook) {
        return;
    }

    $headers = ['Content-Type' => 'application/json'];
    $token = defined('AKRAPRO_DEPLOY_TOKEN')
        ? (string) AKRAPRO_DEPLOY_TOKEN
        : (string) get_option(AKRAPRO_WEBHOOK_TOKEN_OPTION, '');
    if ($token !== '') {
        $headers['Authorization'] = 'Bearer ' . $token;
        $headers['Accept'] = 'application/vnd.github+json';
    }

    wp_remote_post($webhook, [
        'timeout' => 5,
        'blocking' => false,
        'headers' => $headers,
        'body' => wp_json_encode(['event_type' => 'content-updated', 'source' => 'akrapro-wordpress']),
    ]);
}
add_action('update_option_' . AKRAPRO_CONTENT_OPTION, 'akrapro_content_trigger_deploy', 10, 2);
