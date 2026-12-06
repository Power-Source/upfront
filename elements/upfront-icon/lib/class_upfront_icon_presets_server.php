<?php

if (!class_exists('Upfront_Presets_Server')) {
	require_once Upfront::get_root_dir() . '/library/servers/class_upfront_presets_server.php';
}

class Upfront_Icon_Presets_Server extends Upfront_Presets_Server {
	private static $instance;

	public function get_element_name() {
		return 'icon';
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
		return $style . $this->get_presets_styles();
	}

	protected function get_style_template_path() {
		return realpath(Upfront::get_root_dir() . '/elements/upfront-icon/tpl/preset-style.html');
	}

	private function with_default_preset($presets) {
		if (!is_array($presets)) $presets = array();
		foreach ($presets as $preset) {
			if (isset($preset['id']) && 'default' === $preset['id']) return $presets;
		}
		array_unshift($presets, self::get_preset_defaults());
		return $presets;
	}

	public function get_presets() {
		return $this->with_default_preset(parent::get_presets());
	}

	public function get_presets_javascript_server() {
		return json_encode($this->with_default_preset(json_decode(parent::get_presets_javascript_server(), true)));
	}

	public static function get_preset_defaults() {
		return array(
			'id' => 'default',
			'name' => self::$instance->get_l10n('default_preset'),
			'preset' => 'default',
			'preset_style' => '',
			'icon-color' => 'rgb(0, 0, 0)',
			'icon-background' => 'rgba(0, 0, 0, 0)',
		);
	}
}
