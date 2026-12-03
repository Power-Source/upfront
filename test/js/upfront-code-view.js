var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm');

function loadCodeView(views) {
	var codeView,
		upfront = {
			Models: {},
			Settings: {
				l10n: {
					code_element: {
						errors: {}
					}
				}
			},
			Views: {
				ObjectView: {
					extend: function (definition) {
						return definition;
					}
				}
			},
			Application: {
				LayoutEditor: {
					add_object: function (name, definition) {
						codeView = definition.View;
					}
				}
			}
		},
		source = fs.readFileSync(path.join(__dirname, '../../elements/upfront-code/js/upfront_code.js'), 'utf8');

	vm.runInNewContext(source, {
		jQuery: function () {
			return {
				append: function () {}
			};
		},
		define: function (dependencies, factory) {
			factory('', views, {}, {});
		},
		require: function () {},
		requirejs: function () {},
		window: {},
		Upfront: upfront,
		setTimeout: function () {}
	});

	return codeView;
}

function createViewInstance(codeView, type) {
	var container = {
			closest: function () { return this; },
			empty: function () { return this; },
			append: function () { return this; }
		},
		instance = Object.create(codeView);
	instance.model = {
		get_property_value_by_name: function () {
			return type;
		}
	};
	instance.$el = container;
	instance.parent_module_view = {
		$el: {
			data: function () { return false; },
			on: function () {}
		}
	};
	instance.create_size_hint = function () {};
	instance.updateControls = function () {};
	instance.update_size_hint = function () {};
	return instance;
}

describe('Upfront code editor mode selection', function () {
	it('shows the mode chooser before loading Ace when no mode is selected', function () {
		var codeView = loadCodeView({}),
			chooserShown = false,
			aceLoadCount = 0,
			instance = createViewInstance(codeView, false);

		instance.render_initial_view = function () {
			chooserShown = true;
		};
		instance.loadAce = function () {
			aceLoadCount++;
		};
		instance.on_render();

		assert.strictEqual(chooserShown, true);
		assert.strictEqual(aceLoadCount, 0);
	});

	it('does not load Ace for third-party embed mode', function () {
		var embedRenderCount = 0,
			EmbedView = function () {
				this.$el = {
					removeClass: function () { return this; }
				};
				this.render = function () {
					embedRenderCount++;
				};
				this.on = function () {};
			},
			codeView = loadCodeView({Embed: EmbedView}),
			instance = createViewInstance(codeView, 'Embed'),
			aceLoadCount = 0;

		instance.loadAce = function () {
			aceLoadCount++;
		};
		instance.render_code_view();

		assert.strictEqual(embedRenderCount, 1);
		assert.strictEqual(aceLoadCount, 0);
	});

	it('loads Ace only after selecting the own-code editor', function () {
		var codeView = loadCodeView({}),
			instance = createViewInstance(codeView, 'Create'),
			aceLoadCount = 0;

		instance.loadAce = function () {
			aceLoadCount++;
		};
		instance.render_code_view();

		assert.strictEqual(aceLoadCount, 1);
	});
});
