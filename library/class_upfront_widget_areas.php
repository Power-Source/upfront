<?php

class Upfront_Widget_Areas {
	const OPTION = 'upfront_widget_areas';
	const DEFAULT_ID = 'upfront-widget-area-main';

	public static function init() {
		add_action('widgets_init', array(__CLASS__, 'register'));
		if (is_admin()) {
			add_action('widgets_admin_page', array(__CLASS__, 'render_admin'));
			add_action('admin_post_upfront_widget_area', array(__CLASS__, 'save'));
			add_action('wp_ajax_upfront_widget_area_preview', array(__CLASS__, 'preview'));
		}
	}

	public static function areas() {
		$areas = get_option(self::OPTION, false);
		if (false === $areas) {
			return array(self::DEFAULT_ID => __('Widgetbereich', 'upfront'));
		}
		if (!is_array($areas) || empty($areas)) {
			error_log('Upfront: Invalid widget area configuration.');
			return array(self::DEFAULT_ID => __('Widgetbereich', 'upfront'));
		}
		return $areas;
	}

	public static function register() {
		foreach (self::areas() as $id => $name) {
			if (!is_string($id) || !preg_match('/^upfront-widget-area-[a-z0-9-]+$/D', $id) || !is_string($name) || '' === trim($name)) {
				error_log('Upfront: Invalid widget area definition.');
				continue;
			}
			register_sidebar(array(
				'id' => $id,
				'name' => $name,
				'before_widget' => '<section id="%1$s" class="widget %2$s">',
				'after_widget' => '</section>',
				'before_title' => '<h2 class="widgettitle">',
				'after_title' => '</h2>',
			));
		}
	}

	public static function markup($id) {
		$areas = self::areas();
		if (!is_string($id) || !isset($areas[$id]) || !is_active_sidebar($id)) {
			return '';
		}
		ob_start();
		dynamic_sidebar($id);
		return ob_get_clean();
	}

	public static function preview() {
		check_ajax_referer('upfront_widget_area_preview', 'nonce');
		if (!Upfront_Permissions::current(Upfront_Permissions::BOOT)) {
			wp_send_json_error(array('message' => __('Keine Berechtigung.', 'upfront')), 403);
		}
		$id = isset($_POST['area']) && is_string($_POST['area']) ? sanitize_key(wp_unslash($_POST['area'])) : '';
		if (!isset(self::areas()[$id])) {
			wp_send_json_error(array('message' => __('Widgetbereich nicht gefunden.', 'upfront')), 404);
		}
		wp_send_json_success(self::markup($id));
	}

