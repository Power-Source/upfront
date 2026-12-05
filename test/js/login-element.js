var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	_ = require('underscore'),
	JSDOM = require('jsdom').JSDOM,
	loginSource = fs.readFileSync(path.join(__dirname, '../../elements/upfront-login/js/upfront_login.js'), 'utf8');

function definition(name, next, context) {
	var start = loginSource.indexOf('var ' + name + ' ='),
		end = loginSource.indexOf('\n\tvar ' + next, start);
	return vm.runInNewContext(loginSource.slice(start, end) + '\n' + name + ';', context);
}

describe('Login element styling', function () {
	it('shows only the selected form part instead of leaking unrelated background and typography controls', function () {
		var config, dom = new JSDOM('<main></main>'), $ = require('jquery')(dom.window),
			upfront = {Settings: {l10n: {login_element: {preset: {}}, global: {views: {}}}},
				mainData: {presetDefaults: {login: {}}}},
			settingsSource = fs.readFileSync(path.join(__dirname, '../../elements/upfront-login/js/preset-settings.js'), 'utf8');
		vm.runInNewContext(settingsSource, {Upfront: upfront, define: function (deps, factory) { config = factory(); }});
		Object.keys(config.stateModules).forEach(function (state) {
			var $state = $('<section class="state_modules"></section>').appendTo('main');
			if (state !== 'Global') $state.addClass('state_settings state_settings_' + state.toLowerCase());
			config.stateModules[state].forEach(function (module) {
				$('<div></div>').addClass(module.options.className || 'settings_module')
					.attr('data-part', module.options.state)
					.append($('<div></div>').addClass(module.options.state + '-field'))
					.appendTo($state);
			});
		});
		$('<div class="state_settings_button_wrapper"><button class="state_settings_button state_settings_button_static"></button></div>')
			.appendTo('main').on('click', 'button', function () {
				$('.state_settings').hide();
				$('.state_settings_static').show();
			});
		var Settings = definition('LoginSettings', 'LoginSettings_Field_DisplayBehavior', {
			_: _, $: $, ElementSettings: {prototype: {events: {}}, extend: function (value) { return value; }},
			LoginSettings_Panel: {}, LoginPresetSettings: config, l10n: {},
			setTimeout: function (callback) { callback(); }
		});
		Settings.$el = $('main');
		['form_wrapper', 'button', 'field_labels', 'input_fields', 'lost_password_text', 'login_trigger', 'logout_link', 'form_wrapper']
			.forEach(function (part) {
				Settings.change_view(part);
				var visible = $('.state_modules > div').filter(function () {
					return $(this).parents().addBack().toArray().every(function (node) {
						return $(node).css('display') !== 'none';
					});
				}).toArray(), expectedState = part + '_settings',
					state = part === 'form_wrapper' ? 'Global' : 'Static';
				assert.deepStrictEqual(Array.from(new Set(visible.map(function (node) {
					return node.getAttribute('data-part');
				}))).sort(), ['global', expectedState].sort(), part);
				assert.strictEqual(visible.length, 1 + config.stateModules[state].filter(function (module) {
					return module.options.state === expectedState;
				}).length, part);
			});
		dom.window.close();
	});

	it('compiles trigger and password-link font settings as independent valid CSS declarations', function () {
		var template = fs.readFileSync(path.join(__dirname, '../../elements/upfront-login/tpl/preset-style.html'), 'utf8'),
			properties = {}, previousSettings = _.templateSettings, previousEmpty = global.empty, css;
		template.replace(/\$properties\['([^']+)'\]/g, function (match, key) { properties[key] = ''; });
		Object.assign(properties, {
			id: 'custom-login',
			login_trigger_use_typography: 'yes', login_trigger_font_size: 22, login_trigger_weight: 700,
			hover_lost_password_text_use_typography: 'yes', hover_lost_password_text_font_size: 18,
			hover_lost_password_text_weight: 600, focus_field_labels_use_typography: 'yes',
			focus_field_labels_color: '#123456'
		});
		try {
			global.empty = function (value) { return !value; };
			_.templateSettings = {evaluate: /<\?php (.+?) \?>/g, interpolate: /<\?php echo (.+?) \?>/g};
			css = _.template(template)({properties: properties, $properties: properties});
		} finally {
			_.templateSettings = previousSettings;
			if (typeof previousEmpty === 'undefined') delete global.empty;
			else global.empty = previousEmpty;
		}
		var dom = new JSDOM('<style>' + css + '</style>'),
			rules = Array.from(dom.window.document.styleSheets[0].cssRules),
			trigger = rules.find(function (rule) { return rule.selectorText.indexOf('.upfront_login-trigger') !== -1; }),
			password = rules.find(function (rule) { return rule.selectorText.indexOf('.login-lostpassword:hover') !== -1; }),
			label = rules.find(function (rule) { return rule.selectorText.indexOf('p:focus-within label') !== -1; });
		assert.strictEqual(trigger.style.getPropertyValue('font-size'), '22px');
		assert.strictEqual(trigger.style.getPropertyValue('font-weight'), '700');
		assert.strictEqual(password.style.getPropertyValue('font-size'), '18px');
		assert.strictEqual(password.style.getPropertyValue('font-weight'), '600');
		assert.strictEqual(label.style.color, 'rgb(18, 52, 86)');
		dom.window.close();
	});

	it('keeps default labels and the submit button visually consistent in editor and frontend', function () {
		var publicCss = fs.readFileSync(path.join(__dirname, '../../elements/upfront-login/css/public.css'), 'utf8'),
			editorCss = fs.readFileSync(path.join(__dirname, '../../elements/upfront-login/css/edit.css'), 'utf8'),
			dom = new JSDOM('<style>' + editorCss + publicCss + '</style><div class="upfront-output-upfront-login_element"><div class="upfront_login">' +
				'<div class="upfront_login-form"><form id="loginform"><p class="login-name">' +
				'<label>Username</label><input class="upfront-input-labels" type="text" value="Username">' +
				'</p><p class="login-submit">' +
				'<input class="button-primary" type="submit" value="Anmelden">' +
				'<input class="upfront-input-labels" type="text" value="Anmelden">' +
				'</p></form></div></div></div>'),
			inputs = dom.window.document.querySelectorAll('.login-submit input'),
			frontend = dom.window.getComputedStyle(inputs[0]), editor = dom.window.getComputedStyle(inputs[1]);
		['background-color', 'color', 'font-weight', 'line-height', 'min-height', 'padding', 'border-radius']
			.forEach(function (property) {
				assert.strictEqual(editor.getPropertyValue(property), frontend.getPropertyValue(property), property);
			});
		assert.strictEqual(frontend.backgroundColor, 'rgb(37, 99, 235)');
		assert.strictEqual(frontend.minHeight, '44px');
		var nativeLabel = dom.window.getComputedStyle(dom.window.document.querySelector('label')),
			editableLabel = dom.window.getComputedStyle(dom.window.document.querySelector('.login-name input'));
		['font-size', 'font-weight', 'line-height', 'margin-bottom', 'display'].forEach(function (property) {
			assert.strictEqual(editableLabel.getPropertyValue(property), nativeLabel.getPropertyValue(property), property);
		});
		dom.window.close();
	});

	it('preserves quotes in editable labels and clears dropdown stacking when switching to an inline form', function () {
		var dom = new JSDOM('<div class="upfront-objects_container"><div class="login-object">' +
				'<form id="loginform"><p><label for="user_login"></label><input id="user_login"></p>' +
				'<p class="login-submit"><input class="button-primary" type="submit"></p></form></div></div>'),
			$ = require('jquery')(dom.window), label = 'Name "oder" E-Mail', values = {style: 'click'};
		$.fn.ueditor = function () { return this; };
		$('label').text(label);
		var View = definition('LoginView', 'Login_Fields_FieldAppearance_Icon_Image', {
			$: $, _: _, Upfront: {Views: {ObjectView: {extend: function (value) { return value; }}},
				Application: {user_can_modify_layout: function () { return true; }}}
		});
		View.$el = $('.login-object');
		View.model = {
			get_property_value_by_name: function (key) { return values[key]; },
			set_property: function (key, value) { values[key] = value; }
		};
		View.delegateEvents = function () {};
		View.on_render();
		assert.strictEqual($('p:first .upfront-input-labels').val(), label);
		$('p:first .upfront-input-labels').val('Geänderter "Name"').trigger('change');
		assert.strictEqual(values.username_label, 'Geänderter "Name"');
		assert.strictEqual($('.upfront-objects_container')[0].style.zIndex, '3000');
		values.style = 'form';
		View.on_render();
		assert.strictEqual($('.upfront-objects_container')[0].style.zIndex, '');
		dom.window.close();
	});
});
