<?php

class Upfront_Admin_ApiKeys extends Upfront_Admin_Page {

	const FORM_NONCE_KEY = 'upfront_apikeys_wpnonce';
	const FORM_NONCE_ACTION = 'upfront_apikeys_save';

	private $_model;

	public function __construct () {
		parent::__construct();
		$this->_model = new Upfront_ApiKeys_Model;
	}

	public function render_page () {
		// yeah...
	}

	/**
	 * Processes POST submissions
	 *
	 * @return bool
	 */
	public function process_submissions () {
		$data = stripslashes_deep($_POST);

		if (empty($data)) return false;
		if (!$this->can_access()) return false;
		if (empty($data[self::FORM_NONCE_KEY])) return false;
		if (!wp_verify_nonce($data[self::FORM_NONCE_KEY], self::FORM_NONCE_ACTION)) return false;

		$services = $this->get_services();
		$result = $this->_model->get_all();
		foreach ($services as $service => $label) {
			$nonce_key = self::FORM_NONCE_KEY . $service;
			if (empty($data[$nonce_key]) || !wp_verify_nonce($data[$nonce_key], self::FORM_NONCE_ACTION . $service)) continue;
			$key = isset($data['api-keys'][$service]) && is_scalar($data['api-keys'][$service])
				? trim((string) $data['api-keys'][$service])
				: ''
			;
			$result[$service] = $key;
		}

		if (!empty($data['map-provider']) && is_scalar($data['map-provider'])) {
			$this->_model->set_provider(sanitize_key($data['map-provider']));
		}

		return $this->_model->set_all($result);
	}

	/**
	 * Known services getter
	 *
	 * @return array
	 */
	 public function get_services () {
		return array(
			Upfront_ApiKeys_Model::SERVICE_GEOAPIFY => array(
				'label' => __('Geoapify API-Schlüssel', 'upfront'),
				'help' => sprintf(
					__('Den API-Schlüssel erhältst du <a href="%s" target="_blank" rel="noopener noreferrer">bei Geoapify</a>.', 'upfront'),
					'https://myprojects.geoapify.com/'
				),
			),
			Upfront_ApiKeys_Model::SERVICE_MAPTILER => array(
				'label' => __('MapTiler API-Schlüssel', 'upfront'),
				'help' => sprintf(
					__('Den API-Schlüssel erhältst du <a href="%s" target="_blank" rel="noopener noreferrer">bei MapTiler</a>.', 'upfront'),
					'https://cloud.maptiler.com/account/keys/'
				),
			),
		);
	}

	/**
	 * Access protection abstraction
	 *
	 * @return bool
	 */
	public function can_access () {
		return $this->_can_access(Upfront_Permissions::MODIFY_RESTRICTIONS);
	}

	/**
	 * Renders service key entry box
	 *
	 * @param string $service Known service index key
	 */
	public function render_key_box ($service=false) {
		$services = $this->get_services();
		if (!in_array($service, array_keys($services))) return false;

		$value = $this->_model->get($service);

		?>
<div class="api key <?php echo sanitize_html_class($service); ?>" data-map-provider-key="<?php echo esc_attr($service); ?>">
	<p>
		<label for="api-key-<?php echo esc_attr($service); ?>">
			<span class="label"><?php echo esc_html($services[$service]['label']); ?></span>
			<input
				type="password" name="api-keys[<?php echo esc_attr($service); ?>]" id="api-key-<?php echo esc_attr($service); ?>"
				value="<?php echo esc_attr($value); ?>" autocomplete="new-password"
			/>
			<?php wp_nonce_field(self::FORM_NONCE_ACTION . $service, self::FORM_NONCE_KEY . $service); ?>
		<?php if (!empty($services[$service]['help'])) { ?>
			<span class="help"><?php echo $services[$service]['help']; ?></span>
		<?php } ?>
		</label>
	</p>
</div>
		<?php
	}

	public function render_provider_select () {
		$provider = $this->_model->get_provider();
		?>
<p class="upfront-map-provider-setting">
	<label for="upfront_map_provider">
		<span class="label"><?php esc_html_e('Kartenanbieter', 'upfront'); ?></span>
		<select name="map-provider" id="upfront_map_provider">
			<option value="<?php echo esc_attr(Upfront_ApiKeys_Model::PROVIDER_OPENFREEMAP); ?>" <?php selected($provider, Upfront_ApiKeys_Model::PROVIDER_OPENFREEMAP); ?>><?php esc_html_e('OpenFreeMap (kostenlos, ohne API-Schlüssel)', 'upfront'); ?></option>
			<option value="<?php echo esc_attr(Upfront_ApiKeys_Model::PROVIDER_GEOAPIFY); ?>" <?php selected($provider, Upfront_ApiKeys_Model::PROVIDER_GEOAPIFY); ?>><?php esc_html_e('Geoapify', 'upfront'); ?></option>
			<option value="<?php echo esc_attr(Upfront_ApiKeys_Model::PROVIDER_MAPTILER); ?>" <?php selected($provider, Upfront_ApiKeys_Model::PROVIDER_MAPTILER); ?>><?php esc_html_e('MapTiler', 'upfront'); ?></option>
		</select>
	</label>
	<small class="description"><?php esc_html_e('OpenFreeMap benötigt keinen Schlüssel. Für die Adresssuche wähle Geoapify oder MapTiler und trage den jeweiligen Schlüssel ein.', 'upfront'); ?></small>
</p>
		<?php
	}

	public function render_footer () {
		wp_nonce_field(self::FORM_NONCE_ACTION, self::FORM_NONCE_KEY);
	}


}
