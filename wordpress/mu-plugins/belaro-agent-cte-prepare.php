<?php
/**
 * Plugin Name: Belaro Agent CTE Prepare
 * Description: 显式创建分配给 translator 的空白中文 CTE 任务；不翻译、不发布。
 */
namespace Belaro\CTEPrepare;

defined('ABSPATH') || exit;

function permission()
{
    if (!function_exists('Belaro\\Translation\\permission') || !function_exists('Belaro\\CTE\\snapshot')) {
        return new \WP_Error('belaro_prepare_dependency', '缺少 Belaro 翻译及 CTE 插件。', ['status' => 503]);
    }
    $base = \Belaro\Translation\permission();
    if ($base !== true) return $base;
    return current_user_can('belaro_prepare_blog_translation') ? true : new \WP_Error('belaro_prepare_forbidden', '需要独立的任务准备权限。', ['status' => 403]);
}

function context($post_id)
{
    \Belaro\Translation\check(permission() === true, '缺少任务准备权限或依赖。', 403);
    \Belaro\CTE\require_ready();
    \Belaro\Translation\check(defined('BELARO_CTE_PREPARE_ENABLED') && BELARO_CTE_PREPARE_ENABLED === true, '任务准备接口未启用；请先完成测试站联调。', 503);
    \Belaro\Translation\check(defined('ICL_SITEPRESS_VERSION') && ICL_SITEPRESS_VERSION === '5.4.1', '任务准备仅适配已核对源码的 WPML 5.4.1。', 503);
    foreach (['wpml_load_core_tm', 'wpml_tm_load_job_factory', 'wpml_tm_load_blog_translators'] as $function) {
        \Belaro\Translation\check(function_exists($function), 'WPML 缺少任务准备 API。', 503);
    }
    \Belaro\Translation\check(is_callable(['WPML_TM_ATE_Status', 'is_account_usable']) && is_callable(['WPML\\TranslationPolicy\\Policy\\Policy', 'editor']) && has_filter('wpml_get_element_translations'), '无法确认 WPML 编辑器策略或翻译关联。', 503);
    $config = \Belaro\Translation\languages();
    \Belaro\Translation\check($config['target'] === 'zh-cn', '任务准备目标必须为 zh-cn。', 409);
    $post = get_post($post_id);
    \Belaro\Translation\check($post && $post->post_type === 'post' && !in_array($post->post_status, ['trash', 'auto-draft'], true), '仅允许现有 Blog 文章。', 404);
    \Belaro\Translation\check(current_user_can('edit_post', $post_id), '无权管理原文。', 403);
    $language = \Belaro\Translation\details($post_id, 'post_post');
    \Belaro\Translation\check($language && (int) $language->trid > 0 && $language->language_code === $config['source'] && empty($language->source_language_code), '文章不是默认英文原文。', 409);
    $translator = get_user_by('login', 'translator');
    \Belaro\Translation\check($translator && (int) $translator->ID > 0 && user_can($translator, 'translate') && user_can($translator, 'edit_post', $post_id), 'translator 账号不存在或缺少翻译/原文编辑权限。', 409);
    $translators = wpml_tm_load_blog_translators();
    \Belaro\Translation\check(is_callable([$translators, 'get_language_pairs']) && is_callable([$translators, 'is_translator']), '无法读取真实翻译员语言对。', 503);
    $pairs = $translators->get_language_pairs((int) $translator->ID);
    \Belaro\Translation\check(is_array($pairs) && !empty($pairs[$config['source']][$config['target']]) && $translators->is_translator((int) $translator->ID, ['lang_from' => $config['source'], 'lang_to' => $config['target'], 'admin_override' => false]), 'translator 未配置实际英文到简体中文语言对。', 409);
    $tm = wpml_load_core_tm();
    $factory = wpml_tm_load_job_factory();
    $editors = wpml_tm_load_old_jobs_editor();
    foreach ([[$tm, 'get_element_translation'], [$factory, 'create_local_post_job'], [$editors, 'get_current_editor'], [$editors, 'set'], [$editors, 'editorForTranslationsPreviouslyCreatedUsingCTE']] as $method) {
        \Belaro\Translation\check(is_callable($method), 'WPML 内部任务 API 不兼容。', 503);
    }
    $job_id = (int) apply_filters('wpml_translation_job_id', null, ['trid' => (int) $language->trid, 'language_code' => $config['target']]);
    $record = $tm->get_element_translation($post_id, $config['target']);
    if ($job_id > 0) {
        $bundle = \Belaro\CTE\snapshot($post_id, false, (int) $translator->ID);
        $job = apply_filters('wpml_get_translation_job', $job_id, false, 0);
        \Belaro\Translation\check(($job->translation_service ?? null) === 'local' && empty($job->automatic) && empty($job->ate_job_id), '已有任务不是明确的本地人工任务。', 409);
        $state = ['status' => 'existing', 'job_id' => $job_id, 'target_id' => $bundle['target_id'], 'bundle_version' => $bundle['version']];
    } else {
        \Belaro\Translation\check(empty($record), '存在残留翻译状态，请先在 WPML 人工核查，禁止替换。', 409);
        \Belaro\Translation\check(!apply_filters('wpml_object_id', $post_id, 'post', false, $config['target']), '已有中文文章，禁止创建替换任务。', 409);
        // send_jobs 会为其他已有译文补基线任务，因此仅接受只有原文的翻译组。
        $group = apply_filters('wpml_get_element_translations', null, (int) $language->trid, 'post_post', false, true, true);
        \Belaro\Translation\check(is_array($group) && count($group) === 1 && isset($group[$config['source']]) && (int) $group[$config['source']]->element_id === $post_id, '存在其他译文或占位关联；请由 WPML 人工准备任务。', 409);
        // 即使手动发送也可能触发 ATE hook，不能仅在创建后切换 editor。
        \Belaro\Translation\check(!\WPML_TM_ATE_Status::is_account_usable() && \WPML\TranslationPolicy\Policy\Policy::editor($post_id) === 'cte' && $editors->editorForTranslationsPreviouslyCreatedUsingCTE() === 'wpml', '当前策略可能派发 ATE 或不是 CTE；接口不会修改全局设置。', 409);
        $state = ['status' => 'ready', 'job_id' => 0, 'target_id' => 0];
    }
    $result = array_merge($state, ['source_id' => $post_id, 'translator_id' => (int) $translator->ID, 'translator' => 'translator', 'languages' => $config]);
    $result['version'] = \Belaro\Translation\digest([$result, (array) $post, get_post_meta($post_id), $language, $record, $translator->allcaps]);
    return [$result, $factory, $editors];
}

