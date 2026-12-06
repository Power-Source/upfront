var assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'),
	_ = require('underscore'), JSDOM = require('jsdom').JSDOM;

function fixture(bootstrapping) {
	var window = new JSDOM('<main id="page"></main><aside id="sidebar-ui"></aside>').window,
		$ = require('jquery')(window), sequence = 0, pending = [], nativeStarts = 0;
	function on(names, callback, context) {
		var target = this;
		names.split(' ').forEach(function (name) { (target.handlers[name] || (target.handlers[name] = [])).push({callback: callback, context: context}); });
	}
	function trigger(name) {
		var args = Array.prototype.slice.call(arguments, 1);
		(this.handlers[name] || []).slice().forEach(function (item) { item.callback.apply(item.context, args); });
	}
	function off(context) {
		var target = this;
		Object.keys(this.handlers).forEach(function (name) { target.handlers[name] = target.handlers[name].filter(function (item) { return item.context !== context; }); });
	}
	function View(options) {
		this.options = options || {}; this.model = this.options.model; this.cid = 'section-' + ++sequence;
		this.$el = $('<' + (this.tagName || 'div') + '>');
		if (typeof this.className === 'string') this.$el.addClass(this.className);
		this.el = this.$el[0]; this.handlers = {}; this.listening = [];
		if (this.initialize) this.initialize(this.options);
	}
	View.extend = function (definition) {
		var Parent = this, Child = function (options) { Parent.call(this, options); };
		Child.prototype = Object.create(Parent.prototype); Object.assign(Child.prototype, definition); Child.extend = Parent.extend;
		return Child;
	};
	Object.assign(View.prototype, {
		on: on, trigger: trigger, off: off,
		listenTo: function (target, names, callback) { target.on(names, callback, this); this.listening.push(target); },
		stopListening: function (target) {
			var me = this;
			this.listening = this.listening.filter(function (item) { if (!target || target === item) { item.off(me); return false; } return true; });
		},
		remove: function () { this.stopListening(); this.$el.remove(); }
	});
	function Model(data) { this.data = data; }
	Object.assign(Model.prototype, {
		get: function (name) { return this.data[name]; },
		set: function (values) { Object.assign(this.data, values); },
		get_property_value_by_name: function (name) { var property = this.data.properties.find(function (item) { return item.name === name; }); return property && property.value; },
		set_property: function (name, value) {
			var property = this.data.properties.find(function (item) { return item.name === name; });
			if (property) property.value = value; else this.data.properties.push({name: name, value: value});
		},
		get_wrapper_id: function () { return this.get_property_value_by_name('wrapper_id'); }
	});
	function collection(render) {
		var items = [];
		return {
			get length() { return items.length; },
			add: function (model) {
				items.push(model);
				if (render) $('<div class="upfront-module-group" style="width:160px;height:80px"></div>')
					.attr({'data-shadow': model.get('shadow'), id: model.get_property_value_by_name('element_id')})
					.on('mousedown', function () { nativeStarts++; }).appendTo('main');
			},
			remove: function (model) { items = items.filter(function (item) { return item !== model; }); if (render) $('[data-shadow="' + model.get('shadow') + '"]').remove(); },
			find: function (callback) { return items.find(callback); }, forEach: function (callback) { items.forEach(callback); },
			get_by_wrapper_id: function (id) { return items.find(function (item) { return item.get_wrapper_id() === id; }); }
		};
	}
	var modules = collection(true), wrappers = collection(false),
		shadow = {get: function (name) { return name === 'modules' ? modules : wrappers; }},
		regions = {get_by_name: function () { return shadow; }},
		layout = {get: function () { return regions; }},
		upfront = {
			Application: {layout: bootstrapping ? {} : {get: layout.get}}, Events: {handlers: {}, on: on, off: off, trigger: trigger},
			plugins: {isForbiddenByPlugin: function () { return true; }},
			Settings: {LayoutEditor: {Selectors: {main: '#page'}}, l10n: {global: {views: {groups_tab: 'Gruppen'}}}},
			Models: {ModuleGroup: Model, Wrapper: Model},
			Util: {
				model_to_json: function (data) { return JSON.parse(JSON.stringify(data)); },
				get_unique_id: function (prefix) { return prefix + '-' + ++sequence; },
				preg_quote: function (text) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
			},
			Behaviors: {}
		};
	function load(file, dependencies) {
		var result;
		vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../scripts/upfront/', file), 'utf8'), {
			define: function (deps, factory) { result = (factory || deps).apply(null, dependencies || []); },
			jQuery: $, _: _, Backbone: {View: View}, Upfront: upfront, window: window, document: window.document,
			setTimeout: function () {}, clearTimeout: function () {}
		});
		return result;
	}
	upfront.Behaviors.LayoutEditor = load('behaviors/layout-editor.js');
	upfront.Behaviors.LayoutEditor._global_group_models = function () { return []; };
	upfront.Behaviors.LayoutEditor._global_group_request = function () { var request = $.Deferred(); pending.push(request); return request.promise(); };
	var base = 'upfront-views-editor/sidebar/',
		Section = load(base + 'sidebar-panel-settings-section.js'),
		LayoutSection = load(base + 'sidebar-panel-settings-section-layout-elements.js', [Section]),
		Element = load(base + 'draggable-element.js'),
		Groups = load(base + 'sidebar-panel-settings-section-groups.js', [LayoutSection, Element]),
		PanelBase = View.extend({
			get_section: function (name) { return this.sections.find(function (section) { return section.get_name() === name; }); },
			render: function () {
				var panel = this;
				this.$el.html('<ul class="sidebar-panel-tabspane"></ul><div class="sidebar-panel-content"></div>');
				this.sections.each(function (section) {
					section.render();
					panel.$el.find('ul').append($('<li class="sidebar-panel-tab">').attr('data-target', section.cid).text(section.get_title()));
					panel.$el.find('.sidebar-panel-content').append($('<div class="sidebar-tab-content">').attr('id', section.cid).append(section.el));
				});
				this.on_render();
			}
		}),
		Panel = load(base + 'sidebar-panel-draggable-elements.js', [PanelBase, LayoutSection,
			LayoutSection.extend({get_name: function () { return 'data'; }}),
			LayoutSection.extend({get_name: function () { return 'plugins'; }}), Groups]),
		panel = new Panel({model: layout});
	panel.reset_modules = panel._reset_modules.bind(panel);
	panel.get_section('layout').elements = _([{
		shadow_id: 'text', draggable: false,
		add_element: function () { var model = new Model({properties: [{name: 'element_id', value: 'text'}], shadow: 'text'}); modules.add(model); }
	}]);
	panel.remove();
	panel.$el.appendTo('#sidebar-ui'); panel.render();
	return {window: window, $: $, panel: panel, layout: layout, pending: pending, modules: modules, wrappers: wrappers, upfront: upfront, View: View, load: load, nativeStarts: function () { return nativeStarts; }};
}

