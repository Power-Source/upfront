var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	_ = require('underscore'),
	JSDOM = require('jsdom').JSDOM;

function source(file) {
	return fs.readFileSync(path.join(__dirname, '../../scripts/upfront/', file), 'utf8');
}

function fixture() {
	var window = new JSDOM('<main id="page" class="upfront-layout-view"><div class="upfront-grid-layout"></div>' +
			'<div class="upfront-region-side-fixed"><div class="upfront-modules_container"></div></div></main>').window,
		$ = require('jquery')(window), listeners = {}, application = source('upfront-application.js'),
		start = application.indexOf('\tset_gridstate: function'),
		end = application.indexOf('\n\tget_current:', start),
		app = vm.runInNewContext('({' + application.slice(start, end) + '})'),
		l10n = {toggle_grid: 'Toggle grid (Alt + G)', show_grid: 'Simple grid',
			show_technical_grid: 'Technical grid', hide_grid: 'Hide grid'},
		upfront = {
			Settings: {l10n: {global: {views: l10n}}, LayoutEditor: {
				Grid: {size: 24, baseline: 5, column_padding: 15, 'class': 'c'}
			}},
			Application: app,
			Events: {
				on: function (name, callback, context) {
					var bound = callback.bind(context);
					bound.context = context;
					(listeners[name] || (listeners[name] = [])).push(bound);
				},
				off: function (context) {
					Object.keys(listeners).forEach(function (name) {
						listeners[name] = listeners[name].filter(function (callback) { return callback.context !== context; });
					});
				},
				trigger: function (name) { (listeners[name] || []).forEach(function (callback) { callback(); }); }
			},
			Views: {ContextMenuItem: function (options) { Object.assign(this, options); }}
		}, Command, shortcuts, command;
	app.adjust_grid_padding_settings = function () {};
	var templateUnderscore = Object.create(_);
	templateUnderscore.template = function (text, data) {
		return _.template(text, {evaluate: /\{\[([\s\S]+?)\]\}/g, interpolate: /\{\{([\s\S]+?)\}\}/g})(data);
	};
	vm.runInNewContext(source('upfront-views-editor/commands/command-toggle-grid.js'), {
		jQuery: $, _: templateUnderscore, Upfront: upfront,
		define: function (deps, factory) {
			Command = factory({extend: function (definition) {
				function GridCommand() {
					this.$el = $('<li></li>').addClass(this.className).appendTo('body');
					this.render();
				}
				Object.assign(GridCommand.prototype, definition);
				GridCommand.__super__ = {initialize: function () {}};
				GridCommand.prototype.listenTo = function (events, name, callback) { events.on(name, callback, this); };
				GridCommand.prototype.stopListening = function (events) { events.off(this); };
				return GridCommand;
			}}, source('templates/overlay_grid.html'));
		}
	});
	command = new Command();
	vm.runInNewContext(source('behaviors/shortcuts.js'), {
		jQuery: $, document: window.document, Upfront: upfront,
		define: function (value) { shortcuts = value; }
	});
	shortcuts.init();
	var views = source('upfront-views.js'), labelStart = views.indexOf('var mode = Upfront.Application.get_gridmode();'),
		menuStart = views.lastIndexOf('menuitems.push(', labelStart), menuEnd = views.indexOf('\n\n\t\t\t\tmenuitems.push(', labelStart),
		items = [];
	vm.runInNewContext(views.slice(menuStart, menuEnd), {menuitems: items, Upfront: upfront, l10n: l10n});
	return {window: window, $: $, upfront: upfront, app: app, command: command, Command: Command, menu: items[0]};
}

describe('Native grid display modes', function () {
	var f;
	beforeEach(function () { f = fixture(); });
	afterEach(function () { f.window.close(); });

	it('cycles sidebar, Alt+G and context menu through simple, technical and off without changing boolean visibility consumers', function () {
		function check(mode, visible, label) {
			assert.strictEqual(f.app.get_gridmode(), mode);
			assert.strictEqual(f.app.get_gridstate(), visible);
			assert.strictEqual(f.$('.upfront-overlay-grid-show').length, visible ? 2 : 0);
			assert.strictEqual(f.$('.upfront-overlay-grid-technical').length, mode === 'technical' ? 2 : 0);
			assert.strictEqual(f.command.$el.attr('data-grid-mode'), mode);
			assert.strictEqual(f.command.$el.attr('aria-pressed'), String(visible));
			assert.strictEqual(f.$('#page').hasClass('upfront-grid-visible'), visible);
			assert.strictEqual(f.$('#page').hasClass('upfront-grid-technical'), mode === 'technical');
			assert.ok(f.command.$el.attr('title').indexOf(label) !== -1);
			assert.strictEqual(f.menu.get_label(), label);
		}
		f.command.stopListening(f.upfront.Events);
		f.command.render();
		f.command.render();
		for (var round = 0; round < 2; round++) {
			f.command.on_click();
			check('simple', true, 'Technical grid');
			assert.strictEqual(f.$('.upfront-overlay-grid:first .upfront-grid-border').length, 24);
			f.$(f.window.document).trigger(f.$.Event('keyup', {keyCode: 71, altKey: true}));
			check('technical', true, 'Hide grid');
			f.menu.action();
			check('off', false, 'Simple grid');
		}
	});

	it('retains the selected mode and refreshes native baseline, column padding and column count when rebuilding overlays', function () {
		f.command.on_click();
		f.command.on_click();
		var grid = f.upfront.Settings.LayoutEditor.Grid;
		grid.size = 12;
		grid.baseline = 8;
		grid.column_padding = 0;
		['upfront:layout_size:change_breakpoint', 'entity:region:added', 'upfront:grid:updated', 'grid:refresh']
			.forEach(function (event) {
				f.upfront.Events.trigger(event);
				assert.strictEqual(f.app.get_gridmode(), 'technical');
				assert.strictEqual(f.$('.upfront-overlay-grid-technical.upfront-overlay-grid-show').length, 2);
				assert.strictEqual(f.$('.upfront-overlay-grid:first .upfront-grid-border').length, 12);
				var overlay = f.$('.upfront-overlay-grid')[0];
				assert.strictEqual(overlay.style.getPropertyValue('--upfront-grid-baseline'), '8px');
				assert.strictEqual(overlay.style.getPropertyValue('--upfront-grid-major-line'), '40px');
				assert.strictEqual(overlay.style.getPropertyValue('--upfront-grid-column-padding'), '0px');
			});
		f.command.on_click();
		f.upfront.Events.trigger('entity:region:added');
		assert.strictEqual(f.$('.upfront-overlay-grid-show').length, 0);
		f.command.on_click();
		f.upfront.Events.trigger('upfront:layout_size:change_breakpoint');
		assert.strictEqual(f.$('.upfront-overlay-grid-simple.upfront-overlay-grid-show').length, 2);
	});

	it('advances only once after replacing a desktop or responsive sidebar whose old commands remain detached', function () {
		['simple', 'technical', 'off', 'simple'].forEach(function (expected) {
			f.command.$el.detach();
			f.command = new f.Command();
			f.$(f.window.document).trigger(f.$.Event('keyup', {keyCode: 71, altKey: true}));
			assert.strictEqual(f.app.get_gridmode(), expected);
			assert.strictEqual(f.command.$el.attr('data-grid-mode'), expected);
		});
	});
});
