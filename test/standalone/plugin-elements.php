<?php
/** Run with: php test/standalone/plugin-elements.php */
class Upfront_Entity {
	public $properties = array();
	protected function _get_property($name) { return $this->properties[$name] ?? false; }
}
class Upfront_UspacerView {
	public static function default_properties() { return array('type' => 'UspacerModel'); }
}
function esc_html__($message, $domain) { return htmlspecialchars($message, ENT_QUOTES, 'UTF-8'); }
function apply_filters($name, $value, ...$args) { return $value; }
require dirname(__DIR__, 2) . '/library/output/class_upfront_object.php';

$view = (new ReflectionClass('Upfront_Object'))->newInstanceWithoutConstructor();
$view->properties = array(
	'type' => 'PowerformFormModel',
	'view_class' => 'UnavailablePowerformView',
	'plugin_element' => 'PS Powerform',
	'powerform_id' => '42',
	'cached_html' => '[powerform_form id="42"]',
);
$before = $view->properties;
$markup = $view->get_markup();
if (strpos($markup, '<!-- ') !== 0 || strpos($markup, '[powerform') !== false || $view->properties !== $before) {
	throw new RuntimeException('An unavailable plugin must preserve its data and not expose cached HTML or shortcodes.');
}
unset($view->properties['plugin_element']);
if ($view->get_markup() !== 'Upfront_UnavailablePowerformView class not found') {
	throw new RuntimeException('The existing fallback for non-plugin elements must remain unchanged.');
}
echo "Plugin element fallback checks passed.\n";
