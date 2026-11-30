<?php
/**
 * Plugin Name: Belaro Agent CTE Retranslate
 * Description: 显式备份并替换未完成的本地 CTE 任务译文，不更新已发布文章。
 */
namespace Belaro\CTERetranslate;

defined('ABSPATH') || exit;

function configuration()
{
    return [
        'adapter' => 'experimental-cte-retranslation-v1',
        'enabled' => defined('BELARO_CTE_RETRANSLATE_ENABLED') && BELARO_CTE_RETRANSLATE_ENABLED === true,
        'supported_wpml_version' => '5.4.1',
        'package_api' => class_exists('WPML_Element_Translation_Package') && method_exists('WPML_Element_Translation_Package', 'clearCache') && method_exists('WPML_Element_Translation_Package', 'create_translation_package') && method_exists('WPML_Element_Translation_Package', 'filter_translation_package_for_lang'),
        'permission' => current_user_can('belaro_retranslate_blog'),
        'term_coverage_api' => is_callable(['WPML_Element_Translation_Package', 'termsCoveredInLanguage']) && is_callable(['WPML\\TM\\Jobs\\TermTranslationInLanguage', 'translations']),
    ];
}

function permission()
{
    if (!function_exists('Belaro\\Translation\\permission') || !function_exists('Belaro\\CTE\\snapshot')) {
        return new \WP_Error('belaro_cte_dependency', '缺少 Belaro Translation / CTE 插件。', ['status' => 503]);
    }
    $permission = \Belaro\Translation\permission();
    if ($permission !== true) return $permission;
    return current_user_can('belaro_retranslate_blog') ? true : new \WP_Error('belaro_retranslate_forbidden', '需要独立重新翻译权限。', ['status' => 403]);
}

function require_ready()
{
    $config = configuration();
    \Belaro\Translation\check($config['enabled'], '重新翻译接口未启用；请先完成测试站联调。', 503);
    \Belaro\Translation\check(defined('ICL_SITEPRESS_VERSION') && ICL_SITEPRESS_VERSION === '5.4.1' && $config['package_api'], '重新翻译仅适配 WPML 5.4.1 及其原文包 API。', 503);
    \Belaro\Translation\check(permission() === true, '重新翻译权限或依赖不满足。', 403);
    \Belaro\CTE\require_ready();
}

/** 全字段比较，不能只比较旧任务仍存在的字段而漏掉新增 ACF 内容。 */
function current_contents($post_id, $languages)
{
    $builder = new \WPML_Element_Translation_Package();
    $builder->clearCache();
    $post = get_post($post_id);
    $package = $builder->create_translation_package($post, true);
    $package = $builder->filter_translation_package_for_lang($package, $post, $languages['target'], $languages['source']);
    \Belaro\Translation\check(is_array($package) && !empty($package['contents']) && is_array($package['contents']), '无法核对当前英文包。', 409);
    $contents = [];
    foreach ($package['contents'] as $id => $field) {
        \Belaro\Translation\check(is_array($field) && isset($field['data']) && is_scalar($field['data']) && (!isset($field['format']) || is_string($field['format'])), '当前英文包编码不兼容。', 409);
        $contents[$id] = ['format' => $field['format'] ?? '', 'data' => (string) $field['data']];
    }
    ksort($contents);
    return $contents;
}

