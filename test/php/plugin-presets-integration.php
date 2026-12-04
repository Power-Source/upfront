<?php
/** Run with WP-CLI --skip-plugins --user=1 eval-file; keep the Upfront theme active. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( "Run this test with WP-CLI and the Upfront theme active.\n" );
}
require_once Upfront::get_root_dir() . '/library/servers/class_upfront_plugin_presets_server.php';

class Upfront_Plugin_Preset_Test_Server extends Upfront_Plugin_Presets_Server {
	public function get_element_name() { return 'test_plugin_a'; }
	public function get_model_type() { return 'TestPluginAModel'; }
	protected function get_style_template_path() {
		return Upfront::get_root_dir() . '/elements/upfront-icon/tpl/preset-style.html';
	}
	public static function get_preset_defaults() {
		return array( 'id' => 'default', 'name' => 'Standard', 'icon-color' => '', 'icon-background' => '', 'preset_style' => '' );
	}
	protected function get_bundled_presets() {
		return array(
			array( 'id' => 'default', 'name' => 'Standard' ),
			array( 'id' => 'light', 'name' => 'Light', 'icon-color' => '#123456' ),
		);
	}
	public function isolate_storage( $key ) { $this->db_key = $key; }
	public function save_fixture( $presets ) { $this->update_presets( $presets ); }
}
class Upfront_Plugin_Preset_Test_Server_B extends Upfront_Plugin_Preset_Test_Server {
	public function get_element_name() { return 'test_plugin_b'; }
	public function get_model_type() { return 'TestPluginBModel'; }
}

$check = static function( $condition, $message ) {
	if ( ! $condition ) { throw new RuntimeException( $message ); }
};
$keys = array();
try {
	Upfront_Plugin_Preset_Test_Server::serve();
	Upfront_Plugin_Preset_Test_Server_B::serve();
	$a = Upfront_Plugin_Preset_Test_Server::get_instance();
	$b = Upfront_Plugin_Preset_Test_Server_B::get_instance();
	$check( $a !== $b && 'test_plugin_a' === $a->get_element_name() && 'test_plugin_b' === $b->get_element_name(),
		'The native registry must resolve each concrete server independently.' );
	$registry = Upfront_PresetServer_Registry::get_instance()->get_all();
	foreach ( array( 'test_plugin_a' => $a, 'test_plugin_b' => $b ) as $slug => $server ) {
		$registered_class = get_class( $registry[ $slug ] );
		$check( $registered_class::get_instance() === $server, 'Native mainData lookup must resolve the registered server.' );
		$key = 'upfront_plugin_preset_test_' . wp_generate_uuid4();
		$check( false === get_option( $key, false ), 'Fixture storage must not replace an existing option.' );
		$keys[] = $key;
		$server->isolate_storage( $key );
	}
	$initial = json_decode( $a->get_presets_javascript_server(), true );
	$check( count( $initial ) === 2 && $initial[1]['theme_preset'], 'Bundled presets must be available to the native picker without database writes.' );
	$check( false === get_option( $keys[0], false ), 'Reading bundled presets must not save them.' );
	$container = new Upfront_Module( array() );
	$check( 'light' === $container->preset_exist( 'light', 'TestPluginAModel' ) &&
		'light' === $container->preset_exist( 'light', 'TestPluginBModel' ) &&
		'default' === $container->preset_exist( 'missing', 'TestPluginAModel' ),
		'Frontend output must preserve registered plugin presets and reject unknown IDs.' );
	$a->save_fixture( array(
		array( 'id' => 'light', 'name' => 'Edited light', 'icon-color' => '#abcdef' ),
		array( 'id' => 'custom', 'name' => 'Custom', 'icon-background' => '#654321',
			'preset_style' => '#page .custom .upfront-icon-content { padding: 3px; }' ),
	) );
	$presets = array_column( $a->get_presets(), null, 'id' );
	$check( count( $presets ) === 3 && '#abcdef' === $presets['light']['icon-color'] && ! $presets['custom']['theme_preset'],
		'Saved edits must override bundled styles and retain custom presets.' );
	$check( '#123456' === $a->get_theme_preset_by_id( 'light' )['icon-color'], 'Native reset must retain the original bundled style.' );
	$check( count( $b->get_presets() ) === 2 && '#123456' === $b->get_preset_by_id( 'light' )['icon-color'],
		'Another element type must not inherit saved changes.' );
	$check( 'custom' === $container->preset_exist( 'custom', 'TestPluginAModel' ) &&
		'default' === $container->preset_exist( 'custom', 'TestPluginBModel' ),
		'Frontend validation must refresh saved preset IDs without leaking them to other model types.' );
	$css = $a->get_presets_styles();
	$check( strpos( $css, '#abcdef' ) !== false && strpos( $css, '#654321' ) !== false && strpos( $css, 'padding: 3px' ) !== false,
		'The native frontend pipeline must render preset fields and custom preset CSS.' );
	$a->save_fixture( array() );
	$check( count( $a->get_presets() ) === 2 && '#123456' === $a->get_preset_by_id( 'light' )['icon-color'],
		'Removing saved overrides must restore bundled defaults without losing the picker entries.' );
} finally {
	foreach ( $keys as $key ) { Upfront_Cache_Utils::delete_option( $key ); }
}
WP_CLI::success( 'Plugin presets: native registry, picker data, isolated persistence, bundled reset and frontend CSS passed.' );
