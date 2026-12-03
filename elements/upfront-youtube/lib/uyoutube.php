<?php
/**
 * Video element with local media and YouTube fallback support.
 */
class Upfront_UyoutubeView extends Upfront_Object {
	public static function default_properties(){
		return array(
			'type' => 'UyoutubeModel',
			'view_class' => 'UyoutubeView',
			'has_settings' => 1,
			'class' =>  'upfront-youtube',
			'id_slug' => 'uyoutube',
			'video_source' => '',
			'local_video' => false,
			'vimeo_url' => '',
			'playback_mode' => 'inline',
			'videoType' => false,
			'display_style' => 'gallery',
			'multiple_source' => 'user_channel',
			'multiple_source_id' => '',
			'multiple_videos' => false,
			'multiple_count' => 6,
			'multiple_description_length' => 100,
			'multiple_show_description' => array('multiple_show_description'),
			'multiple_title_length' => 100,
			'multiple_show_title' => array('multiple_show_title'),
			'title' => '',
			'full_title' => '',
			'show_title' => array('show_title'),
			'title_length' => 100,
			'description' => '',
			'full_description' => '',
			'show_description' => array('show_description'),
			'description_length' => 100,
			'thumbWidth' => 200,
			'thumbHeight' => 111,
			'thumbOffset' => 8,
			'single_video_url' => '',
			'single_video_id' => '',
			'player_width' => 0,
			'player_height' => 0,
			'youtube_status' => 'starting',
			'loop' => false,
			'autoplay' => false,
			'privacy_consent' => array('privacy_consent'),
			'fullscreen' => array('fullscreen')
		);
	}

	public static function parse_external_video_url($provider, $value) {
		if (!is_string($value) || !in_array($provider, array('youtube', 'vimeo'), true)) return false;
		$parts = wp_parse_url(trim($value));
		if (
			!is_array($parts) ||
			empty($parts['scheme']) ||
			'https' !== strtolower($parts['scheme']) ||
			empty($parts['host']) ||
			isset($parts['user']) ||
			isset($parts['pass']) ||
			isset($parts['port'])
		) {
			return false;
		}

		$host = strtolower($parts['host']);
		$path = isset($parts['path']) ? $parts['path'] : '';
		$query = array();
		if (!empty($parts['query'])) parse_str($parts['query'], $query);

		if ('youtube' === $provider) {
			$id = '';
			if (in_array($host, array('youtu.be', 'www.youtu.be'), true) && preg_match('#^/([A-Za-z0-9_-]{11})/?$#', $path, $match)) {
				$id = $match[1];
			} elseif (in_array($host, array('youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'), true)) {
				if ('/watch' === $path && !empty($query['v'])) {
					$id = $query['v'];
				} elseif (preg_match('#^/(?:embed|shorts|live)/([A-Za-z0-9_-]{11})/?$#', $path, $match)) {
					$id = $match[1];
				}
			}
			if (!preg_match('/^[A-Za-z0-9_-]{11}$/', $id)) return false;
			return array(
				'id' => $id,
				'provider' => 'youtube',
				'embed_url' => 'https://www.youtube-nocookie.com/embed/' . $id,
				'watch_url' => 'https://www.youtube.com/watch?v=' . $id,
			);
		}

		if (in_array($host, array('player.vimeo.com'), true)) {
			if (!preg_match('#^/video/([0-9]+)/?$#', $path, $match)) return false;
			$id = $match[1];
		} elseif (in_array($host, array('vimeo.com', 'www.vimeo.com'), true)) {
			if (!preg_match('#^/(?:video/)?([0-9]+)(?:/([A-Za-z0-9]+))?/?$#', $path, $match)) return false;
			$id = $match[1];
			if (!empty($match[2])) $query['h'] = $match[2];
		} else {
			return false;
		}

		$secret = isset($query['h']) && preg_match('/^[A-Za-z0-9]+$/', $query['h']) ? $query['h'] : '';
		if (isset($query['h']) && !$secret) return false;
		return array(
			'id' => $id,
			'provider' => 'vimeo',
			'embed_url' => 'https://player.vimeo.com/video/' . $id . '?dnt=1' . ($secret ? '&h=' . rawurlencode($secret) : ''),
			'watch_url' => 'https://vimeo.com/' . $id . ($secret ? '/' . rawurlencode($secret) : ''),
		);
	}

