var assert = require('assert'),
	childProcess = require('child_process'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	JSDOM = require('jsdom').JSDOM,
	_ = require('underscore');

describe('Text editor icon selection', function () {
	it('includes every visible glyph in the bundled icon font', function () {
		var script = [
				'class Upfront_Server {}',
				'function __($value, $domain) { return $value; }',
				'require "library/servers/class_upfront_javascript_main.php";',
				'$method = new ReflectionMethod("Upfront_JavascriptMain", "_get_builtin_font_icons");',
				'$method->setAccessible(true);',
				'$instance = new Upfront_JavascriptMain();',
				'$default = new ReflectionMethod("Upfront_JavascriptMain", "_get_default_font_icons");',
				'$default->setAccessible(true);',
				'echo json_encode(array("icons" => $method->invoke($instance), "defaults" => json_decode($default->invoke($instance))));'
			].join(' '),
			data = JSON.parse(childProcess.execFileSync('php', ['-r', script], {
				cwd: path.join(__dirname, '../..'),
				encoding: 'utf8'
			})),
			font = fs.readFileSync(path.join(__dirname, '../../fonts/icomoon.svg'), 'utf8'),
			dom = new JSDOM(font, {contentType: 'image/svg+xml'}),
			glyphs = Array.from(dom.window.document.querySelectorAll('glyph[unicode][d]'))
				.filter(function (glyph) { return glyph.getAttribute('d').length > 0; })
				.map(function (glyph) { return glyph.getAttribute('unicode'); });

		assert.strictEqual(glyphs.length, 201);
		assert.deepStrictEqual(data.icons.map(function (icon) { return icon.glyph; }), glyphs);

		var templateHtml = fs.readFileSync(path.join(__dirname, '../../scripts/redactor/ueditor-templates.html'), 'utf8'),
			templateDom = new JSDOM(templateHtml),
			template = templateDom.window.document.querySelector('#font-icons').textContent,
			oldSettings = _.templateSettings;
		_.templateSettings = {evaluate: /\{\[([\s\S]+?)\]\}/g, interpolate: /\{\{([\s\S]+?)\}\}/g};
		try {
			templateDom.window.document.body.innerHTML = _.template(template)({
				icons: data.defaults,
				additionalIcons: data.icons.filter(function (icon) { return data.defaults.indexOf(icon.glyph) === -1; })
			});
		} finally {
			_.templateSettings = oldSettings;
		}
		var renderedGlyphs = Array.from(templateDom.window.document.querySelectorAll('.ueditor-font-icon .uf_font_icon'))
			.map(function (icon) { return icon.textContent; });
		assert.deepStrictEqual(renderedGlyphs.sort(), glyphs.sort());
		templateDom.window.close();
		dom.window.close();
	});

	it('deduplicates the default font while keeping built-in icons available with a custom font', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/redactor/plugins.js'), 'utf8'),
			start = source.indexOf('render: function (options)', source.indexOf('RedactorPlugins.upfrontIcons')),
			end = source.indexOf('\n\t\t\t\t\topen: function', start),
			renderSource = source.slice(start + 'render: '.length, end).replace(/,\s*$/, ''),
			active = false,
			view = {
				$el: {html: function (value) { view.rendered = value; }},
				$: function () { return {}; },
				tpl: function (data) { return data; },
				stop_scroll_propagation: function () {}
			},
			render = vm.runInNewContext('(' + renderSource + ')', {
				Upfront: {mainData: {font_icons: ['A'], additional_font_icons: [
					{glyph: 'A', label: 'A'}, {glyph: '!', label: 'Standort'}
				]}},
				$: function () { return {length: active ? 1 : 0}; },
				_: _
			});

		render.call(view);
		assert.deepStrictEqual(Array.from(view.rendered.additionalIcons, function (icon) { return icon.glyph; }), ['!']);
		active = true;
		render.call(view);
		assert.deepStrictEqual(Array.from(view.rendered.additionalIcons, function (icon) { return icon.glyph; }), ['A', '!']);
	});

	it('renders additional built-in icons separately from the active icon font', function () {
		var templateHtml = fs.readFileSync(path.join(__dirname, '../../scripts/redactor/ueditor-templates.html'), 'utf8'),
			dom = new JSDOM(templateHtml),
			template = dom.window.document.querySelector('#font-icons').textContent,
			oldSettings = _.templateSettings,
			rendered;

		_.templateSettings = {evaluate: /\{\[([\s\S]+?)\]\}/g, interpolate: /\{\{([\s\S]+?)\}\}/g};
		try {
			rendered = _.template(template)({
				icons: ['A'],
				additionalIcons: [{glyph: '"', label: 'Essen & Trinken'}]
			});
		} finally {
			_.templateSettings = oldSettings;
		}

		dom.window.document.body.innerHTML = rendered;
		var icons = dom.window.document.querySelectorAll('.ueditor-font-icon');
		assert.strictEqual(icons.length, 2);
		assert.strictEqual(icons[0].querySelector('span').className, 'uf_font_icon');
		assert.strictEqual(icons[1].getAttribute('aria-label'), 'Essen & Trinken');
		assert.strictEqual(icons[1].querySelector('span').textContent, '"');
		assert.ok(icons[1].querySelector('span').classList.contains('upfront-builtin-font-icon'));
		dom.window.close();
	});

	it('preserves the built-in font class and glyph when copying a selected icon', function () {
		var dom = new JSDOM('<span class="uf_font_icon upfront-builtin-font-icon" style="font-size: 30px">“</span>'),
			$ = require('jquery')(dom.window),
			source = fs.readFileSync(path.join(__dirname, '../../scripts/redactor/ueditor.js'), 'utf8'),
			start = source.indexOf('onCopy: function(e)'),
			end = source.indexOf('\n\t\t\t}\n\t\t};', start),
			onCopy = source.slice(start + 'onCopy: '.length, end + '\n\t\t\t}'.length),
			icon = dom.window.document.querySelector('span'),
			selection = {anchorNode: icon.firstChild, toString: function () { return '“'; }},
			view = {redactor: {$pasteBox: $('<div>')}},
			run = vm.runInNewContext('(' + onCopy + ')', {
				window: {getSelection: function () { return selection; }},
				document: dom.window.document,
				jQuery: $,
				$: $,
				setTimeout: function (callback) { callback(); }
			});

		run.call(view);
		assert.ok(view.font_icon.indexOf('upfront-builtin-font-icon') !== -1);
		assert.ok(view.font_icon.indexOf('font-size: 30px') !== -1);
		assert.ok(view.font_icon.indexOf('“') !== -1);
		dom.window.close();
	});
});
