<?php
/** 使用内存替身验证业务约束；真实 WordPress、WPML 和 ACFML 仍需部署联调。 */
define('ABSPATH', __DIR__);
class WP_Error {
    public $code;
    public function __construct($code, $message = '', $data = []) { $this->code = $code; }
}
class WP_REST_Response {
    public $data;
    public function __construct($data) { $this->data = $data; }
    public function header($name, $value) {}
}
$hooks = [];
function add_action($name, $callback) { global $hooks; $hooks[$name] = $callback; }
function add_filter($name, $callback, ...$args) { add_action($name, $callback); }
function has_filter($name) { return $GLOBALS['s']['wpml']; }
function has_action($name) { return has_filter($name); }
function is_user_logged_in() { return $GLOBALS['s']['logged']; }
function is_ssl() { return $GLOBALS['s']['ssl']; }
function current_user_can($cap, ...$args) { return !in_array($cap, $GLOBALS['s']['denied'], true); }
function is_wp_error($value) { return $value instanceof WP_Error; }
function wp_json_encode($value) { return json_encode($value, JSON_UNESCAPED_UNICODE); }
function wp_salt($scheme) { return 'test-only-salt'; }
function sanitize_key($value) { return preg_replace('/[^a-z0-9_-]/', '', strtolower($value)); }
function wp_strip_all_tags($value) { return strip_tags($value); }
function wp_kses_post($value) { return strip_tags($value, '<p><a><strong><em><ul><li>'); }
function sanitize_text_field($value) { return trim(strip_tags($value)); }
function sanitize_textarea_field($value) { return trim(strip_tags($value)); }
function wp_slash($value) { return is_array($value) ? array_map('wp_slash', $value) : (is_string($value) ? addslashes($value) : $value); }
function wp_unslash($value) { return is_array($value) ? array_map('wp_unslash', $value) : (is_string($value) ? stripslashes($value) : $value); }
function get_post($id) { return $GLOBALS['s']['posts'][$id] ?? null; }
function get_term($id, $taxonomy) { return $GLOBALS['s']['terms'][$id] ?? null; }
function get_post_meta($id, $key = '', $single = false) { $meta = $GLOBALS['s']['meta'][$id] ?? []; return $key ? ($meta[$key] ?? '') : $meta; }
function get_term_meta($id) { return []; }
function update_post_meta($id, $key, $value) { $GLOBALS['s']['meta'][$id][$key] = wp_unslash($value); }
function get_option($key, $default = false) { return $GLOBALS['s']['options'][$key] ?? $default; }
function update_option($key, $value, ...$args) { $GLOBALS['s']['options'][$key] = $value; return true; }
function add_option($key, $value, ...$args) { if (array_key_exists($key, $GLOBALS['s']['options'])) return false; return update_option($key, $value); }
function delete_option($key) { unset($GLOBALS['s']['options'][$key]); }
function wp_get_post_categories($id) { return $GLOBALS['s']['categories'][$id] ?? []; }
function wp_set_post_categories($id, $categories, $append) { $GLOBALS['s']['categories'][$id] = $categories; return $categories; }
function get_objects_in_term($id, $taxonomy) {
    return array_keys(array_filter($GLOBALS['s']['categories'], static function ($categories) use ($id) { return in_array($id, $categories, true); }));
}
function get_post_thumbnail_id($id) { return $GLOBALS['s']['thumbnails'][$id] ?? 0; }
function set_post_thumbnail($id, $thumbnail) { $GLOBALS['s']['thumbnails'][$id] = $thumbnail; }
function delete_post_thumbnail($id) { unset($GLOBALS['s']['thumbnails'][$id]); }
function get_field_objects($id, $format) { return $GLOBALS['s']['acf'][$id] ?? []; }
function update_field($key, $value, $id) {
    $field = $GLOBALS['s']['acf'][10][0];
    $field['value'] = $GLOBALS['s']['bad_acf'] ? [] : wp_unslash($value);
    $GLOBALS['s']['acf'][$id] = [$field];
}
function get_field($key, $id, $format) { return $GLOBALS['s']['acf'][$id][0]['value'] ?? false; }
function wp_insert_post($data, $error) {
    $data = wp_unslash($data);
    $id = $data['ID'] ?? $GLOBALS['s']['next']++;
    $GLOBALS['s']['posts'][$id] = (object) array_merge(['ID' => $id, 'post_modified_gmt' => '2026-11-28 01:00:00'], $data);
    return $id;
}
function wp_insert_term($name, $taxonomy, $args) {
    $id = $GLOBALS['s']['next']++;
    return wp_update_term($id, $taxonomy, $args + ['name' => $name]);
}
function wp_update_term($id, $taxonomy, $args) {
    $existing = isset($GLOBALS['s']['terms'][$id]) ? (array) $GLOBALS['s']['terms'][$id] : [];
    $GLOBALS['s']['terms'][$id] = (object) array_merge(['term_id' => $id, 'term_taxonomy_id' => $id + 1000, 'slug' => '', 'count' => 0], $existing, wp_unslash($args));
    return ['term_id' => $id, 'term_taxonomy_id' => $id + 1000];
}
function apply_filters($hook, $value, ...$args) {
    $s = $GLOBALS['s'];
    if ($hook === 'wpml_default_language') return $s['default'];
    if ($hook === 'wpml_element_language_details') return $s['languages'][$args[0]['element_type'] . ':' . $args[0]['element_id']] ?? null;
    if ($hook === 'wpml_object_id') return $s['related'][$args[0] . ':' . $value] ?? null;
    return $value;
}
function do_action($hook, $args) {
    if ($GLOBALS['s']['bad_binding']) return;
    $GLOBALS['s']['languages'][$args['element_type'] . ':' . $args['element_id']] = (object) $args;
    $kind = $args['element_type'] === 'post_post' ? 'post' : 'category';
    $source_id = $kind === 'post' ? 10 : 1;
    $GLOBALS['s']['related'][$kind . ':' . $source_id] = $kind === 'post' ? $args['element_id'] : $args['element_id'] - 1000;
    $GLOBALS['s']['last_binding'] = $args;
}
function register_rest_route($namespace, $route, $options) {
    $GLOBALS['routes'][] = $options;
}
class SitePressStub {
    public function get_active_languages() { return $GLOBALS['s']['active']; }
    public function get_locale($code) { return in_array($code, ['en', 'en-us'], true) ? 'en_US' : 'zh_CN'; }
}
function reset_state() {
    $GLOBALS['sitepress'] = new SitePressStub();
    $field = ['key' => 'field_blocks', 'name' => 'content_blocks', 'type' => 'flexible_content', 'layouts' => [
        ['name' => 'fixed_background', 'sub_fields' => [
            ['key' => 'field_heading', 'name' => 'heading', 'type' => 'text'],
            ['key' => 'field_description', 'name' => 'description', 'type' => 'wysiwyg'],
            ['key' => 'field_image', 'name' => 'background_image', 'type' => 'image'],
            ['key' => 'field_value', 'name' => 'value', 'type' => 'text'],
            ['key' => 'field_link', 'name' => 'link', 'type' => 'link'],
        ]],
    ], 'value' => [[
        'acf_fc_layout' => 'fixed_background', 'heading' => 'CNC 5 axis',
        'description' => '<p>Precision ±0.01 mm</p>', 'background_image' => 25,
        'value' => '7075-T6', 'link' => ['title' => 'Contact', 'url' => 'https://example.com/contact/', 'target' => '_blank'],
    ]]];
    $GLOBALS['s'] = [
        'logged' => true, 'ssl' => true, 'denied' => [], 'wpml' => true, 'default' => 'en', 'active' => ['en' => [], 'zh-hans' => []],
        'posts' => [10 => (object) ['ID' => 10, 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'CNC 5 axis', 'post_excerpt' => '', 'post_content' => '', 'post_modified_gmt' => '2026-11-28 00:00:00']],
        'terms' => [1 => (object) ['term_id' => 1, 'term_taxonomy_id' => 1001, 'name' => 'Machining', 'description' => '', 'slug' => 'machining', 'parent' => 0, 'count' => 1]],
        'languages' => [
            'post_post:10' => (object) ['trid' => 50, 'language_code' => 'en', 'source_language_code' => null],
            'tax_category:1001' => (object) ['trid' => 60, 'language_code' => 'en', 'source_language_code' => null],
        ],
        'acf' => [10 => [$field]], 'categories' => [10 => [1]], 'thumbnails' => [10 => 25],
        'options' => [], 'meta' => [], 'related' => [], 'next' => 100, 'bad_binding' => false, 'bad_acf' => false,
    ];
}
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-translation.php';
use function Belaro\Translation\package;
use function Belaro\Translation\save;
function expect($condition, $message = '断言失败') { if (!$condition) throw new RuntimeException($message); }
function rejects($callback, $status) {
    try { $callback(); } catch (Belaro\Translation\Failure $error) { expect($error->status === $status, $error->getMessage()); return; }
    throw new RuntimeException('预期拒绝但成功了');
}
function translated($kind, $id) {
    $bundle = package($kind, $id);
    $text = (array) $bundle['translations'];
    foreach ($text as &$value) $value = str_replace(['CNC', 'Precision', 'Contact', 'Machining'], ['数控加工', '精度', '联系', '机械加工'], $value);
    return ['source_version' => $bundle['source_version'], 'target_version' => $bundle['target_version'], 'translations' => $text];
}
function category_ready() { return save('categories', 1, translated('categories', 1))['target_id']; }
$tests = [];
$tests['权限与 HTTPS 双重限制'] = function () {
    expect(Belaro\Translation\permission() === true);
    $GLOBALS['s']['logged'] = false; expect(is_wp_error(Belaro\Translation\permission()));
    $GLOBALS['s']['logged'] = true; $GLOBALS['s']['ssl'] = false; expect(is_wp_error(Belaro\Translation\permission()));
    $GLOBALS['s']['ssl'] = true; $GLOBALS['s']['denied'] = ['belaro_translate_blog']; expect(is_wp_error(Belaro\Translation\permission()));
};
$tests['REST 回调有效且读写均有权限校验'] = function () use (&$hooks) {
    $hooks['rest_api_init']();
    foreach ($GLOBALS['routes'] as $route) {
        foreach (isset($route['methods']) ? [$route] : $route as $endpoint) {
            expect(is_callable($endpoint['permission_callback'])); expect(is_callable($endpoint['callback']));
        }
    }
};
$tests['语言配置与原文语言限制'] = function () {
    expect(package('posts', 10)['languages']['target'] === 'zh-hans');
    $GLOBALS['s']['default'] = 'fr'; rejects(fn() => package('posts', 10), 409);
    $GLOBALS['s']['default'] = 'en'; $GLOBALS['s']['active'] = ['en' => []]; rejects(fn() => package('posts', 10), 409);
    $GLOBALS['s']['active']['zh-hans'] = []; $GLOBALS['s']['languages']['post_post:10']->source_language_code = 'fr'; rejects(fn() => package('posts', 10), 409);
};
$tests['en 与 en-us 均可导出分类和文章并保留真实来源关联'] = function () {
    foreach (['en', 'en-us'] as $code) {
        reset_state();
        $GLOBALS['s']['default'] = $code;
        $GLOBALS['s']['active'] = [$code => [], 'zh-cn' => []];
        foreach ($GLOBALS['s']['languages'] as $language) $language->language_code = $code;
        expect(Belaro\Translation\languages() === ['source' => $code, 'target' => 'zh-cn', 'frontend_locale' => 'zh-CN']);
        foreach (['categories' => 1, 'posts' => 10] as $kind => $source_id) {
            expect(package($kind, $source_id)['languages']['source'] === $code);
            $id = save($kind, $source_id, translated($kind, $source_id))['target_id'];
            expect($GLOBALS['s']['last_binding']['source_language_code'] === $code);
            expect($GLOBALS['s']['last_binding']['language_code'] === 'zh-cn');
            expect(save($kind, $source_id, translated($kind, $source_id))['target_id'] === $id);
        }
        expect(get_post($id)->post_status === 'draft');
        expect(get_post(10)->post_title === 'CNC 5 axis');
        expect($GLOBALS['s']['languages']['post_post:10']->language_code === $code);
    }
};
$tests['en-us 默认语言不接收其他语言或译文，语言配置变化使旧包失效'] = function () {
    $input = translated('categories', 1);
    $GLOBALS['s']['default'] = 'en-us';
    $GLOBALS['s']['active'] = ['en-us' => [], 'zh-hans' => []];
    foreach (['post_post:10', 'tax_category:1001'] as $key) {
        $kind = $key === 'post_post:10' ? 'posts' : 'categories';
        $id = $kind === 'posts' ? 10 : 1;
        rejects(fn() => package($kind, $id), 409);
        $GLOBALS['s']['languages'][$key]->language_code = 'en-us';
        $GLOBALS['s']['languages'][$key]->source_language_code = 'fr';
        rejects(fn() => package($kind, $id), 409);
        $GLOBALS['s']['languages'][$key]->source_language_code = null;
    }
    rejects(fn() => save('categories', 1, $input), 409);
    expect(count($GLOBALS['s']['terms']) === 1);
};
$tests['ACF 白名单不开放媒体、URL、参数值和布局'] = function () {
    $p = package('posts', 10); $ids = array_column($p['fields'], 'id');
    expect(in_array('acf/field_blocks/0/field_heading', $ids, true));
    expect(in_array('acf/field_blocks/0/field_link/title', $ids, true));
    expect(!in_array('acf/field_blocks/0/field_value', $ids, true));
    expect(!in_array('acf/field_blocks/0/field_image', $ids, true));
    $source = Belaro\Translation\source_data('posts', 10, $p['languages']);
    $out = Belaro\Translation\apply_translations($source, translated('posts', 10)['translations']);
    expect($out['acf']['field_blocks'][0]['field_value'] === '7075-T6');
    expect($out['acf']['field_blocks'][0]['field_link']['url'] === 'https://example.com/contact/');
};
$tests['未知 ACF 类型拒绝静默丢失内容'] = function () {
    $GLOBALS['s']['acf'][10][0]['layouts'][0]['sub_fields'][0]['type'] = 'unsupported';
    rejects(fn() => package('posts', 10), 422);
};
$tests['字段完整性和数字符号由服务器验证'] = function () {
    $source = Belaro\Translation\source_data('posts', 10, Belaro\Translation\languages());
    rejects(fn() => Belaro\Translation\apply_translations($source, []), 422);
    $input = translated('posts', 10)['translations']; $input['acf/field_blocks/0/field_description'] = '精度 0.01 mm';
    rejects(fn() => Belaro\Translation\apply_translations($source, $input), 422);
};
$tests['Group 与 Repeater 保留层级、参数和多行文本格式'] = function () {
    $definitions = [['key' => 'field_group', 'name' => 'group', 'type' => 'group', 'sub_fields' => [
        ['key' => 'field_rows', 'name' => 'rows', 'type' => 'repeater', 'sub_fields' => [
            ['key' => 'field_label', 'name' => 'label', 'type' => 'textarea'],
            ['key' => 'field_value', 'name' => 'value', 'type' => 'text'],
        ]],
    ]]];
    $slots = [];
    $out = Belaro\Translation\acf_fields($definitions, ['group' => ['rows' => [['label' => "Surface\nfinish", 'value' => 'Ra 1.6']]]], ['acf'], $slots);
    expect($out['field_group']['field_rows'][0]['field_value'] === 'Ra 1.6');
    expect($slots['acf/field_group/field_rows/0/field_label']['format'] === 'multiline');
    expect(count($slots) === 1);
};
$tests['分类使用 term_taxonomy_id 关联，已使用分类禁止覆盖'] = function () {
    $id = category_ready();
    expect($GLOBALS['s']['last_binding']['element_id'] === $id + 1000);
    expect($GLOBALS['s']['last_binding']['trid'] === 60);
    save('categories', 1, translated('categories', 1));
    $GLOBALS['s']['categories'][999] = [$id];
    rejects(fn() => save('categories', 1, translated('categories', 1)), 409);
};
$tests['父分类尚未翻译时不创建子分类'] = function () {
    $GLOBALS['s']['terms'][1]->parent = 2;
    rejects(fn() => save('categories', 1, translated('categories', 1)), 409);
    expect(count($GLOBALS['s']['terms']) === 1);
};
$tests['缺失中文分类不回落英文也不创建文章'] = function () {
    rejects(fn() => save('posts', 10, translated('posts', 10)), 409);
    expect(count($GLOBALS['s']['posts']) === 1);
};
$tests['草稿写入与重复更新不重复创建，媒体和反斜杠保留'] = function () {
    $category = category_ready(); $input = translated('posts', 10);
    $input['translations']['acf/field_blocks/0/field_heading'] = '数控加工 5 轴 \\ 精密';
    $result = save('posts', 10, $input); $id = $result['target_id'];
    expect($result['status'] === 'draft'); expect(get_post($id)->post_status === 'draft');
    expect($GLOBALS['s']['categories'][$id] === [$category]); expect(get_post_thumbnail_id($id) === 25);
    expect(get_field('field_blocks', $id, false)[0]['field_heading'] === '数控加工 5 轴 \\ 精密');
    expect(get_post_meta($id, '_belaro_translation_state', true) === 'ready');
    expect(save('posts', 10, translated('posts', 10))['target_id'] === $id);
    expect(count($GLOBALS['s']['posts']) === 2);
};
$tests['旧版本冲突与并发锁拒绝'] = function () {
    $input = translated('posts', 10); $GLOBALS['s']['posts'][10]->post_title = 'Changed';
    rejects(fn() => save('posts', 10, $input), 409);
    expect(!get_option('belaro_translation_posts_10_lock'));
    add_option('belaro_translation_posts_10_lock', 1);
    rejects(fn() => save('posts', 10, translated('posts', 10)), 409);
    expect(get_option('belaro_translation_posts_10_lock') === 1);
};
$tests['发布文章与非本接口译文禁止覆盖'] = function () {
    category_ready(); $id = save('posts', 10, translated('posts', 10))['target_id'];
    $GLOBALS['s']['posts'][$id]->post_status = 'publish'; rejects(fn() => save('posts', 10, translated('posts', 10)), 409);
    $GLOBALS['s']['posts'][$id]->post_status = 'draft'; delete_option('belaro_translation_posts_10_zh-hans');
    rejects(fn() => save('posts', 10, translated('posts', 10)), 409);
};
$tests['目标人工修改后旧包不能写入'] = function () {
    category_ready(); $id = save('posts', 10, translated('posts', 10))['target_id'];
    $input = translated('posts', 10); $GLOBALS['s']['posts'][$id]->post_title = '人工修改';
    rejects(fn() => save('posts', 10, $input), 409);
};
$tests['目标仅分类关联改变也会产生版本冲突'] = function () {
    category_ready(); $id = save('posts', 10, translated('posts', 10))['target_id'];
    $input = translated('posts', 10); $GLOBALS['s']['categories'][$id] = [];
    rejects(fn() => save('posts', 10, $input), 409);
};
$tests['WPML 部分失败保留映射，重新导出后恢复且不重复创建'] = function () {
    category_ready(); $GLOBALS['s']['bad_binding'] = true;
    rejects(fn() => save('posts', 10, translated('posts', 10)), 500);
    $id = get_option('belaro_translation_posts_10_zh-hans'); expect($id > 0);
    expect(get_post_meta($id, '_belaro_translation_state', true) === 'incomplete');
    $GLOBALS['s']['bad_binding'] = false;
    expect(save('posts', 10, translated('posts', 10))['target_id'] === $id);
    expect(count($GLOBALS['s']['posts']) === 2);
};
$tests['ACF 回读不一致时禁止标记 ready'] = function () {
    category_ready(); $GLOBALS['s']['bad_acf'] = true;
    rejects(fn() => save('posts', 10, translated('posts', 10)), 500);
    $id = get_option('belaro_translation_posts_10_zh-hans');
    expect(get_post_meta($id, '_belaro_translation_state', true) === 'incomplete');
};
foreach ($tests as $name => $test) {
    reset_state(); $test(); echo '通过：' . $name . PHP_EOL;
}
echo count($tests) . ' 项 PHP 行为测试全部通过。' . PHP_EOL;