	function __construct($data) {
			$data['properties'] = $this->merge_default_properties($data);
			parent::__construct($data);
	}

	protected function merge_default_properties($data){
			$flat = array();
			if(!isset($data['properties']))
					return $flat;

			foreach($data['properties'] as $prop) {
				if (isset($prop['value']) === false) continue;
				$flat[$prop['name']] = $prop['value'];
			}

			$flat = array_merge(self::default_properties(), $flat);

			$properties = array();
			foreach($flat as $name => $value)
					$properties[] = array('name' => $name, 'value' => $value);

			return $properties;
	}

	public function get_markup () {
	// This data is passed on to the template to precompile template
			$data = $this->properties_to_array();

			$data['wrapper_id'] = str_replace('youtube-object-', 'wrapper-', $data['element_id']);
			$videos = !empty($data['multiple_videos']) && is_array($data['multiple_videos']) ? $data['multiple_videos'] : array();
			$data['multiple_videos'] = $videos;
			$data['video_source'] = !empty($data['video_source'])
				? $data['video_source']
				: (!empty($videos) ? 'youtube' : 'local');
			if (!in_array($data['video_source'], array('local', 'youtube', 'vimeo'), true)) {
				$data['video_source'] = !empty($videos) ? 'youtube' : 'local';
			}
			$data['playback_mode'] = isset($data['playback_mode']) && $data['playback_mode'] === 'overlay'
				? 'overlay'
				: 'inline';
			$data['local_video_embed'] = '';
			$data['local_video_cover'] = '';
			$data['local_video_title'] = '';
			$data['local_video_aspect'] = '1.7778';
			$local_video = !empty($data['local_video']) && is_array($data['local_video'])
				? $data['local_video']
				: array();
			$local_video_id = !empty($local_video['id']) ? absint($local_video['id']) : 0;
			$local_video_url = $local_video_id ? wp_get_attachment_url($local_video_id) : false;
			$local_video_type = $local_video_id ? get_post_mime_type($local_video_id) : '';
			if ($local_video_url && is_string($local_video_type) && strpos($local_video_type, 'video/') === 0) {
				$video_info = get_post_meta($local_video_id, 'videoinfo', true);
				$cover = !empty($video_info['cover']) ? $video_info['cover'] : '';
				$aspect = !empty($video_info['aspect']) && is_numeric($video_info['aspect'])
					? (float) $video_info['aspect']
					: 0;
				if ($aspect > 0) {
					$data['local_video_aspect'] = number_format($aspect, 4, '.', '');
				}
				$data['local_video_cover'] = $cover ? esc_url($cover) : '';
				$data['local_video_title'] = get_the_title($local_video_id);
				$data['local_video_embed'] = '<video class="upfront-local-video-player" controls="controls" preload="none" playsinline="playsinline"' .
					($cover ? ' poster="' . esc_url($cover) . '"' : '') .
					'><source src="' . esc_url($local_video_url) . '" type="' . esc_attr($local_video_type) . '"></video>';
			}
			$external_video = false;
			if ('youtube' === $data['video_source']) {
				$youtube_url = !empty($data['multiple_source_1'])
					? $data['multiple_source_1']
					: (!empty($videos[0]['video_url']) ? $videos[0]['video_url'] : '');
				if ($youtube_url) $external_video = self::parse_external_video_url('youtube', $youtube_url);
				if (!$external_video && !empty($videos[0]['id']) && preg_match('/^[A-Za-z0-9_-]{11}$/', $videos[0]['id'])) {
					$external_video = self::parse_external_video_url('youtube', 'https://youtu.be/' . $videos[0]['id']);
				}
			} elseif ('vimeo' === $data['video_source'] && !empty($data['vimeo_url'])) {
				$external_video = self::parse_external_video_url('vimeo', $data['vimeo_url']);
			}
			$data['external_video_id'] = $external_video ? $external_video['id'] : '';
			$data['external_video_provider'] = $data['video_source'];
			$data['external_embed_url'] = $external_video ? $external_video['embed_url'] : '';
			$data['external_watch_url'] = $external_video ? $external_video['watch_url'] : '';
			$data['external_video_title'] = 'youtube' === $data['video_source'] && !empty($videos[0]['title'])
				? $videos[0]['title']
				: self::_get_l10n('vimeo' === $data['video_source'] ? 'vimeo_video_title' : 'youtube_video_title');
			$video_id = 'youtube' === $data['video_source'] ? $data['external_video_id'] : '';
			$data['loop_string'] = !empty($data['loop']) ? "&loop=1&playlist=$video_id" : '';
			$data['autoplay_string'] = $data['autoplay'] ? "&autoplay=1" : '';
			$data['embed_url'] = $external_video
				? $external_video['embed_url'] . ('youtube' === $data['video_source'] ? '?modestbranding=1' . $data['loop_string'] . $data['autoplay_string'] : '')
				: '';
			if ($external_video && 'vimeo' === $data['video_source'] && !empty($data['autoplay'])) {
				$data['embed_url'] .= '&autoplay=1';
			}
			$data['external_embed_url'] = $data['embed_url'];
			$data['external_video_valid'] = (bool) $external_video;
			$data['privacy_blocked'] = false;
			$data['privacy_placeholder'] = '';
			$element_privacy = !empty($data['privacy_consent']);
			$provider = $data['video_source'];
			$psdsgvo_cookie = 'youtube' === $provider ? 'psdsgvo_embed_youtube' : 'psdsgvo_embed_vimeo';
			$local_cookie = 'youtube' === $provider ? 'upfront_youtube_consent' : 'upfront_vimeo_consent';
			$psdsgvo_consent = isset($_COOKIE[$psdsgvo_cookie]) && '1' === $_COOKIE[$psdsgvo_cookie];
			$local_consent = isset($_COOKIE[$local_cookie]) && '1' === $_COOKIE[$local_cookie];

			if ($external_video && class_exists('PSDSGVO\\Includes\\Extensions\\ContentEmbeds')) {
				$probe = '<iframe src="' . esc_url($data['embed_url']) . '"></iframe>';
				$filtered = \PSDSGVO\Includes\Extensions\ContentEmbeds::getInstance()->filterContent($probe);
				if ($filtered !== $probe) {
					$data['privacy_blocked'] = true;
					$data['privacy_placeholder'] = $filtered;
				}
			}

			if (!$data['privacy_blocked'] && $element_privacy && !$psdsgvo_consent && !$local_consent) {
				$data['privacy_blocked'] = true;
			}
			$data['play_video_label'] = self::_get_l10n('play_video');
			$data['privacy_title'] = self::_get_l10n('privacy_title');
			$data['privacy_message'] = self::_get_l10n('privacy_message');
			$data['privacy_button'] = self::_get_l10n('privacy_button');
			$data['privacy_external_link'] = self::_get_l10n('privacy_external_link');
			$data['noscript_message'] = self::_get_l10n('noscript_message');
			$data['close_overlay'] = self::_get_l10n('close_overlay');
			$data['local_video_empty'] = self::_get_l10n('local_video_empty');
			$data['external_video_empty'] = self::_get_l10n('external_video_empty');
			$data['upload_video_label'] = self::_get_l10n('upload_video');
			$data['video_provider_label'] = 'vimeo' === $data['video_source'] ? 'Vimeo' : 'YouTube';
			$data['escape_attr'] = 'esc_attr';
			$data['escape_html'] = 'esc_html';

			$markup = upfront_get_template('uyoutube', $data, dirname(dirname(__FILE__)) . '/tpl/youtube.html');

			// upfront_add_element_style('upfront_youtube', array('css/uyoutube.css', dirname(__FILE__)));
			upfront_add_element_script('upfront_youtube', array('js/uyoutube-front.js', dirname(__FILE__)));

			return $markup;
	}

