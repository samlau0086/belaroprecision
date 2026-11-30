<?php
/**
 * Plugin Name: Belaro Agent CTE Dispatch
 * Description: 独立准备及分配本地 CTE 任务，不翻译、不完成、不发布。
 */
namespace Belaro\CTEDispatch;

defined('ABSPATH') || exit;

function configuration()
{
    return [
        'adapter' => 'experimental-cte-dispatch-v1',
        'enabled' => defined('BELARO_CTE_DISPATCH_ENABLED') && BELARO_CTE_DISPATCH_ENABLED === true,
        'supported_wpml_version' => '5.4.1',
        'permission' => current_user_can('belaro_dispatch_blog_translation'),
        'assignment_api' => function_exists('wpml_tm_assign_translation_job') && function_exists('wpml_tm_load_job_factory') && function_exists('wpml_load_core_tm'),
        'prepare_api' => function_exists('Belaro\\CTEPrepare\\context') && function_exists('Belaro\\CTE\\require_ready'),
        'package_api' => function_exists('Belaro\\CTERetranslate\\current_contents') && \Belaro\CTERetranslate\configuration()['package_api'],
    ];
}

function permission()
{
    if (!function_exists('Belaro\\Translation\\permission')) return new \WP_Error('belaro_dispatch_dependency', '缺少 Belaro 翻译插件。', ['status' => 503]);
    $base = \Belaro\Translation\permission();
    if ($base !== true) return $base;
    return current_user_can('belaro_dispatch_blog_translation') ? true : new \WP_Error('belaro_dispatch_forbidden', '需要独立任务准备与分配权限。', ['status' => 403]);
}

/** 完整字段参与版本和备份；不读取或信任调用者提供的译员 ID。 */
function fields($job, $blank = false)
{
    \Belaro\Translation\check(is_array($job->elements ?? null) && count($job->elements) > 0, '任务缺少完整字段。', 409);
    $stored = []; $tids = [];
    foreach ($job->elements as $field) {
        \Belaro\Translation\check(is_object($field) && isset($field->field_type, $field->tid, $field->field_translate, $field->field_format, $field->field_data, $field->field_data_translated, $field->field_finished) && $field->field_type !== '' && !isset($stored[$field->field_type]) && (int) $field->tid > 0 && !in_array((int) $field->tid, $tids, true), '任务字段结构不兼容。', 409);
        if ($blank) \Belaro\Translation\check($field->field_data_translated === '' && (string) $field->field_finished === '0', '未分配任务已有内容或进度，禁止领取。', 409);
        if ((int) $field->field_translate === 1) {
            $decoded = base64_decode($field->field_data, true);
            \Belaro\Translation\check($field->field_format === 'base64' && $decoded !== false && preg_match('//u', $decoded) === 1, '任务原文编码不兼容。', 409);
        }
        $stored[$field->field_type] = ['format' => $field->field_format, 'data' => $field->field_data];
        $tids[] = (int) $field->tid;
    }
    ksort($stored);
    return $stored;
}

function documents($post_id, $target_id)
{
    return ['source' => ['post' => (array) get_post($post_id), 'meta' => get_post_meta($post_id)], 'target' => $target_id ? ['post' => (array) get_post($target_id), 'meta' => get_post_meta($target_id)] : null];
}

