<?php

class Upfront_CoreDependencies_Server extends Upfront_Server {
	public static function serve () {
		$me = new self;
		$me->_add_hooks();
	}

	private function _add_hooks () {
		add_action('upfront-core-inject_dependencies', array($this, 'dispatch_dependencies_output'));
		add_action('wp_head', array($this, 'dispatch_fonts_loading'));
		add_action('wp_head', array($this, 'dispatch_header_dependencies_output'));
		add_action('admin_head', array($this, 'dispatch_fonts_loading'));

		upfront_add_ajax('wp_scripts', array($this, 'wp_scripts_load'));

		// We're serously playing with fire here
		add_action('wp_enqueue_scripts', array($this, 'setup_hard_experiments'));
	}

	public function dispatch_header_dependencies_output () {
		$deps = Upfront_CoreDependencies_Registry::get_instance();

		if (apply_filters('upfront-output-dependencies-header-done', false, $deps)) return true;

		$resources = $deps->get_header_styles();
		if (!empty($resources) && is_array($resources)) foreach($resources as $resource) {
			echo '<link type="text/css" rel="stylesheet" href="' . esc_url($resource) . '" />';
		}

		$resources = $deps->get_header_scripts();
		if (!empty($resources) && is_array($resources)) foreach($resources as $resource) {
			echo '<script type="text/javascript" src="' . esc_url($resource) . '"></script>';
		}
	}

	/**
	 * Keeps jQuery in the WordPress queue for plugins that print dependencies
	 * before Upfront injects its experimental dependency bundle.
	 */
	public function setup_hard_experiments () {
		$comp = Upfront_Behavior::compression();
		if (!$comp->has_experiments_level($comp->constant('HARDCORE'))) return false;
		if (!empty($_GET['editmode'])) return false; // Absolutely don't do this if we're to auto-boot
	}

	/**
	 * Dispatch Google fonts loading based on the internal flag state.
	 */
	public function dispatch_fonts_loading () {
		$deps = Upfront_CoreDependencies_Registry::get_instance();
		$fonts = $deps->get_fonts();

		return $this->_output_normal_fonts($fonts);
	}

	/**
	 * Dispatches loading scripts and styles based on internal flag state.
	 */
	public function dispatch_dependencies_output () {
		$deps = Upfront_CoreDependencies_Registry::get_instance();
		if (Upfront_Behavior::compression()->has_experiments()) {
			$this->_output_experimental($deps);
		} else {
			$this->_output_normal($deps);
		}
	}

	public function wp_scripts_load () {
		// Do the enqueueing action
		do_action('upfront-core-wp_dependencies');

		$deps = Upfront_CoreDependencies_Registry::get_instance();
		$wps = wp_scripts();
		$scripts = $deps->get_wp_scripts();

		$srcs = array();
		foreach ($scripts as $script) {
			if (!empty($wps->registered[$script])) $srcs[] = wp_normalize_path(ABSPATH . $wps->registered[$script]->src);
		}

		$out = '';
		foreach ($srcs as $src) {
			if (file_exists($src)) $out .= file_get_contents($src);
		}

		$response = new Upfront_JavascriptResponse_Success($out);
		$this->_out($response);
	}

	/**
	 * Inject the active map provider configuration.
	 */
	private function _output_map_config () {
		if (class_exists('Upfront_ApiKeys_Model')) {
			$model = new Upfront_ApiKeys_Model;
			$provider = $model->get_provider();
			$config = array(
				'provider' => $provider,
				'apiKey' => $model->get($provider),
				'maplibreJs' => trailingslashit(Upfront::get_root_url()) . 'elements/upfront-maps/js/vendor/maplibre-gl/maplibre-gl.js',
				'maplibreCss' => trailingslashit(Upfront::get_root_url()) . 'elements/upfront-maps/js/vendor/maplibre-gl/maplibre-gl.css',
				'messages' => array(
					'library_missing' => __('Die lokale Kartenbibliothek ist nicht konfiguriert.', 'upfront'),
					'library_failed' => __('Die lokale Kartenbibliothek konnte nicht geladen werden.', 'upfront'),
					'geocoding_unavailable' => __('OpenFreeMap bietet keine Adresssuche. Verwende Koordinaten im Format Breitengrad, Längengrad.', 'upfront'),
					'key_missing' => __('Der API-Schlüssel des ausgewählten Kartenanbieters fehlt in den Upfront-Einstellungen.', 'upfront'),
					'provider_invalid' => __('Der ausgewählte Kartenanbieter wird nicht unterstützt.', 'upfront'),
					'geocoding_failed' => __('Der Standort konnte nicht gefunden werden.', 'upfront'),
					'style_unavailable' => __('Dieser Kartenstil ist beim ausgewählten Anbieter nicht verfügbar.', 'upfront'),
				),
			);
			echo '<script type="text/javascript">window._upfront_map_config=' . wp_json_encode($config) . ';</script>';
		}
	}

	/**
	 * Output "normal" (non-optimized) script and style dependencies.
	 *
	 * @param Upfront_CoreDependencies_Registry $deps Dependencies registry
	 */
	private function _output_normal ($deps) {
		$this->_output_map_config();

		$styles = $deps->get_styles();
		$link_tpl = '<link rel="stylesheet"  href="%url%" type="text/css" media="all" />';
		foreach ($styles as $style) {
			echo preg_replace('/%url%/', $style, $link_tpl);
		}

		$scripts = $deps->get_scripts();
		$script_tpl = '<script type="text/javascript" src="%url%"></script>';
		foreach ($scripts as $script) {
			echo preg_replace('/%url%/', $script, $script_tpl);
		}
	}