	public function add_js_defaults($data){
			$data['uyoutube'] = array(
					'defaults' => self::default_properties(),
					'template' => upfront_get_template_url('uyoutube', upfront_element_url('tpl/youtube.html', dirname(__FILE__)))
			);
			return $data;
	}

	private function properties_to_array(){
			$out = array();
			foreach($this->_data['properties'] as $prop)
					$out[$prop['name']] = $prop['value'];
			return $out;
	}

	public static function add_l10n_strings ($strings) {
		if (!empty($strings['youtube_element'])) return $strings;
		$strings['youtube_element'] = self::_get_l10n();
		return $strings;
	}

	private static function _get_l10n ($key=false) {
		$l10n = array(
			'element_name' => __('Video', 'upfront'),
			'enter_url' => __('Gib die YouTube-Video-URL ein', 'upfront'),
			'url_placeholder' => __('YouTube URL', 'upfront'),
			'submit_button' => __('Go', 'upfront'),
			'element_settings' => __('Video-Einstellungen', 'upfront'),
			'video_source' => __('Videoquelle', 'upfront'),
			'local_library' => __('Eigene Mediathek', 'upfront'),
			'youtube_source' => __('YouTube (externer Fallback)', 'upfront'),
			'vimeo_source' => __('Vimeo (externer Anbieter)', 'upfront'),
			'choose_local_video' => __('Video aus der Mediathek wählen oder hochladen', 'upfront'),
			'local_video_empty' => __('Noch kein Video ausgewählt. Lade eines hoch oder wähle eines aus der Mediathek.', 'upfront'),
			'external_video_empty' => __('Gib eine gültige HTTPS-Video-URL des gewählten Anbieters ein.', 'upfront'),
			'open_video_settings' => __('Video auswählen', 'upfront'),
			'upload_video' => __('Video hochladen', 'upfront'),
			'vimeo_url' => __('Vimeo-Video-URL', 'upfront'),
			'vimeo_placeholder' => __('https://vimeo.com/...', 'upfront'),
			'valid_vimeo_url' => __('Bitte gib eine gültige HTTPS-Vimeo-Video-URL ein.', 'upfront'),
			'valid_youtube_url' => __('Bitte gib eine gültige HTTPS-YouTube-Video-URL ein.', 'upfront'),
			'playback_mode' => __('Darstellung', 'upfront'),
			'inline_mode' => __('Im Element', 'upfront'),
			'overlay_mode' => __('Vollbild-Overlay', 'upfront'),
			'close_overlay' => __('Video schließen', 'upfront'),
			'apperance_title' => __('ERSCHEINUNGSBILD', 'upfront'),
			'title_limit' => __('Videotitel begrenzen auf', 'upfront'),
			'characters_label' => __('Zeichen.', 'upfront'),
			'display_style' => __('Anzeigestil:', 'upfront'),
			'gallery_label' => __('Galerie', 'upfront'),
			'list_label' => __('Liste', 'upfront'),
			'first_to_thumbnails' => __('Erstes Video zu den Thumbnails hinzufügen', 'upfront'),
			'autoplay' => __('Video beim Laden der Seite abspielen', 'upfront'),
			'loop' => __('Schleife', 'upfront'),
			'fullscreen' => __('Vollbild erlauben', 'upfront'),
			'privacy_consent' => __('Externe Videos erst nach ausdrücklicher Zustimmung laden', 'upfront'),
			'privacy_title' => __('Externer Videoinhalt', 'upfront'),
			'privacy_message' => __('Beim Laden werden Daten an den jeweiligen Videoanbieter übertragen. Bitte bestätige, dass du diesen Inhalt laden möchtest.', 'upfront'),
			'privacy_button' => __('Externes Video laden', 'upfront'),
			'privacy_external_link' => __('Video direkt beim Anbieter öffnen', 'upfront'),
			'noscript_message' => __('JavaScript ist deaktiviert. Du kannst das Video direkt beim Anbieter öffnen.', 'upfront'),
			'playback' => __('Wiedergabe', 'upfront'),
			'play_video' => __('Video abspielen', 'upfront'),
			'youtube_video_title' => __('YouTube-Video', 'upfront'),
			'vimeo_video_title' => __('Vimeo-Video', 'upfront'),
			'thumbnail_size' => __('Thumbnail-Größe', 'upfront'),
			'thumbnail_size_info' => __('Schiebe, um die Thumbnails zu skalieren.', 'upfront'),
			'videos_title' => __('YOUTUBE-VIDEOS', 'upfront'),
			'default_video' => __('YouTube-Video-URL', 'upfront'),
			'video_placeholder' => __('YouTube Video URL', 'upfront'),
			'add_video' => __('Weiteres Video hinzufügen', 'upfront'),
			'settings' => __('Video-Einstellungen', 'upfront'),
			'appearance' => __('Darstellung', 'upfront'),
			'preset_colors' => __('Videobereich', 'upfront'),
			'preset_background' => __('Hintergrundfarbe', 'upfront'),
			'preset_text' => __('Textfarbe', 'upfront'),
			'preset_border' => __('Rahmen', 'upfront'),
			'general_settings' => __('Allgemeine Einstellungen', 'upfront'),
			'validMessage' => __('Bitte gib eine gültige YouTube-Video-URL ein', 'upfront'),
			'template' => array(
				'video_label' => __('Videos', 'upfront'),
				'url_label' => __('URL', 'upfront'),
				'url_placeholder' => __('YouTube Video URL', 'upfront'),
			),
			'css' => array(
				'global_wrapper_label' => __('Globaler Container', 'upfront'),
				'global_wrapper_info' => __('Die Ebene, die alle Inhalte des Elements enthält.', 'upfront'),
				'main_video_label' => __('Hauptvideo', 'upfront'),
				'main_video_info' => __('Der Bereich mit dem aktuell gewählten Video.', 'upfront'),
				'local_video_label' => __('Lokales Video', 'upfront'),
				'local_video_info' => __('Der Player für Videos aus der Mediathek.', 'upfront'),
				'overlay_label' => __('Video-Overlay', 'upfront'),
				'overlay_info' => __('Die Schaltfläche zum Öffnen eines Videos im Overlay.', 'upfront'),
				'poster_label' => __('Video-Vorschaubild', 'upfront'),
				'poster_info' => __('Das Vorschaubild für Videos im Overlay.', 'upfront'),
				'play_button_label' => __('Video-Play-Symbol', 'upfront'),
				'play_button_info' => __('Das Play-Symbol im Video-Overlay.', 'upfront'),
				'consent_label' => __('Datenschutz-Hinweis', 'upfront'),
				'consent_info' => __('Der Hinweis vor dem Laden eines externen Videos.', 'upfront'),
				'consent_content_label' => __('Inhalt des Datenschutz-Hinweises', 'upfront'),
				'consent_content_info' => __('Text und Schaltflächen im Datenschutz-Hinweis.', 'upfront'),
				'consent_button_label' => __('Zustimmungsschaltfläche', 'upfront'),
				'consent_button_info' => __('Die Schaltfläche zum Laden eines externen Videos.', 'upfront'),
				'external_placeholder_label' => __('Externer Video-Platzhalter', 'upfront'),
				'external_placeholder_info' => __('Der Platzhalter für externe Videos vor dem Abspielen.', 'upfront'),
				'external_play_label' => __('Externe Video-Schaltfläche', 'upfront'),
				'external_play_info' => __('Die Schaltfläche zum Starten eines externen Videos.', 'upfront'),
				'thumbnails_wrapper_label' => __('Thumbnails-Container', 'upfront'),
				'thumbnails_wrapper_info' => __('Die Ebene, die die Thumbnails enthält.', 'upfront'),
				'thumbnail_label' => __('Thumbnail', 'upfront'),
				'thumbnail_info' => __('Ein einzelnes Video-Thumbnail.', 'upfront'),
				'thumbnail_mask_label' => __('Thumbnail-Ausschnitt', 'upfront'),
				'thumbnail_mask_info' => __('Der Bildausschnitt eines Video-Thumbnails.', 'upfront'),
				'thumbnail_image_label' => __('Thumbnail-Bild', 'upfront'),
				'thumbnail_image_info' => __('Das Bild innerhalb eines Video-Thumbnails.', 'upfront'),
				'title_label' => __('Videotitel', 'upfront'),
				'title_info' => __('Der Titel eines Videos in der Galerie.', 'upfront'),
				'main_title_label' => __('Titel des Hauptvideos', 'upfront'),
				'main_title_info' => __('Der Titel des aktuell abgespielten Videos.', 'upfront'),
				'empty_label' => __('Hinweis bei fehlendem Video', 'upfront'),
				'empty_info' => __('Der Hinweis, wenn keine Videoquelle verfügbar ist.', 'upfront'),
			),

			'edit_text' => __('Text bearbeiten', 'upfront'),
		);
		return !empty($key)
			? (!empty($l10n[$key]) ? $l10n[$key] : $key)
			: $l10n
		;
	}


