var assert = require('assert'),
	fs = require('fs'),
	vm = require('vm'),
	providerSource = fs.readFileSync('elements/upfront-maps/js/map-provider.js', 'utf8')
;

function create_provider (settings, ajax) {
	var window = {_upfront_map_config: settings},
		sandbox = {
			window: window,
			document: {},
			jQuery: {ajax: ajax || function () { throw new Error('Unexpected request'); }},
			encodeURIComponent: encodeURIComponent,
			parseFloat: parseFloat,
			isFinite: isFinite,
			Error: Error
		}
	;
	vm.runInNewContext(providerSource, sandbox);
	return window.UpfrontMapProvider;
}

describe('Map provider', function () {
	it('uses the keyless OpenFreeMap style by default', function () {
		var provider = create_provider({provider: 'openfreemap'}),
			url = provider.styleUrl('street')
		;
		assert.strictEqual(url, 'https://tiles.openfreemap.org/styles/liberty');
		assert.strictEqual(provider.styleUrl('dark'), 'https://tiles.openfreemap.org/styles/dark');
	});

	it('builds selected provider styles with encoded API keys', function () {
		var geoapify = create_provider({provider: 'geoapify', apiKey: 'key value'}),
			maptiler = create_provider({provider: 'maptiler', apiKey: 'token'})
		;
		assert.strictEqual(
			geoapify.styleUrl('street'),
			'https://maps.geoapify.com/v1/styles/osm-bright/style.json?apiKey=key%20value'
		);
		assert.strictEqual(
			maptiler.styleUrl('satellite'),
			'https://api.maptiler.com/maps/satellite-v2/style.json?key=token'
		);
	});

	it('accepts only valid latitude, longitude coordinates', function () {
		var provider = create_provider({provider: 'openfreemap'}),
			valid = provider.coordinates('52.52, 13.405')
		;
		assert.strictEqual(valid.lat, 52.52);
		assert.strictEqual(valid.lng, 13.405);
		assert.strictEqual(provider.coordinates('91, 13.405'), false);
		assert.strictEqual(provider.coordinates('Berlin'), false);
	});

	it('does not silently geocode addresses with the keyless provider', function () {
		var provider = create_provider({provider: 'openfreemap'}),
			error
		;
		provider.geocode('Berlin', function () {
			throw new Error('Unexpected geocoding success');
		}, function (failure) {
			error = failure;
		});
		assert(error instanceof Error);
		assert(/geocoding provider/.test(error.message));
	});

	it('loads MapLibre through RequireJS when AMD is available', function (done) {
		var maplibre = {Map: function () {}},
			define = function () {},
			window = {_upfront_map_config: {maplibreJs: '/maplibre.js', maplibreCss: '/maplibre.css'}},
			sandbox,
			requirejs = function () {}
		;
		define.amd = {};
		window.define = define;
		requirejs.config = function (options) {
			assert.strictEqual(options.context, 'upfront-maplibre');
			assert.strictEqual(options.waitSeconds, 0);
			return function (modules, callback) {
				assert.strictEqual(modules.length, 1);
				assert.strictEqual(modules[0], '/maplibre.js');
				callback(maplibre);
			};
		};
		window.requirejs = requirejs;
		sandbox = {
			window: window,
			define: define,
			document: {
				getElementById: function () { return false; },
				createElement: function () { return {}; },
				head: {appendChild: function () {}}
			},
			Error: Error
		};
		vm.runInNewContext(providerSource, sandbox);
		window.UpfrontMapProvider.load(function (error, loaded) {
			assert.strictEqual(error, false);
			assert.strictEqual(loaded, maplibre);
			assert.strictEqual(window.maplibregl, maplibre);
			done();
		});
	});
});
