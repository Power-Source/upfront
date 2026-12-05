var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	JSDOM = require('jsdom').JSDOM;

describe('CSS editor', function () {
	var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/css/css-editor.js'), 'utf8');

	it('renders selector entries directly while retaining their tooltip and insertion target', function () {
		var _ = require('underscore'),
			templates = new JSDOM(fs.readFileSync(path.join(__dirname, '../../scripts/upfront/templates/popup.html'), 'utf8')),
			render = _.template(templates.window.document.getElementById('csseditor-tpl').textContent, {
				evaluate: /\{\[([\s\S]+?)\]\}/g, interpolate: /\{\{([\s\S]+?)\}\}/g
			}),
			dom = new JSDOM(render({
				Upfront: {Settings: {l10n: {global: {content: {save: 'Save'}}}}},
				elementType: 'Login', showToolbar: false, show_style_name: false,
				selectors: {'.login-field': {label: 'Input field', info: 'Username and password'}}
			})),
			panel = dom.window.document.querySelector('.upfront-css-selectors'),
			entry = panel.firstElementChild;
		assert.ok(entry.classList.contains('upfront-css-selector'));
		assert.strictEqual(entry.textContent, 'Input field');
		assert.strictEqual(entry.title, 'Username and password');
		assert.strictEqual(entry.getAttribute('data-selector'), '.login-field');
		templates.window.close();
		dom.window.close();
	});

	it('keeps ordinary CSS outside comments while tokenizing', function () {
		var tokenizeStart = source.indexOf('var tokenize = function(css)'),
			tokenizeEnd = source.indexOf('\n\n\n\t\treturn Backbone.View.extend', tokenizeStart),
			tokenizeSource = source.slice(tokenizeStart, tokenizeEnd),
			tokenize;

		eval(tokenizeSource + '\ntokenize = tokenize;');

		assert.deepEqual(tokenize('.title { color: red; }'), ['.title { color: red; }', '']);
	});

	it('scopes CSS before resolving UFC theme-color placeholders', function () {
		var updateStart = source.indexOf('updateStyles: function(contents)'),
			updateEnd = source.indexOf('\n\n\t\t\tstylesAddSelector:', updateStart),
			updateSource = source.slice(updateStart, updateEnd),
			scopePosition = updateSource.indexOf('this.stylesAddSelector('),
			colorPosition = updateSource.indexOf('convert_string_ufc_to_color(contents)');

		assert.notEqual(scopePosition, -1);
		assert.notEqual(colorPosition, -1);
		assert.ok(scopePosition < colorPosition);
		assert.equal(source.indexOf('openingWs'), -1);
	});

	it('preserves global group and module-ID selectors without styling the surrounding editor UI', function () {
		var updateStart = source.indexOf('updateStyles: function(contents)'),
			updateEnd = source.indexOf('\n\n\t\t\tstylesAddSelector:', updateStart),
			output = '',
			methods = vm.runInNewContext('({' + source.slice(updateStart, updateEnd) + '})', {
				Upfront: {Util: {Transient: {push: function () {}}, colors: {
					convert_string_ufc_to_color: function (value) { return value; }
				}}}
			}),
			context = {
				is_global_stylesheet: true, is_default_style: true, element_id: 'layout',
				get_style_element: function () { return {html: function (value) {
					if (value !== undefined) output = value;
					return output;
				}}; },
				stylesAddSelector: function (value) { return value; },
				trigger: function () {}
			};
		methods.updateStyles.call(context, '#page .upfront-module-group {background:rgb(10, 20, 30)} #page #portal-brand h2 {color:rgb(40, 50, 60)}');
		var dom = new JSDOM('<style>' + output + '</style><h2 id="editor-title">Editor</h2>' +
			'<div id="page" class="upfront-layout-view"><div class="upfront-module-group">' +
			'<div id="portal-brand" class="upfront-editable_entity upfront-module"><h2>Brand</h2></div></div></div>');
		try {
			var document = dom.window.document;
			assert.equal(dom.window.getComputedStyle(document.querySelector('.upfront-module-group')).backgroundColor, 'rgb(10, 20, 30)');
			assert.equal(dom.window.getComputedStyle(document.querySelector('#portal-brand h2')).color, 'rgb(40, 50, 60)');
			assert.notEqual(dom.window.getComputedStyle(document.querySelector('#editor-title')).color, 'rgb(40, 50, 60)');
		} finally { dom.window.close(); }
		context.is_global_stylesheet = false;
		methods.updateStyles.call(context, '#page .custom p {color:red}');
		assert.ok(output.indexOf('div#page.upfront-layout-view .upfront-editable_entity.upfront-module .custom p') !== -1);
	});
});