	public static function add_styles_scripts() {
		upfront_add_element_style('uyoutube-style', array('css/uyoutube.css', dirname(__FILE__)));
		//wp_enqueue_style('uyoutube-style', upfront_element_url('css/uyoutube.css', dirname(__FILE__)));
	}
}

class Upfront_Uyoutube_Server extends Upfront_Server {
	private $yt_requests = 0;

	public static function serve () {
			$me = new self;
			$me->_add_hooks();
	}

	private function _add_hooks() {
			add_action('wp_ajax_upfront_youtube_single', array($this, "get_single_video_data"));
			add_action('wp_ajax_upfront_youtube_channel', array($this, "get_channel_data"));
			add_action('wp_ajax_upfront_youtube_playlist', array($this, "get_playlist_data"));
	}

	function get_single_video_data() {
		$data = stripslashes_deep($_POST);
		$video_id = isset($data['data']['video_id']) ? $data['data']['video_id'] : '';

		if (!$video_id)
			return $this->_out(new Upfront_JsonResponse_Error("No video id sent"));

		$gdata_video_url = add_query_arg(
			array(
				'url' => $video_id,
				'format' => 'json',
			),
			'https://www.youtube.com/oembed'
		);
		try {
			do {
				$this->yt_requests++;
				$response = wp_remote_get($gdata_video_url);
			} while (is_wp_error($response) && $this->yt_requests < 3);

			if (is_wp_error($response)) {
				return $this->_out(new Upfront_JsonResponse_Error("YouTube could not be reached"));
			}

			$response_code = wp_remote_retrieve_response_code($response);
			$response_json = json_decode(wp_remote_retrieve_body($response), true);
			if (
				200 !== $response_code ||
				!is_array($response_json) ||
				!isset($response_json['title'], $response_json['thumbnail_url'])
			) {
				return $this->_out(new Upfront_JsonResponse_Error("YouTube video data could not be loaded"));
			}

			$data = array(
				'title' => $response_json['title'],
				'thumbnail_url' => $response_json['thumbnail_url']
			);
			return $this->_out(new Upfront_JsonResponse_Success(array('video' => $data)));
		} catch (Exception $e) {
			return $this->_out(new Upfront_JsonResponse_Error($e->getMessage()));
		}
	}

