<?php
/** 函数替身仅验证保护边界，不能代替 WPML 真实联调。 */
namespace WPML\TranslationPolicy\Policy {
    class Policy { public static function editor($id) { return $GLOBALS['s']['policy']; } }
}
namespace {
define('ABSPATH', __DIR__);
define('BELARO_CTE_JOBS_ENABLED', true);
define('BELARO_CTE_PREPARE_ENABLED', true);
if (!in_array('--disabled', $argv, true)) define('BELARO_CTE_DISPATCH_ENABLED', true);
define('ICL_SITEPRESS_VERSION', in_array('--wrong-version', $argv, true) ? '5.4.2' : '5.4.1');
define('ICL_TM_WAITING_FOR_TRANSLATOR', 1);
define('ICL_TM_IN_PROGRESS', 2);
define('ICL_TM_COMPLETE', 10);
class WP_Error { public function __construct(public $code, public $message, public $data) {} }
class WP_REST_Response { public function __construct(public $data) {} public function header(...$args) {} }
class WPML_TM_ATE_Status { public static function is_account_usable() { return $GLOBALS['s']['ate']; } }
class WPML_Element_Translation_Package {
    public function clearCache() {}
    public function create_translation_package(...$args) { return ['contents' => ['title' => ['format' => 'base64', 'data' => base64_encode($GLOBALS['s']['posts'][56]->post_title)]]]; }
    public function filter_translation_package_for_lang($package, ...$args) { return $package; }
}
function add_action($hook, $callback, ...$args) { $GLOBALS['actions'][$hook][] = $callback; }
function add_filter(...$args) {}
function register_rest_route($ns, $route, $endpoints) { $GLOBALS['routes'][$ns . $route] = $endpoints; }
function has_filter($hook) { return true; }
function has_action($hook) { return true; }
function is_user_logged_in() { return $GLOBALS['s']['logged']; }
function is_ssl() { return $GLOBALS['s']['ssl']; }
function current_user_can($cap, ...$args) { return !in_array($cap, $GLOBALS['s']['denied'], true); }
function get_current_user_id() { return 9; }
function get_user_by($field, $value) { return $GLOBALS['s']['user']; }
function user_can($user, $cap, ...$args) { return !in_array($cap, $GLOBALS['s']['user_denied'], true); }
function get_post($id) { return $GLOBALS['s']['posts'][$id] ?? null; }
function get_post_meta($id) { return $GLOBALS['s']['meta'][$id] ?? []; }
function wp_json_encode($value) { return json_encode($value); }
function wp_salt($type) { return 'test-only'; }
function copy_value($value) { return unserialize(serialize($value)); }
function add_option($key, $value, ...$args) {
    if (isset($GLOBALS['s']['options'][$key]) || ($GLOBALS['s']['backup_fail'] && str_starts_with($key, 'belaro_cte_dispatch_'))) return false;
    $GLOBALS['s']['options'][$key] = $value;
    if ($GLOBALS['s']['backup_mutation'] && str_starts_with($key, 'belaro_cte_dispatch_')) ($GLOBALS['s']['backup_mutation'])();
    return true;
}
function get_option($key) { return $GLOBALS['s']['options'][$key] ?? false; }
function delete_option($key) { unset($GLOBALS['s']['options'][$key]); }
class SitePressStub {
    public function get_active_languages() { return ['en-us' => [], 'zh-cn' => []]; }
    public function get_locale($code) { return $code === 'zh-cn' ? 'zh_CN' : 'en_US'; }
}
class TranslatorsStub {
    public function get_language_pairs($id) { return $GLOBALS['s']['pair'] ? ['en-us' => ['zh-cn' => 1]] : []; }
    public function is_translator($id, $args) { expect($args['admin_override'] === false); return $GLOBALS['s']['pair']; }
}
class TMStub { public function get_element_translation(...$args) { return copy_value($GLOBALS['s']['record']); } }
class EditorsStub {
    public function get($id) { return $this->get_current_editor($id); }
    public function get_current_editor($id) { return $GLOBALS['s']['jobs'][$id]->editor ?? 'none'; }
    public function editorForTranslationsPreviouslyCreatedUsingCTE() { return 'wpml'; }
    public function set($id, $editor) { $GLOBALS['s']['editor_writes']++; $GLOBALS['s']['jobs'][$id]->editor = $editor; }
}
class FactoryStub {
    public function get_translation_job($id, $all = false, $revisions = 0) {
        $job = copy_value($GLOBALS['s']['jobs'][$id] ?? null);
        if (!$job) return null;
        $job->status = $GLOBALS['s']['record']->status ?? $job->status;
        if ($revisions && $GLOBALS['s']['earlier']) $job->prev_version = (object) ['job_id' => 16];
        return $job;
    }
    public function create_local_post_job($id, $language, $translator, $from) {
        expect($id === 56 && $language === 'zh-cn' && $translator === 2 && $from === 1);
        $GLOBALS['s']['creates']++;
        $job = copy_value($GLOBALS['s']['jobs'][17]);
        $job->job_id = 18; $job->translator_id = '2'; $job->editor = 'none'; $job->translated = 0; $job->completed_date = null;
        if ($GLOBALS['s']['job_id'] === 0) { $job->elements[0]->field_data_translated = ''; $job->elements[0]->field_finished = 0; }
        $job->elements[0]->field_data = base64_encode($GLOBALS['s']['posts'][56]->post_title);
        $GLOBALS['s']['jobs'][18] = $job; $GLOBALS['s']['job_id'] = 18;
        $GLOBALS['s']['record'] = (object) ['rid' => 22, 'translation_id' => 44, 'trid' => 55, 'language_code' => 'zh-cn', 'element_id' => $GLOBALS['s']['target_id'], 'translator_id' => 2, 'status' => 1, 'needs_update' => 0, 'translation_service' => 'local'];
        if ($GLOBALS['s']['mutation']) ($GLOBALS['s']['mutation'])();
        return $GLOBALS['s']['returned_id'];
    }
}
function wpml_tm_assign_translation_job($job, $translator, $service, $type) {
    expect($job === 17 && $translator === 2 && $service === 'local' && $type === 'post');
    $GLOBALS['s']['assigns']++;
    $GLOBALS['s']['jobs'][17]->translator_id = '2'; $GLOBALS['s']['record']->translator_id = '2';
    if ($GLOBALS['s']['mutation']) ($GLOBALS['s']['mutation'])();
    return !$GLOBALS['s']['assign_fail'];
}
function wpml_tm_load_job_factory() { return new FactoryStub(); }
function wpml_load_core_tm() { return new TMStub(); }
function wpml_tm_load_blog_translators() { return new TranslatorsStub(); }
function wpml_tm_load_old_jobs_editor() { return new EditorsStub(); }
function apply_filters($hook, $value, ...$args) {
    $s = $GLOBALS['s'];
    if ($hook === 'wpml_default_language') return 'en-us';
    if ($hook === 'wpml_element_language_details') return (object) ['trid' => 55, 'language_code' => $args[0]['element_id'] === 56 ? 'en-us' : 'zh-cn', 'source_language_code' => $args[0]['element_id'] === 56 ? null : 'en-us'];
    if ($hook === 'wpml_translation_job_id') return $s['job_id'];
    if ($hook === 'wpml_get_translation_job') return (new FactoryStub())->get_translation_job($value, ...$args);
    if ($hook === 'wpml_object_id') return $s['target_id'];
    if ($hook === 'wpml_get_element_translations') return $s['group'];
    return $value;
}
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-translation.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte-prepare.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte-retranslate.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte-dispatch.php';
function expect($ok, $message = '断言失败') { if (!$ok) throw new \RuntimeException($message); }
function rejects($callback, $status) {
    try { $callback(); } catch (\Belaro\Translation\Failure $error) { expect($error->status === $status, $error->getMessage()); return; }
    throw new \RuntimeException('应拒绝但成功');
}
function reset_state() {
    $GLOBALS['sitepress'] = new SitePressStub();
    $GLOBALS['s'] = [
        'logged' => true, 'ssl' => true, 'denied' => [], 'user_denied' => [], 'pair' => true, 'user' => (object) ['ID' => 2, 'allcaps' => ['translate' => true]],
        'policy' => 'cte', 'ate' => false, 'options' => [], 'meta' => [], 'backup_fail' => false, 'backup_mutation' => null, 'assign_fail' => false, 'mutation' => null,
        'creates' => 0, 'assigns' => 0, 'editor_writes' => 0, 'job_id' => 17, 'target_id' => 115, 'returned_id' => 18, 'earlier' => false,
        'posts' => [56 => (object) ['ID' => 56, 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'CNC'], 115 => (object) ['ID' => 115, 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => '旧中文']],
        'record' => (object) ['rid' => 22, 'translation_id' => 44, 'trid' => 55, 'language_code' => 'zh-cn', 'element_id' => 115, 'translator_id' => 0, 'status' => 1, 'needs_update' => 0, 'translation_service' => 'local'],
        'group' => ['en-us' => (object) ['element_id' => 56], 'zh-cn' => (object) ['element_id' => 115]],
        'jobs' => [17 => (object) ['job_id' => 17, 'rid' => 22, 'trid' => 55, 'translation_id' => 44, 'original_doc_id' => 56, 'source_language_code' => 'en-us', 'language_code' => 'zh-cn', 'translator_id' => 0, 'editor' => 'wpml', 'translation_service' => 'local', 'status' => 1, 'translated' => 0, 'elements' => [(object) ['tid' => 10, 'field_type' => 'title', 'field_translate' => 1, 'field_format' => 'base64', 'field_data' => base64_encode('CNC'), 'field_data_translated' => '', 'field_finished' => 0]]]],
    ];
}
function body() {
    $preview = \Belaro\CTEDispatch\context(56)['result'];
    return ['version' => $preview['version'], 'action' => $preview['action'], 'job_id' => $preview['job_id'], 'translator' => 'translator', 'resend_completed' => $preview['action'] === 'resend'];
}
function completed_state() {
    reset_state();
    $GLOBALS['s']['jobs'][17]->translator_id = 2;
    $GLOBALS['s']['jobs'][17]->translated = 1;
    $GLOBALS['s']['jobs'][17]->completed_date = '2026-11-29';
    $GLOBALS['s']['jobs'][17]->elements[0]->field_data_translated = base64_encode('旧中文');
    $GLOBALS['s']['jobs'][17]->elements[0]->field_finished = 1;
    $GLOBALS['s']['record']->translator_id = 2; $GLOBALS['s']['record']->status = ICL_TM_COMPLETE; $GLOBALS['s']['record']->needs_update = 1;
    $GLOBALS['s']['posts'][56]->post_title = 'New CNC';
}
reset_state();
if (in_array('--disabled', $argv, true) || in_array('--wrong-version', $argv, true)) {
    rejects(fn() => body(), 503); expect($GLOBALS['s']['assigns'] === 0); echo "门禁全部通过\n"; exit;
}
$tests = [];
$tests['GET 只读，空未分配任务分配后幂等复用，发布目标不变'] = function () {
    $docs = \Belaro\CTEDispatch\documents(56, 115);
    $input = body(); expect($GLOBALS['s']['assigns'] === 0 && !$GLOBALS['s']['options']);
    $result = \Belaro\CTEDispatch\dispatch(56, $input);
    expect($result['status'] === 'assigned' && $result['job_id'] === 17 && $result['target_id'] === 115);
    expect(\Belaro\CTEDispatch\dispatch(56, body())['status'] === 'existing');
    expect($GLOBALS['s']['assigns'] === 1 && $GLOBALS['s']['creates'] === 0 && $GLOBALS['s']['editor_writes'] === 0);
    expect($docs === \Belaro\CTEDispatch\documents(56, 115) && isset($GLOBALS['s']['options'][$result['backup_key']]) && !isset($GLOBALS['s']['options']['belaro_cte_post_56_lock']));
};
$tests['首次创建复用原准备保护'] = function () {
    $GLOBALS['s']['job_id'] = 0; $GLOBALS['s']['target_id'] = 0; $GLOBALS['s']['record'] = [];
    $GLOBALS['s']['group'] = ['en-us' => (object) ['element_id' => 56]];
    $GLOBALS['s']['jobs'][17]->translator_id = 2;
    $result = \Belaro\CTEDispatch\dispatch(56, body());
    expect($result['status'] === 'created' && $result['job_id'] === 18 && $GLOBALS['s']['creates'] === 1);
};
$tests['已完成任务重送备份历史并保留线上文章，不清空继承译文'] = function () {
    completed_state(); $docs = \Belaro\CTEDispatch\documents(56, 115);
    $result = \Belaro\CTEDispatch\dispatch(56, body());
    expect($result['status'] === 'resent' && $result['job_id'] === 18 && $result['previous_job_id'] === 17);
    expect($GLOBALS['s']['creates'] === 1 && $GLOBALS['s']['assigns'] === 0 && $GLOBALS['s']['editor_writes'] === 1);
    expect($GLOBALS['s']['jobs'][17]->elements[0]->field_data_translated === base64_encode('旧中文') && $GLOBALS['s']['jobs'][18]->elements[0]->field_data_translated === base64_encode('旧中文'));
    expect($docs === \Belaro\CTEDispatch\documents(56, 115));
    expect(\Belaro\CTEDispatch\dispatch(56, body())['status'] === 'existing');
};
$tests['人工内容、不可译字段进度、翻译中未分配、其他归属和 ATE 拒绝'] = function () {
    foreach (['text', 'finished', 'metadata', 'progress', 'owner', 'record-owner', 'ate', 'automatic', 'editor', 'stale', 'record-id', 'duplicate'] as $scenario) {
        reset_state();
        $job = $GLOBALS['s']['jobs'][17];
        if ($scenario === 'text') $job->elements[0]->field_data_translated = base64_encode('人工内容');
        if ($scenario === 'finished') $job->elements[0]->field_finished = 1;
        if ($scenario === 'metadata') { $extra = clone $job->elements[0]; $extra->tid = 11; $extra->field_type = 'original_id'; $extra->field_translate = 0; $extra->field_finished = 1; $job->elements[] = $extra; }
        if ($scenario === 'progress') $GLOBALS['s']['record']->status = 2;
        if ($scenario === 'owner') { $job->translator_id = 7; $GLOBALS['s']['record']->translator_id = 7; }
        if ($scenario === 'record-owner') $GLOBALS['s']['record']->translator_id = 7;
        if ($scenario === 'ate') $job->editor_job_id = 123;
        if ($scenario === 'automatic') $job->automatic = 1;
        if ($scenario === 'editor') $job->editor = 'ate';
        if ($scenario === 'stale') $GLOBALS['s']['posts'][56]->post_title = 'Changed';
        if ($scenario === 'record-id') $GLOBALS['s']['record']->translation_id = 45;
        if ($scenario === 'duplicate') $GLOBALS['s']['meta'][115] = ['_icl_lang_duplicate_of' => [56]];
        rejects(fn() => body(), 409); expect(!$GLOBALS['s']['options'] && $GLOBALS['s']['assigns'] === 0);
    }
};
$tests['权限、语言对、HTTPS、版本及 body 白名单'] = function () {
    foreach (['belaro_dispatch_blog_translation', 'belaro_translate_blog', 'edit_posts', 'edit_post'] as $cap) {
        reset_state(); $GLOBALS['s']['denied'] = [$cap]; rejects(fn() => body(), 403);
    }
    reset_state(); $GLOBALS['s']['ssl'] = false; rejects(fn() => body(), 403);
    foreach (['translate', 'edit_post'] as $cap) {
        reset_state(); $GLOBALS['s']['user_denied'] = [$cap]; rejects(fn() => body(), 403);
    }
    reset_state(); $GLOBALS['s']['pair'] = false; rejects(fn() => body(), 409);
    reset_state(); $input = body(); $input['version'] = str_repeat('0', 64); rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 409);
    $input = body(); $input['translator_id'] = 7; rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 422);
    $input = body(); $input['resend_completed'] = true; rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 409);
    expect($GLOBALS['s']['assigns'] === 0);
};
$tests['备份失败、备份期间变化和共享锁均不写入 WPML'] = function () {
    foreach (['backup', 'mutation', 'lock'] as $scenario) {
        reset_state(); $input = body();
        if ($scenario === 'backup') $GLOBALS['s']['backup_fail'] = true;
        if ($scenario === 'mutation') $GLOBALS['s']['backup_mutation'] = function () { $GLOBALS['s']['posts'][56]->post_title = 'Changed'; };
        if ($scenario === 'lock') $GLOBALS['s']['options']['belaro_cte_post_56_lock'] = 1;
        rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), $scenario === 'backup' ? 500 : 409);
        expect($GLOBALS['s']['assigns'] === 0 && $GLOBALS['s']['creates'] === 0);
    }
};
$tests['分配失败或回读内容异常不重试、不回滚，保留备份'] = function () {
    foreach (['failure', 'text', 'target'] as $scenario) {
        reset_state(); $input = body();
        if ($scenario === 'failure') $GLOBALS['s']['assign_fail'] = true;
        if ($scenario === 'text') $GLOBALS['s']['mutation'] = function () { $GLOBALS['s']['jobs'][17]->elements[0]->field_data_translated = base64_encode('Unexpected'); };
        if ($scenario === 'target') $GLOBALS['s']['mutation'] = function () { $GLOBALS['s']['posts'][115]->post_title = 'Changed'; };
        rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 500);
        expect($GLOBALS['s']['assigns'] === 1 && count($GLOBALS['s']['options']) === 1);
    }
};
$tests['重送需要原文更新和显式确认，复杂历史及 ATE 策略拒绝'] = function () {
    foreach (['confirmation', 'earlier', 'ate', 'policy', 'no-update', 'same-source', 'other-language'] as $scenario) {
        completed_state();
        if ($scenario === 'confirmation') { $input = body(); $input['resend_completed'] = false; rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 409); continue; }
        if ($scenario === 'earlier') $GLOBALS['s']['earlier'] = true;
        if ($scenario === 'ate') $GLOBALS['s']['ate'] = true;
        if ($scenario === 'policy') $GLOBALS['s']['policy'] = 'ate';
        if ($scenario === 'no-update') $GLOBALS['s']['record']->needs_update = 0;
        if ($scenario === 'same-source') $GLOBALS['s']['posts'][56]->post_title = 'CNC';
        if ($scenario === 'other-language') $GLOBALS['s']['group']['de'] = (object) ['element_id' => 200];
        rejects(fn() => body(), 409); expect($GLOBALS['s']['creates'] === 0);
    }
};
$tests['重送异常及旧历史变化立即停止，不修改无关编辑器'] = function () {
    foreach (['same-id', 'wrong-language', 'target', 'history'] as $scenario) {
        completed_state(); $input = body();
        if ($scenario === 'same-id') $GLOBALS['s']['returned_id'] = 17;
        if ($scenario === 'wrong-language') $GLOBALS['s']['mutation'] = function () { $GLOBALS['s']['jobs'][18]->language_code = 'de'; };
        if ($scenario === 'target') $GLOBALS['s']['mutation'] = function () { $GLOBALS['s']['posts'][115]->post_status = 'draft'; };
        if ($scenario === 'history') $GLOBALS['s']['mutation'] = function () { $GLOBALS['s']['jobs'][17]->elements[0]->field_data_translated = ''; };
        rejects(fn() => \Belaro\CTEDispatch\dispatch(56, $input), 500);
        expect($GLOBALS['s']['creates'] === 1 && count($GLOBALS['s']['options']) === 1);
        if ($scenario !== 'history') expect($GLOBALS['s']['editor_writes'] === 0);
    }
};
$tests['REST 注册、只读预检、权限与正文上限'] = function () {
    foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
    $route = $GLOBALS['routes']['belaro/v1/translations/cte/dispatch/(?P<id>[1-9][0-9]*)'];
    expect(($route[0]['callback'])(['id' => 56])->data['action'] === 'assign');
    $GLOBALS['s']['denied'] = ['belaro_dispatch_blog_translation'];
    foreach ($route as $endpoint) expect(($endpoint['permission_callback'])()->data['status'] === 403);
    $GLOBALS['s']['denied'] = [];
    $large = new class extends \ArrayObject { public function __construct() { parent::__construct(['id' => 56]); } public function get_body() { return str_repeat('x', 4097); } };
    expect(($route[1]['callback'])($large)->data['status'] === 413);
    $input = body();
    $request = new class($input) extends \ArrayObject {
        public function __construct(private $input) { parent::__construct(['id' => 56]); }
        public function get_body() { return json_encode($this->input); }
        public function get_json_params() { return $this->input; }
    };
    expect(($route[1]['callback'])($request)->data['status'] === 'assigned');
};
foreach ($tests as $name => $callback) { reset_state(); $callback(); echo "通过：$name\n"; }
echo count($tests) . " 个任务准备与分配场景全部通过\n";
}