/** 只兼容 WPML 已裁剪且真实译文存在的名称/描述对，不忽略任务中已有字段。 */
function covered_term_contents($post_id, $languages, $stored, $current)
{
    $omitted = [];
    $context = [];
    $ids = [];
    foreach ($current as $id => $field) {
        if (!preg_match('~\At_([1-9][0-9]*)\z~D', (string) $id, $match)) continue;
        $ttid = (int) $match[1];
        $description = 'tdesc_' . $ttid;
        if ((string) $ttid !== $match[1] || array_key_exists($id, $stored) || array_key_exists($description, $stored) || !isset($current[$description])) continue;
        if ($field['format'] !== 'base64' || $current[$description]['format'] !== 'base64') continue;
        $ids[] = $ttid;
    }
    if (!$ids || !configuration()['term_coverage_api']) return compact('current', 'omitted', 'context');
    $covered = \WPML_Element_Translation_Package::termsCoveredInLanguage($ids, $languages['target']);
    $translations = \WPML\TM\Jobs\TermTranslationInLanguage::translations($ids, $languages['target']);
    if (!is_array($covered) || !is_array($translations)) return compact('current', 'omitted', 'context');
    foreach ($ids as $ttid) {
        if (!in_array($ttid, $covered, true) || !isset($translations[$ttid]) || !is_int($translations[$ttid]) || $translations[$ttid] < 1 || $translations[$ttid] === $ttid) continue;
        // 此处始终使用 term_taxonomy_id 查询；文章关联检查才使用 term_id。
        $source = get_term_by('term_taxonomy_id', $ttid, '', OBJECT, 'raw');
        $target = get_term_by('term_taxonomy_id', $translations[$ttid], '', OBJECT, 'raw');
        if (!$source instanceof \WP_Term || !$target instanceof \WP_Term || (int) $source->term_taxonomy_id !== $ttid || (int) $target->term_taxonomy_id !== $translations[$ttid] || $source->taxonomy !== $target->taxonomy || is_object_in_term($post_id, $source->taxonomy, (int) $source->term_id) !== true) continue;
        $source_language = \Belaro\Translation\details($ttid, 'tax_' . $source->taxonomy);
        $target_language = \Belaro\Translation\details($translations[$ttid], 'tax_' . $target->taxonomy);
        if (!is_object($source_language) || !is_object($target_language) || ($source_language->language_code ?? null) !== $languages['source'] || !empty($source_language->source_language_code) || ($target_language->language_code ?? null) !== $languages['target'] || ($target_language->source_language_code ?? null) !== $languages['source'] || (int) ($source_language->trid ?? 0) < 1 || (int) $source_language->trid !== (int) ($target_language->trid ?? 0)) continue;
        $name = 't_' . $ttid;
        $description = 'tdesc_' . $ttid;
        if (base64_decode($current[$name]['data'], true) !== $source->name || base64_decode($current[$description]['data'], true) !== $source->description) continue;
        unset($current[$name], $current[$description]);
        array_push($omitted, $name, $description);
        $context[$ttid] = ['source' => (array) $source, 'target' => (array) $target, 'source_language' => (array) $source_language, 'target_language' => (array) $target_language];
    }
    sort($omitted, SORT_STRING);
    ksort($context);
    return compact('current', 'omitted', 'context');
}

/** 共享只读任务检查；差异诊断不生成或保存内容备份。 */
function inspection($post_id)
{
    require_ready();
    $bundle = \Belaro\CTE\snapshot($post_id, true, null, true);
    $job = apply_filters('wpml_get_translation_job', $bundle['job_id'], true, 0);
    \Belaro\Translation\check(is_object($job) && (int) ($job->job_id ?? 0) === $bundle['job_id'] && (int) ($job->original_doc_id ?? 0) === $post_id && (int) ($job->rid ?? 0) === $bundle['rid'] && (int) ($job->translator_id ?? 0) === get_current_user_id() && ($job->source_language_code ?? null) === $bundle['languages']['source'] && ($job->language_code ?? null) === $bundle['languages']['target'], '完整任务关联不一致。', 409);
    \Belaro\Translation\check(($job->translation_service ?? null) === 'local' && ($job->editor ?? null) === 'wpml' && empty($job->automatic) && empty($job->ate_job_id) && empty($job->editor_job_id) && empty($job->created_by_translate_everything) && empty($job->translated) && empty($job->completed) && empty($job->completed_date) && in_array((int) ($job->status ?? -1), [ICL_TM_WAITING_FOR_TRANSLATOR, ICL_TM_IN_PROGRESS], true), '只允许未完成的本地手动 CTE 任务；请在 WPML 后台更新任务，不自动新建或迁移。', 409);
    \Belaro\Translation\check(!empty($job->elements) && is_array($job->elements), '完整任务缺少字段。', 409);
    $stored = [];
    $translatable = [];
    foreach ($job->elements as $element) {
        \Belaro\Translation\check(is_object($element) && isset($element->field_type, $element->field_format, $element->field_data, $element->field_translate, $element->field_data_translated, $element->field_finished) && !isset($stored[$element->field_type]), '完整任务字段结构不兼容。', 409);
        $stored[$element->field_type] = ['format' => $element->field_format, 'data' => $element->field_data];
        if ((int) $element->field_translate === 1) $translatable[$element->field_type] = ['id' => $element->field_type, 'tid' => (int) $element->tid, 'source' => base64_decode($element->field_data, true), 'format' => $element->field_format];
    }
    ksort($stored);
    $raw_current = current_contents($post_id, $bundle['languages']);
    ['current' => $current, 'omitted' => $omitted, 'context' => $term_context] = covered_term_contents($post_id, $bundle['languages'], $stored, $raw_current);
    $expected = array_column($bundle['fields'], null, 'id');
    ksort($translatable);
    ksort($expected);
    \Belaro\Translation\check($translatable === $expected, '完整任务与可翻译字段不一致。', 409);
    $target_meta = $bundle['target_id'] ? get_post_meta($bundle['target_id']) : [];
    \Belaro\Translation\check(empty($target_meta['_icl_lang_duplicate_of']), '中文目标为重复副本，不能安全替换任务。', 409);
    return compact('bundle', 'job', 'stored', 'current', 'raw_current', 'omitted', 'term_context');
}

