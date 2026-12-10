var assert = require('assert');
var fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	JSDOM = require('jsdom').JSDOM;

describe('Theme colors', function () {
	it('preserves transparency when a color shares the RGB of a theme color', function () {
		var dom = new JSDOM('<!doctype html><body></body>', {url: 'http://localhost/', runScripts: 'outside-only'}),
			window = dom.window,
			context = dom.getInternalVMContext(),
			utilSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-util.js'), 'utf8'),
			start = utilSource.indexOf('get_ufc: function(color)'),
			end = utilSource.indexOf('\n\t\t\tget_color:', start),
			collectionSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/theme-colors/collection.js'), 'utf8'),
			collection;
		try {
			window.jQuery = require('jquery')(window);
			window._ = require('underscore');
			window.Upfront = {Util: {colors: {}}, Views: {Theme_Colors: {}}};
			window.Backbone = {Collection: {extend: function (methods) { return methods; }}};
			window.define = function (deps, callback) { collection = callback(); };
			window.define.amd = false;
			vm.runInContext(fs.readFileSync(path.join(__dirname, '../../scripts/spectrum/spectrum.js'), 'utf8'), context);
			vm.runInContext(collectionSource, context);
			collection.get_colors = function () { return ['#123456', '#000000']; };
			collection.pluck = function () { return this.get_colors(); };
			collection.findWhere = function (query) { return query.color; };
			collection.indexOf = function (color) { return this.get_colors().indexOf(color); };
			window.Upfront.Views.Theme_Colors.colors = collection;
			window.Upfront.Util.colors.get_ufc = vm.runInContext('({' + utilSource.slice(start, end).replace(/,\s*$/, '') + '}).get_ufc', context);

			['rgba(18, 52, 86, 0.4)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.5)'].forEach(function (value) {
				var color = window.tinycolor(value);
				assert.strictEqual(color.get_is_theme_color(), false);
				assert.strictEqual(collection.is_theme_color(color), false);
				assert.strictEqual(collection.get_css_class(color), false);
				assert.strictEqual(color.toRgbString(), value);
			});
			assert.strictEqual(window.tinycolor('#123456').get_is_theme_color(), '#ufc0');
			assert.strictEqual(collection.is_theme_color('#123456'), 1);
			assert.strictEqual(collection.get_css_class('#123456'), 'upfront_theme_color_0');
		} finally {
			window.close();
		}
	});

	it('resolves a transparent theme color as transparent rather than inherited text color', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-util.js'), 'utf8'),
			transparentMatches = source.match(/theme_colors\[[^\]]+\] === '#000000' && theme_alphas\[[^\]]+\] === 0 \? 'transparent' : theme_colors\[[^\]]+\]/g) || [];

		assert.equal(transparentMatches.length, 2);
	});

	it('limits the editor palette to ten slots without removing duplicate values', function () {
		var sourceColors = [],
			collectionColors;

		for (var index = 0; index < 12; index++) {
			sourceColors.push({ color: index === 1 ? '#000000' : '#' + index });
		}
		sourceColors[0].color = '#000000';

		global.Upfront = {
			mainData: {
				themeColors: {
					colors: sourceColors,
					range: 20
				}
			}
		};
		global.define = function (dependencies, callback) {
			function Collection(colors) {
				collectionColors = colors;
			}

			callback(Collection);
		};

		delete require.cache[require.resolve('../../scripts/upfront/upfront-views-editor/theme-colors')];
		require('../../scripts/upfront/upfront-views-editor/theme-colors');

		assert.equal(collectionColors.length, 10);
		assert.equal(collectionColors[0].color, '#000000');
		assert.equal(collectionColors[1].color, '#000000');
		assert.equal(sourceColors.length, 12);
	});
});