	/**
	 * Output experimental, request-optimized script and style dependencies.
	 *
	 * @param Upfront_CoreDependencies_Registry $deps Dependencies registry
	 */
	private function _output_experimental ($deps) {
		$this->_output_map_config();

		// Is this already handled?
		if (apply_filters('upfront-output-experimental-done', false, $deps)) return true;

		// Yeah, so we need jQuery here. If it's not done, drop it from the queue and get the default one
		if (!wp_script_is('jquery', 'done')) {
			wp_dequeue_script('jquery');
			echo '<script src="' . home_url('/wp-includes/js/jquery/jquery.js') . '"></script>';
			if ($this->_debugger->is_active()) {
				echo '<script src="' . home_url('/wp-includes/js/jquery/jquery-migrate.min.js') . '"></script>';
			}
		}

		$link_urls = json_encode(apply_filters('upfront-experiments-styles-debounce_dependency_load', $deps->get_styles()));
		$debug = $this->_debugger->is_active(Upfront_Debug::STYLE) ? 'class="upfront-debounced"' : '';
		$link_tpl = json_encode('<link rel="stylesheet"  href="%url%" type="text/css" media="all" ' . $debug . ' />');

		$script_urls = json_encode(apply_filters('upfront-experiments-scripts-debounce_dependency_load', $deps->get_scripts()));
		$debug = $this->_debugger->is_active(Upfront_Debug::JS_TRANSIENTS) ? 'class="upfront-debounced"' : '';
		$script_tpl = json_encode('<script type="text/javascript" src="%url%" ' . $debug . '></script>');

		$comp = Upfront_Behavior::compression();

		$callback_wrap_start = $callback_wrap_end = '';
		$injection_root = 'head';
		if ($comp->has_experiments_level($comp->constant('DEFAULT'))) {
			$callback_wrap_start = '$(function () {';
			$callback_wrap_end = '});';
		}
		if ($comp->has_experiments_level($comp->constant('AGGRESSIVE')) || $comp->has_experiments_level($comp->constant('HARDCORE'))) {
			$callback_wrap_start = '$(function () { setTimeout(function () {';
			$callback_wrap_end = '}, 500);});';
			$injection_root = 'body';
		}

		$injection_root = esc_js($injection_root);
		echo "<script type='text/javascript'>
			(function ($) {
			{$callback_wrap_start}
				var script_urls = {$script_urls},
					script_tpl = {$script_tpl},
					link_urls = {$link_urls},
					link_tpl = {$link_tpl},
					head = $('{$injection_root}')
				;
				$.each(link_urls, function (idx, url) {
					head.append(link_tpl.replace(/%url%/, url));
				});
				$.each(script_urls, function (idx, url) {
					head.append(script_tpl.replace(/%url%/, url));
				});
				var trigger_resize = function () { $(window).trigger('resize'); };
				if (document.readyState === 'complete') trigger_resize();
				else window.addEventListener('load', trigger_resize, {once: true});
			{$callback_wrap_end}
			})(jQuery);
		</script>";
	}

	/**
	 * Use normal link element to set up fonts in one go.
	 *
	 * @param array $fonts Hash map of fonts to include in request.
	 */
	private function _output_normal_fonts ($fonts=array()) {
		if (empty($fonts)) return false;

		$request = $this->_to_font_request_array($fonts);
		if (empty($request)) return false;


		$base_url = Upfront_Local_Fonts_Server::get_endpoint_url();
		$url = add_query_arg('family', join('|', $request), $base_url);

		echo '<link rel="stylesheet" type="text/css" media="all" href="' . esc_url($url) . '" />';
	}

	/**
	 * Output registered fonts in an experimentally optimized way using web fonts loader.
	 *
	 * @param array $fonts Hash map of fonts to include in request.
	 */
	private function _output_experimental_fonts ($fonts=array()) {
		if (empty($fonts)) return false;

		$request = $this->_to_font_request_array($fonts, false);
		if (empty($request)) return false;

		$request = json_encode($request);
		$debug = '';
		if ($this->_debugger->is_active(Upfront_Debug::WEB_FONTS)) {
			$debug .= ',loading: function () { console.log("Loading web fonts..."); }';
			$debug .= ',active: function () { console.log("Web fonts loaded."); }';
			$debug .= ',inactive: function () { console.log("Web fonts loading failed."); }';
		}

		echo "<script type='text/javascript'>
			WebFontConfig = {
				google: {
					families: {$request}
				}
				{$debug}
			};
		</script>";
	}

	/**
	 * Processes the registered fonts and returns a regular array containing request families
	 *
	 * @param array $fonts Registered fonts hash
	 * @param bool $cleanup_family Whether to escape family names or not
	 *
	 * @return mixed Array of requests ready for processing or false if something went wrong.
	 */
	private function _to_font_request_array ($fonts, $cleanup_family=true) {
		if (empty($fonts)) return false;
		foreach ($fonts as $family => $variants) {
			if (empty($family)) continue;
			if ($cleanup_family) $family = preg_replace('/\s/', '+', $family);

			if (!empty($variants)) $variants = ':' . join(',', array_filter(array_unique(array_map('trim', $variants))));
			else $variants = '';

			$request[] = $family . $variants;
		}
		$request = array_filter(array_unique(array_map('trim', $request)));
		return empty($request)
			? false
			: $request
		;
	}

}
Upfront_CoreDependencies_Server::serve();
