<?php
/** 独立重译流程替身；不代替真实 WPML/ACFML 联调。 */
define('BELARO_CTE_TEST_LIBRARY', true);
// 基础库的 --disabled 用于基础开关，这里使用独立重译开关参数。
require __DIR__ . '/blog-cte-plugin.test.php';
define('ICL_SITEPRESS_VERSION', in_array('--wrong-version', $argv, true) ? '5.4.2' : '5.4.1');
if (!in_array('--retranslate-disabled', $argv, true)) define('BELARO_CTE_RETRANSLATE_ENABLED', true);
class WPML_Element_Translation_Package {
    public static function termsCoveredInLanguage($ids, $language) {
        expect($language === 'zh-cn');
        return $GLOBALS['s']['covered_terms'] ?? [];
    }
    public function clearCache() { $GLOBALS['s']['cache_cleared'] = true; }
    public function create_translation_package($post, $original = false) {
        expect($post->ID === 51 && $original === true && $GLOBALS['s']['cache_cleared']);
        if (!empty($GLOBALS['s']['term_side_effect']) && $GLOBALS['s']['writes']) $GLOBALS['s']['terms'][138]->description = '意外变化';
        return ['contents' => $GLOBALS['s']['contents']];
    }
    public function filter_translation_package_for_lang($package, $post, $target, $source = null) {
        expect($target === 'zh-cn' && $source === 'en-us');
        return $package;
    }
}
class TermTranslationStub {
    public static function translations($ids, $language) {
        expect($language === 'zh-cn');
        return $GLOBALS['s']['term_translations'] ?? [];
    }
}
if (!in_array('--without-term-api', $argv, true)) class_alias(TermTranslationStub::class, 'WPML\\TM\\Jobs\\TermTranslationInLanguage');
define('OBJECT', 'OBJECT');
class WP_Term {
    public function __construct(public $term_id, public $term_taxonomy_id, public $taxonomy, public $name, public $description, public $slug = '') {}
}
function get_term_by($field, $id, $taxonomy, $output, $filter) {
    expect($field === 'term_taxonomy_id' && $taxonomy === '' && $output === OBJECT && $filter === 'raw');
    return $GLOBALS['s']['terms'][$id] ?? false;
}
function is_object_in_term($post_id, $taxonomy, $term_id) {
    expect($post_id === 51);
    return in_array([$taxonomy, $term_id], $GLOBALS['s']['post_terms'] ?? [], true);
}
require __DIR__ . '/../wordpress/mu-plugins/belaro-agent-cte-retranslate.php';
function reset_retranslation() {
    reset_state();
    $s =& $GLOBALS['s'];
    $s['posts'][107]->post_status = 'publish';
    $s['posts'][107]->post_title = '旧中文文章';
    $s['job']->translation_service = 'local';
    $s['job']->editor = 'wpml';
    $s['contents'] = ['original_id' => ['data' => 51, 'translate' => 0]];
    $s['extra_elements'] = [(object) ['tid' => 10, 'field_type' => 'original_id', 'field_format' => '', 'field_data' => '51', 'field_translate' => 0, 'field_data_translated' => '', 'field_finished' => 0]];
    foreach ($s['job']->elements as $element) {
        $element->field_translate = 1;
        $element->field_data_translated = base64_encode('旧译文');
        $element->field_finished = 1;
        $s['contents'][$element->field_type] = ['data' => $element->field_data, 'format' => 'base64', 'translate' => 1];
    }
}
function retranslation_input() {
    $bundle = Belaro\CTERetranslate\package(51);
    return array_intersect_key($bundle, array_flip(['job_id', 'version', 'backup', 'backup_version'])) + ['discard_existing' => true, 'translations' => ['title' => '数控 5 轴', 'link' => '/contact/'], 'approved_unchanged' => ['link']];
}
function add_covered_term() {
    $s =& $GLOBALS['s'];
    // 故意让 term_id 与 term_taxonomy_id 不同，防止混用。
    $s['terms'] = [38 => new WP_Term(28, 38, 'category', 'Design', 'Design guide'), 138 => new WP_Term(128, 138, 'category', '设计', '设计指南')];
    $s['post_terms'] = [['category', 28]];
    $s['covered_terms'] = [38];
    $s['term_translations'] = [38 => 138];
    $s['languages'][38] = (object) ['language_code' => 'en-us', 'source_language_code' => null, 'trid' => 300];
    $s['languages'][138] = (object) ['language_code' => 'zh-cn', 'source_language_code' => 'en-us', 'trid' => 300];
    $s['contents']['t_38'] = ['data' => base64_encode('Design'), 'format' => 'base64'];
    $s['contents']['tdesc_38'] = ['data' => base64_encode('Design guide'), 'format' => 'base64'];
}
reset_retranslation();
if (in_array('--retranslate-disabled', $argv, true) || in_array('--wrong-version', $argv, true)) {
    rejects(function () { Belaro\CTERetranslate\package(51); }, 503);
    rejects(function () { Belaro\CTERetranslate\diagnostics(51); }, 503);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    echo "开关或版本门禁全部通过\n";
    exit;
}
if (in_array('--without-term-api', $argv, true)) {
    add_covered_term();
    expect(Belaro\CTERetranslate\configuration()['term_coverage_api'] === false);
    expect(Belaro\CTERetranslate\diagnostics(51)['total_differences'] === 2);
    rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    echo "缺少分类 API 保守拒绝全部通过\n";
    exit;
}
$tests = [];
$tests['已关联且有真实中文的裁剪字段精确兼容，不写分类或线上文章'] = function () {
    add_covered_term();
    $result = Belaro\CTERetranslate\diagnostics(51);
    expect($result['matches'] && $result['differences'] === [] && $result['total_differences'] === 0);
    expect($result['total_omitted_term_fields'] === 2 && $result['omitted_term_fields'] === ['t_38', 'tdesc_38']);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    $terms = serialize($GLOBALS['s']['terms']);
    $posts = serialize($GLOBALS['s']['posts']);
    $data = retranslation_input();
    expect(Belaro\CTERetranslate\save(51, $data)['status'] === 'needs-review');
    expect($GLOBALS['s']['writes'] === 1 && serialize($GLOBALS['s']['terms']) === $terms && serialize($GLOBALS['s']['posts']) === $posts);
    expect(count($GLOBALS['s']['job']->elements) === 2);
    reset_retranslation(); add_covered_term();
    $GLOBALS['s']['terms'][38]->description = '';
    $GLOBALS['s']['contents']['tdesc_38']['data'] = '';
    expect(Belaro\CTERetranslate\diagnostics(51)['matches']);
    $data = retranslation_input();
    $GLOBALS['s']['term_side_effect'] = true;
    rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 500);
    expect($GLOBALS['s']['writes'] === 1 && count($GLOBALS['s']['locks']) === 1);
};
$tests['无实际译文、关联异常或字段不精确均不裁剪'] = function () {
    foreach (['not-covered', 'only-active-job', 'missing-term', 'wrong-taxonomy', 'wrong-ttid', 'wrong-language', 'wrong-source-language', 'wrong-trid', 'not-attached', 'name-mismatch', 'description-mismatch', 'format-mismatch', 'half-pair', 'noncanonical-id'] as $case) {
        reset_retranslation(); add_covered_term();
        $s =& $GLOBALS['s'];
        if ($case === 'not-covered') $s['covered_terms'] = [];
        if ($case === 'only-active-job') $s['term_translations'] = [];
        if ($case === 'missing-term') unset($s['terms'][138]);
        if ($case === 'wrong-taxonomy') $s['terms'][138]->taxonomy = 'post_tag';
        if ($case === 'wrong-ttid') $s['terms'][138]->term_taxonomy_id = 139;
        if ($case === 'wrong-language') $s['languages'][138]->language_code = 'fr';
        if ($case === 'wrong-source-language') $s['languages'][38]->source_language_code = 'fr';
        if ($case === 'wrong-trid') $s['languages'][138]->trid = 301;
        if ($case === 'not-attached') $s['post_terms'] = [];
        if ($case === 'name-mismatch') $s['contents']['t_38']['data'] = base64_encode('Other');
        if ($case === 'description-mismatch') $s['contents']['tdesc_38']['data'] = base64_encode('Other');
        if ($case === 'format-mismatch') $s['contents']['tdesc_38']['format'] = 'text';
        if ($case === 'half-pair') unset($s['contents']['tdesc_38']);
        if ($case === 'noncanonical-id') { $s['contents']['t_038'] = $s['contents']['t_38']; unset($s['contents']['t_38']); }
        $result = Belaro\CTERetranslate\diagnostics(51);
        expect(!$result['matches'] && $result['omitted_term_fields'] === [], $case);
        rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
        expect(!$s['writes'] && !$s['locks']);
    }
};
$tests['已有分类字段及分类meta、正文、ACF仍严格比较'] = function () {
    foreach (['existing-changed', 'existing-deleted', 'partial-existing', 'term-meta', 'body', 'acf'] as $case) {
        reset_retranslation(); add_covered_term();
        $s =& $GLOBALS['s'];
        if (str_starts_with($case, 'existing') || $case === 'partial-existing') {
            $s['extra_elements'][] = (object) ['tid' => 30, 'field_type' => 't_38', 'field_format' => 'base64', 'field_data' => base64_encode('Old'), 'field_translate' => 0, 'field_data_translated' => '', 'field_finished' => 0];
            if ($case === 'existing-deleted') unset($s['contents']['t_38']);
            if ($case === 'partial-existing') $s['extra_elements'][1]->field_data = base64_encode('Design');
        } else $s['contents'][$case === 'term-meta' ? 'tfield-seo-38' : $case] = ['data' => base64_encode('New'), 'format' => 'base64'];
        expect(!Belaro\CTERetranslate\diagnostics(51)['matches']);
        rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
        expect(!$s['writes'] && !$s['locks']);
    }
};
$tests['省略字段和真实分类译文仍参与导出后版本保护'] = function () {
    foreach (['source-name', 'source-description', 'target', 'mapping', 'coverage', 'attachment'] as $case) {
        reset_retranslation(); add_covered_term();
        $data = retranslation_input();
        $s =& $GLOBALS['s'];
        if ($case === 'source-name') { $s['terms'][38]->name = 'New'; $s['contents']['t_38']['data'] = base64_encode('New'); }
        if ($case === 'source-description') { $s['terms'][38]->description = 'New'; $s['contents']['tdesc_38']['data'] = base64_encode('New'); }
        if ($case === 'target') $s['terms'][138]->name = '人工修改';
        if ($case === 'mapping') $s['term_translations'] = [];
        if ($case === 'coverage') $s['covered_terms'] = [];
        if ($case === 'attachment') $s['post_terms'] = [];
        rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 409);
        expect(!$s['writes'] && !$s['locks'], $case);
    }
};
$tests['兼容清单有上限，不改变完整兼容判断'] = function () {
    for ($id = 201; $id <= 301; $id++) {
        $s =& $GLOBALS['s'];
        $target = 1000 + $id;
        $s['terms'][$id] = new WP_Term($id + 2000, $id, 'category', 'Name', 'Desc');
        $s['terms'][$target] = new WP_Term($target + 2000, $target, 'category', '中文', '描述');
        $s['post_terms'][] = ['category', $id + 2000];
        $s['covered_terms'][] = $id;
        $s['term_translations'][$id] = $target;
        $s['languages'][$id] = (object) ['language_code' => 'en-us', 'source_language_code' => null, 'trid' => $id + 4000];
        $s['languages'][$target] = (object) ['language_code' => 'zh-cn', 'source_language_code' => 'en-us', 'trid' => $id + 4000];
        $s['contents']['t_' . $id] = ['data' => base64_encode('Name'), 'format' => 'base64'];
        $s['contents']['tdesc_' . $id] = ['data' => base64_encode('Desc'), 'format' => 'base64'];
    }
    $result = Belaro\CTERetranslate\diagnostics(51);
    expect($result['matches'] && $result['total_omitted_term_fields'] === 202 && count($result['omitted_term_fields']) === 200);
};
$tests['只读诊断全部差异类型且不返回内容或写入'] = function () {
    $same = Belaro\CTERetranslate\diagnostics(51);
    expect($same['matches'] === true && $same['total_differences'] === 0 && $same['differences'] === []);
    foreach (['added', 'removed', 'data-changed', 'format-changed', 'data-and-format-changed'] as $change) {
        reset_retranslation();
        if ($change === 'added') $GLOBALS['s']['contents']['new_acf'] = ['data' => 'secret-content'];
        elseif ($change === 'removed') unset($GLOBALS['s']['contents']['title']);
        else {
            if ($change !== 'format-changed') $GLOBALS['s']['contents']['title']['data'] = base64_encode('secret-content');
            if ($change !== 'data-changed') $GLOBALS['s']['contents']['title']['format'] = 'secret-format';
        }
        $result = Belaro\CTERetranslate\diagnostics(51);
        expect(!$result['matches'] && $result['total_differences'] === 1 && !$result['truncated']);
        expect($result['differences'] === [['field' => $change === 'added' ? 'new_acf' : 'title', 'change' => $change]]);
        expect(!str_contains(json_encode($result), 'secret') && !isset($result['backup'], $result['fields']));
        rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
        rejects(function () { Belaro\CTERetranslate\save(51, ['discard_existing' => true]); }, 409);
        expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    }
};
$tests['诊断异常字段名脱敏且输出有上限'] = function () {
    $GLOBALS['s']['contents']["private\ncontent"] = ['data' => 'secret'];
    $result = Belaro\CTERetranslate\diagnostics(51);
    expect($result['differences'] === [['field' => '[redacted]', 'change' => 'added']]);
    for ($i = 0; $i < 205; $i++) $GLOBALS['s']['contents']['extra_' . $i] = ['data' => 'secret'];
    $result = Belaro\CTERetranslate\diagnostics(51);
    expect($result['truncated'] && $result['total_differences'] === 206 && count($result['differences']) === 200);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
};
$tests['只读导出备份与空译文，不放宽原接口'] = function () {
    $bundle = Belaro\CTERetranslate\package(51);
    expect($bundle['kind'] === 'cte-retranslation' && (array) $bundle['translations'] === ['title' => '', 'link' => '']);
    $backup = json_decode($bundle['backup'], true);
    expect(base64_decode($backup['job']['elements'][0]['field_data_translated']) === '旧译文' && count($backup['job']['elements']) === 3);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    rejects(function () { Belaro\CTE\package(51); }, 409);
    rejects(function () { Belaro\CTE\save(51, retranslation_input()); }, 422);
};
$tests['备份先于保存，全部未完成，线上目标与原文不变'] = function () {
    $data = retranslation_input();
    $posts = serialize($GLOBALS['s']['posts']);
    $result = Belaro\CTERetranslate\save(51, $data);
    expect($result['status'] === 'needs-review' && get_option($result['backup_key']) === $data['backup']);
    expect(serialize($GLOBALS['s']['posts']) === $posts && $GLOBALS['s']['writes'] === 1);
    expect(!isset($GLOBALS['s']['locks']['belaro_cte_post_51_lock']));
    foreach ($GLOBALS['s']['job']->elements as $element) expect($element->field_finished === 0);
    rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 409);
};
$tests['显式确认不可省略、备份不可篡改，校验失败不创建备份'] = function () {
    foreach (['discard_existing', 'backup', 'backup_version', 'job_id', 'version', 'values'] as $case) {
        reset_retranslation();
        $data = retranslation_input();
        if ($case === 'discard_existing') unset($data[$case]);
        elseif ($case === 'values') $data['translations']['title'] = '数控 6 轴';
        else $data[$case] = 'tampered';
        rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, in_array($case, ['discard_existing', 'values']) ? 422 : 409);
        expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    }
};
$tests['原文更新新增删除字段与非翻译字段变化均拒绝'] = function () {
    foreach (['changed', 'added', 'deleted', 'metadata'] as $case) {
        reset_retranslation();
        if ($case === 'changed') $GLOBALS['s']['contents']['title']['data'] = base64_encode('New CNC 5 axis');
        if ($case === 'added') $GLOBALS['s']['contents']['new_acf'] = ['data' => base64_encode('New text'), 'format' => 'base64'];
        if ($case === 'deleted') unset($GLOBALS['s']['contents']['link']);
        if ($case === 'metadata') $GLOBALS['s']['contents']['original_id']['data'] = 52;
        rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
        expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    }
};
$tests['ATE远程自动完成取消及其他账号不允许替换'] = function () {
    foreach (['editor' => 'ate', 'translation_service' => 'remote', 'automatic' => 1, 'created_by_translate_everything' => 1, 'ate_job_id' => 12, 'editor_job_id' => 12, 'translated' => 1, 'completed' => 1, 'completed_date' => '2026-11-30', 'status' => 0, 'translator_id' => 9] as $key => $value) {
        reset_retranslation();
        $GLOBALS['s']['job']->$key = $value;
        rejects(function () { Belaro\CTERetranslate\package(51); }, $key === 'translator_id' ? 403 : 409);
        rejects(function () { Belaro\CTERetranslate\diagnostics(51); }, $key === 'translator_id' ? 403 : 409);
        expect(!$GLOBALS['s']['writes']);
    }
};
$tests['草稿允许，待审私密及duplicate目标拒绝'] = function () {
    $GLOBALS['s']['posts'][107]->post_status = 'draft';
    expect(Belaro\CTERetranslate\save(51, retranslation_input())['status'] === 'needs-review');
    foreach (['pending', 'private', 'trash'] as $status) {
        reset_retranslation();
        $GLOBALS['s']['posts'][107]->post_status = $status;
        rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
    }
    reset_retranslation();
    $GLOBALS['s']['meta'][107]['_icl_lang_duplicate_of'] = ['51'];
    rejects(function () { Belaro\CTERetranslate\package(51); }, 409);
};
$tests['无目标仅保存任务，不创建中文文章'] = function () {
    $GLOBALS['s']['target_id'] = 0;
    unset($GLOBALS['s']['posts'][107]);
    $data = retranslation_input();
    expect(json_decode($data['backup'], true)['target'] === null);
    $result = Belaro\CTERetranslate\save(51, $data);
    expect($result['target_id'] === 0 && count($GLOBALS['s']['posts']) === 1);
};
$tests['导出后任务进度、中文、原文和共享锁变化拒绝'] = function () {
    foreach (['progress', 'target', 'source', 'lock'] as $case) {
        reset_retranslation();
        $data = retranslation_input();
        if ($case === 'progress') $GLOBALS['s']['job']->elements[0]->field_finished = 0;
        if ($case === 'target') $GLOBALS['s']['posts'][107]->post_title = '人工更新';
        if ($case === 'source') $GLOBALS['s']['meta'][51]['acf'] = ['new'];
        if ($case === 'lock') $GLOBALS['s']['locks']['belaro_cte_post_51_lock'] = 1;
        rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 409);
        expect(!$GLOBALS['s']['writes']);
    }
};
$tests['备份失败、回读失败与备份后竞争均不调用WPML保存'] = function () {
    foreach (['backup_fail', 'backup_read_fail', 'backup_race'] as $case) {
        reset_retranslation();
        $data = retranslation_input();
        $GLOBALS['s'][$case] = true;
        rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, $case === 'backup_race' ? 409 : 500);
        expect(!$GLOBALS['s']['writes'] && !isset($GLOBALS['s']['locks']['belaro_cte_post_51_lock']));
    }
    reset_retranslation();
    $data = retranslation_input();
    $bundle = Belaro\CTERetranslate\package(51);
    $key = 'belaro_cte_backup_51_' . $bundle['version'];
    $GLOBALS['s']['locks'][$key] = '必须保留';
    rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 500);
    expect(get_option($key) === '必须保留' && !$GLOBALS['s']['writes']);
};
$tests['保存后译文进度或目标异常保留备份，不重试不声称成功'] = function () {
    foreach (['drop_write', 'target_side_effect', 'unfinished_fail', 'metadata_side_effect'] as $case) {
        reset_retranslation();
        $data = retranslation_input();
        $GLOBALS['s'][$case] = true;
        rejects(function () use ($data) { Belaro\CTERetranslate\save(51, $data); }, 500);
        expect($GLOBALS['s']['writes'] === 1 && count($GLOBALS['s']['locks']) === 1);
    }
};
$tests['REST独立权限与HTTPS，配置显示独立开关'] = function () {
    foreach ($GLOBALS['actions']['rest_api_init'] as $callback) $callback();
    expect(Belaro\CTE\configuration()['retranslation']['enabled'] === true);
    $routes = $GLOBALS['routes']['belaro/v1/translations/cte/retranslate/posts/(?P<id>[1-9][0-9]*)'];
    foreach ($routes as $route) expect(($route['permission_callback'])() === true);
    $request = new class implements ArrayAccess {
        public function offsetExists($key): bool { return $key === 'id'; }
        public function offsetGet($key): mixed { return 51; }
        public function offsetSet($key, $value): void {}
        public function offsetUnset($key): void {}
        public function get_body() { return str_repeat('x', 4000001); }
    };
    expect(($routes[0]['callback'])($request)->data['kind'] === 'cte-retranslation');
    expect(($routes[1]['callback'])($request)->data['status'] === 413);
    $diagnostic_routes = $GLOBALS['routes']['belaro/v1/translations/cte/retranslate/diagnostics/posts/(?P<id>[1-9][0-9]*)'];
    expect(count($diagnostic_routes) === 1 && $diagnostic_routes[0]['methods'] === 'GET');
    expect(($diagnostic_routes[0]['callback'])($request)->data['matches'] === true);
    expect(!$GLOBALS['s']['writes'] && !$GLOBALS['s']['locks']);
    foreach (['belaro_retranslate_blog', 'belaro_translate_blog', 'edit_posts'] as $cap) {
        $GLOBALS['s']['denied'] = [$cap];
        foreach ($routes as $route) expect(($route['permission_callback'])()->data['status'] === 403);
        expect(($diagnostic_routes[0]['permission_callback'])()->data['status'] === 403);
        rejects(function () { Belaro\CTERetranslate\diagnostics(51); }, 403);
    }
    $GLOBALS['s']['denied'] = [];
    $GLOBALS['s']['ssl'] = false;
    expect(Belaro\CTERetranslate\permission()->data['status'] === 403);
};
foreach ($tests as $name => $callback) { reset_retranslation(); $callback(); echo "通过：$name\n"; }
echo count($tests) . " 组重新翻译替身全部通过，仍需真实联调。\n";
