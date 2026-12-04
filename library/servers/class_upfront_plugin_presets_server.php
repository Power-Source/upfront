<?php

if ( ! class_exists( 'Upfront_Presets_Server' ) ) {
	require_once Upfront::get_root_dir() . '/library/servers/class_upfront_presets_server.php';
}

abstract class Upfront_Plugin_Presets_Server extends Upfront_Presets_Server {
	private static $instances = array();

	abstract protected function get_bundled_presets();
	abstract public function get_model_type();

	public static function serve() {
		$instance = new static();
		self::$instances[ static::class ] = $instance;
		$instance->_add_hooks();
		add_filter( 'get_element_preset_styles', array( $instance, 'add_styles' ) );
	}

	public static function get_instance() {
		return self::$instances[ static::class ];
	}

	public function add_styles( $styles ) {
		return $styles . $this->get_presets_styles();
	}

	public function get_theme_presets() {
		$theme = parent::get_theme_presets();
		$by_id = array();
		foreach ( array_merge( $this->get_bundled_presets(), is_array( $theme ) ? $theme : array() ) as $preset ) {
			$by_id[ $preset['id'] ] = array_merge( static::get_preset_defaults(), $preset );
		}
		return array_values( $by_id );
	}

	public function get_presets() {
		$presets = array_column( $this->get_theme_presets(), null, 'id' );
		foreach ( parent::get_presets() as $preset ) {
			$presets[ $preset['id'] ] = array_merge( static::get_preset_defaults(), $preset );
		}
		$theme_ids = $this->get_theme_presets_names() ?: array();
		foreach ( $presets as &$preset ) {
			$preset['theme_preset'] = in_array( $preset['id'], $theme_ids, true );
		}
		unset( $preset );
		return array_values( $presets );
	}

	public function get_presets_javascript_server() {
		return wp_json_encode( $this->get_presets() );
	}
}
