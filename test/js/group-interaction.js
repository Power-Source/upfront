var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	_ = require('underscore');

function fixture() {
	var window = new (require('jsdom').JSDOM)('<!doctype html><body><main><div class="upfront-region" data-name="main"><div class="upfront-wrapper" style="width:300px;height:40px">' +
		'<div id="a" class="upfront-module" style="width:100px;height:40px"><span>Text</span></div>' +
		'<div id="b" class="upfront-module" style="width:100px;height:40px"><span>Bild</span></div>' +
		'<div id="c" class="upfront-module" style="width:100px;height:40px"><span>Icon</span></div>' +
		'</div></div></main></body>').window,
		$ = require('jquery')(window),
		Upfront = {
			Settings: {l10n: {global: {behaviors: {
				selection_actions: 'Auswahl', group_selection: 'Gruppieren', clear_selection: 'Aufheben',
				selection_count: '%d ausgewählt', selection_single: '1 ausgewählt', selection_hint: 'Umschalt-Klick', selection_gap: 'Lücke',
				drop_columns: '%d Spalten', drop_before: 'Davor', drop_after: 'Danach',
				drop_inside: 'Zeile', drop_current: 'Beibehalten', drop_group: 'Gruppe', drop_region: 'Region: %s'
			}}}},
			Application: {
				user_can_modify_layout: function () { return true; },
				layout: {get: function () { return {get_by_name: function () { return false; }}; }}
			},
			Behaviors: {},
			data: {},
			Events: {trigger: function () {}}
		};
	$.fn.offset = function () {
		return {left: ['a', 'b', 'c'].indexOf(this.attr('id')) * 100, top: 0};
	};
	function load(file, dependencies) {
		var result;
		vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../scripts/upfront/behaviors/', file), 'utf8'), {
			define: function (deps, factory) { result = (factory || deps).apply(null, dependencies || []); },
			jQuery: $, _: _, Upfront: Upfront, window: window, document: window.document,
			setTimeout: setTimeout, clearTimeout: clearTimeout
		});
		return result;
	}
	var editor = load('layout-editor.js');
	Upfront.Behaviors.LayoutEditor = editor;
	return {window: window, $: $, Upfront: Upfront, editor: editor, DragDrop: load('dragdrop.js')};
}

