<?php
/**
 * Plugin Name: Belaro Agent CTE
 * Description: 读取已有 WPML 本地任务，并保存待审核的经典编辑器译文。
 */
namespace Belaro\CTE;

defined('ABSPATH') || exit;

function configuration()
{
    return [
        'adapter' => 'experimental-partial-cte-v1',
        'enabled' => defined('BELARO_CTE_JOBS_ENABLED') && BELARO_CTE_JOBS_ENABLED === true,
        'wpml_version' => defined('ICL_SITEPRESS_VERSION') ? ICL_SITEPRESS_VERSION : null,
        'job_lookup' => (bool) has_filter('wpml_translation_job_id'),
        'job_read' => (bool) has_filter('wpml_get_translation_job'),
        'job_save' => (bool) has_action('wpml_save_translation_data'),
        'editor_api' => function_exists('wpml_tm_load_old_jobs_editor'),
        'status_constants' => defined('ICL_TM_WAITING_FOR_TRANSLATOR') && defined('ICL_TM_IN_PROGRESS'),
        'retranslation' => function_exists('Belaro\\CTERetranslate\\configuration') ? \Belaro\CTERetranslate\configuration() : null,
        'preparation' => function_exists('Belaro\\CTEDispatch\\configuration') ? \Belaro\CTEDispatch\configuration() : null,
    ];
}

function require_ready()
{
    \Belaro\Translation\check(defined('BELARO_CTE_JOBS_ENABLED') && BELARO_CTE_JOBS_ENABLED === true, 'CTE 任务接口未启用；请先完成测试环境联调。', 503);
    foreach (['wpml_translation_job_id', 'wpml_get_translation_job'] as $hook) {
        \Belaro\Translation\check(has_filter($hook), '当前 WPML 缺少任务读取接口。', 503);
    }
    \Belaro\Translation\check(has_action('wpml_save_translation_data') && function_exists('wpml_tm_load_old_jobs_editor'), '当前 WPML 缺少任务保存或编辑器接口。', 503);
    \Belaro\Translation\check(defined('ICL_TM_WAITING_FOR_TRANSLATOR') && defined('ICL_TM_IN_PROGRESS'), '无法确认当前 WPML 任务状态。', 503);
}

/** 共用只读身份核查，编辑器诊断也不能读取他人的任务。 */
function task_context($post_id, $expected_translator = null)
{
    require_ready();
    $config = \Belaro\Translation\languages();
    $post = get_post($post_id);
    \Belaro\Translation\check($post && $post->post_type === 'post' && !in_array($post->post_status, ['trash', 'auto-draft'], true), '仅允许现有 Blog 文章。', 404);
    \Belaro\Translation\check(current_user_can('edit_post', $post_id), '无权读取原文。', 403);
    $language = \Belaro\Translation\details($post_id, 'post_post');
    \Belaro\Translation\check($language && $language->language_code === $config['source'] && empty($language->source_language_code), '文章不是默认英文原文。', 409);
    $job_id = (int) apply_filters('wpml_translation_job_id', null, ['trid' => (int) $language->trid, 'language_code' => $config['target']]);
    \Belaro\Translation\check($job_id > 0, '没有对应中文任务；请在 WPML 中创建本地 CTE 任务并分配给接口账号。', 404);
    $job = apply_filters('wpml_get_translation_job', $job_id, false, 0);
    \Belaro\Translation\check(is_object($job) && (int) ($job->job_id ?? 0) === $job_id && (int) ($job->original_doc_id ?? 0) === $post_id, 'WPML 任务结构或文章关联不兼容。', 409);
    \Belaro\Translation\check((int) ($job->rid ?? 0) > 0, '任务缺少有效翻译记录标识。', 409);
    \Belaro\Translation\check(($job->source_language_code ?? null) === $config['source'] && ($job->language_code ?? null) === $config['target'], '任务语言不匹配。', 409);
    // WPML 打开或领取空任务后也可能标记为翻译中；是否可首次写入仍由下方逐字段空值/进度检查决定。
    $allowed_status = [ICL_TM_WAITING_FOR_TRANSLATOR, ICL_TM_IN_PROGRESS];
    \Belaro\Translation\check(isset($job->status) && in_array((int) $job->status, $allowed_status, true) && empty($job->completed), '任务已完成或不是等待翻译/翻译中状态。', 409);
    // 准备接口仅以固定 translator 核查空任务；翻译读写入口始终使用当前接口账号。
    $translator_id = $expected_translator === null ? get_current_user_id() : $expected_translator;
    \Belaro\Translation\check((int) ($job->translator_id ?? 0) === $translator_id && $translator_id > 0, '任务翻译员与预期账号不符；不能代替其他翻译员写入。', 403);
    return compact('config', 'post', 'language', 'job_id', 'job');
}

