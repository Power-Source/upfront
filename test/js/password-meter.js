var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	source = fs.readFileSync(path.join(__dirname, '../../scripts/zxcvbn-async.js'), 'utf8');

function loadFixture(amd, readyState) {
	var appended = [],
		fixture = {
			document: {
				readyState: readyState || 'loading',
				createElement: function () { return {}; },
				head: {appendChild: function (script) { appended.push(script); }}
			},
			window: {
				_zxcvbnSettings: {src: '/wp-includes/js/zxcvbn.min.js'},
				addEventListener: function (event, callback) { fixture.onLoad = callback; },
				console: {error: function () { fixture.error = true; }}
			},
			appended: appended
		};
	if (amd) {
		fixture.window.define = {amd: {}};
		fixture.window.requirejs = function (dependencies, callback) {
			fixture.dependencies = dependencies;
			fixture.resolve = callback;
		};
	}
	vm.runInNewContext(source, fixture);
	return fixture;
}

describe('Editor password strength loader', function () {
	it('loads the anonymous module through RequireJS and exposes the core global', function () {
		var fixture = loadFixture(true),
			meter = function () {};
		assert.strictEqual(fixture.dependencies, undefined);
		fixture.onLoad();
		assert.strictEqual(fixture.dependencies[0], '/wp-includes/js/zxcvbn.min.js');
		assert.strictEqual(fixture.appended.length, 0);
		fixture.resolve(meter);
		assert.strictEqual(fixture.window.zxcvbn, meter);
	});

	it('retains native script loading without AMD and reports load failures', function () {
		var fixture = loadFixture(false);
		fixture.onLoad();
		assert.strictEqual(fixture.appended[0].src, '/wp-includes/js/zxcvbn.min.js');
		assert.strictEqual(fixture.appended[0].async, true);
		fixture.appended[0].onerror();
		assert.strictEqual(fixture.error, true);
	});

	it('loads immediately after page load and does not reload an existing meter', function () {
		var fixture = loadFixture(true, 'complete');
		assert.ok(fixture.dependencies);
		fixture = loadFixture(true);
		fixture.window.zxcvbn = function () {};
		fixture.onLoad();
		assert.strictEqual(fixture.dependencies, undefined);
		assert.strictEqual(fixture.appended.length, 0);
	});
});