	function get_channel_data() {
		$data = stripslashes_deep($_POST);

		if(! $data['data']['channel'])
			return $this->_out(new Upfront_JsonResponse_Error("No video id sent"));
		$gdata_channel_url = sprintf(
			'https://gdata.youtube.com/feeds/users/%s/uploads?alt=json',
			$data['data']['channel']
		);
		try {
			$response = wp_remote_get($gdata_channel_url);
			if ($response instanceof WP_Error) {
				var_dump($response);die;
			}
			//TODO check errors
			$response_json = json_decode($response['body'], true);
			$data = $this->getVideosFromChannelData($response_json['feed']['entry']);
			return $this->_out(new Upfront_JsonResponse_Success(array('videos' => $data)));
		} catch (Exception $e) {
			return $this->_out(new Upfront_JsonResponse_Error($e->getMessage()));
		}
	}

	function get_playlist_data() {
		$data = stripslashes_deep($_POST);

		if(! $data['data']['playlist'])
			return $this->_out(new Upfront_JsonResponse_Error("No playlist id sent"));
		$gdata_playlist_url = sprintf(
			'https://gdata.youtube.com/feeds/api/playlists/%s?alt=json',
			$data['data']['playlist']
		);
		try {
			$response = wp_remote_get($gdata_playlist_url);
			if ($response instanceof WP_Error) {
				var_dump($response);die;
			}
			if ($response['response']['code'] === 404) {
				echo 'playlist not found'; die;
			}
			//TODO check errors
			$response_json = json_decode($response['body'], true);
			$data = $this->getVideosFromChannelData($response_json['feed']['entry']);
			return $this->_out(new Upfront_JsonResponse_Success(array('videos' => $data)));
		} catch (Exception $e) {
			return $this->_out(new Upfront_JsonResponse_Error($e->getMessage()));
		}
	}

	private function getVideosFromChannelData($data) {
		$videos = array();
		if (!empty($data) && is_array($data)) foreach ($data as $video) {
			$query = array();
			parse_str(parse_url($video['link'][0]['href'], PHP_URL_QUERY), $query);
			$description = substr($video['media$group']['media$description']['$t'], 0, 100);
			$description = empty($description) ? 'This video has no description.' : $description;
			$videos[] = array(
				'original_description' => $description,
				'description' => $description,
				'title' => $video['title']['$t'],
				'thumbnail' => $video['media$group']['media$thumbnail'][0]['url'],
				'id' => $query['v']
			);
		}

		return $videos;
	}
}
Upfront_Uyoutube_Server::serve();

function upfront_youtube_add_youtube_local_url ($data) {
	$data['upfront_youtube'] = array(
		"root_url" => trailingslashit(upfront_element_url('/', dirname(__FILE__)))
	);
	return $data;
}
add_filter('upfront_data', 'upfront_youtube_add_youtube_local_url');
