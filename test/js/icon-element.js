var assert = require('assert'),
	childProcess = require('child_process'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	JSDOM = require('jsdom').JSDOM,
	_ = require('underscore');

var root = path.join(__dirname, '../..');

function php(script) {
	return childProcess.execFileSync('php', ['-r', script], {cwd: root, encoding: 'utf8'});
}

function loadElement() {
	var dom = new JSDOM('<!doctype html><body></body>'),
		$ = require('jquery')(dom.window),
		definition,
		presetCall,
		icons = JSON.parse(php([
			'class Upfront_Server {}',
			'function __($s, $domain) { return $s; }',
			'require "library/servers/class_upfront_javascript_main.php";',
			'$method = new ReflectionMethod("Upfront_JavascriptMain", "_get_builtin_font_icons");',
			'$method->setAccessible(true);',
			'echo json_encode($method->invoke(new Upfront_JavascriptMain()));'
		].join(' ')));

	function Base(options) {
		options = options || {};
		this.options = options;
		this.model = options.model;
		this.$el = $('<div>');
		if (this.initialize) this.initialize(options);
	}
	Base.prototype.initialize = function () {};
	Base.prototype.on = function (name, callback, context) {
		this.eventsByName = this.eventsByName || {};
		this.eventsByName[name] = this.eventsByName[name] || [];
		this.eventsByName[name].push({callback: callback, context: context});
	};
	Base.prototype.trigger = function (name, value) {
		_.each((this.eventsByName || {})[name], function (listener) {
			listener.callback.call(listener.context, value);
		});
	};
	Base.prototype.listenTo = function (target, name, callback) { target.on(name, callback, this); };
	Base.prototype.cleanUp = function () {};
	Base.prototype.$ = function (selector) { return this.$el.find(selector); };
	Base.extend = function (props) {
		var Parent = this;
		function Child() { Parent.apply(this, arguments); }
		Child.prototype = Object.create(Parent.prototype);
		_.extend(Child.prototype, props);
		Child.prototype.constructor = Child;
		Child.__super__ = Parent.prototype;
		Child.extend = Parent.extend;
		return Child;
	};

	var ObjectModel = Base.extend({
		initialize: function () { this.values = {}; this.init(); },
		init_properties: function (properties) { _.defaults(this.values, properties); },
		get_property_value_by_name: function (name) { return this.values[name]; }
	});
	var Field = Base.extend({
		initialize: function (options) {
			this.property_name = options.property;
			var model = this.model, name = this.property_name;
			this.property = {
				get: function () { return model.values[name]; },
				set: function (data) { model.values[name] = data.value; }
			};
		},
		get_field_name: function () { return this.property_name; },
		get_field: function () { return this.$el.find('[name="' + this.get_field_name() + '"]'); },
		get_saved_value: function () { return this.model.get_property_value_by_name(this.property_name); },
		get_value: function () { return this.get_field().val(); }
	});
	var Item = function (options) { this.fields = options.fields; };
	var upfront = {
		Settings: {l10n: {icon_element: {
			name: 'Icon', builtin_icons: 'Theme-Icons', custom_icons: 'Custom', invalid: 'Invalid'
		}}},
		data: {uicon: {defaults: {
			id_slug: 'uicon', type: 'UiconModel', icon: 'b:~', icon_size: 64,
			icon_alignment: 'center', icon_label: ''
		}}},
		mainData: {
			font_icons: ['A'], additional_font_icons: icons,
			presetDefaults: {icon: {id: 'default'}}
		},
		Util: {
			get_unique_id: function (prefix) { return prefix + '-1'; },
			height_to_row: function (height) { return height; }
		},
		Models: {ObjectModel: ObjectModel, Module: function (data) { this.data = data; }},
		Views: {
			ObjectView: Base,
			Editor: {Sidebar: {Element: Base}, Field: {
				Field: Field, Text: Field, Number: Field, Select: Field
			}, Settings: {Item: Item}}
		},
		Application: {LayoutEditor: {
			add_object: function (name, value) { definition = value; }
		}}
	};
	var SettingsItem;
	vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/upfront/upfront-views-editor/settings/settings-item.js'), 'utf8'), {
		_: _, jQuery: $, Backbone: {View: Base},
		Upfront: {Settings: {l10n: {global: {views: {}}}}},
		define: function (deps, factory) { SettingsItem = factory(); }
	});

	vm.runInNewContext(fs.readFileSync(path.join(root, 'elements/upfront-icon/js/uicon.js'), 'utf8'), {
		_: _, jQuery: $, Upfront: upfront, setTimeout: setTimeout,
		define: function (deps, factory) {
			factory(Base, Base, {generatePresetsToPage: function (name) { presetCall = name; }}, 'template');
		}
	});
	return {dom: dom, $: $, upfront: upfront, definition: definition, presetCall: presetCall, SettingsItem: SettingsItem};
}

