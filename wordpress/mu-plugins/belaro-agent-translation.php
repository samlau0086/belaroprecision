<?php
/**
 * Plugin Name: Belaro Agent Translation
 * Description: 为 Agent 提供英文到简体中文的受认证翻译草稿接口。
 */

namespace Belaro\Translation;

defined('ABSPATH') || exit;

class Failure extends \RuntimeException
{
    public $status;

    public function __construct($message, $status = 400)
    {
        parent::__construct($message);
        $this->status = $status;
    }
}

function check($condition, $message, $status = 400)
{
    if (!$condition) {
        throw new Failure($message, $status);
    }
}

function permission()
{
    if (!is_user_logged_in() || !current_user_can('belaro_translate_blog') || !current_user_can('edit_posts')) {
        return new \WP_Error('belaro_translation_forbidden', '需要专用翻译权限。', ['status' => 403]);
    }
    if (!is_ssl()) {
        return new \WP_Error('belaro_translation_https', '翻译接口仅允许 HTTPS。', ['status' => 403]);
    }
    return true;
}

function languages()
{
    check(has_filter('wpml_element_language_details') && has_action('wpml_set_element_language_details'), 'WPML 尚未就绪。', 503);
    $source = apply_filters('wpml_default_language', null);
    check(in_array($source, ['en', 'en-us'], true), 'WPML 默认语言必须为英文 en 或 en-us。', 409);
    // REST 早于 wp action，不能使用依赖主查询的 wpml_active_languages。
    global $sitepress;
    check(is_object($sitepress) && is_callable([$sitepress, 'get_active_languages']) && is_callable([$sitepress, 'get_locale']), '无法读取 WPML 语言配置。', 503);
    $active = $sitepress->get_active_languages();
    check(is_array($active), '无法读取 WPML 已启用语言。', 503);
    $chinese = [];
    foreach ($active as $code => $language) {
        $locale = strtolower(str_replace('-', '_', $sitepress->get_locale($code)));
        if (in_array($locale, ['zh_cn', 'zh_hans'], true)) {
            $chinese[] = $code;
        }
    }
    check(count($chinese) === 1, '请在 WPML 中启用唯一的简体中文语言（locale 为 zh_CN 或 zh_Hans）。', 409);
    return ['source' => $source, 'target' => $chinese[0], 'frontend_locale' => 'zh-CN'];
}

function details($id, $type)
{
    return apply_filters('wpml_element_language_details', null, ['element_id' => $id, 'element_type' => $type]);
}

function digest($value)
{
    return hash_hmac('sha256', wp_json_encode($value), wp_salt('auth'));
}

function slot(&$slots, $path, $value, $format = 'text')
{
    check(is_string($value), '可翻译字段必须为字符串。', 422);
    if ($value !== '') {
        $id = implode('/', array_map(static function ($part) {
            return str_replace(['~', '/'], ['~0', '~1'], (string) $part);
        }, $path));
        $slots[$id] = ['path' => $path, 'source' => $value, 'format' => $format];
    }
}

/** 只开放已知文字字段；媒体、结构和参数值始终从原文复制。 */
function acf_fields($definitions, $values, $path, &$slots)
{
    $out = [];
    foreach ($definitions as $field) {
        $key = $field['key'];
        $name = $field['name'];
        if (array_key_exists($key, $values)) {
            $value = $values[$key];
        } elseif (array_key_exists($name, $values)) {
            $value = $values[$name];
        } else {
            continue;
        }
        $field_path = array_merge($path, [$key]);
        $type = $field['type'];
        if ($type === 'flexible_content') {
            $rows = [];
            $layouts = array_column($field['layouts'], null, 'name');
            foreach ($value ?: [] as $index => $row) {
                $layout = $row['acf_fc_layout'] ?? '';
                check(isset($layouts[$layout]), '发现未知 ACF Layout。', 422);
                $rows[] = ['acf_fc_layout' => $layout] + acf_fields($layouts[$layout]['sub_fields'], $row, array_merge($field_path, [$index]), $slots);
            }
            $value = $rows;
        } elseif ($type === 'repeater') {
            $rows = [];
            foreach ($value ?: [] as $index => $row) {
                $rows[] = acf_fields($field['sub_fields'], $row, array_merge($field_path, [$index]), $slots);
            }
            $value = $rows;
        } elseif ($type === 'group') {
            $value = acf_fields($field['sub_fields'], $value ?: [], $field_path, $slots);
        } elseif ($type === 'link' && is_array($value) && !empty($value['title'])) {
            slot($slots, array_merge($field_path, ['title']), $value['title']);
        } elseif (in_array($type, ['text', 'textarea', 'wysiwyg'], true)) {
            // 参数表 value 默认锁定，避免 Agent 改变数值、牌号、公差及单位。
            if (in_array($name, ['text', 'content', 'heading', 'description', 'caption', 'attribution', 'label', 'button_label'], true) && is_string($value)) {
                slot($slots, $field_path, $value, $type === 'wysiwyg' ? 'html' : ($type === 'textarea' ? 'multiline' : 'text'));
            }
        } else {
            check(in_array($type, ['image', 'file', 'number', 'select', 'true_false', 'radio', 'button_group', 'link', 'tab', 'message', 'accordion'], true), '发现未支持的 ACF 字段类型：' . $type, 422);
        }
        $out[$key] = $value;
    }
    return $out;
}

