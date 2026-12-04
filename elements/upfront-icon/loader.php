<?php

function uicon_initialize() {
	require_once dirname(__FILE__) . '/lib/class_upfront_icon_view.php';
	require_once dirname(__FILE__) . '/lib/class_upfront_icon_presets_server.php';

	Upfront_Icon_Presets_Server::serve();
	add_filter('upfront_data', array('Upfront_UiconView', 'add_data'));
	add_filter('upfront_l10n', array('Upfront_UiconView', 'add_l10n_strings'));
	add_action('wp_enqueue_scripts', array('Upfront_UiconView', 'add_styles'));
	upfront_add_layout_editor_entity('uicon', upfront_relative_element_url('js/uicon', __FILE__));
}

add_action('upfront-core-initialized', 'uicon_initialize');