function context($post_id)
{
    \Belaro\Translation\check(permission() === true, '缺少任务准备与分配权限。', 403);
    $capabilities = configuration();
    \Belaro\Translation\check($capabilities['enabled'] && defined('ICL_SITEPRESS_VERSION') && ICL_SITEPRESS_VERSION === '5.4.1' && $capabilities['assignment_api'] && $capabilities['prepare_api'] && $capabilities['package_api'], '任务分配开关、版本或依赖不满足。', 503);
    \Belaro\CTE\require_ready();
    $languages = \Belaro\Translation\languages();
    $post = get_post($post_id);
    \Belaro\Translation\check($post && $post->post_type === 'post' && !in_array($post->post_status, ['trash', 'auto-draft'], true), '仅支持现有 Blog 文章。', 404);
    \Belaro\Translation\check(current_user_can('edit_post', $post_id), '无权准备原文任务。', 403);
    $language = \Belaro\Translation\details($post_id, 'post_post');
    \Belaro\Translation\check($language && (int) $language->trid > 0 && $language->language_code === $languages['source'] && empty($language->source_language_code) && $languages['target'] === 'zh-cn', '不是默认英文到简体中文任务。', 409);
    $translator = get_user_by('login', 'translator');
    \Belaro\Translation\check($translator && user_can($translator, 'translate') && user_can($translator, 'edit_post', $post_id), 'translator 缺少必要权限。', 403);
    \Belaro\Translation\check(function_exists('wpml_tm_load_blog_translators') && function_exists('wpml_load_core_tm'), '缺少 WPML 任务 API。', 503);
    $translators = wpml_tm_load_blog_translators();
    \Belaro\Translation\check(is_callable([$translators, 'get_language_pairs']) && is_callable([$translators, 'is_translator']), '缺少语言对 API。', 503);
    $pairs = $translators->get_language_pairs((int) $translator->ID);
    \Belaro\Translation\check(!empty($pairs[$languages['source']][$languages['target']]) && $translators->is_translator((int) $translator->ID, ['lang_from' => $languages['source'], 'lang_to' => $languages['target'], 'admin_override' => false]), 'translator 未配置实际语言对。', 409);
    $job_id = (int) apply_filters('wpml_translation_job_id', null, ['trid' => (int) $language->trid, 'language_code' => $languages['target']]);
    if (!$job_id) {
        // 首次创建仍完整遵循旧准备接口的开关、权限和空关联保护。
        [$initial] = \Belaro\CTEPrepare\context($post_id);
        \Belaro\Translation\check($initial['status'] === 'ready' && !isset($initial['cancelled_job_id']), '取消历史只能使用原显式重建入口。', 409);
        $result = array_merge($initial, ['action' => 'create']);
        return compact('result', 'initial');
    }
    $factory = wpml_tm_load_job_factory();
    $editors = wpml_tm_load_old_jobs_editor();
    $tm = wpml_load_core_tm();
    \Belaro\Translation\check(is_callable([$factory, 'get_translation_job']) && is_callable([$factory, 'create_local_post_job']) && is_callable([$editors, 'get_current_editor']) && is_callable([$editors, 'set']) && is_callable([$tm, 'get_element_translation']), 'WPML 内部 API 不兼容。', 503);
    $job = $factory->get_translation_job($job_id, true, 0);
    $record = $tm->get_element_translation($post_id, $languages['target']);
    \Belaro\Translation\check(is_object($job) && is_object($record) && (int) ($job->job_id ?? 0) === $job_id && (int) ($job->original_doc_id ?? 0) === $post_id && (int) ($job->trid ?? 0) === (int) $language->trid && (int) ($job->rid ?? 0) > 0 && (int) $job->rid === (int) ($record->rid ?? 0) && (int) ($job->translation_id ?? 0) > 0 && (int) $job->translation_id === (int) ($record->translation_id ?? 0) && (int) ($record->trid ?? 0) === (int) $language->trid && ($record->language_code ?? null) === $languages['target'] && ($job->source_language_code ?? null) === $languages['source'] && ($job->language_code ?? null) === $languages['target'], '任务及翻译记录关联不一致。', 409);
    \Belaro\Translation\check(($job->translation_service ?? null) === 'local' && ($record->translation_service ?? null) === 'local' && ($job->editor ?? null) === 'wpml' && $editors->get_current_editor($job_id) === 'wpml' && empty($job->automatic) && empty($job->created_by_translate_everything) && empty($job->ate_job_id) && empty($job->editor_job_id) && empty($record->review_status), '只接受明确的本地手动 CTE 任务。', 409);
    $owner = (int) ($job->translator_id ?? -1);
    \Belaro\Translation\check(in_array($owner, [0, (int) $translator->ID], true) && (int) ($record->translator_id ?? -1) === $owner, '任务属于其他译员或归属冲突，禁止抢占。', 409);
    $target_id = (int) apply_filters('wpml_object_id', $post_id, 'post', false, $languages['target']);
    \Belaro\Translation\check((int) ($record->element_id ?? 0) === $target_id, '中文目标关联不一致。', 409);
    if ($target_id) {
        $target = get_post($target_id);
        $target_language = \Belaro\Translation\details($target_id, 'post_post');
        \Belaro\Translation\check($target_id !== $post_id && $target && $target->post_type === 'post' && in_array($target->post_status, ['draft', 'publish'], true) && $target_language && (int) $target_language->trid === (int) $language->trid && $target_language->language_code === $languages['target'] && $target_language->source_language_code === $languages['source'] && empty(get_post_meta($target_id)['_icl_lang_duplicate_of']), '中文目标状态或语言关联不兼容。', 409);
        \Belaro\Translation\check(current_user_can('edit_post', $target_id) && user_can($translator, 'edit_post', $target_id), '无权处理中文目标。', 403);
    }
    $stored = fields($job);
    $raw_current = \Belaro\CTERetranslate\current_contents($post_id, $languages);
    $coverage = \Belaro\CTERetranslate\covered_term_contents($post_id, $languages, $stored, $raw_current);
    $status = (int) ($job->status ?? -1);
    \Belaro\Translation\check($status === (int) ($record->status ?? -2), '任务状态不一致。', 409);
    if (in_array($status, [ICL_TM_WAITING_FOR_TRANSLATOR, ICL_TM_IN_PROGRESS], true)) {
        \Belaro\Translation\check(empty($job->translated) && empty($job->completed) && empty($job->completed_date) && empty($record->needs_update) && $stored === $coverage['current'], '活动任务原文已过期或状态不兼容；请后台核查，不自动替换。', 409);
        if ($owner === 0) {
            \Belaro\Translation\check($status === ICL_TM_WAITING_FOR_TRANSLATOR, '只允许领取等待状态的未分配任务。', 409);
            fields($job, true);
            $action = 'assign';
        } else $action = 'reuse';
    } else {
        \Belaro\Translation\check(defined('ICL_TM_COMPLETE') && $status === ICL_TM_COMPLETE && (int) ($job->translated ?? 0) === 1 && $owner === (int) $translator->ID && $target_id > 0 && (int) ($record->needs_update ?? 0) === 1 && $stored !== $coverage['current'], '仅允许已完成且英文确有更新的 translator 任务重新送翻。', 409);
        // 原生建任务会清理早于最近完成任务的字段，存在更早历史时拒绝，避免隐式清理。
        $history = $factory->get_translation_job($job_id, true, 1);
        \Belaro\Translation\check(is_object($history) && empty($history->prev_version), '存在更早任务历史，原生送翻可能清理字段；请人工处理。', 409);
        $group = apply_filters('wpml_get_element_translations', null, (int) $language->trid, 'post_post', false, true, true);
        \Belaro\Translation\check(is_array($group) && count($group) === 2 && isset($group[$languages['source']], $group[$languages['target']]) && (int) $group[$languages['source']]->element_id === $post_id && (int) $group[$languages['target']]->element_id === $target_id && empty($record->_prevstate), '重送只接受无残留的英中双语关联。', 409);
        \Belaro\Translation\check(is_callable(['WPML_TM_ATE_Status', 'is_account_usable']) && is_callable(['WPML\\TranslationPolicy\\Policy\\Policy', 'editor']) && is_callable([$editors, 'editorForTranslationsPreviouslyCreatedUsingCTE']) && !\WPML_TM_ATE_Status::is_account_usable() && \WPML\TranslationPolicy\Policy\Policy::editor($post_id) === 'cte' && $editors->editorForTranslationsPreviouslyCreatedUsingCTE() === 'wpml', '当前策略不能安全创建本地 CTE 任务。', 409);
        $action = 'resend';
    }
    $documents = documents($post_id, $target_id);
    $result = ['status' => $action === 'reuse' ? 'existing' : 'ready', 'action' => $action, 'source_id' => $post_id, 'job_id' => $job_id, 'target_id' => $target_id, 'translator' => 'translator', 'translator_id' => (int) $translator->ID, 'languages' => $languages];
    $result['version'] = \Belaro\Translation\digest([$result, $documents, $job, $record, $language, $raw_current, $coverage, $translator->allcaps, get_current_user_id()]);
    return compact('result', 'factory', 'editors', 'job', 'record', 'documents');
}

