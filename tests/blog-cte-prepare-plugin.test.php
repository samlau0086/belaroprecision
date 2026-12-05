<?php
/** 独立任务准备替身；不能代替真实 WPML 5.4.1 联调。 */
namespace WPML\TranslationPolicy\Policy {
    class Policy { public static function editor($id) { return $GLOBALS['s']['policy']; } }
}
namespace {
define('ABSPATH', __DIR__);
define('BELARO_CTE_JOBS_ENABLED', true);
if (!in_array('--disabled', $argv, true)) define('BELARO_CTE_PREPARE_ENABLED', true);
define('ICL_SITEPRESS_VERSION', in_array('--wrong-version', $argv, true) ? '5.4.2' : '5.4.1');
define('ICL_TM_WAITING_FOR_TRANSLATOR', 1);
define('ICL_TM_IN_PROGRESS', 2);
class WP_Error { public function __construct(public $code, public $message, public $data) {} }
class WP_REST_Response { public function __construct(public $data) {} public function header(...$args) {} }
class WPML_TM_ATE_Status { public static function is_account_usable() { return $GLOBALS['s']['ate']; } }
function add_action($hook, $callback, ...$args) { $GLOBALS['actions'][$hook][] = $callback; }
function add_filter(...$args) {}
function register_rest_route($ns, $path, $options) { $GLOBALS['routes'][$ns . $path] = $options; }
function has_filter($hook) { return !in_array($hook, $GLOBALS['s']['missing'], true); }
function has_action($hook) { return has_filter($hook); }
function is_user_logged_in() { return $GLOBALS['s']['logged']; }
function is_ssl() { return $GLOBALS['s']['ssl']; }
function current_user_can($cap, ...$args) { return !in_array($cap, $GLOBALS['s']['denied'], true); }
function get_current_user_id() { return 9; }
function get_user_by($field, $value) { expect($field === 'login' && $value === 'translator'); return $GLOBALS['s']['user']; }
function user_can($user, $cap, ...$args) { return !in_array($cap, $GLOBALS['s']['user_denied'], true); }
function get_post($id) { return $GLOBALS['s']['posts'][$id] ?? null; }
function get_post_meta($id) { return []; }
function wp_json_encode($data) { return json_encode($data); }
function wp_salt($type) { return 'test-only'; }
function add_option($key, $value, ...$args) { if (isset($GLOBALS['s']['locks'][$key])) return false; $GLOBALS['s']['locks'][$key] = $value; return true; }
function delete_option($key) { unset($GLOBALS['s']['locks'][$key]); }
class SitePressStub {
    public function get_active_languages() { return ['en-us' => [], 'zh-cn' => []]; }
    public function get_locale($code) { return $code === 'zh-cn' ? 'zh_CN' : 'en_US'; }
}
class TranslatorsStub {
    public function get_language_pairs($id) { expect($id === 2); return $GLOBALS['s']['pair'] ? ['en-us' => ['zh-cn' => 1]] : []; }
    public function is_translator($id, $args) {
        expect($id === 2 && $args === ['lang_from' => 'en-us', 'lang_to' => 'zh-cn', 'admin_override' => false]);
        return $GLOBALS['s']['pair'];
    }
}
class TMStub { public function get_element_translation($id, $language) { return $GLOBALS['s']['record']; } }
class EditorsStub {
    public function get($id) { return $GLOBALS['s']['editor']; }
    public function get_current_editor($id) { return $GLOBALS['s']['editor']; }
    public function editorForTranslationsPreviouslyCreatedUsingCTE() { return $GLOBALS['s']['old_editor']; }
    public function set($id, $editor) { expect($id === 18 && $editor === 'wpml'); $GLOBALS['s']['editor_writes']++; if (!$GLOBALS['s']['drop_editor']) { $GLOBALS['s']['editor'] = $editor; $GLOBALS['s']['job']->editor = $editor; } }
}
class FactoryStub {
    public function get_translation_job($id, $all = false, $revisions = 0) {
        $job = $GLOBALS['s']['history'][$id] ?? ($id === $GLOBALS['s']['job']->job_id ? $GLOBALS['s']['job'] : false);
        if (!$job) return false;
        $copy = unserialize(serialize($job));
        if (!$revisions) unset($copy->prev_version);
        if (!$all) $copy->elements = array_values(array_filter($copy->elements, fn($field) => !isset($field->field_translate) || (int) $field->field_translate === 1));
        return $copy;
    }
    public function create_local_post_job($post, $target, $translator, $send_from) {
        expect($post === 56 && $target === 'zh-cn' && $translator === 2 && $send_from === 1);
        $GLOBALS['s']['writes']++;
        if ($GLOBALS['s']['job_id'] === 17) {
            $GLOBALS['s']['history'][17] = unserialize(serialize($GLOBALS['s']['job']));
            $GLOBALS['s']['job']->job_id = 18;
            $GLOBALS['s']['job']->status = 1;
            $GLOBALS['s']['job']->translator_id = 2;
            $GLOBALS['s']['job']->editor = 'none';
        }
        $GLOBALS['s']['job_id'] = 18;
        $GLOBALS['s']['record'] = (object) ['translation_service' => 'local'];
        $GLOBALS['s']['editor'] = 'none';
        if ($GLOBALS['s']['mutation']) ($GLOBALS['s']['mutation'])();
        return $GLOBALS['s']['return_id'];
    }
}
function wpml_tm_load_job_factory() { return new FactoryStub(); }
function wpml_load_core_tm() { return new TMStub(); }
function wpml_tm_load_blog_translators() { return new TranslatorsStub(); }
function wpml_tm_load_old_jobs_editor() { return new EditorsStub(); }
function apply_filters($hook, $value, ...$args) {
    $s = $GLOBALS['s'];
    if ($hook === 'wpml_default_language') return 'en-us';
    if ($hook === 'wpml_element_language_details') return (object) ['trid' => 55, 'language_code' => $s['source'], 'source_language_code' => null];
    if ($hook === 'wpml_translation_job_id') return $s['job_id'];
    if ($hook === 'wpml_get_translation_job') return (new FactoryStub())->get_translation_job($value, ...$args);
    if ($hook === 'wpml_object_id') return $s['target_id'];
    if ($hook === 'wpml_get_element_translations') return $s['group'];
    return $value;
}
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-translation.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte.php';
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte-prepare.php';
function expect($ok, $message = '断言失败') { if (!$ok) throw new \RuntimeException($message); }
function rejects($callback, $status) {
    try { $callback(); } catch (\Belaro\Translation\Failure $e) { expect($e->status === $status, $e->getMessage()); return; }
    throw new \RuntimeException('应拒绝但成功');
}
function reset_state() {
    $GLOBALS['sitepress'] = new SitePressStub();
    $GLOBALS['s'] = [
        'logged' => true, 'ssl' => true, 'denied' => [], 'missing' => [], 'user_denied' => [], 'pair' => true,
        'user' => (object) ['ID' => 2, 'allcaps' => ['translate' => true]], 'source' => 'en-us',
        'policy' => 'cte', 'ate' => false, 'old_editor' => 'wpml', 'editor' => 'wpml', 'drop_editor' => false,
        'locks' => [], 'writes' => 0, 'editor_writes' => 0, 'job_id' => 0, 'history' => [], 'record' => [], 'target_id' => 0, 'return_id' => 18, 'mutation' => null,
        'group' => ['en-us' => (object) ['element_id' => 56]],
        'posts' => [56 => (object) ['ID' => 56, 'post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'CNC']],
        'job' => (object) ['job_id' => 18, 'rid' => 22, 'original_doc_id' => 56, 'translator_id' => 2, 'status' => 1, 'completed' => 0, 'source_language_code' => 'en-us', 'language_code' => 'zh-cn', 'translation_service' => 'local', 'automatic' => 0, 'elements' => [
            (object) ['tid' => 10, 'field_type' => 'title', 'field_translate' => 1, 'field_data' => base64_encode('CNC'), 'field_format' => 'base64', 'field_data_translated' => '', 'field_finished' => 0],
        ]],
    ];
}
function input() { return ['version' => \Belaro\CTEPrepare\context(56)[0]['version'], 'translator' => 'translator']; }
function cancelled_state() {
    reset_state();
    $GLOBALS['s']['job_id'] = 17;
    foreach (['job_id' => 17, 'status' => 0, 'translator_id' => 9, 'trid' => 55, 'translation_id' => 44, 'editor' => 'wpml', 'translated' => 0, 'completed_date' => null, 'editor_job_id' => null] as $key => $value) $GLOBALS['s']['job']->$key = $value;
    $GLOBALS['s']['record'] = (object) ['rid' => 22, 'status' => 0, 'translation_id' => 44, 'trid' => 55, 'language_code' => 'zh-cn', 'element_id' => null];
    $GLOBALS['s']['group']['zh-cn'] = (object) ['translation_id' => 44, 'element_id' => null, 'language_code' => 'zh-cn', 'source_language_code' => 'en-us'];
    $GLOBALS['s']['job']->elements[] = (object) ['tid' => 11, 'field_type' => 'original_id', 'field_translate' => 0, 'field_data' => '56', 'field_data_translated' => '', 'field_finished' => 0];
}
reset_state();
if (in_array('--disabled', $argv, true) || in_array('--wrong-version', $argv, true)) {
    rejects(fn() => \Belaro\CTEPrepare\context(56), 503);
    expect($GLOBALS['s']['writes'] === 0);
    echo "默认关闭或版本门禁全部通过\n"; exit;
}
$tests = [];
$tests['预检只读、指定用户创建、再次调用不重复创建'] = function () {
    $body = input(); expect($GLOBALS['s']['writes'] === 0);
    $result = \Belaro\CTEPrepare\prepare(56, $body);
    expect($result['status'] === 'created' && $result['job_id'] === 18 && $result['target_id'] === 0 && $result['translator_id'] === 2);
    expect(\Belaro\CTEPrepare\prepare(56, input())['status'] === 'existing');
    expect($GLOBALS['s']['writes'] === 1 && $GLOBALS['s']['editor_writes'] === 1 && !$GLOBALS['s']['locks']);
    // 创建权限不能使普通导出绕过当前翻译员检查。
    rejects(fn() => \Belaro\CTE\package(56), 403);
};
$tests['独立权限及 HTTPS'] = function () {
    foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
    $route = $GLOBALS['routes']['belaro/v1/translations/cte/prepare/(?P<id>[1-9][0-9]*)'];
    foreach (['belaro_prepare_blog_translation', 'belaro_translate_blog', 'edit_posts'] as $cap) {
        $GLOBALS['s']['denied'] = [$cap];
        foreach ($route as $endpoint) expect(($endpoint['permission_callback'])()->data['status'] === 403);
        rejects(fn() => \Belaro\CTEPrepare\context(56), 403);
    }
    $GLOBALS['s']['denied'] = []; $GLOBALS['s']['ssl'] = false;
    expect(\Belaro\CTEPrepare\permission()->data['status'] === 403);
};
$tests['REST 正常预检和创建、超大正文拒绝'] = function () {
    foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
    $route = $GLOBALS['routes']['belaro/v1/translations/cte/prepare/(?P<id>[1-9][0-9]*)'];
    $preview = ($route[0]['callback'])(['id' => 56]);
    expect($preview->data['status'] === 'ready' && $GLOBALS['s']['writes'] === 0);
    $request = new class(input()) extends \ArrayObject {
        public function __construct(private $body) { parent::__construct(['id' => 56]); }
        public function get_body() { return json_encode($this->body); }
        public function get_json_params() { return $this->body; }
    };
    expect(($route[1]['callback'])($request)->data['status'] === 'created');
    $large = new class extends \ArrayObject {
        public function __construct() { parent::__construct(['id' => 56]); }
        public function get_body() { return str_repeat('x', 4097); }
    };
    expect(($route[1]['callback'])($large)->data['status'] === 413);
};
$tests['缺失账号、能力和真实语言对拒绝'] = function () {
    $GLOBALS['s']['user'] = false; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['user_denied'] = ['translate']; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['user_denied'] = ['edit_post']; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['pair'] = false; rejects(fn() => input(), 409);
};
$tests['非英文原文或缺少 hook 拒绝'] = function () {
    $GLOBALS['s']['source'] = 'zh-cn'; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['missing'][] = 'wpml_get_element_translations'; rejects(fn() => input(), 503);
};
$tests['已存在目标、残留状态和其他语言关联拒绝'] = function () {
    $GLOBALS['s']['target_id'] = 108; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['record'] = (object) ['status' => 1]; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['group']['fr'] = (object) ['element_id' => 109]; rejects(fn() => input(), 409);
};
$tests['ATE 和非 CTE 策略拒绝，不改全局设置'] = function () {
    foreach (['ate' => true, 'policy' => 'ate', 'old_editor' => 'ate'] as $key => $value) {
        reset_state(); $GLOBALS['s'][$key] = $value; rejects(fn() => input(), 409); expect($GLOBALS['s']['writes'] === 0);
    }
};
$tests['已有其他翻译员、ATE、人工译文、完成及远程任务拒绝'] = function () {
    foreach (['translator_id' => 9, 'completed' => 1, 'status' => 10, 'translation_service' => 'remote', 'automatic' => 1, 'ate_job_id' => 100] as $key => $value) {
        reset_state(); $GLOBALS['s']['job_id'] = 18; $GLOBALS['s']['job']->$key = $value;
        rejects(fn() => input(), $key === 'translator_id' ? 403 : 409); expect($GLOBALS['s']['writes'] === 0);
    }
    reset_state(); $GLOBALS['s']['job_id'] = 18; $GLOBALS['s']['editor'] = 'ate'; rejects(fn() => input(), 409);
    reset_state(); $GLOBALS['s']['job_id'] = 18; $GLOBALS['s']['job']->elements[0]->field_data_translated = base64_encode('人工内容'); rejects(fn() => input(), 409);
};
$tests['请求白名单、旧版本和共享锁拒绝'] = function () {
    $body = input(); $bad = $body; $bad['translator'] = 'sam'; rejects(fn() => \Belaro\CTEPrepare\prepare(56, $bad), 422);
    $bad = $body; $bad['extra'] = true; rejects(fn() => \Belaro\CTEPrepare\prepare(56, $bad), 422);
    $GLOBALS['s']['posts'][56]->post_title = 'Changed'; rejects(fn() => \Belaro\CTEPrepare\prepare(56, $body), 409);
    expect(!$GLOBALS['s']['locks']); $GLOBALS['s']['locks']['belaro_cte_post_56_lock'] = 1;
    rejects(fn() => \Belaro\CTEPrepare\prepare(56, input()), 409); expect($GLOBALS['s']['writes'] === 0);
};
$tests['部分创建失败不重试、不删除任务、不迁移异常任务'] = function () {
    foreach (['translator_id' => 9, 'status' => 10, 'completed' => 1, 'language_code' => 'fr', 'translation_service' => 'remote'] as $key => $value) {
        reset_state(); $GLOBALS['s']['mutation'] = function () use ($key, $value) { $GLOBALS['s']['job']->$key = $value; };
        rejects(fn() => \Belaro\CTEPrepare\prepare(56, input()), 500);
        expect($GLOBALS['s']['writes'] === 1 && $GLOBALS['s']['job_id'] === 18 && $GLOBALS['s']['editor_writes'] === 0 && !$GLOBALS['s']['locks']);
    }
    foreach (['ate', 'filled', 'missing-id', 'readback'] as $scenario) {
        reset_state();
        $GLOBALS['s']['mutation'] = function () use ($scenario) {
            if ($scenario === 'ate') $GLOBALS['s']['editor'] = 'ate';
            if ($scenario === 'filled') $GLOBALS['s']['job']->elements[0]->field_finished = 1;
            if ($scenario === 'missing-id') $GLOBALS['s']['return_id'] = 0;
            if ($scenario === 'readback') $GLOBALS['s']['drop_editor'] = true;
        };
        rejects(fn() => \Belaro\CTEPrepare\prepare(56, input()), $scenario === 'readback' ? 409 : 500);
        expect($GLOBALS['s']['writes'] === 1 && $GLOBALS['s']['job_id'] === 18 && !$GLOBALS['s']['locks']);
    }
};
$tests['取消空历史只读预检、明确确认才新建、保留旧字段且不重分配'] = function () {
    cancelled_state();
    $before = \Belaro\CTEPrepare\context(56)[0];
    expect($before['status'] === 'ready' && $before['cancelled_job_id'] === 17 && $GLOBALS['s']['writes'] === 0);
    $body = ['version' => $before['version'], 'translator' => 'translator'];
    rejects(fn() => \Belaro\CTEPrepare\prepare(56, $body), 409);
    $body['cancelled_job_id'] = 16; rejects(fn() => \Belaro\CTEPrepare\prepare(56, $body), 409);
    expect($GLOBALS['s']['writes'] === 0);
    $body['cancelled_job_id'] = 17;
    $result = \Belaro\CTEPrepare\prepare(56, $body);
    expect($result['status'] === 'created' && $result['job_id'] === 18 && $result['translator_id'] === 2);
    expect($GLOBALS['s']['history'][17]->translator_id === 9 && $GLOBALS['s']['history'][17]->editor === 'wpml');
    expect(\Belaro\CTEPrepare\history_version($GLOBALS['s']['history'][17]) === $before['history_version']);
    expect(\Belaro\CTEPrepare\prepare(56, input())['status'] === 'existing' && $GLOBALS['s']['writes'] === 1);
};
$tests['取消历史的人工内容、完成、ATE、自动及多条历史均拒绝'] = function () {
    foreach (['status' => 42, 'editor' => 'ate', 'editor_job_id' => 99, 'ate_job_id' => 99, 'automatic' => 1, 'created_by_translate_everything' => 1, 'translated' => 1, 'completed' => 1, 'completed_date' => '2026-11-29 01:00:00', 'translation_service' => 'remote', 'original_doc_id' => 57, 'trid' => 54, 'translation_id' => 45, 'prev_version' => (object) ['job_id' => 16]] as $key => $value) {
        cancelled_state(); $GLOBALS['s']['job']->$key = $value;
        rejects(fn() => input(), 409); expect($GLOBALS['s']['writes'] === 0);
    }
    foreach ([['field_data_translated', base64_encode('人工内容')], ['field_finished', 1], ['field_data', '!bad!']] as [$key, $value]) {
        cancelled_state(); $GLOBALS['s']['job']->elements[0]->$key = $value;
        rejects(fn() => input(), 409);
    }
    cancelled_state(); $GLOBALS['s']['job']->elements[1]->field_data_translated = 'non-translatable-manual'; rejects(fn() => input(), 409);
};
$tests['取消历史的目标、残留恢复状态、占位冲突及 ATE 策略拒绝'] = function () {
    foreach (['status' => 1, '_prevstate' => 'saved', 'review_status' => 'NEEDS_REVIEW', 'element_id' => 108, 'rid' => 23] as $key => $value) {
        cancelled_state(); $GLOBALS['s']['record']->$key = $value; rejects(fn() => input(), 409);
    }
    cancelled_state(); $GLOBALS['s']['target_id'] = 108; rejects(fn() => input(), 409);
    cancelled_state(); $GLOBALS['s']['group']['zh-cn']->translation_id = 45; rejects(fn() => input(), 409);
    cancelled_state(); $GLOBALS['s']['group']['fr'] = (object) ['element_id' => 109]; rejects(fn() => input(), 409);
    cancelled_state(); $GLOBALS['s']['ate'] = true; rejects(fn() => input(), 409);
};
$tests['取消历史预检版本包含字段、状态与归属，变化后禁止写入'] = function () {
    foreach (['source', 'translator', 'status'] as $scenario) {
        cancelled_state(); $body = input(); $body['cancelled_job_id'] = 17;
        if ($scenario === 'source') $GLOBALS['s']['job']->elements[0]->field_data = base64_encode('Changed');
        if ($scenario === 'translator') $GLOBALS['s']['job']->translator_id = 7;
        if ($scenario === 'status') $GLOBALS['s']['job']->status = 2;
        rejects(fn() => \Belaro\CTEPrepare\prepare(56, $body), $scenario === 'status' ? 403 : 409);
        expect($GLOBALS['s']['writes'] === 0 && !$GLOBALS['s']['locks']);
    }
};
$tests['取消历史创建返回旧 ID、丢失历史或带入译文立即停止不重试'] = function () {
    foreach (['same-id', 'lost-history', 'changed-history', 'filled-new'] as $scenario) {
        cancelled_state(); $body = input(); $body['cancelled_job_id'] = 17;
        $GLOBALS['s']['mutation'] = function () use ($scenario) {
            if ($scenario === 'same-id') $GLOBALS['s']['return_id'] = 17;
            if ($scenario === 'lost-history') unset($GLOBALS['s']['history'][17]);
            if ($scenario === 'changed-history') $GLOBALS['s']['history'][17]->elements[0]->field_data = base64_encode('Changed');
            if ($scenario === 'filled-new') $GLOBALS['s']['job']->elements[0]->field_data_translated = base64_encode('人工内容');
        };
        rejects(fn() => \Belaro\CTEPrepare\prepare(56, $body), 500);
        expect($GLOBALS['s']['writes'] === 1 && $GLOBALS['s']['editor_writes'] === 0 && !$GLOBALS['s']['locks']);
    }
};
foreach ($tests as $name => $callback) { reset_state(); $callback(); echo "通过：$name\n"; }
echo count($tests) . " 个准备接口场景全部通过\n";
}