	public static function render_admin() {
		if (!current_user_can('edit_theme_options')) return;
		$status = isset($_GET['upfront_widget_area_status']) && is_string($_GET['upfront_widget_area_status'])
			? sanitize_key(wp_unslash($_GET['upfront_widget_area_status'])) : '';
		$messages = array(
			'saved' => __('Widgetbereich gespeichert.', 'upfront'),
			'deleted' => __('Widgetbereich entfernt.', 'upfront'),
			'invalid' => __('Bitte gib einen gültigen Namen für den Widgetbereich ein.', 'upfront'),
			'occupied' => __('Verschiebe zuerst alle Widgets aus diesem Bereich. Der letzte Widgetbereich kann nicht entfernt werden.', 'upfront'),
			'error' => __('Der Widgetbereich konnte nicht gespeichert werden.', 'upfront'),
		);
		if (isset($messages[$status])) {
			$class = in_array($status, array('saved', 'deleted'), true) ? 'notice-success' : 'notice-error';
			echo '<div class="notice ' . esc_attr($class) . '"><p>' . esc_html($messages[$status]) . '</p></div>';
		}
		?>
		<div class="postbox">
			<h2 class="hndle"><?php esc_html_e('Upfront-Widgetbereiche', 'upfront'); ?></h2>
			<div class="inside">
				<p><?php esc_html_e('Lege Bereiche an, befülle sie unten mit Widgets und wähle sie im Widgetbereich-Element des Upfront-Editors aus.', 'upfront'); ?></p>
				<?php foreach (self::areas() as $id => $name) : ?>
					<form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
						<?php wp_nonce_field('upfront_manage_widget_areas'); ?>
						<input type="hidden" name="action" value="upfront_widget_area">
						<input type="hidden" name="area_id" value="<?php echo esc_attr($id); ?>">
						<label>
							<span class="screen-reader-text"><?php esc_html_e('Name des Widgetbereichs', 'upfront'); ?></span>
							<input type="text" name="area_name" value="<?php echo esc_attr($name); ?>" maxlength="80" required>
						</label>
						<button type="submit" class="button" name="operation" value="rename"><?php esc_html_e('Umbenennen', 'upfront'); ?></button>
						<button type="submit" class="button" name="operation" value="delete" formnovalidate><?php esc_html_e('Entfernen', 'upfront'); ?></button>
					</form>
				<?php endforeach; ?>
				<form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
					<?php wp_nonce_field('upfront_manage_widget_areas'); ?>
					<input type="hidden" name="action" value="upfront_widget_area">
					<label>
						<span class="screen-reader-text"><?php esc_html_e('Name des neuen Widgetbereichs', 'upfront'); ?></span>
						<input type="text" name="area_name" maxlength="80" required placeholder="<?php esc_attr_e('Neuer Widgetbereich', 'upfront'); ?>">
					</label>
					<button type="submit" class="button button-primary" name="operation" value="add"><?php esc_html_e('Bereich hinzufügen', 'upfront'); ?></button>
				</form>
				<p><?php esc_html_e('Nur leere Bereiche können entfernt werden; mindestens ein Bereich bleibt erhalten.', 'upfront'); ?></p>
			</div>
		</div>
		<?php
	}

	public static function save() {
		if (!current_user_can('edit_theme_options')) {
			wp_die(esc_html__('Keine Berechtigung.', 'upfront'), '', array('response' => 403));
		}
		check_admin_referer('upfront_manage_widget_areas');
		$operation = isset($_POST['operation']) && is_string($_POST['operation']) ? sanitize_key(wp_unslash($_POST['operation'])) : '';
		$id = isset($_POST['area_id']) && is_string($_POST['area_id']) ? sanitize_key(wp_unslash($_POST['area_id'])) : '';
		$name = isset($_POST['area_name']) && is_string($_POST['area_name']) ? sanitize_text_field(wp_unslash($_POST['area_name'])) : '';
		$status = self::change($operation, $id, $name);
		wp_safe_redirect(add_query_arg('upfront_widget_area_status', $status, admin_url('widgets.php')));
		exit;
	}

	public static function change($operation, $id, $name) {
		$areas = self::areas();
		$status = 'invalid';
		if ('add' === $operation && '' !== $name && strlen($name) <= 320) {
			$id = 'upfront-widget-area-' . wp_generate_uuid4();
			if (isset($areas[$id])) {
				$status = 'error';
			} else {
				$areas[$id] = $name;
				$status = update_option(self::OPTION, $areas) ? 'saved' : 'error';
			}
		} elseif ('rename' === $operation && isset($areas[$id]) && '' !== $name && strlen($name) <= 320) {
			if ($areas[$id] === $name) {
				$status = 'saved';
			} else {
				$areas[$id] = $name;
				$status = update_option(self::OPTION, $areas) ? 'saved' : 'error';
			}
		} elseif ('delete' === $operation && isset($areas[$id])) {
			$sidebars = wp_get_sidebars_widgets();
			if (!is_array($sidebars)) {
				$status = 'error';
			} elseif (count($areas) <= 1 || !empty($sidebars[$id])) {
				$status = 'occupied';
			} else {
				unset($areas[$id]);
				$status = update_option(self::OPTION, $areas) ? 'deleted' : 'error';
			}
		}
		return $status;
	}
}

Upfront_Widget_Areas::init();