/** 不调用 set；区分任务实际记录与旧任务策略，未知值不返回给客户端。 */
function editor_evidence($post_id, $job)
{
    $known = static function ($value, $allowed) { return in_array($value, $allowed, true) ? $value : 'unknown'; };
    $read = static function ($callback) { try { return $callback(); } catch (\Throwable $error) { return null; } };
    $editors = $read(static function () { return wpml_tm_load_old_jobs_editor(); });
    $get = static function ($method) use ($editors, $job, $read) {
        return is_object($editors) && is_callable([$editors, $method])
            ? $read(static function () use ($editors, $method, $job) { return $editors->$method((int) $job->job_id); }) : null;
    };
    $recorded = $known($get('get_current_editor'), ['wpml', 'ate', 'none', 'wp']);
    $effective = $known($get('get'), ['wpml', 'ate', 'none', 'wp']);
    $job_editor = $known($job->editor ?? null, ['wpml', 'ate', 'none', 'wp']);
    $policy = is_callable(['WPML\\TranslationPolicy\\Policy\\Policy', 'editor'])
        ? $read(static function () use ($post_id) { return \WPML\TranslationPolicy\Policy\Policy::editor($post_id); }) : null;
    $legacy = is_object($editors) && is_callable([$editors, 'editorForTranslationsPreviouslyCreatedUsingCTE'])
        ? $read(static function () use ($editors) { return $editors->editorForTranslationsPreviouslyCreatedUsingCTE(); }) : null;
    $ate = is_callable(['WPML_TM_ATE_Status', 'is_account_usable'])
        ? $read(static function () { return \WPML_TM_ATE_Status::is_account_usable(); }) : null;
    $manual = ($job->translation_service ?? null) === 'local' && empty($job->automatic)
        && empty($job->created_by_translate_everything) && empty($job->ate_job_id) && empty($job->editor_job_id);
    $reason = 'unverified-editor';
    if (!$manual) $reason = 'nonlocal-or-automatic';
    elseif (in_array('ate', [$recorded, $effective, $job_editor], true)) $reason = 'ate';
    elseif ($recorded === 'wpml' && $effective === 'wpml' && $job_editor === 'wpml') $reason = 'explicit-cte';
    elseif ($recorded === 'none' && $effective === 'none' && $job_editor === 'none') {
        // 只接受已核对版本、文章级 CTE 策略和不可用的 ATE 账号；不迁移或绑定编辑器。
        $reason = defined('ICL_SITEPRESS_VERSION') && ICL_SITEPRESS_VERSION === '5.4.1'
            && $policy === 'cte' && $legacy === 'wpml' && $ate === false ? 'unbound-cte-policy' : 'unsupported-unbound';
    }
    return [
        'recorded_editor' => $recorded, 'effective_editor' => $effective, 'job_editor' => $job_editor,
        'post_policy' => $known($policy, ['cte', 'ate', 'wp']), 'legacy_policy' => $known($legacy, ['wpml', 'ate']),
        'ate_account_usable' => is_bool($ate) ? $ate : null, 'local_manual' => $manual,
        'accepted' => in_array($reason, ['explicit-cte', 'unbound-cte-policy'], true), 'reason' => $reason,
    ];
}

/** 诊断仅返回编辑器证据，不返回内容、不生成锁、不改变任务。 */
function editor_diagnostics($post_id)
{
    $context = task_context($post_id);
    return ['kind' => 'cte-editor-diagnostics', 'source_id' => $post_id, 'job_id' => $context['job_id'],
        'editor' => editor_evidence($post_id, $context['job'])];
}