function dispatch($post_id, $input)
{
    \Belaro\Translation\check(is_array($input) && !array_diff(array_keys($input), ['version', 'translator', 'action', 'job_id', 'resend_completed']) && ($input['translator'] ?? null) === 'translator' && is_string($input['version'] ?? null) && is_int($input['job_id'] ?? null) && in_array($input['action'] ?? null, ['create', 'assign', 'resend', 'reuse'], true) && is_bool($input['resend_completed'] ?? null), '必须提交固定译员、预检版本及精确操作确认。', 422);
    $state = context($post_id);
    $before = $state['result'];
    foreach (['version', 'action', 'job_id'] as $key) \Belaro\Translation\check($input[$key] === $before[$key], '预检后状态已变化；停止并重新核查。', 409);
    \Belaro\Translation\check($input['resend_completed'] === ($before['action'] === 'resend'), '已完成任务重送须独立确认；不能混用确认参数。', 409);
    if ($before['action'] === 'reuse') return $before;
    if ($before['action'] === 'create') {
        $created = \Belaro\CTEPrepare\prepare($post_id, ['version' => $state['initial']['version'], 'translator' => 'translator']);
        return array_merge($created, ['action' => 'create']);
    }
    $lock = 'belaro_cte_post_' . $post_id . '_lock';
    \Belaro\Translation\check(add_option($lock, time(), '', false), '文章已有 Agent 操作锁。', 409);
    try {
        $latest = context($post_id);
        \Belaro\Translation\check($latest['result']['version'] === $before['version'], '加锁期间状态已变化。', 409);
        $backup = wp_json_encode(['documents' => $state['documents'], 'job' => $state['job'], 'record' => $state['record'], 'request' => $before]);
        $key = 'belaro_cte_dispatch_' . $post_id . '_' . $before['version'];
        \Belaro\Translation\check(is_string($backup) && add_option($key, $backup, '', false) && get_option($key) === $backup, '准备操作备份失败或版本已执行；未调用 WPML。', 500);
        \Belaro\Translation\check(context($post_id)['result']['version'] === $before['version'], '备份期间状态已变化；未调用 WPML。', 409);
        if ($before['action'] === 'assign') {
            \Belaro\Translation\check(wpml_tm_assign_translation_job($before['job_id'], $before['translator_id'], 'local', 'post') === true, '分配失败，可能部分完成；请人工核查，不自动重试。', 500);
            $new_id = $before['job_id'];
        } else {
            $new_id = (int) $state['factory']->create_local_post_job($post_id, $before['languages']['target'], $before['translator_id'], 1);
            \Belaro\Translation\check($new_id > 0 && $new_id !== $before['job_id'], '重送没有返回新任务；可能部分完成，请人工核查。', 500);
            $new_job = $state['factory']->get_translation_job($new_id, true, 0);
            \Belaro\Translation\check(is_object($new_job) && ($new_job->translation_service ?? null) === 'local' && empty($new_job->automatic) && empty($new_job->ate_job_id) && empty($new_job->editor_job_id) && empty($new_job->created_by_translate_everything) && empty($new_job->translated) && empty($new_job->completed_date) && (int) ($new_job->original_doc_id ?? 0) === $post_id && (int) ($new_job->translator_id ?? 0) === $before['translator_id'] && in_array($state['editors']->get_current_editor($new_id), ['none', 'wpml'], true), '新任务标记异常，不迁移编辑器；请人工核查。', 500);
            fields($new_job);
            \Belaro\Translation\check((int) ($new_job->job_id ?? 0) === $new_id && (int) ($new_job->rid ?? 0) === (int) $state['job']->rid && (int) ($new_job->trid ?? 0) === (int) $state['job']->trid && (int) ($new_job->translation_id ?? 0) === (int) $state['job']->translation_id && ($new_job->source_language_code ?? null) === $before['languages']['source'] && ($new_job->language_code ?? null) === $before['languages']['target'] && in_array((int) ($new_job->status ?? -1), [ICL_TM_WAITING_FOR_TRANSLATOR, ICL_TM_IN_PROGRESS], true) && empty($new_job->completed) && (int) apply_filters('wpml_translation_job_id', null, ['trid' => (int) $state['job']->trid, 'language_code' => $before['languages']['target']]) === $new_id && (int) apply_filters('wpml_object_id', $post_id, 'post', false, $before['languages']['target']) === $before['target_id'] && documents($post_id, $before['target_id']) === $state['documents'], '新任务关联或文章变化，不修改编辑器；请人工核查。', 500);
            $state['editors']->set($new_id, 'wpml');
            $old = $state['factory']->get_translation_job($before['job_id'], true, 0);
            \Belaro\Translation\check(is_object($old) && \Belaro\CTEPrepare\history_version($old) === \Belaro\CTEPrepare\history_version($state['job']), '旧任务内容发生变化；备份已保留，请人工核查。', 500);
        }
        $after = context($post_id);
        \Belaro\Translation\check($after['result']['action'] === 'reuse' && $after['result']['job_id'] === $new_id && $after['result']['target_id'] === $before['target_id'] && $after['documents'] === $state['documents'], '操作回读异常；可能部分完成，不自动重试或回滚。', 500);
        if ($before['action'] === 'assign') {
            $expected = clone $state['job'];
            $actual = clone $after['job'];
            unset($expected->translator_id, $actual->translator_id);
            \Belaro\Translation\check(\Belaro\Translation\digest($expected) === \Belaro\Translation\digest($actual), '分配后任务内容发生变化；请人工核查。', 500);
        }
        return array_merge($after['result'], ['status' => $before['action'] === 'assign' ? 'assigned' : 'resent', 'action' => $before['action'], 'previous_job_id' => $before['job_id'], 'backup_key' => $key]);
    } finally {
        delete_option($lock);
    }
}

add_action('rest_api_init', static function () {
    register_rest_route('belaro/v1', '/translations/cte/dispatch/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return context((int) $request['id'])['result']; });
        }],
        ['methods' => 'POST', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) {
                \Belaro\Translation\check(strlen($request->get_body()) <= 4096, '准备请求过大。', 413);
                return dispatch((int) $request['id'], $request->get_json_params());
            });
        }],
    ]);
});