function source_data($kind, $id, $config)
{
    $slots = [];
    if ($kind === 'posts') {
        $post = get_post($id);
        check($post && $post->post_type === 'post' && !in_array($post->post_status, ['trash', 'auto-draft'], true), '原文文章不存在。', 404);
        check(current_user_can('edit_post', $id), '无权读取该原文。', 403);
        $element_id = $id;
        $type = 'post_post';
        $data = ['post' => ['title' => $post->post_title, 'excerpt' => $post->post_excerpt, 'content' => $post->post_content], 'acf' => []];
        slot($slots, ['post', 'title'], $post->post_title);
        slot($slots, ['post', 'excerpt'], $post->post_excerpt, 'html');
        slot($slots, ['post', 'content'], $post->post_content, 'html');
        check(function_exists('get_field_objects') && function_exists('update_field'), 'ACF 尚未就绪。', 503);
        $objects = get_field_objects($id, false) ?: [];
        $schema = [];
        foreach ($objects as $field) {
            if ($field['name'] === 'content_blocks') {
                $schema[] = $field;
            }
        }
        check($schema || !get_post_meta($id, 'content_blocks', true), '文章存在 content_blocks 但无法读取字段定义，拒绝丢失模块。', 422);
        $data['acf'] = acf_fields($schema, array_column($schema, 'value', 'key'), ['acf'], $slots);
        $categories = wp_get_post_categories($id);
        check(!is_wp_error($categories), '读取文章分类失败。', 500);
        sort($categories);
        $category_versions = [];
        foreach ($categories as $category_id) {
            $term = get_term($category_id, 'category');
            $category_versions[] = [$category_id, $term->name, $term->slug, $term->parent, $term->description];
        }
        $extra = ['categories' => $categories, 'thumbnail' => (int) get_post_thumbnail_id($id), 'modified' => $post->post_modified_gmt, 'schema' => $schema, 'category_versions' => $category_versions];
    } else {
        check(current_user_can('manage_categories'), '需要分类管理权限。', 403);
        $term = get_term($id, 'category');
        check($term && !is_wp_error($term), '原文分类不存在。', 404);
        $element_id = (int) $term->term_taxonomy_id;
        $type = 'tax_category';
        $data = ['term' => ['name' => $term->name, 'description' => $term->description]];
        slot($slots, ['term', 'name'], $term->name);
        slot($slots, ['term', 'description'], $term->description, 'html');
        $extra = ['parent' => (int) $term->parent];
    }
    $language = details($element_id, $type);
    check($language && $language->language_code === $config['source'] && empty($language->source_language_code), '只接受站点默认英文语言的原文，不接受译文作为来源。', 409);
    return compact('data', 'slots', 'extra', 'element_id', 'type', 'language');
}

function mapping_key($kind, $id, $target)
{
    return 'belaro_translation_' . $kind . '_' . $id . '_' . sanitize_key($target);
}

function target_id($kind, $id, $config)
{
    $type = $kind === 'posts' ? 'post' : 'category';
    $related = (int) apply_filters('wpml_object_id', $id, $type, false, $config['target']);
    $owned = (int) get_option(mapping_key($kind, $id, $config['target']), 0);
    check(!$related || !$owned || $related === $owned, '译文关联与接口记录冲突，请人工检查。', 409);
    return $related ?: $owned;
}

function target_state($kind, $id)
{
    if (!$id) {
        return null;
    }
    if ($kind === 'posts') {
        $post = get_post($id);
        check($post && $post->post_type === 'post', '已记录的译文不存在，请人工检查。', 409);
        check(current_user_can('edit_post', $id), '无权操作目标译文。', 403);
        $categories = wp_get_post_categories($id);
        check(!is_wp_error($categories), '读取目标文章分类失败。', 500);
        sort($categories);
        return [$post, get_post_meta($id), get_field_objects($id, false) ?: [], $categories, details($id, 'post_post')];
    }
    $term = get_term($id, 'category');
    check($term && !is_wp_error($term), '已记录的译文分类不存在。', 409);
    $objects = get_objects_in_term($id, 'category');
    check(!is_wp_error($objects), '读取目标分类关联失败。', 500);
    sort($objects);
    return [$term, get_term_meta($id), $objects, details($term->term_taxonomy_id, 'tax_category')];
}

