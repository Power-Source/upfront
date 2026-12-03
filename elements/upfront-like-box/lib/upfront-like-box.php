<?php

class Upfront_LikeBoxView extends Upfront_Object {

	public function get_markup () {
		$title = $this->_get_property('community_title');
		$title = is_string($title) && '' !== trim($title) ? trim($title) : self::_get_l10n('default_title');
		$description = $this->_get_property('community_description');
		$description = is_string($description) && '' !== trim($description) ? trim($description) : self::_get_l10n('default_description');
		$links = '';

		foreach (self::link_fields() as $field) {
			$url = $this->_get_property($field['property']);
			$url = is_string($url) ? esc_url(trim($url), array('https')) : '';
			if (!$url) continue;

			$label = isset($field['label_property']) ? $this->_get_property($field['label_property']) : $field['label'];
			$label = is_string($label) && '' !== trim($label) ? trim($label) : $field['label'];
			$links .= '<li><a href="' . $url . '" target="_blank" rel="noopener noreferrer">' . esc_html($label) . '</a></li>';
		}

		$content = '<section class="upfront-community-card">';
		$content .= '<h2 class="upfront-community-card__title">' . esc_html($title) . '</h2>';
		$content .= '<p class="upfront-community-card__description">' . nl2br(esc_html($description)) . '</p>';
		if ($links) $content .= '<ul class="upfront-community-card__links" aria-label="' . esc_attr(self::_get_l10n('links_label')) . '">' . $links . '</ul>';
		$content .= '</section>';
		return $this->wrap($content);
	}

	protected function wrap($content){
		$element_id = $this->_get_property('element_id');
		$element_id = $element_id ? ' id="' . esc_attr($element_id) . '"' : '';
		return "<div class=' upfront-like-box ' {$element_id}>" . $content . "</div>";
	}

	private static function link_fields() {
		return array(
			array('property' => 'mastodon_url', 'label' => 'Mastodon'),
			array('property' => 'peertube_url', 'label' => 'PeerTube'),
			array('property' => 'pixelfed_url', 'label' => 'Pixelfed'),
			array('property' => 'bluesky_url', 'label' => 'Bluesky'),
			array('property' => 'community_url', 'label' => __('Eigene Community', 'upfront'), 'label_property' => 'community_link_label'),
		);
	}

	// Inject style dependencies
	public static function add_public_style () {
		upfront_add_element_style('upfront-like-box', array('css/upfront-like-box-style.css', dirname(__FILE__)));
	}
	public static function add_js_defaults($data){
		$data['ulikebox'] = array(
			'defaults' => self::default_properties(),
			'links' => self::link_fields(),
		);
		return $data;
	}

	public static function default_properties(){
		return array(
			'id_slug' => 'Like-box-object',
			'type' => "LikeBox",
			'view_class' => "LikeBoxView",
			"class" => "c24 upfront-community-card",
			'has_settings' => 1,
			'community_title' => self::_get_l10n('default_title'),
			'community_description' => self::_get_l10n('default_description'),
			'mastodon_url' => '',
			'peertube_url' => '',
			'pixelfed_url' => '',
			'bluesky_url' => '',
			'community_url' => '',
			'community_link_label' => self::_get_l10n('default_community_label'),
			'element_size' => array(
				'width' => 320,
				'height' => 220
			)
		);
	}

	public static function add_l10n_strings ($strings) {
		if (!empty($strings['like_box_element'])) return $strings;
		$strings['like_box_element'] = self::_get_l10n();
		return $strings;
	}

	private static function _get_l10n ($key=false) {
		$l10n = array(
			'element_name' => __('Community-Karte', 'upfront'),
			'container_label' => __('Community-Karte', 'upfront'),
			'container_info' => __('Überschrift, Beschreibung und Community-Links', 'upfront'),
			'content' => __('Inhalt', 'upfront'),
			'links' => __('Kanäle und Links', 'upfront'),
			'title' => __('Überschrift', 'upfront'),
			'description' => __('Kurzbeschreibung', 'upfront'),
			'link_label' => __('Link-Beschriftung', 'upfront'),
			'links_label' => __('Community-Links', 'upfront'),
			'empty_links_label' => __('Hinweis bei fehlenden Links', 'upfront'),
			'empty_links' => __('Füge in den Einstellungen mindestens einen HTTPS-Link hinzu.', 'upfront'),
			'default_title' => __('Folge uns', 'upfront'),
			'default_description' => __('Verbinde dich mit uns auf unseren Kanälen.', 'upfront'),
			'default_community_label' => __('Eigene Community', 'upfront'),
			'opts' => array(
				'mastodon_url' => __('Mastodon-Profil', 'upfront'),
				'peertube_url' => __('PeerTube-Kanal', 'upfront'),
				'pixelfed_url' => __('Pixelfed-Profil', 'upfront'),
				'bluesky_url' => __('Bluesky-Profil', 'upfront'),
				'community_url' => __('Eigener Community-Link', 'upfront'),
			),
			'general_settings' => __('Einstellungen', 'upfront'),
			'settings' => __('Community-Karten-Einstellungen', 'upfront'),
			'appearance' => __('Darstellung', 'upfront'),
			'preset_colors' => __('Farben', 'upfront'),
			'preset_card_background' => __('Kartenhintergrund', 'upfront'),
			'preset_card_text' => __('Kartentext', 'upfront'),
			'preset_link_background' => __('Link-Hintergrund', 'upfront'),
			'preset_link_text' => __('Link-Text', 'upfront'),
			'preset_border' => __('Kartenrahmen', 'upfront'),
		);
		return !empty($key)
			? (!empty($l10n[$key]) ? $l10n[$key] : $key)
			: $l10n
		;
	}
}