function diagnostics($post_id)
{
    $state = inspection($post_id);
    $stored = $state['stored'];
    $current = $state['current'];
    $differences = [];
    $total = 0;
    $ids = array_unique(array_merge(array_keys($stored), array_keys($current)));
    sort($ids, SORT_STRING);
    foreach ($ids as $id) {
        if (!array_key_exists($id, $stored)) $change = 'added';
        elseif (!array_key_exists($id, $current)) $change = 'removed';
        elseif ($stored[$id] === $current[$id]) continue;
        elseif ($stored[$id]['format'] !== $current[$id]['format']) $change = $stored[$id]['data'] !== $current[$id]['data'] ? 'data-and-format-changed' : 'format-changed';
        else $change = 'data-changed';
        $total++;
        // 不回显异常字段名、正文、译文、摘要哈希或备份。
        if (count($differences) < 200) $differences[] = ['field' => is_string($id) && strlen($id) <= 160 && preg_match('~\A[A-Za-z0-9_:.\[\]/-]+\z~D', $id) ? $id : '[redacted]', 'change' => $change];
    }
    return ['kind' => 'cte-field-diagnostics', 'source_id' => $post_id, 'job_id' => $state['bundle']['job_id'], 'target_id' => $state['bundle']['target_id'], 'matches' => $stored === $current, 'total_differences' => $total, 'truncated' => $total > 200, 'differences' => $differences, 'total_omitted_term_fields' => count($state['omitted']), 'omitted_term_fields' => array_slice($state['omitted'], 0, 200)];
}

function snapshot($post_id)
{
    ['bundle' => $bundle, 'job' => $job, 'stored' => $stored, 'current' => $current, 'raw_current' => $raw_current, 'term_context' => $term_context] = inspection($post_id);
    \Belaro\Translation\check($stored === $current, 'CTE 任务原文与当前英文包不一致（含新增/删除字段）；请先在 WPML 后台更新任务。分类裁剪等无法精确核对的包也需人工处理。', 409);
    $source = ['post' => (array) get_post($post_id), 'meta' => get_post_meta($post_id)];
    $target = $bundle['target_id'] ? ['post' => (array) get_post($bundle['target_id']), 'meta' => get_post_meta($bundle['target_id'])] : null;
    // WPML 的未完成保存也可能删除 duplicate 标记，故不接收重复副本目标。
    \Belaro\Translation\check(!$target || empty($target['meta']['_icl_lang_duplicate_of']), '中文目标为重复副本，不能安全替换任务。', 409);
    $backup = wp_json_encode(['source_id' => $post_id, 'target_id' => $bundle['target_id'], 'job_id' => $bundle['job_id'], 'source' => $source, 'target' => $target, 'job' => $job, 'term_context' => $term_context]);
    \Belaro\Translation\check(is_string($backup), '无法序列化备份。', 500);
    $bundle['kind'] = 'cte-retranslation';
    $bundle['backup'] = $backup;
    $bundle['backup_version'] = \Belaro\Translation\digest($backup);
    // 未进入任务的分类字段仍参与版本，不能用裁剪掩盖导出后的分类变化。
    $bundle['version'] = \Belaro\Translation\digest([$bundle['version'], $bundle['backup_version'], $raw_current, $term_context]);
    return $bundle;
}

function package($post_id)
{
    $bundle = snapshot($post_id);
    $bundle['translations'] = (object) array_fill_keys(array_column($bundle['fields'], 'id'), '');
    $bundle['approved_unchanged'] = [];
    return $bundle;
}

