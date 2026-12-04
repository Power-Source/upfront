var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	_ = require('underscore'),
	JSDOM = require('jsdom').JSDOM;

var root = path.join(__dirname, '../..');

describe('Plugin elements', function () {
	it('preserves quoted titles and group values as input attributes', function () {
		var dom = new JSDOM(''),
			source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-views-editor/fields.js'), 'utf8'),
			start = source.indexOf('get_field_attr_html: function'),
			end = source.indexOf('\n\t\t});', start),
			method = vm.runInNewContext('({' + source.slice(start, end) + '})', {_: _}).get_field_attr_html,
			value = 'News " & <Updates>',
			markup = '<input ' + method({value: value}) + '>',
			container = dom.window.document.createElement('div');
		container.innerHTML = markup;
		assert.strictEqual(container.querySelector('input').value, value);
		assert.strictEqual(container.children.length, 1);
		dom.window.close();
	});

	it('loads registered entities once alongside the existing editor modules', function () {
		var source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-application.js'), 'utf8'),
			start = source.indexOf('require(_.uniq(', source.indexOf('app.create_sidebar();')),
			end = source.indexOf('function (objects)', start),
			dependencies;
		vm.runInNewContext(source.slice(start, end) + 'function () {});', {
			_: _,
			Upfront: {mainData: {layoutEditorRequirements: {entities: ['objects', 'powerform-upfront', 'powerform-upfront']}}},
			require: function (items) { dependencies = items; }
		});
		assert.ok(dependencies.includes('uicon'));
		assert.ok(dependencies.includes('upfront_code'));
		assert.strictEqual(dependencies.filter(function (name) { return name === 'objects'; }).length, 1);
		assert.strictEqual(dependencies.filter(function (name) { return name === 'powerform-upfront'; }).length, 1);
	});

	it('resolves plugin CSS editor labels without adding plugin types to theme lists', function () {
		var source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-application.js'), 'utf8'),
			start = source.indexOf('get_object_type: function'),
			end = source.indexOf('\n\tremove_object:', start),
			method = vm.runInNewContext('({' + source.slice(start, end) + '})', {_: _}).get_object_type,
			type = {label: 'Powerform Formular', id: 'powerform-form'},
			editor = {Objects: {Powerformform: {cssSelectorsId: 'PowerformFormModel', cssEditorType: type}}};
		assert.strictEqual(method.call(editor, 'PowerformFormModel'), type);
		assert.strictEqual(method.call(editor, 'UnknownModel'), undefined);
	});

	it('shows a safe missing-plugin notice without using or modifying cached plugin HTML', function () {
		var source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-objects.js'), 'utf8'),
			definition,
			values = {element_label: '<Form>', plugin_element: 'PS & Powerform', cached_html: '<form>Old</form>'},
			context = {
				Models: {}, Views: {ObjectView: {extend: function (value) { definition = value; return value; }}},
				Application: {LayoutEditor: {add_object: function () {}}},
				mainData: {l10n: {global: {views: {plugin_element_unavailable: 'Plugin fehlt'}}}}
			},
			view = {model: {get_property_value_by_name: function (key) { return values[key]; }}};
		vm.runInNewContext(source, {
			_: _, Upfront: context,
			define: function (deps, factory) { factory(); }
		});
		assert.strictEqual(definition.skip_dummy_render(), true);
		var markup = definition.get_content_markup.call(view);
		assert.ok(markup.includes('&lt;Form&gt;'));
		assert.ok(markup.includes('PS &amp; Powerform'));
		assert.ok(markup.includes('Plugin fehlt'));
		assert.ok(!markup.includes('<form>'));
		assert.strictEqual(values.cached_html, '<form>Old</form>');
	});

	it('keeps content titles as text when the settings dropdown displays a selection', function () {
		var dom = new JSDOM('<div class="upfront-field-select-value"></div><ul><li class="upfront-field-select-option"><input checked type="radio"><label></label></li></ul>'),
			$ = require('jquery')(dom.window),
			title = '<img src=x onerror=alert(1)> & Contact',
			source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-views-editor/fields.js'), 'utf8'),
			start = source.lastIndexOf('update_select_display_value: function()'),
			end = source.indexOf('get_field_html:', start),
			method = vm.runInNewContext('({' + source.slice(start, end) + '})', {$: $}).update_select_display_value;
		$('label').text(title);
		method.call({options: {}, $el: $(dom.window.document.body)});
		assert.strictEqual($('.upfront-field-select-value').text(), title);
		assert.strictEqual($('.upfront-field-select-value img').length, 0);
		dom.window.close();
	});
});
