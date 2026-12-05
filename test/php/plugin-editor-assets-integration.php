<?php
/** Run with WP-CLI --user=<editor> eval-file and the plugin integrations active. No database writes. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( "Run this test with WP-CLI and an Upfront editor account.\n" );
}
$integrations = array(
	'MP_Upfront' => 'mp-upfront',
	'App_Upfront' => 'appointments-upfront',
	'Cpc_Upfront' => 'community-upfront',
	'Agm_Upfront' => 'agm-upfront',
);
$check = static function( $condition, $message ) {
	if ( ! $condition ) { throw new RuntimeException( $message ); }
};
$user_id = get_current_user_id();
$had_editmode = array_key_exists( 'editmode', $_GET );
$editmode = $had_editmode ? $_GET['editmode'] : null;
$builder = static function() { return true; };
$frontend = static function() { return false; };
try {
	$check( Upfront_Permissions::current( Upfront_Permissions::BOOT ), 'Use an account with editor access.' );
	add_filter( 'upfront-load-editor-dependencies', $frontend, PHP_INT_MAX );
	unset( $_GET['editmode'] );
	foreach ( $integrations as $class => $handle ) {
		$check( class_exists( $class ), "$class integration is not active." );
		$check( ! $class::is_editor(), "$class must not treat a frontend request as the editor." );
	}
	$_GET['editmode'] = 'true';
	foreach ( $integrations as $class => $handle ) {
		$check( $class::is_editor(), "$class must preserve query-based editor detection." );
	}
	unset( $_GET['editmode'] );
	remove_filter( 'upfront-load-editor-dependencies', $frontend, PHP_INT_MAX );
	add_filter( 'upfront-load-editor-dependencies', $builder, PHP_INT_MAX );
	foreach ( $integrations as $class => $handle ) {
		$check( $class::is_editor(), "$class must recognize the Builder without an editmode query." );
		wp_dequeue_style( $handle );
		$class::enqueue_assets();
		$check( wp_style_is( $handle, 'enqueued' ), "$class must load its icon styles before an element is inserted." );
	}
	foreach ( array( CPC_Upfront::types(), Eab_Upfront::types() ) as $types ) {
		foreach ( $types as $kind => $type ) {
			$region = new Upfront_Virtual_Region( array( 'name' => 'upfront-plugin-test' ) );
			$region->add_element( preg_replace( '/Model$/', '', $type['model'] ), array( 'id' => 'upfront-plugin-test-' . $kind ) );
			$layout = $region->get_data();
			$check( count( $layout['modules'] ) === 1 &&
				upfront_get_property_value( 'type', $layout['modules'][0]['objects'][0] ) === $type['model'],
				$type['model'] . ' must survive native Builder export and virtual-region reconstruction.' );
			if ( 'EventsListModel' === $type['model'] ) {
				$view = new Upfront_EventsListView( $layout['modules'][0]['objects'][0] );
				$check( false === strpos( $view->get_markup(), 'role="alert"' ),
					'The all-categories value "0" must remain valid when rendering a saved event list.' );
			}
		}
	}
	wp_set_current_user( 0 );
	foreach ( $integrations as $class => $handle ) {
		$check( ! $class::is_editor(), "$class must still require editor permissions in the Builder." );
	}
} finally {
	wp_set_current_user( $user_id );
	remove_filter( 'upfront-load-editor-dependencies', $builder, PHP_INT_MAX );
	remove_filter( 'upfront-load-editor-dependencies', $frontend, PHP_INT_MAX );
	if ( $had_editmode ) {
		$_GET['editmode'] = $editmode;
	} else {
		unset( $_GET['editmode'] );
	}
}
WP_CLI::success( 'Plugin icons: frontend/editor/Builder detection, stylesheet loading and permission checks passed.' );