function save($post_id, $input)
{
    require_ready();
    \Belaro\Translation\check(is_array($input) && !array_diff(array_keys($input), ['job_id', 'version', 'translations', 'approved_unchanged', 'backup', 'backup_version', 'discard_existing']) && ($input['discard_existing'] ?? null) === true, '重新翻译必须显式确认丢弃旧任务译文。', 422);
    $lock = 'belaro_cte_post_' . $post_id . '_lock';
    \Belaro\Translation\check(add_option($lock, time(), '', false), '此文章已有写入锁；核实后台，不自动重试。', 409);
    try {
        $bundle = snapshot($post_id);
        foreach (['job_id', 'version', 'backup', 'backup_version'] as $key) {
            \Belaro\Translation\check(isset($input[$key]) && $input[$key] === $bundle[$key], '原文、任务、译文或备份版本已变化；重新导出，不重试旧写入。', 409);
        }
        $values = $input['translations'] ?? null;
        $approved = $input['approved_unchanged'] ?? [];
        $ids = array_column($bundle['fields'], 'id');
        \Belaro\Translation\check(is_array($values) && is_array($approved) && count(array_filter($approved, 'is_string')) === count($approved) && count($values) === count($ids) && !array_diff(array_keys($values), $ids) && !array_diff($approved, $ids), '重新翻译必须提供全部字段及合法审核项。', 422);
        $fields = [];
        foreach ($bundle['fields'] as $field) {
            $id = $field['id'];
            \Belaro\CTE\validate_value($field['source'], $values[$id]);
            \Belaro\Translation\check($values[$id] !== $field['source'] || in_array($id, $approved, true), '保留原文必须逐项审核。', 422);
            $fields[$id] = ['data' => $values[$id], 'finished' => 0, 'tid' => $field['tid'], 'field_type' => $id, 'format' => $field['format']];
        }
        // 备份不可覆盖、不自动过期。不能将恢复副本存到公开 uploads 目录。
        $key = 'belaro_cte_backup_' . $post_id . '_' . $bundle['version'];
        \Belaro\Translation\check(add_option($key, $bundle['backup'], '', false) && get_option($key) === $bundle['backup'], '服务端备份失败或该版本已执行过；未调用保存，请人工核查。', 500);
        $latest = snapshot($post_id);
        \Belaro\Translation\check($latest['version'] === $bundle['version'], '备份期间任务变化；已保留备份，未调用保存。', 409);
        do_action('wpml_save_translation_data', ['job_id' => $bundle['job_id'], 'rid' => $bundle['rid'], 'complete' => 0, 'fields' => $fields]);
        $after = snapshot($post_id);
        $before_data = json_decode($bundle['backup'], true);
        $after_data = json_decode($after['backup'], true);
        \Belaro\Translation\check($after['job_id'] === $bundle['job_id'] && $after['target_id'] === $bundle['target_id'] && $after['fields'] === $bundle['fields'] && $before_data['source'] === $after_data['source'] && $before_data['target'] === $after_data['target'] && $before_data['term_context'] === $after_data['term_context'], '保存后原文、目标或任务结构变化；可能部分保存，停止并核查，不自动回滚。', 500);
        foreach ($after_data['job']['elements'] as $element) {
            $id = $element['field_type'];
            if (array_key_exists($id, $values)) {
                \Belaro\Translation\check(base64_decode($element['field_data_translated'], true) === $values[$id] && (int) $element['field_finished'] === 0, '译文或未完成标记回读失败；已保留备份，不自动重试。', 500);
            }
        }
        $unchanged_before = array_values(array_filter($before_data['job']['elements'], static function ($field) { return (int) $field['field_translate'] !== 1; }));
        $unchanged_after = array_values(array_filter($after_data['job']['elements'], static function ($field) { return (int) $field['field_translate'] !== 1; }));
        \Belaro\Translation\check($unchanged_before === $unchanged_after, '保存后不可翻译字段发生变化；已保留备份，请人工核查。', 500);
        return ['status' => 'needs-review', 'source_id' => $post_id, 'job_id' => $bundle['job_id'], 'target_id' => $after['target_id'], 'backup_key' => $key, 'message' => '已替换未完成任务译文；请在 CTE 人工审核。未请求完成任务或修改线上中文文章。'];
    } finally {
        delete_option($lock);
    }
}

add_action('rest_api_init', static function () {
    register_rest_route('belaro/v1', '/translations/cte/retranslate/diagnostics/posts/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return diagnostics((int) $request['id']); });
        }],
    ]);
    register_rest_route('belaro/v1', '/translations/cte/retranslate/posts/(?P<id>[1-9][0-9]*)', [
        ['methods' => 'GET', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) { return package((int) $request['id']); });
        }],
        ['methods' => 'POST', 'permission_callback' => __NAMESPACE__ . '\\permission', 'callback' => static function ($request) {
            return \Belaro\Translation\response(static function () use ($request) {
                \Belaro\Translation\check(strlen($request->get_body()) <= 4000000, '重译与备份包超过 4 MB；请人工处理。', 413);
                return save((int) $request['id'], $request->get_json_params());
            });
        }],
    ]);
});
