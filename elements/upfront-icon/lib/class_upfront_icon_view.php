<?php

class Upfront_UiconView extends Upfront_Object {
	public static function default_properties() {
		return array(
			'id_slug' => 'uicon',
			'type' => 'UiconModel',
			'view_class' => 'UiconView',
			'class' => 'c6 upfront-icon-object',
			'has_settings' => 1,
			'preset' => 'default',
			'usingNewAppearance' => true,
			'icon' => 'b:~',
			'icon_size' => 64,
			'icon_alignment' => 'center',
			'icon_label' => '',
		);
	}

	public function get_markup() {
		$icon = $this->_get_property('icon');
		if (!is_string($icon) || !preg_match('/\A([ba]):(\S)\z/u', $icon, $matches)) {
			return '<div class="upfront-icon-content">' . esc_html__('Ungültiges Icon. Bitte wähle ein Icon in den Einstellungen.', 'upfront') . '</div>';
		}

		$size = max(8, min(512, (int) $this->_get_property('icon_size')));
		$alignment = $this->_get_property('icon_alignment');
		if (!in_array($alignment, array('left', 'center', 'right'), true)) $alignment = 'center';
		$label = $this->_get_property('icon_label');
		$accessibility = $label ? ' role="img" aria-label="' . esc_attr($label) . '"' : ' aria-hidden="true"';
		$font_class = 'b' === $matches[1] ? ' upfront-builtin-font-icon' : '';

		return '<div class="upfront-icon-content upfront-icon-align-' . esc_attr($alignment) . '" style="--upfront-icon-size:' . $size . 'px">' .
			'<span class="uf_font_icon upfront-icon-glyph' . $font_class . '"' . $accessibility . '>' . esc_html($matches[2]) . '</span></div>';
	}

	public static function add_data($data) {
		$data['uicon'] = array('defaults' => self::default_properties());
		return $data;
	}

	public static function add_styles() {
		upfront_add_element_style('upfront-icon', array('css/icon.css', dirname(dirname(__FILE__)) . '/loader.php'));
	}

	public static function add_l10n_strings($strings) {
		$strings['icon_element'] = array(
			'name' => __('Icon', 'upfront'),
			'settings' => __('Icon-Einstellungen', 'upfront'),
			'appearance' => __('Darstellung', 'upfront'),
			'default_preset' => __('Standard', 'upfront'),
			'builtin_icons' => __('Theme-Icons', 'upfront'),
			'custom_icons' => __('Aktive Icon-Schrift', 'upfront'),
			'size' => __('Größe', 'upfront'),
			'alignment' => __('Ausrichtung', 'upfront'),
			'left' => __('Links', 'upfront'),
			'center' => __('Mitte', 'upfront'),
			'right' => __('Rechts', 'upfront'),
			'label' => __('Beschreibung für Screenreader (optional)', 'upfront'),
			'colors' => __('Farben', 'upfront'),
			'icon_color' => __('Icon-Farbe', 'upfront'),
			'background_color' => __('Hintergrundfarbe', 'upfront'),
			'container' => __('Icon-Container', 'upfront'),
			'glyph' => __('Icon-Symbol', 'upfront'),
			'invalid' => __('Ungültiges Icon. Bitte wähle ein Icon in den Einstellungen.', 'upfront'),
		);
		return $strings;
	}
}
