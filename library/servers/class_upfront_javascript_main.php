<?php


/**
 * Serves require.js main config file and initializes Upfront.
 */
class Upfront_JavascriptMain extends Upfront_Server {

	public static function serve () {
		$me = new self;
		$me->_add_hooks();
	}

	private function _add_hooks () {
		if (Upfront_Permissions::current(Upfront_Permissions::BOOT)) {
			upfront_add_ajax('upfront_load_main', array($this, "load_main"));
			upfront_add_ajax('upfront_data', array($this, 'load_upfront_data'));
		}
	}

	function load_main () {

		$is_ssl = !empty($_GET['ssl']);

		$root = Upfront::get_root_url();
		$ajax = admin_url('admin-ajax.php');
		// Home URL
		$site = home_url();
		// Site URL
		$site_url = get_site_url();
		$includes_url = includes_url();
		$current_theme_url = get_stylesheet_directory_uri();
		$site_path = (string) parse_url($site, PHP_URL_PATH);
		$current_theme_path = parse_url($current_theme_url, PHP_URL_PATH);
		$current_theme_path = preg_replace('/^' . preg_quote($site_path, '/') . '/i', '', $current_theme_path);

		if (empty($is_ssl) && is_ssl()) {
			$root = preg_replace('/^https:/', 'http:', $root);
			$includes_url = preg_replace('/^https:/', 'http:', $includes_url);
			$ajax = preg_replace('/^https:/', 'http:', $ajax);
			$site = preg_replace('/^https:/', 'http:', $site);
			$site_url = preg_replace('/^https:/', 'http:', $site_url);
			$current_theme_url = preg_replace('/^https:/', 'http:', $current_theme_url);
		}

		$admin = admin_url();
		$locale = function_exists('determine_locale') ? determine_locale() : get_locale();
		$l10n_path = Upfront::get_root_dir() . '/languages/upfront-' . $locale . '.mo';
		$upfront_data_url = add_query_arg(array(
			'action' => 'upfront_data',
			'locale' => $locale,
			'l10n' => is_file($l10n_path) ? filemtime($l10n_path) : 0,
		), $ajax);

		$entities = Upfront_Entity_Registry::get_instance();
		$registered = $entities->get_all();

		$child_instance = Upfront_ChildTheme::get_instance();

		$paths = array(
			"backbone" => $includes_url . "js/backbone.min",
			"underscore" => $includes_url . "js/underscore.min",
			"dragselect" => "scripts/vendor/dragselect/DragSelect",
			"interact" => "scripts/vendor/interact/interact.min",
			"sortable" => "scripts/vendor/sortable/Sortable.min",
			"nouislider" => "scripts/vendor/nouislider/nouislider.min",
			"flatpickr" => "scripts/vendor/flatpickr/flatpickr.min",
			"modern-ui-draggable" => "scripts/upfront/modern-ui-draggable",
			"modern-ui-resizable" => "scripts/upfront/modern-ui-resizable",
			"modern-ui-sortable" => "scripts/upfront/modern-ui-sortable",
			"modern-ui-slider" => "scripts/upfront/modern-ui-slider",
			"modern-ui-datepicker" => "scripts/upfront/modern-ui-datepicker",
			"upfront-data" => $upfront_data_url,
			"text" => 'scripts/text',
			"async" => "scripts/async",
			"upfront" => "scripts/upfront",
			"models" => "scripts/upfront/upfront-models",
			"views" => "scripts/upfront/upfront-views",
			"editor_views" => "scripts/upfront/upfront-views-editor",
			"util" => "scripts/upfront/upfront-util",
			"behaviors" => "scripts/upfront/upfront-behaviors",
			"application" => "scripts/upfront/upfront-application",
			"objects" => "scripts/upfront/upfront-objects",
			"media" => "scripts/upfront/upfront-media",
			"content" => "scripts/upfront/upfront-content",
			"bg-settings" => "scripts/upfront/bg-settings/bg-settings",
			"spectrum" => "scripts/spectrum/spectrum",
			"responsive" => "scripts/responsive",
			"redactor_plugins" => 'scripts/redactor/plugins',
			"redactor" => 'scripts/redactor/redactor',
			"jquery-df" => 'scripts/jquery/jquery-dateFormat.min',
			"jquery-simulate" => 'scripts/jquery/jquery.simulate',
			"ueditor" => 'scripts/redactor/ueditor',
			"chosen" => "scripts/chosen/chosen.jquery.min",
			"findandreplace" => "scripts/findandreplace/findAndReplaceDOMText",
			"pako" => "scripts/pako/pako.min",
			"fileupload" => "scripts/file_upload/jquery.fileupload"
		);
		$paths = apply_filters('upfront-settings-requirement_paths', $paths + $registered);

		$shim = array(
			'underscore' => array('exports' => '_'),
			'pako' => array('exports' => 'pako'),
			'redactor' => array('redactor_plugins'),
			'jquery-df' => array('jquery'),
			'chosen' => array(
				'deps' => array('jquery'),
				'exports' => 'jQuery.fn.chosen'
			),
		);

		$require_config = array(
			'baseUrl' => "{$root}",
			'paths' => $paths,
			'shim' => $shim,
			'waitSeconds' => 60, // allow longer wait period to prevent timeout
		);

		// Deal with caches
		if (class_exists('Upfront_Compat') && is_callable(array('Upfront_Compat', 'get_upfront_core_version'))) {
			$core_version = Upfront_Compat::get_upfront_core_version();
			if (!empty($core_version)) $require_config['urlArgs'] = 'ufver=' . urlencode($core_version);
		}
		$source_root = dirname(dirname(__DIR__));
		$source_mtime = 0;
		foreach (array($source_root . '/scripts', $source_root . '/elements') as $source_path) {
			if (!is_dir($source_path)) continue;
			$source_files = new RecursiveIteratorIterator(
				new RecursiveDirectoryIterator($source_path, FilesystemIterator::SKIP_DOTS)
			);
			foreach ($source_files as $source_file) {
				if ($source_file->isFile()) $source_mtime = max($source_mtime, $source_file->getMTime());
			}
		}
		if ($source_mtime) {
			$source_version = 'source=' . urlencode($source_mtime);
			$require_config['urlArgs'] = !empty($require_config['urlArgs'])
				? $require_config['urlArgs'] . '&' . $source_version
				: $source_version;
		}

		// Absolute cache breaker
		if ($this->_debugger->is_active(Upfront_Debug::CACHED_RESPONSE)) {
			$require_config['urlArgs'] = 'nocache=' . urlencode(microtime(true));
		}

		$require_config = json_encode(apply_filters('upfront-settings-require_js_config', $require_config));


		$layout_editor_requirements = array(
			"core" => array('modern-ui-draggable', 'modern-ui-resizable', 'modern-ui-sortable', 'modern-ui-slider', 'modern-ui-datepicker', 'models', 'views', 'editor_views', 'behaviors', 'upfront-data', 'media', 'content', 'spectrum', 'responsive', 'redactor', 'ueditor' ),
			"entities" => array_merge(array('objects'), array_keys($registered)),
		);
		$layout_editor_requirements = json_encode(
			apply_filters('upfront-settings-layout_editor_requirements', $layout_editor_requirements)
		);

		$grid = Upfront_Grid::get_grid();
		$breakpoints = $grid->get_breakpoints();

		$grid_info = array(
			'breakpoint_columns' => array(),
			'size_classes' => array(),
			'margin_left_classes' => array(),
			'margin_right_classes' => array(),
			'margin_top_classes' => array(),
			'margin_bottom_classes' => array(),

			'scope' => $grid->get_grid_scope(),
			'baseline' => '',
			'size' => '',
			'class' => '',
			'left_margin_class' => '',
			'right_margin_class' => '',

			'baseline' => '',
			'column_width' => '',
			'column_padding' => '',
			'type_padding' => '',
			'top_margin_class' => '',
			'bottom_margin_class' => '',
			'size_name' => ''
		);
		foreach ($breakpoints as $context => $breakpoint) {
			$grid_info['breakpoint_columns'][$context] = $breakpoint->get_columns();
			$grid_info['column_widths'][$context] = $breakpoint->get_column_width();
			$grid_info['column_paddings'][$context] = $breakpoint->get_column_padding();
			$grid_info['type_paddings'][$context] = $breakpoint->get_type_padding();
			$grid_info['baselines'][$context] = $breakpoint->get_baseline();
			$grid_info['size_classes'][$context] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_WIDTH);
			$grid_info['margin_left_classes'][$context] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_LEFT);
			$grid_info['margin_right_classes'][$context] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_RIGHT);
			$grid_info['margin_top_classes'][$context] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_TOP);
			$grid_info['margin_bottom_classes'][$context] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_BOTTOM);
			// @TODO temporary fix to keep old breakpoint work, before we move on to the new breakpoint system
			if ( $breakpoint->is_default() ){
				$grid_info['size_name'] = $context;
				$grid_info['size'] = $breakpoint->get_columns();
				$grid_info['column_width'] = $breakpoint->get_column_width();
				$grid_info['column_padding'] = $breakpoint->get_column_padding();
				$grid_info['type_padding'] = $breakpoint->get_type_padding();
				$grid_info['baseline'] = $breakpoint->get_baseline();
				$grid_info['class'] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_WIDTH);
				$grid_info['left_margin_class'] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_LEFT);
				$grid_info['right_margin_class'] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_RIGHT);
				$grid_info['top_margin_class'] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_TOP);
				$grid_info['bottom_margin_class'] = $breakpoint->get_prefix(Upfront_GridBreakpoint::PREFIX_MARGIN_BOTTOM);
			}
		}
		$grid_info = json_encode(
			apply_filters('upfront-settings-grid_info', $grid_info)
		);

		$theme_info = Upfront_Cache_Utils::get_option('upfront_' . get_stylesheet() . '_responsive_settings');
		$theme_info = apply_filters('upfront_get_responsive_settings', $theme_info);
		if (is_array($theme_info)) {
			$theme_info = json_encode($theme_info);
		}

		if (empty($theme_info) || $theme_info === '[]') {
			// Add defaults
			$defaults = Upfront_Grid::get_grid()->get_breakpoints_data();
			$theme_info = json_encode(array('breakpoints' => $defaults));
		}

		$theme_fonts = Upfront_Cache_Utils::get_option('upfront_' . get_stylesheet() . '_theme_fonts');
		$theme_fonts = apply_filters(
			'upfront_get_theme_fonts',
			$theme_fonts,
			array(
				'json' => true
			)
		);
		if (empty($theme_fonts)) $theme_fonts = json_encode(array());

		$icon_fonts = Upfront_Cache_Utils::get_option('upfront_' . get_stylesheet() . '_icon_fonts');
		$icon_fonts = apply_filters(
			'upfront_get_icon_fonts',
			$icon_fonts,
			array(
				'json' => true
			)
		);
		if (empty($icon_fonts)) $icon_fonts = json_encode(array());

		$additional_fonts = $child_instance ? $child_instance->getAdditionalFonts() : json_encode(array());
		$google_fonts_stylesheet_url = json_encode(Upfront_Local_Fonts_Server::get_endpoint_url());

		$current_user = wp_get_current_user();
		$user_done_font_intro = in_array($current_user->user_login, Upfront_Cache_Utils::get_option('upfront_users_done_font_intro', array())) ?
			'true' : 'false';


		$theme_colors = Upfront_Cache_Utils::get_option('upfront_' . get_stylesheet() . '_theme_colors');
		$theme_colors = apply_filters(
			'upfront_get_theme_colors',
			$theme_colors,
			array(
				'json' => true
			)
		);

		if (empty($theme_colors)) $theme_colors = json_encode(array());

		$post_image_variants = Upfront_Cache_Utils::get_option('upfront_' . get_stylesheet() . '_post_image_variants');
		$post_image_variants = apply_filters(
			'upfront_get_post_image_variants',
			$post_image_variants,
			array(
				'json' => true
			)
		);

		if (empty($post_image_variants)) $post_image_variants = json_encode(array());

		$prev_post_image_variants = apply_filters(
			'upfront_get_prev_post_image_variants',
			array(
				'json' => true
			)
		);
		if (empty($prev_post_image_variants)) $prev_post_image_variants = json_encode(array());
		if (is_array($prev_post_image_variants)) $prev_post_image_variants = json_encode($prev_post_image_variants);

		$other_post_image_variants = apply_filters(
			'upfront_get_other_post_image_variants',
			array(
				'json' => true
			)
		);
		if (empty($other_post_image_variants)) $other_post_image_variants = json_encode(array());
		if (is_array($other_post_image_variants)) $other_post_image_variants = json_encode($other_post_image_variants);

		$registry = Upfront_PresetServer_Registry::get_instance();
		$preset_servers = $registry->get_all();

		$preset_defaults = array();
		$presets = '';
		foreach ($preset_servers as $key => $server) {
			$src = is_object($server) ? get_class($server) : $server;

			//$element_server = $server::get_instance(); // not PHP 5.2 safe
			$callable = array($src, 'get_instance');
			if (!is_callable($callable)) continue; // We have no business continuing
			$element_server = call_user_func($callable);

			$element_presets = $element_server->get_presets_javascript_server();
			$presets .= "{$key}Presets: {$element_presets}, \n";

			//Get preset defaults
			$preset_defaults[$key] = $element_server->get_preset_defaults();
		}

		$preset_defaults = json_encode($preset_defaults);

		$debug = array(
			"transients" => $this->_debugger->is_active(Upfront_Debug::JS_TRANSIENTS),
			"dev" => $this->_debugger->is_active(Upfront_Debug::DEV)
		);
		$debug = json_encode(
			apply_filters('upfront-settings-debug', $debug)
		);


		$specificity = json_encode(array(
			'specificity' => __('This post only', 'upfront'),
			'item' => __('All posts of this type', 'upfront'),
			'type' => __('All posts', 'upfront'),
		));

		$archive_specificity = json_encode(array(
			'specificity' => __('This archive only', 'upfront'),
			'item' => __('All archives of this type', 'upfront'),
			'type' => __('All archives', 'upfront'),
		));

		$content = json_encode(array(
			'create' => array (
				'page' => Upfront_VirtualPage::get_url('create/page'),
				'post' => Upfront_VirtualPage::get_url('create/post'),
			),
			'edit' => array (
				'page' => Upfront_VirtualPage::get_url('edit/page/'),
				'post' => Upfront_VirtualPage::get_url('edit/post/'),
			),
		));

		$allowed_modes = array();
		if (Upfront_Permissions::current(Upfront_Permissions::LAYOUT_MODE)) $allowed_modes[] = 'layout';
		if (Upfront_Permissions::current(Upfront_Permissions::CONTENT_MODE)) $allowed_modes[] = 'content';
		if (Upfront_Permissions::current(Upfront_Permissions::THEME_MODE)) $allowed_modes[] = 'theme';
		if (Upfront_Permissions::current(Upfront_Permissions::POSTLAYOUT_MODE)) $allowed_modes[] = 'postlayout';
		if (Upfront_Permissions::current(Upfront_Permissions::RESPONSIVE_MODE)) $allowed_modes[] = 'responsive';

		$application_modes = json_encode(array(
			"LAYOUT" => "layout",
			"CONTENT" => "content",
			"THEME" => "theme",
			"POST" => "post layout",
			"CONTENT_STYLE" => "post content style",
			"POSTCONTENT" => "post content",
	 		"RESPONSIVE" => "responsive",
			"POSTCONTENT_STYLE" => false,
			//"DEFAULT" => (current_user_can("manage_options") ? "layout" : "content"),
			// These need some finer control over
			// We have to set DEFAULT to layout, because user should be able to load the editor
			//"DEFAULT" => (Upfront_Permissions::current(Upfront_Permissions::LAYOUT_MODE) ? "layout" : "content"),
			"DEFAULT" => "layout",
			"ALLOW" => (Upfront_Permissions::current(Upfront_Permissions::LAYOUT_MODE) ? join(',', $allowed_modes) : "content")
		));

		$read_only = json_encode(defined('UPFRONT_READ_ONLY') && UPFRONT_READ_ONLY);
		$allow_revisions = json_encode(Upfront_Permissions::current(Upfront_Permissions::SAVE_REVISION));

		$permissions = json_encode(array(
			'REVISIONS' => (bool)Upfront_Permissions::current(Upfront_Permissions::SAVE_REVISION),
			'OPTIONS' => (bool)Upfront_Permissions::current(Upfront_Permissions::OPTIONS),
			'EMBED' => (bool)Upfront_Permissions::current(Upfront_Permissions::EMBED),
			'UPLOAD' => (bool)Upfront_Permissions::current(Upfront_Permissions::UPLOAD),
			'DEBUG' => (bool)Upfront_Permissions::current(Upfront_Permissions::SEE_USE_DEBUG),
			'SWITCH_PRESET' => (bool)Upfront_Permissions::current(Upfront_Permissions::SWITCH_ELEMENT_PRESETS),
			'MODIFY_PRESET' => (bool)Upfront_Permissions::current(Upfront_Permissions::MODIFY_ELEMENT_PRESETS),
			'DELETE_PRESET' => (bool)Upfront_Permissions::current(Upfront_Permissions::DELETE_ELEMENT_PRESETS),
			'CREATE_POST_PAGE' => (bool)Upfront_Permissions::current(Upfront_Permissions::CREATE_POST_PAGE),
			'EDIT' => (bool)Upfront_Permissions::current(Upfront_Permissions::EDIT),
			'EDIT_OWN' => (bool)Upfront_Permissions::current(Upfront_Permissions::EDIT_OWN),
			'LAYOUT_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::LAYOUT_MODE),
			'SINGLEPOST_LAYOUT_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::SINGLEPOST_LAYOUT_MODE),
			'SINGLEPAGE_LAYOUT_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::SINGLEPAGE_LAYOUT_MODE),
			'HOME_LAYOUT_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::HOME_LAYOUT_MODE),
			'ARCHIVE_LAYOUT_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::ARCHIVE_LAYOUT_MODE),
			'RESPONSIVE_MODE' => (bool)Upfront_Permissions::current(Upfront_Permissions::RESPONSIVE_MODE),
		));

		$l10n = json_encode($this->_get_l10n_strings());

		$content_settings = array();
		if (Upfront_Permissions::current(Upfront_Permissions::CONTENT_MODE)) {
			$raw_post_types = get_post_types(array(
				'public' => true,
			), 'objects');
			$content_settings["post_types"] = array();
			foreach ($raw_post_types as $type => $obj) {
				if (empty($obj->labels->name)) continue;
				$content_settings["post_types"][] = array(
					"name" => $type,
					"label" => $obj->labels->name,
				);
			}
		}
		$content_settings = json_encode($content_settings);

		/**
		 * Redactor font icons
		 *
		 *
		 */

		// get default font
		$redactor_font_icons = $this->_get_default_font_icons();

		$redactor_font_icons = apply_filters(
			'upfront_get_editor_font_icons',
			$redactor_font_icons,
			array(
				'json' => true
			)
		);
		$additional_font_icons = wp_json_encode($this->_get_builtin_font_icons());


		// Use compression or not
		$save_compression = Upfront_Compression::is_enabled() ? 1 : 0;
		$save_compression_level = Upfront_Compression::get_level();


		$menus = json_encode(wp_get_nav_menus());
		$is_rtl = (int) is_rtl();

		$plugins_layouts = array();
		$plugins_layouts = json_encode(
			apply_filters('upfront-plugins_layouts', $plugins_layouts)
		);
		$external_avatars_enabled = (int) get_option('upfront_external_avatars_enabled', 0);

		$fe_cache_level = preg_replace('/[^a-z]/', '', get_option('upfront-response_cache-level', ''));

		$main = <<<EOMainJs