function renderPhp(properties) {
	var script = [
		'class Upfront_Object {',
		'private $props;',
		'function __construct($p) { $this->props = array_merge(Upfront_UiconView::default_properties(), $p); }',
		'protected function _get_property($name) { return $this->props[$name]; }',
		'}',
		'function esc_attr($s) { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8"); }',
		'function esc_html($s) { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8"); }',
		'function esc_html__($s, $domain) { return esc_html($s); }',
		'require "elements/upfront-icon/lib/class_upfront_icon_view.php";',
		'$view = new Upfront_UiconView(json_decode(' + JSON.stringify(JSON.stringify(properties)) + ', true));',
		'echo $view->get_markup();'
	].join(' ');
	return php(script);
}

describe('Icon element', function () {
	it('loads the icon module during the normal editor startup', function () {
		var source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-application.js'), 'utf8'),
			start = source.indexOf('app.create_sidebar();'),
			requirements = source.slice(start, source.indexOf('function (objects)', start));
		assert.ok(/["']uicon["']/.test(requirements));
	});

	it('makes CSS editor labels available before editor settings initialize', function () {
		[
			'scripts/upfront/upfront-views-editor/css/css-editor.js',
			'scripts/upfront/preset-settings/preset-css-editor.js'
		].forEach(function (file) {
			var source = fs.readFileSync(path.join(root, file), 'utf8'),
				label = source.match(/UiconModel:\s*\{label:\s*([^,]+),/)[1];
			assert.strictEqual(vm.runInNewContext(label, {
				Upfront: {mainData: {l10n: {icon_element: {name: 'Icon'}}}}
			}), 'Icon');
		});
	});

	it('adds a normal grid module with an object and registers its presets', function () {
		var env = loadElement(),
			element = new env.definition.Element(),
			module;
		element.add_module = function (value) { module = value; };
		element.add_element();
		assert.strictEqual(module.data.objects.length, 1);
		assert.strictEqual(module.data.objects[0].values.type, 'UiconModel');
		assert.ok(module.data.properties.some(function (property) {
			return property.name === 'class' && /\bc6\b/.test(property.value);
		}));
		assert.strictEqual(env.presetCall, 'icon');
		assert.strictEqual(env.definition.Settings.prototype.panels.Appearance.ajaxActionSlug, 'icon');
		env.dom.window.close();
	});

	it('offers all local glyphs and retains the selected font source', function () {
		var env = loadElement(),
			model = new env.definition.Model(),
			panel = new env.definition.Settings.prototype.panels.Settings({model: model}),
			field = panel.settings.value()[0].fields[0];
		env.$('body').append('<style id="active-icon-font"></style>');
		field.render();
		var buttons = field.$('.upfront-icon-picker__button');
		assert.strictEqual(buttons.length, 202);
		var custom = buttons.eq(0), builtin = buttons.eq(1);
		assert.strictEqual(custom.find('span').hasClass('upfront-builtin-font-icon'), false);
		assert.strictEqual(builtin.find('span').hasClass('upfront-builtin-font-icon'), true);
		field.selectIcon({currentTarget: custom[0]});
		assert.strictEqual(field.get_value(), 'a:A');
		field.selectIcon({currentTarget: builtin[0]});
		assert.strictEqual(field.get_value(), 'b:!');
		assert.strictEqual(builtin.attr('aria-pressed'), 'true');
		assert.strictEqual(custom.attr('aria-pressed'), 'false');
		var item = new env.SettingsItem({fields: [field]});
		item.panel = {};
		item.save_fields();
		assert.strictEqual(model.values.icon, 'b:!');
		assert.strictEqual(item.panel.is_changed, true);
		env.dom.window.close();
	});

	it('lets the sidebar scrollbar leave wheel events to a scrollable icon list', function () {
		var env = loadElement(),
			model = new env.definition.Model(),
			panel = new env.definition.Settings.prototype.panels.Settings({model: model}),
			field = panel.settings.value()[0].fields[0],
			wrapper = env.dom.window.document.createElement('div'),
			querySelector = wrapper.querySelector.bind(wrapper),
			grid, event;

		field.render();
		wrapper.appendChild(field.$el[0]);
		env.dom.window.document.body.appendChild(wrapper);
		grid = field.$('.upfront-icon-picker__grid')[0];
		grid.style.overflow = 'auto';
		Object.defineProperty(grid, 'clientHeight', {value: 240});
		Object.defineProperty(grid, 'scrollHeight', {value: 1000});
		Object.defineProperty(wrapper, 'clientHeight', {value: 500});
		Object.defineProperty(wrapper, 'scrollHeight', {value: 1000});
		grid.scrollTop = 100;
		wrapper.querySelector = function (selector) {
			if (selector === 'textarea:hover, select[multiple]:hover, .ps-child:hover') {
				return querySelector('.ps-child');
			}
			return querySelector(selector);
		};
		vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/perfect-scrollbar/perfect-scrollbar-library.js'), 'utf8'), {
			window: env.dom.window,
			document: env.dom.window.document,
			navigator: env.dom.window.navigator,
			getComputedStyle: env.dom.window.getComputedStyle.bind(env.dom.window)
		});
		env.dom.window.PerfectScrollbar.initialize(wrapper);
		event = new env.dom.window.WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY: 100});
		grid.dispatchEvent(event);
		assert.strictEqual(event.defaultPrevented, false);
		assert.strictEqual(wrapper.scrollTop, 0);
		grid.classList.remove('ps-child');
		event = new env.dom.window.WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY: 100});
		grid.dispatchEvent(event);
		assert.strictEqual(event.defaultPrevented, true);
		env.dom.window.PerfectScrollbar.destroy(wrapper);
		env.dom.window.close();
	});

	it('renders matching safe markup for saved local and custom glyphs', function () {
		var env = loadElement(),
			model = new env.definition.Model(),
			view = new env.definition.View({model: model}),
			properties = {icon: 'b:"', icon_size: 80, icon_alignment: 'right', icon_label: 'A "symbol" & more'},
			editor, frontend;
		_.extend(model.values, properties);
		editor = env.$(view.get_content_markup());
		frontend = env.$(renderPhp(properties));
		[editor, frontend].forEach(function (element) {
			assert.ok(element.hasClass('upfront-icon-align-right'));
			assert.ok(element.attr('style').indexOf('80px') !== -1);
			assert.strictEqual(element.find('span').text(), '"');
			assert.strictEqual(element.find('span').attr('aria-label'), properties.icon_label);
			assert.ok(element.find('span').hasClass('upfront-builtin-font-icon'));
		});
		properties.icon = 'a:A';
		properties.icon_label = '';
		_.extend(model.values, properties);
		[env.$(view.get_content_markup()), env.$(renderPhp(properties))].forEach(function (element) {
			assert.strictEqual(element.find('span').hasClass('upfront-builtin-font-icon'), false);
			assert.strictEqual(element.find('span').attr('aria-hidden'), 'true');
		});
		env.dom.window.close();
	});

	it('previews icon choices immediately, restores them on cancel, and keeps saved choices', function () {
		var env = loadElement(),
			model = new env.definition.Model(),
			view = new env.definition.View({model: model}),
			Panel = env.definition.Settings.prototype.panels.Settings,
			panel = new Panel({model: model}),
			field = panel.settings.value()[0].fields[0];
		env.$('body').append('<style id="active-icon-font"></style>');
		view.$el.html(view.get_content_markup());
		field.render();

		var custom = field.$('.upfront-icon-picker__button').eq(0),
			builtin = field.$('.upfront-icon-picker__button').eq(1);
		field.selectIcon({currentTarget: custom[0]});
		assert.strictEqual(view.$('.upfront-icon-glyph').text(), 'A');
		assert.strictEqual(view.$('.upfront-icon-glyph').hasClass('upfront-builtin-font-icon'), false);
		assert.strictEqual(model.values.icon, 'b:~');
		assert.strictEqual(env.$(view.get_content_markup()).find('span').text(), 'A');
		panel.cleanUp();
		assert.strictEqual(view.$('.upfront-icon-glyph').text(), '~');
		assert.strictEqual(view.$('.upfront-icon-glyph').hasClass('upfront-builtin-font-icon'), true);

		field.selectIcon({currentTarget: builtin[0]});
		var item = new env.SettingsItem({fields: [field]});
		item.panel = {};
		item.save_fields();
		panel.cleanUp();
		assert.strictEqual(model.values.icon, 'b:!');
		assert.strictEqual(view.$('.upfront-icon-glyph').text(), '!');
		assert.strictEqual(builtin.attr('aria-pressed'), 'true');
		env.dom.window.close();
	});

	it('rejects invalid stored glyphs instead of interpreting them as markup', function () {
		var env = loadElement(),
			model = new env.definition.Model(),
			view = new env.definition.View({model: model});
		model.values.icon = 'b:<script>';
		assert.ok(view.get_content_markup().indexOf('Invalid') !== -1);
		assert.ok(renderPhp({icon: 'b:<script>'}).indexOf('<script>') === -1);
		env.dom.window.close();
	});

	it('resets deleted icon presets on the element and its breakpoints', function () {
		var source = fs.readFileSync(path.join(root, 'scripts/upfront/upfront-views.js'), 'utf8'),
			start = source.indexOf('on_preset_deleted: function(element, preset)'),
			end = source.indexOf('\n\t\t\t},', start),
			handler = vm.runInNewContext('(' + source.slice(start + 'on_preset_deleted: '.length, end) + '\n})', {
				_: _, Upfront: {Views: {breakpoints_storage: {get_breakpoints: function () {
					return {get_enabled: function () { return [{id: 'mobile'}]; }};
				}}}}
			}),
			values = {type: 'UiconModel', preset: 'custom', breakpoint_presets: {mobile: {preset: 'custom'}}},
			renders = 0,
			view = {
				model: {
					get_property_value_by_name: function (name) { return values[name]; },
					set_property: function (name, value) { values[name] = value; }
				},
				render: function () { renders++; }
			};
		handler.call(view, 'icon', {id: 'custom'});
		assert.strictEqual(values.preset, 'default');
		assert.strictEqual(values.breakpoint_presets.mobile.preset, 'default');
		assert.strictEqual(renders, 1);
	});

	it('produces preset colors for editor and front-end selectors', function () {
		var source = fs.readFileSync(path.join(root, 'elements/upfront-icon/tpl/preset-style.html'), 'utf8'),
			oldSettings = _.templateSettings,
			oldEmpty = global.empty,
			css;
		try {
			global.empty = function (value) { return !value; };
			_.templateSettings = {evaluate: /<\?php (.+?) \?>/g, interpolate: /<\?php echo (.+?) \?>/g};
			var properties = {
				id: 'custom', 'icon-color': '#123456', 'icon-background': '#abcdef', preset_style: ''
			};
			css = _.template(source)({properties: properties, $properties: properties});
		} finally {
			_.templateSettings = oldSettings;
			if (typeof oldEmpty === 'undefined') delete global.empty;
			else global.empty = oldEmpty;
		}
		assert.ok(css.indexOf('.upfront-object.custom .upfront-icon-content') !== -1);
		assert.ok(css.indexOf('.upfront-output-object.custom .upfront-icon-content') !== -1);
		assert.ok(css.indexOf('color: #123456;') !== -1);
		assert.ok(css.indexOf('background-color: #abcdef;') !== -1);
		var serverCss = php([
			'$properties = array("id" => "custom", "icon-color" => "#123456", "icon-background" => "#abcdef");',
			'include "elements/upfront-icon/tpl/preset-style.html";'
		].join(' '));
		assert.ok(serverCss.indexOf('.upfront-output-object.custom .upfront-icon-content') !== -1);
		assert.ok(serverCss.indexOf('color: #123456;') !== -1);
		assert.ok(serverCss.indexOf('background-color: #abcdef;') !== -1);
	});

	it('retains a translucent preset color in the rendered frontend stylesheet', function () {
		var serverCss = php([
				'$properties = array("id" => "custom", "icon-color" => "rgba(18, 52, 86, 0.4)");',
				'include "elements/upfront-icon/tpl/preset-style.html";'
			].join(' ')),
			dom = new JSDOM('<style>' + serverCss + '</style><div id="page"><div class="upfront-output-object custom"><span class="upfront-icon-content">X</span></div></div>');
		try {
			assert.strictEqual(dom.window.getComputedStyle(dom.window.document.querySelector('.upfront-icon-content')).color, 'rgba(18, 52, 86, 0.4)');
		} finally {
			dom.window.close();
		}
	});

	it('uses visible default colors and retains saved icon presets in frontend output', function () {
		var containerSource = fs.readFileSync(path.join(root, 'library/output/class_upfront_container.php'), 'utf8'),
			serverNames = _.uniq((containerSource.match(/Upfront_\w+_Presets_Server::get_instance/g) || []).map(function (match) {
				return match.replace('::get_instance', '');
			})).filter(function (name) { return name !== 'Upfront_Icon_Presets_Server'; }),
			script = [
				'class Upfront_Server { protected function __construct() {} }',
				'class Upfront_Entity {}',
				'class Upfront { static function get_root_dir() { return getcwd(); } }',
				'class Upfront_Plugin_Presets_Server {}',
				'class Upfront_PresetServer_Registry { static function get_instance() { return new self; } function set($name, $server) {} function get_all() { return array(); } }',
				'class Upfront_Permissions { const BOOT = 1; const SAVE = 2; static function current($permission) { return false; } }',
				'class Upfront_Cache_Utils { static $value = "[]"; static function get_option($key, $default = false) { return self::$value; } }',
				'class Upfront_ChildTheme { static function get_settings() { return false; } }',
				'function get_stylesheet() { return "test"; }',
				'function get_stylesheet_directory_uri() { return "http://example.test"; }',
				'function __($value, $domain) { return $value; }',
				'function add_filter() {}',
				'function apply_filters($name, $value) { return $value; }',
				'require "library/servers/class_upfront_presets_server.php";',
				'require "elements/upfront-icon/lib/class_upfront_icon_presets_server.php";',
				serverNames.map(function (name) {
					return 'class ' + name + ' { static function get_instance() { return new self; } function get_presets_ids() { return array(); } }';
				}).join(' '),
				'require "library/output/class_upfront_container.php";',
				'class TestContainer extends Upfront_Container {}',
				'Upfront_Icon_Presets_Server::serve();',
				'$server = Upfront_Icon_Presets_Server::get_instance();',
				'$defaults = json_decode($server->get_presets_javascript_server(), true);',
				'$default_css = $server->get_presets_styles();',
				'Upfront_Cache_Utils::$value = json_encode(array(array("id" => "custom", "icon-color" => "#123456", "icon-background" => "#abcdef")));',
				'$presets = json_decode($server->get_presets_javascript_server(), true);',
				'$container = new TestContainer();',
				'$custom_id = $container->preset_exist("custom", "UiconModel");',
				'$missing_id = $container->preset_exist("missing", "UiconModel");',
				'$custom_css = $server->get_presets_styles();',
				'Upfront_Cache_Utils::$value = json_encode(array(array("id" => "default", "icon-color" => "#fedcba", "icon-background" => "")));',
				'$saved_default = json_decode($server->get_presets_javascript_server(), true);',
				'echo json_encode(array($defaults, $default_css, $presets, $custom_id, $missing_id, $custom_css, $saved_default, $server->get_presets_styles()));'
			].join(' '),
			result = JSON.parse(php(script));
		assert.strictEqual(result[0][0]['icon-color'], 'rgb(0, 0, 0)');
		assert.strictEqual(result[0][0]['icon-background'], 'rgba(0, 0, 0, 0)');
		assert.ok(result[1].includes('color: rgb(0, 0, 0)'));
		assert.ok(result[1].includes('background-color: rgba(0, 0, 0, 0)'));
		assert.strictEqual(result[2][0].id, 'default');
		assert.strictEqual(result[2][1]['icon-color'], '#123456');
		assert.strictEqual(result[3], 'custom');
		assert.strictEqual(result[4], 'default');
		assert.ok(result[5].includes('color: #123456'));
		assert.ok(result[5].includes('background-color: #abcdef'));
		assert.strictEqual(result[6][0]['icon-color'], '#fedcba');
		assert.strictEqual(result[6][0]['icon-background'], '');
		assert.ok(result[7].includes('color: #fedcba'));
	});

	it('loads exported theme icon presets through the native editor and frontend paths', function () {
		var script = [
			'interface IUpfront_Server {}',
			'class Upfront_Server { protected function __construct() {} }',
			'class Upfront { static function get_root_dir() { return getcwd(); } }',
			'class Upfront_Theme_Settings { static $data = array(); function __construct($path) {} function get($key) { return self::$data[$key] ?? null; } }',
			'class Upfront_PresetServer_Registry { static function get_instance() { return new self; } function set($name, $server) {} }',
			'class Upfront_Permissions { const BOOT = 1; const SAVE = 2; static function current($permission) { return false; } }',
			'class Upfront_Cache_Utils { static $value = "[]"; static function get_option($key, $default = false) { return self::$value; } }',
			'$hooks = array();',
			'function add_filter($name, $callback, $priority = 10, $args = 1) { global $hooks; $hooks[$name][] = $callback; }',
			'function add_action() {}',
			'function apply_filters($name, $value, ...$args) { global $hooks; foreach ($hooks[$name] ?? array() as $callback) $value = $callback($value, ...$args); return $value; }',
			'function wp_get_theme() { return (object) array("version" => "1"); }',
			'function get_stylesheet_directory() { return getcwd(); }',
			'function get_stylesheet_directory_uri() { return "http://example.test"; }',
			'function get_stylesheet() { return "test"; }',
			'function __($value, $domain) { return $value; }',
			'require "library/theme/class_upfront_child_theme.php";',
			'class TestChildTheme extends Upfront_ChildTheme { public function __construct() { parent::__construct(); } public function initialize() {} public function get_prefix() { return "test"; } protected function checkMenusExist() {} }',
			'require "library/servers/class_upfront_presets_server.php";',
			'require "elements/upfront-icon/lib/class_upfront_icon_presets_server.php";',
			'Upfront_Theme_Settings::$data["icon_presets"] = json_encode(array(array("id" => "exported", "name" => "Exported", "icon-color" => "#e21d37", "preset_style" => "")));',
			'new TestChildTheme(); Upfront_Icon_Presets_Server::serve();',
			'$server = Upfront_Icon_Presets_Server::get_instance();',
			'$editor = json_decode($server->get_presets_javascript_server(), true);',
			'$frontend = $server->get_presets_styles();',
			'Upfront_Cache_Utils::$value = json_encode(array(array("id" => "override", "name" => "Override", "icon-color" => "#123456")));',
			'$override = $server->get_presets();',
			'echo json_encode(array($editor, $frontend, $override));'
		].join(' '),
			result = JSON.parse(php(script));
		assert.strictEqual(result[0].find(function (preset) { return preset.id === 'exported'; })['icon-color'], '#e21d37');
		assert.ok(result[1].includes('.upfront-output-object.exported .upfront-icon-content'));
		assert.ok(result[1].includes('color: #e21d37'));
		assert.strictEqual(result[2].find(function (preset) { return preset.id === 'override'; })['icon-color'], '#123456');
		assert.strictEqual(result[2].some(function (preset) { return preset.id === 'exported'; }), false);
	});
});