function prepare($post_id, $input)
{
    \Belaro\Translation\check(is_array($input) && count($input) === 2 && !array_diff(array_keys($input), ['version', 'translator']) && ($input['translator'] ?? null) === 'translator' && is_string($input['version'] ?? null), '必须提交预检版本及固定 translator 账号。', 422);
    $lock = 'belaro_cte_post_' . $post_id . '_lock';
    \Belaro\Translation\check(add_option($lock, time(), '', false), '文章已有 Agent 操作锁；请核实后台，不自动重试。', 409);
    try {
        [$before, $factory, $editors] = context($post_id);
        \Belaro\Translation\check(hash_equals($before['version'], $input['version']), '预检后状态已变化，请重新核查；禁止重试旧请求。', 409);
        if ($before['status'] === 'existing') return $before;
        // 仅使用核对过的工厂 API；不直写 WPML 表，不取消或重分配任务。
        $job_id = (int) $factory->create_local_post_job($post_id, $before['languages']['target'], $before['translator_id'], 1);
        \Belaro\Translation\check($job_id > 0, '创建未返回任务 ID；可能部分创建，请核实后台，不自动重试。', 500);
        $job = apply_filters('wpml_get_translation_job', $job_id, false, 0);
        \Belaro\Translation\check(is_object($job) && (int) ($job->job_id ?? 0) === $job_id && (int) ($job->original_doc_id ?? 0) === $post_id && (int) ($job->translator_id ?? 0) === $before['translator_id'] && ($job->translation_service ?? null) === 'local' && empty($job->automatic) && empty($job->ate_job_id) && (int) ($job->rid ?? 0) > 0 && ($job->source_language_code ?? null) === $before['languages']['source'] && ($job->language_code ?? null) === $before['languages']['target'] && in_array((int) ($job->status ?? -1), [ICL_TM_WAITING_FOR_TRANSLATOR, ICL_TM_IN_PROGRESS], true) && empty($job->completed), '新任务关联、分配或状态不符；可能部分创建，请人工核查。', 500);
        \Belaro\Translation\check((int) apply_filters('wpml_translation_job_id', null, ['trid' => (int) \Belaro\Translation\details($post_id, 'post_post')->trid, 'language_code' => $before['languages']['target']]) === $job_id && !apply_filters('wpml_object_id', $post_id, 'post', false, $before['languages']['target']), '新任务或目标文章关联异常；不修改编辑器，请人工核查。', 500);
        \Belaro\Translation\check(in_array($editors->get_current_editor($job_id), ['none', 'wpml'], true) && !empty($job->elements), '新任务编辑器或字段异常，禁止迁移 ATE；请人工核查。', 500);
        foreach ($job->elements as $element) {
            \Belaro\Translation\check(is_object($element) && isset($element->field_data_translated, $element->field_finished) && $element->field_data_translated === '' && (int) $element->field_finished === 0, '新任务已有内容或进度，不修改编辑器。', 500);
        }
        // 仅设置本次刚创建的空白任务；绝不迁移历史任务或更改全局选项。
        $editors->set($job_id, 'wpml');
        [$after] = context($post_id);
        \Belaro\Translation\check($after['status'] === 'existing' && $after['job_id'] === $job_id && $after['target_id'] === 0 && $editors->get_current_editor($job_id) === 'wpml', '创建后回读不一致；可能部分完成，请人工核查。', 500);
        $after['status'] = 'created';
        return $after;
    } finally {
        delete_option($lock);
    }
}

add_action('rest_api_init', static function () {
    register_rest_route('belaro/v1', '/translations/cte/prepare/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return context((int) $request['id'])[0]; });
        }],
        ['methods' => 'POST', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) {
                \Belaro\Translation\check(strlen($request->get_body()) <= 4096, '任务准备请求过大。', 413);
                return prepare((int) $request['id'], $request->get_json_params());
            });
        }],
    ]);
});