// Set up the global namespace
var Upfront = window.Upfront || {};
Upfront.mainData = {
	requireConfig: $require_config,
	root: '{$root}',
	currentThemeUrl: '{$current_theme_url}',
	currentThemePath: '{$current_theme_path}',
	ajax: '{$ajax}',
	admin: '{$admin}',
	site: '{$site}',
	siteUrl: '{$site_url}',
	debug: {$debug},
	layoutEditorRequirements: {$layout_editor_requirements},
	applicationModes: {$application_modes},
	ALLOW_REVISIONS: {$allow_revisions},
	readOnly: {$read_only},

	response_cache_level: '{$fe_cache_level}',

	PERMS: {$permissions},

	specificity: {$specificity},
	archiveSpecificity: {$archive_specificity},
	gridInfo: {$grid_info},
	themeInfo: {$theme_info},
	themeFonts: {$theme_fonts},
	googleFontsStylesheetUrl: {$google_fonts_stylesheet_url},
	iconFonts: {$icon_fonts},
	additionalFonts: {$additional_fonts},
	userDoneFontsIntro: {$user_done_font_intro},
	{$presets}
	presetDefaults: {$preset_defaults},
	themeColors: {$theme_colors},
	postImageVariants: {$post_image_variants},
	prevPostImageVariants: {$prev_post_image_variants},
	otherPostImageVariants: {$other_post_image_variants},
	content: {$content},
	content_settings: {$content_settings},
	l10n: {$l10n},
	font_icons: {$redactor_font_icons},
	additional_font_icons: {$additional_font_icons},
	menus: {$menus},
	isRTL: {$is_rtl},
	externalAvatarsEnabled: {$external_avatars_enabled},
	save_compression: {$save_compression},
	save_compression_level: {$save_compression_level},
	pluginsLayouts: {$plugins_layouts}
};
EOMainJs;
		$this->_out(new Upfront_JavascriptResponse_Success($main));
	}

	public function load_upfront_data(){
		include Upfront::get_root_dir() . '/scripts/upfront/upfront-data.php';
	}

	public function sort_authors($a, $b){
		return $a['display_name'] > $b['display_name'] ? 1 : -1;
	}

	private function get_authors(){
		$data = get_users(array('capability' => 'edit_posts'));
		$authors = array();
		foreach($data as $a){
			$authors[] = array(
				'ID' => $a->ID,
				'login' => $a->user_login,
				'display_name' => $a->display_name,
				'url' => $a->user_url,
				'posts_url' => get_author_posts_url($a->ID)
			);
		}

		usort($authors, array($this, 'sort_authors'));
		return $authors;
	}

	private function _get_l10n_strings () {
		$l10n = array();
		return apply_filters('upfront_l10n', $l10n);
	}

	/**
	 * Returns default font icons
	 *
	 * @return array
	 */
	private function _get_default_font_icons(){
		return json_encode( array(
			"~",
			"1",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			"0",
			"-",
			"+",
			"Q",
			"W",
			"E",
			"R",
			"T",
			"Y",
			"U",
			"I",
			"O",
			"P",
			"{",
			"}",
			"|",
			"A",
			"S",
			"D",
			"F",
			"G",
			"H",
			"J",
			"K",
			"L",
			":",
			'"',
			"Z",
			"X",
			"C",
			"V",
			"B",
			"N",
			"M",
			"<",
			">",
			"?",
		) );
	}

	private function _get_builtin_font_icons() {
		$ranges = array(
			array(0x21, 0x31), array(0x33, 0x7e), array(0xa1, 0xa3),
			array(0xa5, 0xa5), array(0xa7, 0xac), array(0xae, 0xb1),
			array(0xb4, 0xb8), array(0xba, 0xbb), array(0xbf, 0xbf),
			array(0xc1, 0xc2), array(0xc5, 0xc7), array(0xcd, 0xcf),
			array(0xd2, 0xd4), array(0xd8, 0xd8), array(0xda, 0xda),
			array(0xdf, 0xdf), array(0xe5, 0xe7), array(0xf7, 0xf8),
			array(0x131, 0x131), array(0x152, 0x153), array(0x192, 0x192),
			array(0x221, 0x221), array(0x2c6, 0x2c7), array(0x2d8, 0x2dd),
			array(0x3a9, 0x3a9), array(0x3c0, 0x3c0), array(0x2013, 0x2014),
			array(0x2018, 0x201a), array(0x201c, 0x201e), array(0x2020, 0x2022),
			array(0x2026, 0x2026), array(0x2030, 0x2030), array(0x2039, 0x203a),
			array(0x2044, 0x2044), array(0x20ac, 0x20ac), array(0x2122, 0x2122),
			array(0x2202, 0x2202), array(0x2206, 0x2206), array(0x220f, 0x220f),
			array(0x2211, 0x2211), array(0x221e, 0x221e), array(0x222b, 0x222b),
			array(0x2248, 0x2248), array(0x2260, 0x2260), array(0x2264, 0x2265),
			array(0x25ca, 0x25ca), array(0xe600, 0xe60c), array(0xe66b, 0xe66b),
			array(0xe68f, 0xe690), array(0xe692, 0xe692), array(0xe69d, 0xe69d),
			array(0xe6b4, 0xe6b4), array(0xe900, 0xe900), array(0xf8ff, 0xf8ff),
			array(0xfb01, 0xfb02),
		);
		$labels = array(
			0x21 => __('Standort', 'upfront'),
			0x22 => __('Essen', 'upfront'),
			0x23 => __('Getränk', 'upfront'),
			0x24 => __('Wein', 'upfront'),
			0x25 => __('Bier', 'upfront'),
			0x2c => __('Pfeil links', 'upfront'),
			0x2e => __('Pfeil rechts', 'upfront'),
		);
		$icons = array();
		foreach ($ranges as $range) {
			for ($code = $range[0]; $code <= $range[1]; $code++) {
				$hex = strtoupper(sprintf('%04x', $code));
				$icons[] = array(
					'glyph' => json_decode('"\\u' . $hex . '"'),
					'label' => isset($labels[$code]) ? $labels[$code] : sprintf(__('Symbol U+%s', 'upfront'), $hex),
				);
			}
		}
		return $icons;
	}
}
