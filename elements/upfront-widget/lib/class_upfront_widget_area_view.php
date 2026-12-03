<?php

class Upfront_UwidgetAreaView extends Upfront_Object {
	public static function default_properties() {
		$areas = Upfront_Widget_Areas::areas();
		return array(
			'id_slug' => 'uwidgetarea',
			'type' => 'UwidgetAreaModel',
			'view_class' => 'UwidgetAreaView',
			'class' => 'c24 upfront-widget-area',
			'has_settings' => 1,
			'preset' => 'default',
			'area' => key($areas),
		);
	}

	public function get_markup() {
		$area_id = $this->_get_property('area');
		$markup = Upfront_Widget_Areas::markup($area_id);
		if (!$markup) return '';

		$areas = Upfront_Widget_Areas::areas();
		$area_name = isset($areas[$area_id]) ? $areas[$area_id] : '';
		return '<div class="upfront-widget-area" aria-label="' . esc_attr($area_name) . '">' . $markup . '</div>';
	}

	public static function add_data($data) {
		$data['uwidgetarea'] = array(
			'defaults' => self::default_properties(),
			'areas' => Upfront_Widget_Areas::areas(),
			'nonce' => wp_create_nonce('upfront_widget_area_preview'),
		);
		return $data;
	}

	public static function add_l10n_strings($strings) {
		$strings['widget_area_element'] = array(
			'name' => __('Widgetbereich', 'upfront'),
			'settings' => __('Widgetbereich auswählen', 'upfront'),
			'appearance' => __('Darstellung', 'upfront'),
			'default_preset' => __('Standard', 'upfront'),
			'empty' => __('Dieser Widgetbereich ist leer oder nicht mehr vorhanden. Verwalte Bereiche und Widgets unter Design → Widgets.', 'upfront'),
			'loading' => __('Widgetbereich wird geladen …', 'upfront'),
			'error' => __('Der Widgetbereich konnte nicht geladen werden.', 'upfront'),
			'container' => __('Widgetbereich-Container', 'upfront'),
			'widget' => __('Widget', 'upfront'),
			'widget_title' => __('Widget-Titel', 'upfront'),
			'links' => __('Links', 'upfront'),
		);
		return $strings;
	}
}