describe('Native group interaction', function () {
	this.timeout(10000);
	var f;
	beforeEach(function () { f = fixture(); });
	afterEach(function () { f.editor.destroy_mergeable(); f.window.close(); });

	it('captures Shift-click on object contents, toggles selection, and cleans up its listeners', function () {
		var $ = f.$, editor = f.editor,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'},
			contentClicks = 0;
		$('#a span').on('click', function () { contentClicks++; });
		editor._bind_manual_mergeable(entry);
		function click(id) {
			$(id + ' span')[0].dispatchEvent(new f.window.MouseEvent('click', {shiftKey: true, bubbles: true}));
		}
		click('#a');
		assert.strictEqual($('#upfront-selection-toolbar button').first().prop('disabled'), true);
		click('#b');
		assert.strictEqual(editor.selection.length, 2);
		assert.strictEqual($('#upfront-selection-toolbar button').first().prop('disabled'), false);
		assert.strictEqual(contentClicks, 0);
		click('#a');
		assert.deepStrictEqual(editor.selection.map(function (el) { return el.id; }), ['b']);
		click('#b');
		assert.strictEqual($('#upfront-selection-toolbar, #upfront-group-selection').length, 0);
		editor._unbind_manual_mergeable(entry);
		click('#a');
		assert.strictEqual(contentClicks, 1);
		assert.strictEqual(editor.selection.length, 0);
	});

	it('leaves actual text editing, fields, grouped children, controls and permissions alone', function () {
		var $ = f.$, editor = f.editor;
		$('#a').append('<input><button>OK</button><div contenteditable="true">Bearbeiten</div><div class="upfront-ui">Kontrolle</div>');
		$('#b').wrap('<div class="upfront-module-group"></div>');
		$('#a input, #a button, #a [contenteditable], #a .upfront-ui, #b span').each(function () {
			assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: this}).length, 0);
		});
		f.Upfront.Application.user_can_modify_layout = function () { return false; };
		assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: $('#c span')[0]}).length, 0);
	});

	it('includes intervening modules, but blocks grouping after deselecting a module in the middle', function () {
		var $ = f.$, editor = f.editor;
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#c'));
		assert.strictEqual(editor.selection.length, 3);
		assert.strictEqual($('#upfront-selection-toolbar button').first().prop('disabled'), false);
		editor.toggle_selection($('#b'));
		assert.strictEqual(editor.selection.length, 2);
		assert.strictEqual($('#upfront-selection-toolbar button').first().prop('disabled'), true);
		assert.ok($('#upfront-selection-toolbar [role="status"]').text().indexOf('Lücke') !== -1);
		$('#upfront-selection-toolbar button').last().trigger('click');
		assert.strictEqual(editor.selection.length, 0);
		assert.strictEqual($('#upfront-selection-toolbar, #upfront-group-selection').length, 0);
	});

	it('starts a new selection when changing regions instead of grouping across them', function () {
		var $ = f.$, editor = f.editor;
		$('main').append('<div class="upfront-region" data-name="other"><div class="upfront-wrapper"><div id="d" class="upfront-module" style="width:100px;height:40px"></div></div></div>');
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#d'));
		assert.strictEqual(editor.selection.length, 1);
		assert.strictEqual(editor.selection[0].id, 'd');
		assert.strictEqual($('#a').hasClass('upfront-ui-selected'), false);
	});

	it('clears selection references even when grouping or rerendering has detached the selected elements', function () {
		var $ = f.$, editor = f.editor;
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#b'));
		var $detached = $('#a, #b').detach();
		editor.remove_selections();
		assert.strictEqual(editor.selection.length, 0);
		assert.strictEqual($detached.filter('.upfront-ui-selected').length, 0);
		assert.strictEqual($('#upfront-selection-toolbar, #upfront-group-selection').length, 0);
	});

	it('preserves original model order even when native line traversal visits later modules first', function () {
		var $ = f.$, serial = 0;
		function Collection(items) { this.models = items || []; }
		Collection.prototype.map = function (callback) { return this.models.map(callback); };
		Collection.prototype.remove = function (model) { this.models.splice(this.models.indexOf(model), 1); };
		Collection.prototype.add = function (model, options) { this.models.splice(options ? options.at : this.models.length, 0, model); };
		function Model(id) { this.cid = id || 'model-' + (++serial); this.properties = {}; }
		Model.prototype.set_property = function (key, value) { this.properties[key] = value; };
		Model.prototype.get_property_value_by_name = function (key) { return this.properties[key]; };
		Model.prototype.replace_class = function (value) { this.properties.class = value; };
		Model.prototype.get_wrapper_id = function () { return this.cid; };
		Model.prototype.add_to = function (collection, index) { collection.add(this, {at: index}); };
		function Group() { Model.call(this); this.modules = new Collection(); this.wrappers = new Collection(); }
		Group.prototype = Object.create(Model.prototype);
		Group.prototype.get = function (key) { return this[key]; };
		var a = new Model('a'), b = new Model('b'), c = new Model('c'),
			before = new Model('before'), after = new Model('after'), wrapper = new Model('wrapper'),
			modules = new Collection([before, a, b, c, after]), wrappers = new Collection([wrapper]),
			region = {get: function (key) { return key === 'modules' ? modules : wrappers; }};
		f.Upfront.Models = {ModuleGroup: Group, Wrapper: Model};
		f.Upfront.Util = {get_unique_id: function () { return 'id-' + (++serial); }};
		f.Upfront.Views = {breakpoints_storage: {get_breakpoints: function () { return {get_enabled: function () { return []; }}; }}};
		f.Upfront.Behaviors.GridEditor = {grid: {class: 'c'}};
		f.Upfront.data.wrapper_views = {wrapper: {$el: $('<div>')}};
		f.Upfront.data.module_views = {};
		[a, b, c].forEach(function (model) { f.Upfront.data.module_views[model.cid] = {$el: $('#' + model.cid)}; });
		f.editor._do_group([{col: 24, wrappers: [{model: wrapper, col: 24, modules: [b, a, c].map(function (model) { return {model: model}; })}]}], region, false, false, false);
		assert.deepStrictEqual(modules.models.map(function (model) { return model instanceof Group ? 'group' : model.cid; }), ['before', 'group', 'after']);
		assert.deepStrictEqual(modules.models[1].modules.models.map(function (model) { return model.cid; }), ['a', 'b', 'c']);
	});

	it('flushes the last drag target and sibling snap before committing an immediate release', function () {
		var drag = Object.create(f.DragDrop.prototype), calls = [];
		drag.ed = {time_start: function () {}, time_end: function () {}};
		drag.drop = {is_me: true};
		drag.view = {$el: f.$('#a'), trigger: function () {}};
		drag.update_drop_timeout = function () { calls.push('target'); this.drop = {is_me: false}; };
		['update_siblings_position', 'render_drop', 'clean_elements', 'update_models', 'update_views', 'reset'].forEach(function (method) {
			drag[method] = function () { calls.push(method); };
		});
		drag._t = setTimeout(function () { calls.push('stale-timer'); }, 10000);
		drag.on_stop({pageX: 250, pageY: 40}, {});
		assert.deepStrictEqual(calls, ['target', 'update_siblings_position', 'render_drop', 'clean_elements', 'update_models', 'update_views', 'reset']);
	});

	it('copies native group structure with independent IDs, wrapper links, CSS and anchors without altering text or presets', function () {
		var serial = 0, properties = function (values) {
			return Object.keys(values).map(function (name) { return {name: name, value: values[name]}; });
		};
		f.Upfront.Util = {
			model_to_json: function (data) { return JSON.parse(JSON.stringify(data)); },
			get_unique_id: function (prefix) { return prefix + '-' + (++serial); },
			preg_quote: function (value) { return value.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&'); }
		};
		var source = {
			wrappers: [{properties: properties({wrapper_id: 'outer', class: 'c24 clr'})}],
			modules: [{
				properties: properties({element_id: 'group-original', wrapper_id: 'outer', anchor: 'preset', preset: 'card', breakpoint: {tablet: {col: 12, edited: true}}}),
				wrappers: [{properties: properties({wrapper_id: 'inner', class: 'c12 clr'})}],
				modules: [{
					properties: properties({element_id: 'module-original', wrapper_id: 'inner', class: 'c12 module-original'}),
					objects: [{properties: properties({
						element_id: 'object-original', preset: 'text', href: '#preset',
						content: '<p>preset #preset object-original</p><a href="#preset" class="object-original">Link</a>',
						preset_style: '#object-original .module-original { color: red; }'
					})}]
				}]
			}]
		}, original = JSON.stringify(source), copy = f.editor._prepare_group_copy(source),
			prop = function (node, name) { return node.properties.find(function (p) { return p.name === name; }).value; },
			group = copy.modules[0], module = group.modules[0], object = module.objects[0];
		assert.strictEqual(JSON.stringify(source), original);
		assert.notStrictEqual(prop(group, 'element_id'), 'group-original');
		assert.strictEqual(prop(group, 'wrapper_id'), prop(copy.wrappers[0], 'wrapper_id'));
		assert.strictEqual(prop(module, 'wrapper_id'), prop(group.wrappers[0], 'wrapper_id'));
		assert.strictEqual(prop(module, 'class'), 'c12 ' + prop(module, 'element_id'));
		assert.strictEqual(prop(group, 'preset'), 'card');
		assert.strictEqual(prop(object, 'href'), '#' + prop(group, 'anchor'));
		assert.strictEqual(prop(object, 'content'), '<p>preset #preset object-original</p><a href="#' + prop(group, 'anchor') + '" class="' + prop(object, 'element_id') + '">Link</a>');
		assert.strictEqual(prop(object, 'preset_style'), '#' + prop(object, 'element_id') + ' .' + prop(module, 'element_id') + ' { color: red; }');
		assert.deepStrictEqual(prop(group, 'breakpoint'), {tablet: {col: 12, edited: true}});
		prop(group, 'breakpoint').tablet.col = 6;
		assert.strictEqual(prop(source.modules[0], 'breakpoint').tablet.col, 12);
	});

	it('duplicates after the source wrapper with a native undo snapshot, without depending on an event callback context', function () {
		var snapshots = 0, refreshed = 0;
		function Model(id, wrapper) { this.id = id; this.wrapper = wrapper; }
		Model.prototype.get_wrapper_id = function () { return this.wrapper; };
		Model.prototype.add_class = function (name) { this.clear = name; };
		Model.prototype.add_to = function (collection, index) { collection.items.splice(index, 0, this); };
		function collection(items) {
			return {
				items: items,
				indexOf: function (model) { return this.items.indexOf(model); },
				each: function (callback) { this.items.forEach(callback); },
				get_by_wrapper_id: function (id) { return this.items.find(function (model) { return model.wrapper === id; }); }
			};
		}
		var source = new Model('source', 'old-wrapper'), sibling = new Model('sibling', 'old-wrapper'),
			after = new Model('after', 'later-wrapper'), wrapper = new Model('wrapper', 'old-wrapper'),
			modules = collection([source, sibling, after]), wrappers = collection([wrapper]),
			view = {
				model: source,
				region: {get: function (key) { return key === 'modules' ? modules : wrappers; }},
				parent_view: {apply_flexbox_clear: function () { refreshed++; }}
			};
		f.Upfront.Models = {ModuleGroup: function () { return new Model('copy', 'new-wrapper'); }, Wrapper: function () { return new Model('copy-wrapper', 'new-wrapper'); }};
		f.Upfront.Application.layout.store_undo_state = function () { snapshots++; };
		f.editor._prepare_group_copy = function () { return {modules: [{}], wrappers: [{}]}; };
		var copy = f.editor.duplicate_group(view);
		assert.strictEqual(snapshots, 1);
		assert.strictEqual(refreshed, 1);
		assert.strictEqual(modules.items[2], copy);
		assert.strictEqual(modules.items[3], after);
		assert.strictEqual(wrappers.items[1].clear, 'clr');
		assert.strictEqual(copy.get_wrapper_id(), wrappers.items[1].get_wrapper_id());
	});

	it('reports native snapped columns and group containment and removes feedback on cleanup', function () {
		var drag = Object.create(f.DragDrop.prototype), $ = f.$;
		drag.drop = {is_me: false, type: 'side-after', insert: ['after']};
		drag.drop_col = 8;
		drag.is_parent_group = true;
		drag.event = {pageX: 20, pageY: 20};
		$('body').append('<div class="upfront-drop upfront-drop-use"></div>');
		drag.update_drop_preview();
		assert.strictEqual($('#upfront-drop-preview').text(), 'Gruppe · Danach · 8 Spalten');
		assert.strictEqual($('.upfront-drop-use').attr('data-drop-columns'), '8');
		drag.$me = $('#a');
		drag.$helper = $('<div>');
		drag.$region = $('.upfront-region');
		drag.$main = $('main');
		drag.$current_container = $('main');
		drag.$wrap = $('.upfront-wrapper');
		drag.clean_elements();
		assert.strictEqual($('#upfront-drop-preview, .upfront-drop').length, 0);
	});
});
