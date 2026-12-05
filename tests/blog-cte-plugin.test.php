<?php
/** WPML 任务接口替身测试，不代替已安装版本联调。 */
define('ABSPATH', __DIR__);
if (!in_array('--disabled', $argv, true)) define('BELARO_CTE_JOBS_ENABLED', true);
define('ICL_TM_WAITING_FOR_TRANSLATOR', 1);
define('ICL_TM_IN_PROGRESS', 2);
class WP_Error { public function __construct(public $code, public $message, public $data) {} }
class WP_REST_Response {
    public function __construct(public $data) {}
    public function header(...$args) {}
}
function add_action($hook, $callback, ...$args) { $GLOBALS['actions'][$hook][] = $callback; }
function register_rest_route($namespace, $path, $options) { $GLOBALS['routes'][$namespace . $path] = $options; }
function add_filter(...$args) {}
function has_filter($hook) { return !in_array($hook, $GLOBALS['s']['missing'], true); }
function has_action($hook) { return has_filter($hook); }
function is_user_logged_in() { return $GLOBALS['s']['logged']; }
function is_ssl() { return $GLOBALS['s']['ssl']; }
function current_user_can($cap, ...$args) { return !in_array($cap, $GLOBALS['s']['denied'], true); }
function get_current_user_id() { return 7; }
function get_post($id) { return $GLOBALS['s']['posts'][$id] ?? null; }
function get_post_meta($id) { return $GLOBALS['s']['meta'][$id] ?? []; }
function wp_json_encode($value) { return json_encode($value, JSON_UNESCAPED_UNICODE); }
function wp_salt($value) { return 'test-only-salt'; }
function add_option($key, $value, ...$args) {
    if (str_starts_with($key, 'belaro_cte_backup_') && !empty($GLOBALS['s']['backup_fail'])) return false;
    if (isset($GLOBALS['s']['locks'][$key])) return false;
    $GLOBALS['s']['locks'][$key] = $value;
    if (str_starts_with($key, 'belaro_cte_backup_') && !empty($GLOBALS['s']['backup_race'])) $GLOBALS['s']['job']->elements[0]->field_finished++;
    return true;
}
function get_option($key) { return !empty($GLOBALS['s']['backup_read_fail']) ? false : ($GLOBALS['s']['locks'][$key] ?? false); }
function delete_option($key) { unset($GLOBALS['s']['locks'][$key]); }
class SitePressStub {
    public function get_active_languages() { return ['en-us' => [], 'zh-cn' => []]; }
    public function get_locale($code) { return $code === 'zh-cn' ? 'zh_CN' : 'en_US'; }
}
class EditorsStub {
    public function get($id) { return $GLOBALS['s']['editor']; }
    public function get_current_editor($id) { return $GLOBALS['s']['recorded_editor'] ?? $GLOBALS['s']['editor']; }
    public function editorForTranslationsPreviouslyCreatedUsingCTE() { return $GLOBALS['s']['legacy'] ?? 'wpml'; }
}
function wpml_tm_load_old_jobs_editor() { return !empty($GLOBALS['s']['missing_editor_api']) ? new stdClass() : new EditorsStub(); }
function apply_filters($hook, $value, ...$args) {
    $s = $GLOBALS['s'];
    if ($hook === 'wpml_default_language') return 'en-us';
    if ($hook === 'wpml_element_language_details') return $s['languages'][$args[0]['element_id']] ?? null;
    if ($hook === 'wpml_translation_job_id') {
        expect($args[0] === ['trid' => 50, 'language_code' => 'zh-cn']);
        return $s['job_id'];
    }
    if ($hook === 'wpml_get_translation_job') {
        expect($value === 8 && ($args === [false, 0] || (defined('BELARO_CTE_TEST_LIBRARY') && $args === [true, 0])), '任务 hook 参数顺序错误');
        $job = unserialize(serialize($s['job']));
        if ($args[0]) $job->elements = array_merge($job->elements, $s['extra_elements'] ?? []);
        return $job;
    }
    if ($hook === 'wpml_object_id') return $s['target_id'] ?? 107;
    return $value;
}
function do_action($hook, $payload) {
    expect($hook === 'wpml_save_translation_data');
    expect($payload['complete'] === 0, '不能完成任务或发布');
    $GLOBALS['s']['writes']++;
    if ($GLOBALS['s']['drop_write']) return;
    foreach ($GLOBALS['s']['job']->elements as $element) {
        $field = $payload['fields'][$element->field_type];
        expect($field['finished'] === 0 && $field['tid'] === $element->tid && $field['format'] === 'base64');
        $element->field_data_translated = base64_encode($field['data']);
        $element->field_finished = 0;
    }
    $GLOBALS['s']['job']->status = ICL_TM_IN_PROGRESS;
    if (!empty($GLOBALS['s']['target_side_effect'])) $GLOBALS['s']['posts'][107]->post_title = '意外改变';
    if (!empty($GLOBALS['s']['unfinished_fail'])) $GLOBALS['s']['job']->elements[0]->field_finished = 1;
    if (!empty($GLOBALS['s']['metadata_side_effect'])) $GLOBALS['s']['extra_elements'][0]->field_finished = 1;
}
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-translation.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte.php';
function expect($condition, $message = '断言失败') { if (!$condition) throw new RuntimeException($message); }
function reset_state() {
    $GLOBALS['sitepress'] = new SitePressStub();
    $GLOBALS['s'] = [
        'missing' => [], 'denied' => [], 'logged' => true, 'ssl' => true, 'job_id' => 8, 'editor' => 'wpml', 'locks' => [], 'meta' => [], 'writes' => 0, 'drop_write' => false,
        'posts' => [51 => (object) ['ID' => 51, 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'CNC'], 107 => (object) ['ID' => 107, 'post_type' => 'post', 'post_status' => 'draft']],
        'languages' => [51 => (object) ['trid' => 50, 'language_code' => 'en-us', 'source_language_code' => null], 107 => (object) ['trid' => 50, 'language_code' => 'zh-cn']],
        'job' => (object) ['job_id' => 8, 'editor' => 'wpml', 'translation_service' => 'local', 'original_doc_id' => 51, 'source_language_code' => 'en-us', 'language_code' => 'zh-cn', 'status' => 1, 'completed' => 0, 'translator_id' => 7, 'rid' => 12, 'elements' => [
            (object) ['tid' => 11, 'field_type' => 'title', 'field_format' => 'base64', 'field_data' => base64_encode('CNC 5 axis'), 'field_data_translated' => '', 'field_finished' => 0],
            (object) ['tid' => 12, 'field_type' => 'link', 'field_format' => 'base64', 'field_data' => base64_encode('/contact/'), 'field_data_translated' => '', 'field_finished' => 0],
        ]],
    ];
}
function rejects($callback, $status) {
    try { $callback(); } catch (Belaro\Translation\Failure $error) { expect($error->status === $status, $error->getMessage()); return; }
    throw new RuntimeException('预期拒绝但成功');
}
function input() {
    $bundle = Belaro\CTE\package(51);
    return ['job_id' => $bundle['job_id'], 'version' => $bundle['version'], 'translations' => ['title' => '数控 5 轴', 'link' => '/contact/'], 'approved_unchanged' => ['link']];
}
$tests = [];
if (in_array('--disabled', $argv, true)) {
    reset_state();
    expect(Belaro\CTE\configuration()['enabled'] === false);
    rejects(function () { Belaro\CTE\package(51); }, 503);
    expect($GLOBALS['s']['writes'] === 0);
    echo "默认关闭全部通过\n";
    exit;
}
$tests['路由配置和认证必须生效'] = function () {
    foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
    $route = $GLOBALS['routes']['belaro/v1/translations/cte/config'];
    expect($route['methods'] === 'GET' && ($route['permission_callback'])() === true);
    expect(($route['callback'])()->data['enabled'] === true);
    foreach (['logged', 'ssl'] as $key) {
        $GLOBALS['s'][$key] = false;
        expect(($route['permission_callback'])()->data['status'] === 403);
        $GLOBALS['s'][$key] = true;
    }
    $GLOBALS['s']['denied'][] = 'belaro_translate_blog';
    $posts = $GLOBALS['routes']['belaro/v1/translations/cte/posts/(?P<id>[1-9][0-9]*)'];
    foreach ($posts as $endpoint) expect(($endpoint['permission_callback'])()->data['status'] === 403);
};
$tests['读取现有任务并保存未完成译文、回读、不写发布状态'] = function () {
    $data = input();
    expect(Belaro\CTE\save(51, $data)['status'] === 'needs-review');
    expect($GLOBALS['s']['posts'][107]->post_status === 'draft' && $GLOBALS['s']['writes'] === 1 && !$GLOBALS['s']['locks']);
    rejects(function () { Belaro\CTE\save(51, input()); }, 409);
};
$tests['缺少任务不自动创建'] = function () { $GLOBALS['s']['job_id'] = 0; rejects(function () { Belaro\CTE\package(51); }, 404); };
$tests['缺少 hook 不降级旧接口'] = function () { $GLOBALS['s']['missing'][] = 'wpml_get_translation_job'; rejects(function () { Belaro\CTE\package(51); }, 503); };
$tests['ATE 拒绝'] = function () { $GLOBALS['s']['editor'] = 'ate'; rejects(function () { Belaro\CTE\package(51); }, 409); };
$tests['其他翻译员拒绝'] = function () { $GLOBALS['s']['job']->translator_id = 9; rejects(function () { Belaro\CTE\package(51); }, 403); };
$tests['翻译中空任务允许读取并保存待审核译文'] = function () {
    $GLOBALS['s']['job']->status = ICL_TM_IN_PROGRESS;
    $data = input();
    expect(Belaro\CTE\save(51, $data)['status'] === 'needs-review');
    expect($GLOBALS['s']['writes'] === 1 && $GLOBALS['s']['posts'][107]->post_status === 'draft');
    rejects(function () { Belaro\CTE\package(51); }, 409);
};
$tests['已完成和未知状态拒绝'] = function () {
    foreach ([0, 3, 10, 999] as $status) {
        $GLOBALS['s']['job']->status = $status;
        rejects(function () { Belaro\CTE\package(51); }, 409);
    }
    $GLOBALS['s']['job']->status = ICL_TM_IN_PROGRESS;
    $GLOBALS['s']['job']->completed = 1;
    rejects(function () { Belaro\CTE\package(51); }, 409);
    expect($GLOBALS['s']['writes'] === 0);
};
$tests['翻译中任务不放宽人工译文进度账号与发布保护'] = function () {
    foreach (['text', 'finished', 'translator', 'published'] as $case) {
        reset_state();
        $GLOBALS['s']['job']->status = ICL_TM_IN_PROGRESS;
        $data = input();
        if ($case === 'text') $GLOBALS['s']['job']->elements[0]->field_data_translated = base64_encode('人工译文');
        if ($case === 'finished') $GLOBALS['s']['job']->elements[0]->field_finished = 1;
        if ($case === 'translator') $GLOBALS['s']['job']->translator_id = 9;
        if ($case === 'published') $GLOBALS['s']['posts'][107]->post_status = 'publish';
        $status = $case === 'translator' ? 403 : 409;
        rejects(function () { Belaro\CTE\package(51); }, $status);
        rejects(function () use ($data) { Belaro\CTE\save(51, $data); }, $status);
        expect($GLOBALS['s']['writes'] === 0 && !$GLOBALS['s']['locks']);
    }
};
$tests['读取后仅任务状态变化也需重新读取版本'] = function () {
    $data = input();
    $GLOBALS['s']['job']->status = ICL_TM_IN_PROGRESS;
    rejects(function () use ($data) { Belaro\CTE\save(51, $data); }, 409);
    expect($GLOBALS['s']['writes'] === 0);
};
$tests['人工译文拒绝'] = function () { $GLOBALS['s']['job']->elements[0]->field_data_translated = base64_encode('人工'); rejects(function () { Belaro\CTE\package(51); }, 409); };
$tests['已发布及待审文章拒绝'] = function () { foreach (['publish', 'pending', 'private'] as $status) { $GLOBALS['s']['posts'][107]->post_status = $status; rejects(function () { Belaro\CTE\package(51); }, 409); } };
$tests['非文章及错误源语言拒绝'] = function () { $GLOBALS['s']['posts'][51]->post_type = 'page'; rejects(function () { Belaro\CTE\package(51); }, 404); $GLOBALS['s']['posts'][51]->post_type = 'post'; $GLOBALS['s']['languages'][51]->language_code = 'fr'; rejects(function () { Belaro\CTE\package(51); }, 409); };
$tests['语言及任务关联拒绝'] = function () { $GLOBALS['s']['job']->original_doc_id = 52; rejects(function () { Belaro\CTE\package(51); }, 409); $GLOBALS['s']['job']->original_doc_id = 51; $GLOBALS['s']['job']->language_code = 'fr'; rejects(function () { Belaro\CTE\package(51); }, 409); };
$tests['未知编码拒绝'] = function () { $GLOBALS['s']['job']->elements[0]->field_format = 'json'; rejects(function () { Belaro\CTE\package(51); }, 409); };
$tests['版本冲突和并发锁拒绝'] = function () { $data = input(); $GLOBALS['s']['meta'][51] = ['changed' => true]; rejects(function () use ($data) { Belaro\CTE\save(51, $data); }, 409); $GLOBALS['s']['locks']['belaro_cte_post_51_lock'] = 1; rejects(function () { Belaro\CTE\save(51, []); }, 409); };
$tests['字段数字路径注入与缺失拒绝'] = function () {
    foreach ([['title' => '数控 6 轴', 'link' => '/contact/'], ['title' => '<script>5</script>', 'link' => '/contact/'], ['title' => '数控 5 轴', 'link' => '/other/'], ['title' => '数控 5 轴']] as $values) {
        $data = input(); $data['translations'] = $values; rejects(function () use ($data) { Belaro\CTE\save(51, $data); }, 422);
    }
};
$tests['无效回读报错且不声称成功'] = function () { $data = input(); $GLOBALS['s']['drop_write'] = true; rejects(function () use ($data) { Belaro\CTE\save(51, $data); }, 500); };
$tests['权限校验'] = function () { $GLOBALS['s']['denied'][] = 'edit_post'; rejects(function () { Belaro\CTE\package(51); }, 403); expect($GLOBALS['s']['writes'] === 0); };
if (defined('BELARO_CTE_TEST_LIBRARY')) return;
foreach ($tests as $name => $callback) { reset_state(); $callback(); expect($GLOBALS['s']['writes'] <= 1); echo "通过：$name\n"; }
echo count($tests) . " 项全部通过（函数替身，仍需真实 WPML 联调）。\n";
