<?php

class Upfront_ApiKeys_Model {

	const OPTION_KEY = 'upfront-api-keys';

	const PROVIDER_OPTION_KEY = 'upfront-map-provider';
	const PROVIDER_OPENFREEMAP = 'openfreemap';
	const PROVIDER_GEOAPIFY = 'geoapify';
	const PROVIDER_MAPTILER = 'maptiler';
	const DEFAULT_PROVIDER = self::PROVIDER_OPENFREEMAP;

	const SERVICE_GEOAPIFY = 'geoapify';
	const SERVICE_MAPTILER = 'maptiler';

	public function __construct () {
		add_site_option(self::OPTION_KEY, array(), false);
		$keys = get_site_option(self::OPTION_KEY, array());
		if (is_array($keys) && array_key_exists('gmaps', $keys)) {
			unset($keys['gmaps']);
			update_site_option(self::OPTION_KEY, $keys);
		}
	}

	/**
	 * Gets all known keys
	 *
	 * @return array
	 */
	public function get_all () {
		$result = array();
		$raw = get_site_option(self::OPTION_KEY, false);

		return (false === $raw) || !is_array($raw)
			? $result
			: array_intersect_key($raw, array(
				self::SERVICE_GEOAPIFY => true,
				self::SERVICE_MAPTILER => true,
			))
		;
	}

	/**
	 * Gets the selected map provider.
	 *
	 * @return string
	 */
	public function get_provider () {
		$provider = get_site_option(self::PROVIDER_OPTION_KEY, self::DEFAULT_PROVIDER);
		$providers = array(
			self::PROVIDER_OPENFREEMAP,
			self::PROVIDER_GEOAPIFY,
			self::PROVIDER_MAPTILER,
		);

		return in_array($provider, $providers, true)
			? $provider
			: self::DEFAULT_PROVIDER
		;
	}

	/**
	 * Saves the selected map provider.
	 *
	 * @param string $provider Provider identifier
	 *
	 * @return bool
	 */
	public function set_provider ($provider) {
		$providers = array(
			self::PROVIDER_OPENFREEMAP,
			self::PROVIDER_GEOAPIFY,
			self::PROVIDER_MAPTILER,
		);
		if (!in_array($provider, $providers, true)) return false;

		return update_site_option(self::PROVIDER_OPTION_KEY, $provider);
	}

	/**
	 * Returns an individual API key
	 *
	 * @param string $key API key index
	 *
	 * @return mixed API key as string on success, (bool)false on failure
	 */
	public function get ($key=false) {
		if (empty($key)) return false;

		$all = $this->get_all();
		return !empty($all[$key])
			? $all[$key]
			: false
		;
	}

	/**
	 * Convenience key getting method for individual key getting
	 *
	 * @param string $key API key index
	 *
	 * @return mixed API key as string on success, (bool)false on failure
	 */
	public static function get_key ($key=false) {
		$me = new self;
		return $me->get($key);
	}

	/**
	 * Saves the keys for later usage
	 *
	 * @param bool
	 */
	public function set_all ($keys) {
		if (!is_array($keys)) return false;

		$clean = array();
		foreach (array(self::SERVICE_GEOAPIFY, self::SERVICE_MAPTILER) as $service) {
			if (empty($keys[$service]) || !is_scalar($keys[$service])) continue;
			$key = trim((string) $keys[$service]);
			if (!empty($key)) $clean[$service] = $key;
		}

		return update_site_option(self::OPTION_KEY, $clean);
	}


}
