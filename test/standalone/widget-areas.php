<?php
/** Run with: php test/standalone/widget-areas.php */
$GLOBALS['options'] = array();
$GLOBALS['sidebars'] = array();
$GLOBALS['registered'] = array();
function add_action($name, $callback) { $GLOBALS['hooks'][$name] = $callback; }
function is_admin() { return true; }
function __($value, $domain = '') { return $value; }
function esc_attr($value) { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }
function get_option($key, $default = false) { return $GLOBALS['options'][$key] ?? $default; }
function update_option($key, $value) { $GLOBALS['options'][$key] = $value; return true; }
function wp_generate_uuid4() { return '12345678-1234-4234-8234-123456789abc'; }
function register_sidebar($args) { $GLOBALS['registered'][$args['id']] = $args; }
function add_theme_support($feature) {}
function wp_get_sidebars_widgets() { return $GLOBALS['sidebars']; }
function is_active_sidebar($id) { return !empty($GLOBALS['sidebars'][$id]); }
function dynamic_sidebar($id) { echo '<section>Widget ' . $id . '</section>'; }
class Upfront_Object {
	public $area;
	protected function _get_property($name) { return $this->area; }
}
interface IUpfront_Server {}
class Upfront_Cache_Utils {
	public static function get_option($key, $default = false) { return get_option($key, $default); }
	public static function update_option($key, $value) { return update_option($key, $value); }
}
require dirname(__DIR__, 2) . '/library/class_upfront_widget_areas.php';
require dirname(__DIR__, 2) . '/elements/upfront-widget/lib/class_upfront_widget_area_view.php';
require dirname(__DIR__, 2) . '/library/servers/class_upfront_admin.php';
function check_area($condition, $message) {
	if (!$condition) throw new RuntimeException($message);
}

$default = Upfront_Widget_Areas::DEFAULT_ID;
Upfront_Widget_Areas::register();
check_area(isset($GLOBALS['registered'][$default]), 'A new site must have a usable default sidebar.');
check_area(isset($GLOBALS['hooks']['widgets_admin_page'], $GLOBALS['hooks']['admin_post_upfront_widget_area']), 'Widget area management must be available on the widget screen.');
check_area(Upfront_Widget_Areas::change('delete', $default, '') === 'occupied', 'The last sidebar must not be deleted.');
check_area(Upfront_Widget_Areas::change('add', '', '') === 'invalid', 'Empty names must be rejected.');
check_area(Upfront_Widget_Areas::change('add', '', 'Fußbereich') === 'saved', 'A named sidebar must be saved.');
$added = 'upfront-widget-area-12345678-1234-4234-8234-123456789abc';
check_area(Upfront_Widget_Areas::areas()[$added] === 'Fußbereich', 'A new sidebar must have a stable ID and name.');
check_area(Upfront_Widget_Areas::change('add', '', 'Kollision') === 'error', 'An ID collision must not overwrite an existing area.');
check_area(Upfront_Widget_Areas::change('rename', $added, 'Seitenleiste') === 'saved', 'Renaming must preserve the sidebar ID.');
check_area(Upfront_Widget_Areas::areas()[$added] === 'Seitenleiste', 'The new name must persist.');
$GLOBALS['sidebars'][$added] = array('text-2');
check_area(Upfront_Widget_Areas::change('delete', $added, '') === 'occupied', 'An occupied sidebar must not be deleted.');
$GLOBALS['options']['sidebars_widgets'] = array($added => array('text-2'), 'wp_inactive_widgets' => array('text-3'));
$GLOBALS['options']['tt_orig_stylesheet'] = 'old-theme';
$GLOBALS['options']['theme_mods_old-theme'] = array('sidebars_widgets' => array('data' => array('old-sidebar' => array('text-4'))));
(new Upfront_Server_Admin())->add_widgets_page();
check_area($GLOBALS['options']['sidebars_widgets'][$added] === array('text-2'), 'Theme Tester must preserve Upfront area widgets.');
check_area($GLOBALS['options']['sidebars_widgets']['wp_inactive_widgets'] === array('text-3'), 'Theme Tester must preserve inactive widgets.');
unset($GLOBALS['options']['tt_orig_stylesheet']);
$GLOBALS['options']['ab_theme_testing'] = array('testing_enable' => 1, 'tracking_themes' => array('old-theme|'));
(new Upfront_Server_Admin())->add_widgets_page();
check_area($GLOBALS['options']['sidebars_widgets'][$added] === array('text-2'), 'A/B theme testing must preserve Upfront area widgets.');
unset($GLOBALS['options']['ab_theme_testing']);
check_area(Upfront_Widget_Areas::markup($added) === '<section>Widget ' . $added . '</section>', 'A selected sidebar must render its registered widgets.');
check_area(Upfront_Widget_Areas::markup('unknown') === '', 'An unknown sidebar must not render.');
$view = new Upfront_UwidgetAreaView();
$view->area = $added;
$markup = $view->get_markup();
check_area(strpos($markup, 'Widget ' . $added) !== false, 'The layout element must render its selected area.');
check_area(strpos($markup, 'aria-label="Seitenleiste"') !== false, 'The frontend wrapper must expose the selected area name.');
$GLOBALS['sidebars'][$added] = array();
$GLOBALS['sidebars'] = false;
check_area(Upfront_Widget_Areas::change('delete', $default, '') === 'error', 'A failed sidebar lookup must not remove an area.');
$GLOBALS['sidebars'] = array($added => array());
check_area(Upfront_Widget_Areas::change('delete', $default, '') === 'deleted', 'An empty sidebar may be removed when another exists.');
check_area(Upfront_UwidgetAreaView::default_properties()['area'] === $added, 'New elements must select an existing area after the default is removed.');
check_area(Upfront_UwidgetAreaView::default_properties()['preset'] === 'default', 'New elements must start with the default appearance preset.');
check_area($view->get_markup() === '', 'An empty area must not output a frontend placeholder.');
echo "Widget area checks passed.\n";
