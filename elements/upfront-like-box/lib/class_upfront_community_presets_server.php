<?php

if (!class_exists('Upfront_Presets_Server')) {
	require_once Upfront::get_root_dir() . '/library/servers/class_upfront_presets_server.php';
}

class Upfront_Community_Presets_Server extends Upfront_Presets_Server {
	private static $instance;

	public function get_element_name() {
		return 'like_box';
	}

	public static function serve() {
		self::$instance = new self;
		self::$instance->_add_hooks();
		add_filter('get_element_preset_styles', array(self::$instance, 'get_preset_styles_filter'));
	}

	public static function get_instance() {
		return self::$instance;
	}

	public function get_preset_styles_filter($style) {
		return $style . self::$instance->get_presets_styles();
	}

	protected function get_style_template_path() {
		return realpath(Upfront::get_root_dir() . '/elements/upfront-like-box/tpl/preset-style.html');
	}

	public static function get_preset_defaults() {
		return array(
			'id' => 'default',
			'name' => self::$instance->get_l10n('default_preset'),
			'card-background' => '#ffffff',
			'card-text' => '#263238',
			'link-background' => '',
			'link-text' => '#263238',
			'useborder' => 'yes',
			'bordertype' => 'solid',
			'borderwidth' => 1,
			'bordercolor' => '#dfe5e9',
			'useradius' => 'yes',
			'borderradiuslock' => 'yes',
			'borderradius1' => 12,
			'borderradius2' => 12,
			'borderradius3' => 12,
			'borderradius4' => 12,
		);
	}
}
