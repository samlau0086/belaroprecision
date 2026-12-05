<?php
/** 编辑器证据替身回归；不代替 WPML 测试站联调。 */
namespace WPML\TranslationPolicy\Policy {
    class Policy { public static function editor($id) { return $GLOBALS['s']['policy'] ?? 'cte'; } }
}
namespace {
define('BELARO_CTE_TEST_LIBRARY', true);
require __DIR__ . '/blog-cte-plugin.test.php';
define('ICL_SITEPRESS_VERSION', in_array('--wrong-version', $argv, true) ? '5.4.2' : '5.4.1');
class WPML_TM_ATE_Status { public static function is_account_usable() { return $GLOBALS['s']['ate'] ?? false; } }
function unbound() {
    reset_state();
    $GLOBALS['s']['editor'] = 'none';
    $GLOBALS['s']['job']->editor = 'none';
}
unbound();
if (in_array('--wrong-version', $argv, true)) {
    rejects(fn() => Belaro\CTE\package(51), 409);
    echo "版本拒绝全部通过\n";
    exit;
}
expect(Belaro\CTE\editor_diagnostics(51)['editor']['reason'] === 'unbound-cte-policy');
$data = input();
expect(Belaro\CTE\save(51, $data)['status'] === 'needs-review');
expect($GLOBALS['s']['editor'] === 'none' && $GLOBALS['s']['job']->editor === 'none');
foreach (['ate', 'wp', '', 'unknown', null] as $bad) {
    foreach (['recorded_editor', 'editor', 'job'] as $key) {
        reset_state();
        if ($key === 'job') $GLOBALS['s']['job']->editor = $bad;
        else $GLOBALS['s'][$key] = $bad;
        // null 的原始记录通过模拟缺失 API 测试，不能作为默认值回退。
        if ($key === 'recorded_editor' && $bad === null) $GLOBALS['s']['missing_editor_api'] = true;
        rejects(fn() => Belaro\CTE\package(51), 409);
    }
}
foreach (['policy' => 'ate', 'legacy' => 'ate', 'ate' => true, 'missing_editor_api' => true] as $key => $bad) {
    unbound();
    $GLOBALS['s'][$key] = $bad;
    rejects(fn() => Belaro\CTE\package(51), 409);
}
foreach (['translation_service' => 'remote', 'automatic' => 1, 'created_by_translate_everything' => 1, 'ate_job_id' => 5, 'editor_job_id' => 5] as $key => $bad) {
    reset_state();
    $GLOBALS['s']['job']->$key = $bad;
    rejects(fn() => Belaro\CTE\package(51), 409);
    expect(Belaro\CTE\editor_diagnostics(51)['editor']['accepted'] === false);
}
reset_state();
$data = input();
$GLOBALS['s']['policy'] = 'ate';
rejects(fn() => Belaro\CTE\save(51, $data), 409);
expect($GLOBALS['s']['writes'] === 0);
reset_state();
$GLOBALS['s']['job']->elements[0]->field_data_translated = base64_encode('秘密人工译文');
$GLOBALS['s']['posts'][107]->post_status = 'publish';
$before = serialize($GLOBALS['s']);
$diagnostic = Belaro\CTE\editor_diagnostics(51);
expect(serialize($GLOBALS['s']) === $before && !str_contains(json_encode($diagnostic), 'elements'));
expect(array_keys($diagnostic) === ['kind', 'source_id', 'job_id', 'editor']);
rejects(fn() => Belaro\CTE\package(51), 409);
$GLOBALS['s']['job']->translator_id = 9;
rejects(fn() => Belaro\CTE\editor_diagnostics(51), 403);
reset_state();
foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
$route = $GLOBALS['routes']['belaro/v1/translations/cte/editor/diagnostics/posts/(?P<id>[1-9][0-9]*)'];
expect($route['methods'] === 'GET' && ($route['permission_callback'])() === true);
expect(($route['callback'])(['id' => 51])->data['job_id'] === 8);
$GLOBALS['s']['denied'][] = 'belaro_translate_blog';
expect(($route['permission_callback'])()->data['status'] === 403);
expect(!$GLOBALS['s']['locks'] && $GLOBALS['s']['writes'] === 0);
echo "编辑器证据全部通过\n";
}