/** 不创建任务、不切换编辑器，只接受已分配给当前翻译员的本地 CTE 任务。 */
function snapshot($post_id, $allow_filled = false, $expected_translator = null, $allow_published = false)
{
    ['config' => $config, 'post' => $post, 'language' => $language, 'job_id' => $job_id, 'job' => $job] = task_context($post_id, $expected_translator);
    $editor = editor_evidence($post_id, $job);
    \Belaro\Translation\check($editor['accepted'], '任务编辑器证据不符合本地 CTE 条件；请先运行 job-editor-diagnose，不自动迁移 ATE。', 409);
    $target_id = (int) apply_filters('wpml_object_id', $post_id, 'post', false, $config['target']);
    $target = $target_id ? get_post($target_id) : null;
    $target_statuses = $allow_published ? ['draft', 'publish'] : ['draft'];
    \Belaro\Translation\check(!$target_id || ($target && $target_id !== $post_id && $target->post_type === 'post' && in_array($target->post_status, $target_statuses, true) && current_user_can('edit_post', $target_id)), '已有译文状态或权限不允许此操作。', 409);
    if ($target) {
        $target_language = \Belaro\Translation\details($target_id, 'post_post');
        \Belaro\Translation\check($target_language && $target_language->language_code === $config['target'] && (int) $target_language->trid === (int) $language->trid, '中文草稿语言关联不一致。', 409);
    }
    \Belaro\Translation\check(!empty($job->elements) && is_array($job->elements), '任务缺少可翻译单元。', 409);
    $fields = [];
    $tids = [];
    foreach ($job->elements as $element) {
        \Belaro\Translation\check(is_object($element) && isset($element->field_data, $element->field_type, $element->field_format, $element->tid, $element->field_data_translated, $element->field_finished), 'WPML 字段结构不兼容。', 409);
        $id = (string) $element->field_type;
        \Belaro\Translation\check($id !== '' && !isset($fields[$id]) && !in_array((int) $element->tid, $tids, true) && (int) $element->tid > 0 && $element->field_format === 'base64', '任务包含重复字段或不支持的编码；需人工核查。', 409);
        $tids[] = (int) $element->tid;
        $source = base64_decode($element->field_data, true);
        \Belaro\Translation\check($source !== false && preg_match('//u', $source) === 1, '原文字段不是有效 UTF-8/base64，拒绝猜测解码。', 409);
        \Belaro\Translation\check($allow_filled || ($element->field_data_translated === '' && (int) $element->field_finished === 0), '任务已有译文或人工进度，禁止覆盖。', 409);
        $fields[$id] = ['id' => $id, 'tid' => (int) $element->tid, 'source' => $source, 'format' => $element->field_format];
    }
    $version = \Belaro\Translation\digest([$config, (array) $post, $target ? (array) $target : null, get_post_meta($post_id), $target_id ? get_post_meta($target_id) : [], $job, $editor]);
    return ['kind' => 'cte-job', 'source_id' => $post_id, 'target_id' => $target_id, 'job_id' => $job_id, 'rid' => (int) ($job->rid ?? 0), 'languages' => $config, 'version' => $version, 'fields' => array_values($fields)];
}

function package($post_id)
{
    $bundle = snapshot($post_id);
    $bundle['translations'] = (object) array_fill_keys(array_column($bundle['fields'], 'id'), '');
    $bundle['approved_unchanged'] = [];
    return $bundle;
}

/** 保守保留 HTML 标记、URL、数字及短代码；不支持的复杂内容停止人工处理。 */
function validate_value($source, $value)
{
    \Belaro\Translation\check(is_string($value) && preg_match('//u', $value) === 1 && ($source === '' || trim($value) !== ''), '译文字段不能为空或包含非法字符。', 422);
    foreach (['/[-+±]?\d+(?:\.\d+)?/u', '/<[^>]*>/u', '~https?://[^\s<>"\x27]+~u', '/\[[^\]]*\]/u'] as $pattern) {
        preg_match_all($pattern, $source, $before);
        preg_match_all($pattern, $value, $after);
        \Belaro\Translation\check($before[0] === $after[0], '译文改变了数字、HTML、URL 或短代码；请保留原样。', 422);
    }
    if (preg_match('~^(?:https?://|/|#)\S*$~u', trim($source))) {
        \Belaro\Translation\check($value === $source, '链接或路径字段必须原样保留。', 422);
    }
}