function package($kind, $id)
{
    $config = languages();
    $source = source_data($kind, $id, $config);
    $target = target_id($kind, $id, $config);
    $state = target_state($kind, $target);
    $fields = [];
    $translations = [];
    foreach ($source['slots'] as $key => $field) {
        $fields[] = ['id' => $key, 'format' => $field['format'], 'source' => $field['source']];
        $translations[$key] = $field['source'];
    }
    return [
        'kind' => $kind, 'source_id' => $id, 'languages' => $config, 'target_id' => $target,
        'source_version' => digest([$source, $config]), 'target_version' => digest($state),
        'fields' => $fields, 'translations' => (object) $translations,
        'dependencies' => $kind === 'posts' ? $source['extra']['categories'] : ($source['extra']['parent'] ? [$source['extra']['parent']] : []),
    ];
}

function apply_translations($source, $input)
{
    check(is_array($input), 'translations 必须为对象。', 422);
    $keys = array_keys($input);
    $expected = array_keys($source['slots']);
    sort($keys);
    sort($expected);
    check($keys === $expected, '翻译字段必须完整且不能包含额外字段。', 422);
    $data = $source['data'];
    foreach ($source['slots'] as $id => $field) {
        $text = $input[$id];
        check(is_string($text) && trim($text) !== '' && strlen($text) <= 1000000, '译文不能为空或超过字段长度限制。', 422);
        preg_match_all('/[-+±]?[0-9]+(?:\.[0-9]+)?/u', html_entity_decode(wp_strip_all_tags($field['source']), ENT_QUOTES, 'UTF-8'), $original_numbers);
        preg_match_all('/[-+±]?[0-9]+(?:\.[0-9]+)?/u', html_entity_decode(wp_strip_all_tags($text), ENT_QUOTES, 'UTF-8'), $translated_numbers);
        check($original_numbers[0] === $translated_numbers[0], '译文改变了数字或符号序列，拒绝保存。', 422);
        if ($field['format'] === 'html') {
            $text = wp_kses_post($text);
        } elseif ($field['format'] === 'multiline') {
            $text = sanitize_textarea_field($text);
        } else {
            $text = sanitize_text_field($text);
        }
        check(trim($text) !== '', '清理后译文为空。', 422);
        $cursor =& $data;
        foreach ($field['path'] as $part) {
            $cursor =& $cursor[$part];
        }
        $cursor = $text;
        unset($cursor);
    }
    return $data;
}

function translated_category($id, $config)
{
    if (!$id) {
        return 0;
    }
    $translated = (int) apply_filters('wpml_object_id', $id, 'category', false, $config['target']);
    $term = $translated ? get_term($translated, 'category') : null;
    $language = $term && !is_wp_error($term) ? details($term->term_taxonomy_id, 'tax_category') : null;
    check($language && $language->language_code === $config['target'], '请先翻译分类（或父分类），原分类 ID：' . $id, 409);
    return $translated;
}

