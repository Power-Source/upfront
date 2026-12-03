(function (root, factory) {
	var provider = factory(root);
	root.UpfrontMapProvider = provider;
	if (typeof define === 'function' && define.amd) {
		define([], function () {
			return provider;
		});
	}
})(window, function (root) {
	var pending = [],
		is_loading = false
	;

	function config () {
		return root._upfront_map_config || {};
	}

	function message (key, fallback) {
		var messages = config().messages || {};
		return messages[key] || fallback;
	}

	function finish_loading (error) {
		var callbacks = pending.slice();
		pending = [];
		is_loading = false;
		callbacks.forEach(function (callback) {
			callback(error, root.maplibregl);
		});
	}

	function load (callback) {
		if (root.maplibregl) {
			callback(false, root.maplibregl);
			return;
		}

		pending.push(callback);
		if (is_loading) return;

		var settings = config(),
			css,
			script
		;
		if (!settings.maplibreJs || !settings.maplibreCss) {
			finish_loading(new Error(message('library_missing', 'The local map library is not configured.')));
			return;
		}

		is_loading = true;
		if (!document.getElementById('upfront-maplibre-css')) {
			css = document.createElement('link');
			css.id = 'upfront-maplibre-css';
			css.rel = 'stylesheet';
			css.href = settings.maplibreCss;
			document.head.appendChild(css);
		}

		if (root.define && root.define.amd && typeof root.requirejs === 'function') {
			root.requirejs.config({
				context: 'upfront-maplibre',
				waitSeconds: 0
			})([settings.maplibreJs], function (maplibregl) {
				if (!maplibregl) {
					finish_loading(new Error(message('library_failed', 'The local map library did not initialize.')));
					return;
				}
				root.maplibregl = maplibregl;
				finish_loading(false);
			}, function () {
				finish_loading(new Error(message('library_failed', 'The local map library could not be loaded.')));
			});
			return;
		}

		script = document.createElement('script');
		script.async = true;
		script.src = settings.maplibreJs;
		script.onload = function () {
			if (!root.maplibregl) {
				finish_loading(new Error(message('library_failed', 'The local map library did not initialize.')));
				return;
			}
			finish_loading(false);
		};
		script.onerror = function () {
			finish_loading(new Error(message('library_failed', 'The local map library could not be loaded.')));
		};
		document.head.appendChild(script);
	}

	function normalize_style (style) {
		switch (String(style || '').toUpperCase()) {
		case 'SATELLITE':
			return 'satellite';
		case 'HYBRID':
			return 'hybrid';
		case 'TERRAIN':
		case 'OUTDOOR':
			return 'outdoor';
		case 'DARK':
			return 'dark';
		case 'LIGHT':
			return 'light';
		default:
			return 'street';
		}
	}

	function styles () {
		switch (config().provider) {
		case 'geoapify':
			return [
				{value: 'street', style: 'osm-bright'},
				{value: 'light', style: 'osm-bright-smooth'},
				{value: 'dark', style: 'dark-matter'}
			];
		case 'maptiler':
			return [
				{value: 'street', style: 'streets-v2'},
				{value: 'satellite', style: 'satellite-v2'},
				{value: 'hybrid', style: 'hybrid'},
				{value: 'outdoor', style: 'outdoor-v2'}
			];
		default:
			return [
				{value: 'street', style: 'liberty'},
				{value: 'light', style: 'positron'},
				{value: 'dark', style: 'dark'}
			];
		}
	}

	function style_url (style) {
		var settings = config(),
			selected = normalize_style(style),
			available = styles(),
			match = available.filter(function (item) {
				return item.value === selected;
			})[0],
			key = encodeURIComponent(settings.apiKey || '')
		;
		if (!match) return false;
		if (settings.provider !== 'openfreemap' && !key) return false;

		if (settings.provider === 'geoapify') {
			return 'https://maps.geoapify.com/v1/styles/' + match.style + '/style.json?apiKey=' + key;
		}
		if (settings.provider === 'maptiler') {
			return 'https://api.maptiler.com/maps/' + match.style + '/style.json?key=' + key;
		}
		return 'https://tiles.openfreemap.org/styles/' + match.style;
	}

	function style_error (style) {
		var selected = normalize_style(style),
			available = styles().some(function (item) {
				return item.value === selected;
			})
		;
		if (!available) {
			return new Error(message('style_unavailable', 'This map style is not available from the selected provider.'));
		}
		if (config().provider !== 'openfreemap' && !config().apiKey) {
			return new Error(message('key_missing', 'Add the selected provider API key in Upfront settings.'));
		}
		return false;
	}

	function coordinates (value) {
		var match = String(value || '').trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/),
			lat,
			lng
		;
		if (!match) return false;
		lat = parseFloat(match[1]);
		lng = parseFloat(match[2]);
		if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
		return {lat: lat, lng: lng};
	}

	function geocode (query, success, failure) {
		var settings = config(),
			point = coordinates(query),
			url,
			request
		;
		if (point) {
			success(point);
			return;
		}
		if (settings.provider === 'openfreemap') {
			failure(new Error(message('geocoding_unavailable', 'Address search requires a geocoding provider. Enter latitude, longitude instead.')));
			return;
		}
		if (!settings.apiKey) {
			failure(new Error(message('key_missing', 'Add the selected provider API key in Upfront settings.')));
			return;
		}

		if (settings.provider === 'geoapify') {
			url = 'https://api.geoapify.com/v1/geocode/search';
			request = {text: query, format: 'json', apiKey: settings.apiKey};
		} else if (settings.provider === 'maptiler') {
			url = 'https://api.maptiler.com/geocoding/' + encodeURIComponent(query) + '.json';
			request = {key: settings.apiKey};
		} else {
			failure(new Error(message('provider_invalid', 'The selected map provider is not supported.')));
			return;
		}

		jQuery.ajax({
			url: url,
			data: request,
			dataType: 'json'
		}).done(function (data) {
			var result;
			if (settings.provider === 'geoapify' && data.results && data.results.length) {
				result = {lat: parseFloat(data.results[0].lat), lng: parseFloat(data.results[0].lon)};
			} else if (settings.provider === 'maptiler' && data.features && data.features.length) {
				result = {lat: parseFloat(data.features[0].center[1]), lng: parseFloat(data.features[0].center[0])};
			}
			if (!result || !isFinite(result.lat) || !isFinite(result.lng)) {
				failure(new Error(message('geocoding_failed', 'No matching location was found.')));
				return;
			}
			success(result);
		}).fail(function (xhr, status, error) {
			failure(new Error(error || status || message('geocoding_failed', 'Address search failed.')));
		});
	}

	return {
		load: load,
		styles: styles,
		styleUrl: style_url,
		styleError: style_error,
		normalizeStyle: normalize_style,
		coordinates: coordinates,
		geocode: geocode,
		message: message
	};
});