function save($post_id, $input)
{
    \Belaro\Translation\check(is_array($input) && !array_diff(array_keys($input), ['job_id', 'version', 'translations', 'approved_unchanged']), '任务请求字段无效。', 422);
    $lock = 'belaro_cte_post_' . $post_id . '_lock';
    \Belaro\Translation\check(add_option($lock, time(), '', false), '此文章已有 Agent 写入锁；请先核实后台，不自动重试。', 409);
    try {
        $bundle = snapshot($post_id);
        \Belaro\Translation\check(($input['job_id'] ?? null) === $bundle['job_id'] && is_string($input['version'] ?? null) && hash_equals($bundle['version'], $input['version']), '原文、任务、草稿或配置已变化，请重新读取；不要重试旧写入。', 409);
        $values = $input['translations'] ?? null;
        $approved = $input['approved_unchanged'] ?? [];
        \Belaro\Translation\check(is_array($values) && is_array($approved) && count(array_filter($approved, 'is_string')) === count($approved) && count($values) === count($bundle['fields']) && !array_diff(array_keys($values), array_column($bundle['fields'], 'id')) && !array_diff($approved, array_column($bundle['fields'], 'id')), '译文字段不完整或包含额外字段。', 422);
        $fields = [];
        foreach ($bundle['fields'] as $field) {
            $id = $field['id'];
            \Belaro\Translation\check(array_key_exists($id, $values), '译文字段缺失。', 422);
            validate_value($field['source'], $values[$id]);
            \Belaro\Translation\check($values[$id] !== $field['source'] || in_array($id, $approved, true), '未翻译字段需显式审核。', 422);
            $fields[$id] = ['data' => $values[$id], 'finished' => 0, 'tid' => $field['tid'], 'field_type' => $id, 'format' => $field['format']];
        }
        // 仅保存未完成的任务译文；不请求完成任务、创建文章、切换编辑器或发布。
        do_action('wpml_save_translation_data', ['job_id' => $bundle['job_id'], 'rid' => $bundle['rid'], 'complete' => 0, 'fields' => $fields]);
        $after = snapshot($post_id, true);
        $job = apply_filters('wpml_get_translation_job', $bundle['job_id'], false, 0);
        $read = [];
        foreach ($job->elements as $element) {
            $read[$element->field_type] = base64_decode($element->field_data_translated, true);
        }
        \Belaro\Translation\check($after['target_id'] === $bundle['target_id'] && count($read) === count($values), '保存后任务结构变化；请核实后台，禁止自动重试。', 500);
        foreach ($values as $id => $value) {
            \Belaro\Translation\check(isset($read[$id]) && $read[$id] === $value, 'CTE 译文回读不一致；可能部分保存，请在后台核实，禁止自动重试。', 500);
        }
        return ['job_id' => $bundle['job_id'], 'source_id' => $post_id, 'target_id' => $after['target_id'], 'status' => 'needs-review', 'message' => '已保存未完成任务译文；请在 CTE 审核，未请求发布文章。'];
    } finally {
        delete_option($lock);
    }
}

add_action('rest_api_init', static function () {
    // 文件名加载顺序不作为依赖保证；缺少原权限模块时明确拒绝。
    $permission = static function () {
        return function_exists('Belaro\\Translation\\permission') ? \Belaro\Translation\permission() : new \WP_Error('belaro_cte_dependency', '缺少 Belaro Agent Translation 插件。', ['status' => 503]);
    };
    register_rest_route('belaro/v1', '/translations/cte/config', [
        'methods' => 'GET', 'permission_callback' => $permission, 'callback' => static function () {
            return \Belaro\Translation\response(static function () { return configuration(); });
        },
    ]);
    register_rest_route('belaro/v1', '/translations/cte/editor/diagnostics/posts/(?P<id>[1-9][0-9]*)', [
        'methods' => 'GET', 'permission_callback' => $permission, 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return editor_diagnostics((int) $request['id']); });
        },
    ]);
    register_rest_route('belaro/v1', '/translations/cte/posts/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => $permission, 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return package((int) $request['id']); });
        }],
        ['methods' => 'POST', 'permission_callback' => $permission, 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) {
                \Belaro\Translation\check(strlen($request->get_body()) <= 4000000, '任务包超过 4 MB。', 413);
                return save((int) $request['id'], $request->get_json_params());
            });
        }],
    ]);
});