function save($kind, $id, $input)
{
    check(is_array($input), '请求必须为 JSON 对象。', 422);
    check(!array_diff(array_keys($input), ['source_version', 'target_version', 'translations']), '请求包含不允许的字段。', 422);
    $lock = mapping_key($kind, $id, 'lock');
    check(add_option($lock, time(), '', false), '该原文正在写入或上次写入异常中断，请稍后重试或由管理员检查锁。', 409);
    try {
        // 获取锁后重新读取，防止并发首次创建或覆盖人工编辑。
        $current = package($kind, $id);
        foreach (['source_version', 'target_version'] as $version) {
            check(isset($input[$version]) && is_string($input[$version]) && hash_equals($current[$version], $input[$version]), '原文或译文已变化，请重新读取翻译包。', 409);
        }
        $config = $current['languages'];
        $source = source_data($kind, $id, $config);
        $data = apply_translations($source, $input['translations'] ?? null);
        $target = $current['target_id'];
        $key = mapping_key($kind, $id, $config['target']);
        check(!$target || (int) get_option($key, 0) === $target, '已有译文并非本接口创建，禁止覆盖。', 409);
        if ($kind === 'posts') {
            check(current_user_can('manage_categories'), '需要分类管理权限以校验中文分类。', 403);
            check(!$target || get_post($target)->post_status === 'draft', '只允许更新草稿，已发布、待审及回收站译文均不覆盖。', 409);
            $categories = array_map(static function ($category) use ($config) {
                return translated_category($category, $config);
            }, $source['extra']['categories']);
            $post = [
                'post_type' => 'post', 'post_status' => 'draft',
                'post_title' => $data['post']['title'], 'post_excerpt' => $data['post']['excerpt'], 'post_content' => $data['post']['content'],
            ];
            if ($target) {
                $post['ID'] = $target;
            } else {
                $post['post_name'] = 'translation-' . $id . '-' . sanitize_key($config['target']);
            }
            $target = wp_insert_post(wp_slash($post), true);
            check(!is_wp_error($target) && $target, '保存译文草稿失败。', 500);
            update_option($key, $target, false);
            update_post_meta($target, '_belaro_translation_state', 'incomplete');
            $element_id = $target;
        } else {
            $parent = translated_category($source['extra']['parent'], $config);
            // WordPress 分类没有草稿状态；禁止改写已被文章使用的目标分类。
            check(!$target || !target_state($kind, $target)[2], '目标分类已被文章使用（包括草稿），禁止自动覆盖。', 409);
            $args = ['description' => $data['term']['description'], 'parent' => $parent];
            if ($target) {
                $args['name'] = $data['term']['name'];
                $result = wp_update_term($target, 'category', wp_slash($args));
            } else {
                $args['slug'] = 'translation-' . $id . '-' . sanitize_key($config['target']);
                $result = wp_insert_term(wp_slash($data['term']['name']), 'category', wp_slash($args));
            }
            check(!is_wp_error($result), '保存分类失败，可能存在同名分类，请人工核对。', 409);
            $target = (int) $result['term_id'];
            update_option($key, $target, false);
            $element_id = (int) $result['term_taxonomy_id'];
        }
        do_action('wpml_set_element_language_details', [
            'element_id' => $element_id, 'element_type' => $source['type'],
            'trid' => $source['language']->trid, 'language_code' => $config['target'], 'source_language_code' => $config['source'],
        ]);
        $bound = details($element_id, $source['type']);
        check($bound && (string) $bound->trid === (string) $source['language']->trid && $bound->language_code === $config['target'], 'WPML 关联失败，记录已保留，请修复后重新读取并重试。', 500);
        if ($kind === 'posts') {
            $assigned = wp_set_post_categories($target, $categories, false);
            check(!is_wp_error($assigned), '保存中文分类失败。', 500);
            foreach ($data['acf'] as $field_key => $value) {
                update_field($field_key, wp_slash($value), $target);
                $saved = get_field($field_key, $target, false);
                $ignored_slots = [];
                $definitions = array_values(array_filter($source['extra']['schema'], static function ($field) use ($field_key) { return $field['key'] === $field_key; }));
                $normalized = acf_fields($definitions, [$field_key => $saved], ['acf'], $ignored_slots);
                check(digest($normalized[$field_key]) === digest($value), 'ACF 回读不一致，草稿保留为 incomplete，请核对 ACFML 字段配置。', 500);
            }
            if ($source['extra']['thumbnail']) {
                set_post_thumbnail($target, $source['extra']['thumbnail']);
            } else {
                delete_post_thumbnail($target);
            }
            update_post_meta($target, '_belaro_translation_source_version', $current['source_version']);
            update_post_meta($target, '_belaro_translation_state', 'ready');
        }
        $next = package($kind, $id);
        return ['target_id' => $target, 'status' => $kind === 'posts' ? 'draft' : 'term', 'source_version' => $next['source_version'], 'target_version' => $next['target_version']];
    } finally {
        delete_option($lock);
    }
}

function response($callback)
{
    try {
        $result = new \WP_REST_Response($callback());
        $result->header('Cache-Control', 'private, no-store');
        return $result;
    } catch (Failure $error) {
        return new \WP_Error('belaro_translation_error', $error->getMessage(), ['status' => $error->status]);
    } catch (\Throwable $error) {
        // 不记录异常正文，避免第三方插件将凭证或文章内容带入日志。
        error_log('[Belaro Translation] ' . get_class($error) . ' at ' . basename($error->getFile()) . ':' . $error->getLine());
        return new \WP_Error('belaro_translation_internal', '翻译处理异常，请管理员检查服务端日志；不要盲目重复提交。', ['status' => 500]);
    }
}

add_action('rest_api_init', static function () {
    register_rest_route('belaro/v1', '/translations/config', [
        'methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission',
        'callback' => static function () { return response(__NAMESPACE__ . '\\languages'); },
    ]);
    register_rest_route('belaro/v1', '/translations/(?P<kind>posts|categories)/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return response(static function () use ($request) { return package($request['kind'], (int) $request['id']); });
        }],
        ['methods' => 'POST', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return response(static function () use ($request) {
                check(strlen($request->get_body()) <= 4000000, '翻译包超过 4 MB。', 413);
                return save($request['kind'], (int) $request['id'], $request->get_json_params());
            });
        }],
    ]);
});

add_filter('rest_post_dispatch', static function ($response, $server, $request) {
    if (strpos($request->get_route(), '/belaro/v1/translations/') === 0) {
        $response->header('Cache-Control', 'private, no-store');
    }
    return $response;
}, 10, 3);