function definition() {
	return {id: 'shared-actions', name: 'Kontakt "Moin"', columns: 12, hash: 'saved-hash', data: {
		properties: [{name: 'element_id', value: 'source-group'}, {name: 'wrapper_id', value: 'source-wrapper'}, {name: 'class', value: 'portal-card'}, {name: 'preset', value: 'portal-card'}],
		modules: [{properties: [{name: 'element_id', value: 'source-button'}], objects: []}], wrappers: []
	}};
}

describe('Native global-groups sidebar', function () {
	it('keeps grouping beside responsive controls synchronized across editor modes and rerenders', function () {
		this.timeout(10000);
		var f = fixture(), editor = f.upfront.Behaviors.LayoutEditor, mode = 'layout',
			Dummy = f.View.extend({render: function () {}}),
			Command = f.View.extend({tagName: 'li', events: {click: 'on_click'}}),
			Responsive = Command.extend({className: 'command-create-responsive-layouts', render: function () { this.$el.text('Responsive'); }}),
			CommandList = f.View.extend({
				render: function () { this.$el.empty(); this.commands.each(this.add_command, this); },
				add_command: function (command) { command.remove(); command.render(); this.$el.append(command.el); }
			}),
			commands = {Command: Command, Commands: CommandList}, breakpoint = {handlers: {}, on: f.upfront.Events.on, off: f.upfront.Events.off},
			Sidebar, sidebar, control, toggle, button;
		['Undo', 'Redo', 'ToggleGrid', 'Trash', 'SaveLayout', 'PreviewLayout', 'Logo', 'Menu', 'StopResponsiveMode', 'BreakpointDropdown', 'AddCustomBreakpoint'].forEach(function (name) {
			commands['Command_' + name] = Dummy;
		});
		f.upfront.Settings.l10n.global.views.selection_mode = 'Auswahlmodus';
		f.upfront.Settings.l10n.global.views.selection_mode_grouping = 'Gruppierung';
		f.upfront.Settings.l10n.global.views.selection_mode_hint = 'Umschalt-Klick oder Umschalt-Ziehen';
		f.upfront.Settings.Application = {NO_SAVE: true, PERMS: {OPTIONS: false, REVISIONS: false}, MODE: {CONTENT: 'content', RESPONSIVE: 'responsive'}};
		f.upfront.Settings.Debug = {dev: false};
		f.upfront.Application.user_can_modify_layout = function () { return true; };
		f.upfront.Application.user_can = function () { return true; };
		f.upfront.Application.get_current = function () { return mode; };
		f.upfront.data = {currentUser: {}};
		f.upfront.plugins.call = function (name, args) {
			if (name === 'insert-responsive-buttons') args.commands.push(new Responsive());
			return {};
		};
		Sidebar = f.load('upfront-views-editor/sidebar.js', [Dummy, Dummy, commands, Dummy, Dummy, Dummy,
			{storage: {get_breakpoints: function () { return breakpoint; }}}, Dummy, Dummy, {}]).Sidebar;
		sidebar = new Sidebar({model: f.layout});
		sidebar.sidebar_commands.responsive.render = function () {};
		sidebar.render();
		control = sidebar.sidebar_commands.control;
		toggle = control.commands.find(function (item) { return item.className === 'command-touch-selection'; });
		button = function () { return sidebar.$el.find('.upfront-selection-mode-toggle'); };
		assert.strictEqual(f.panel.$el.find('.upfront-selection-mode-toggle').length, 0);
		assert.strictEqual(button().text(), 'Gruppierung');
		assert.strictEqual(button().attr('aria-pressed'), 'false');
		assert.strictEqual(button().parent().prev().hasClass('command-create-responsive-layouts'), true);
		toggle.on_click({preventDefault: function () {}});
		assert.strictEqual(editor.selection_mode, true);
		assert.strictEqual(button().attr('aria-pressed'), 'true');
		sidebar.render();
		assert.strictEqual(button().attr('aria-pressed'), 'true');
		mode = 'responsive';
		sidebar.render();
		assert.strictEqual(button().attr('aria-pressed'), 'true');
		toggle = sidebar.sidebar_commands.responsive_control.commands.find(function (item) { return item.className === 'command-touch-selection'; });
		toggle.on_click({preventDefault: function () {}});
		assert.strictEqual(editor.selection_mode, false);
		assert.strictEqual(button().attr('aria-pressed'), 'false');
		mode = 'layout';
		sidebar.render();
		assert.strictEqual(button().attr('aria-pressed'), 'false');
		f.upfront.plugins.isForbiddenByPlugin = function () { return false; };
		f.upfront.plugins.call = function () { return {}; };
		commands.Command_StartResponsiveMode = Responsive;
		var nativeSidebar = new Sidebar({model: f.layout});
		nativeSidebar.render();
		assert.strictEqual(nativeSidebar.$el.find('.upfront-selection-mode-toggle').length, 1);
		assert.strictEqual(nativeSidebar.$el.find('.upfront-selection-mode-toggle').parent().prev().hasClass('command-create-responsive-layouts'), true);
		f.upfront.Application.user_can_modify_layout = function () { return false; };
		var restrictedSidebar = new Sidebar({model: f.layout});
		restrictedSidebar.render();
		assert.strictEqual(restrictedSidebar.$el.find('.upfront-selection-mode-toggle').length, 0);
		f.window.close();
	});

	it('waits for the Builder to replace its raw bootstrap layout before loading shared groups', function () {
		var f = fixture(true);
		assert.strictEqual(f.pending.length, 0);
		f.upfront.Application.layout = {get: f.layout.get};
		f.upfront.Events.trigger('upfront:layout:loaded');
		f.pending.shift().resolve({data: {groups: [definition()]}});
		assert.strictEqual(f.panel.get_section('groups').elements.size(), 1);
		f.window.close();
	});

	it('shows the groups tab only after creation and starts the existing shadow drag with unique linked group data', function () {
		var f = fixture(), section = f.panel.get_section('groups'),
			tab = f.$('[data-target="' + section.cid + '"]');
		f.pending.shift().resolve({data: {groups: []}});
		assert.strictEqual(tab.css('display'), 'none');
		f.upfront.Events.trigger('global:groups:changed');
		f.pending.shift().resolve({data: {groups: [definition()]}});
		assert.notStrictEqual(tab.css('display'), 'none');
		assert.strictEqual(tab.text(), 'Gruppen');
		var element = section.elements.first(), group = f.modules.find(function (model) { return model.get('shadow') === element.shadow_id; });
		assert.strictEqual(element.$el.text(), 'Kontakt "Moin"');
		assert.strictEqual(group.get_property_value_by_name('global_group_id'), 'shared-actions');
		assert.strictEqual(group.get_property_value_by_name('global_group_hash'), 'saved-hash');
		assert.notStrictEqual(group.get_property_value_by_name('element_id'), 'source-group');
		assert.notStrictEqual(group.get('modules')[0].properties[0].value, 'source-button');
		assert.strictEqual(f.wrappers.get_by_wrapper_id(group.get_wrapper_id()).get_property_value_by_name('class'), 'clr c12');
		element.$el.trigger(f.$.Event('mousedown', {pageX: 100, pageY: 100}));
		assert.strictEqual(f.nativeStarts(), 1);
		f.window.close();
	});

	it('replaces library shadows instead of accumulating copies when shared definitions refresh', function () {
		var f = fixture();
		f.pending.shift().resolve({data: {groups: [definition()]}});
		assert.strictEqual(f.modules.length, 2);
		f.upfront.Events.trigger('command:layout:save_success');
		var updated = definition(); updated.name = 'Aktualisierte Gruppe';
		f.pending.shift().resolve({data: {groups: [updated]}});
		assert.strictEqual(f.modules.length, 2);
		assert.strictEqual(f.panel.get_section('groups').elements.first().$el.text(), 'Aktualisierte Gruppe');
		assert.strictEqual(f.wrappers.length, 1);
		f.window.close();
	});

	it('refreshes again when a shared source changes while its previous library request is still in flight', function () {
		var f = fixture();
		f.upfront.Events.trigger('global:groups:changed');
		assert.strictEqual(f.pending.length, 1);
		f.pending.shift().resolve({data: {groups: [definition()]}});
		assert.strictEqual(f.pending.length, 1);
		var renamed = definition(); renamed.name = 'Neuer Name';
		f.pending.shift().resolve({data: {groups: [renamed]}});
		assert.strictEqual(f.panel.get_section('groups').elements.first().$el.text(), 'Neuer Name');
		assert.strictEqual(f.modules.length, 2);
		f.window.close();
	});
});
