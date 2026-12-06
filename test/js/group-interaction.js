var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	_ = require('underscore');

function fixture() {
	var window = new (require('jsdom').JSDOM)('<!doctype html><body><main><div class="upfront-region" data-name="main"><div class="upfront-wrapper" style="width:300px;height:40px">' +
		'<div id="a" class="upfront-editable_entity upfront-module" style="width:100px;height:40px"><span>Text</span></div>' +
		'<div id="b" class="upfront-editable_entity upfront-module" style="width:100px;height:40px"><span>Bild</span></div>' +
		'<div id="c" class="upfront-editable_entity upfront-module" style="width:100px;height:40px"><span>Icon</span></div>' +
		'</div></div></main></body>').window,
		$ = require('jquery')(window),
		Upfront = {
			Settings: {l10n: {global: {behaviors: {
				group: 'Gruppe', selection_gap: 'Lücke', selection_group_collision: 'Gruppenkollision', selection_container_error: 'Rasterbereich',
				selection_shortcut_hint: 'Umschalt-Klick oder Umschalt-Ziehen', group_selection_error: 'Auswahl erneut versuchen',
				drop_columns: '%d Spalten', drop_before: 'Davor', drop_after: 'Danach',
				drop_inside: 'Zeile', drop_current: 'Beibehalten', drop_group: 'Gruppe', drop_region: 'Region: %s',
				drop_span: 'Freie Rasterbreite nutzen'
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
			_upfront_save_storage_key: 'test-theme',
			setTimeout: setTimeout, clearTimeout: clearTimeout
		});
		return result;
	}
	var editor = load('layout-editor.js');
	Upfront.Behaviors.LayoutEditor = editor;
	return {window: window, $: $, Upfront: Upfront, editor: editor, DragDrop: load('dragdrop.js'), load: load};
}

function globalGroupFixture(f) {
	var models = [], pending = [], sequence = 0, undos = 0;
	function model(id) {
		var values = {element_id: id}, changes = 0;
		var result = {
			values: values,
			get: function (name) {
				if (name === 'modules') return {each: function () {}};
				if (name === 'wrappers') return {};
				if (name === 'properties') return {trigger: function () { changes++; }};
			},
			get_element_id: function () { return id; },
			get_property_value_by_name: function (name) { return values[name]; },
			set_property: function (name, value) { values[name] = value; },
			remove_property: function (name) { delete values[name]; },
			changes: function () { return changes; }
		};
		models.push(result);
		return result;
	}
	f.Upfront.Application.layout = {get: function (name) {
		if (name === 'regions') return {each: function (callback) {
			callback({get: function (key) { if (key === 'modules') return {each: function (visit) { models.forEach(visit); }}; }});
		}};
	}};
	f.Upfront.Util = {
		model_to_json: function (item) { return JSON.parse(JSON.stringify({properties: item.values, modules: [], wrappers: []})); },
		get_unique_id: function (prefix) { return prefix + '-' + ++sequence; },
		log: function () {},
		post: function (data) {
			var request = f.$.Deferred();
			pending.push({data: data, deferred: request});
			return request.promise();
		}
	};
	f.Upfront.data.module_views = {};
	f.Upfront.Behaviors.GridEditor = {get_class_num: function () { return 12; }};
	f.Upfront.Views = {Editor: {notify: function () {}}};
	f.Upfront.Settings.l10n.global.views = {
		make_global_group: 'Als globale Gruppe speichern', global_group_loading: 'Laden',
		global_group_name: 'Name', save: 'Speichern'
	};
	f.Upfront.Popup = {
		open: function (render) {
			var content = f.$('<div class="test-popup"></div>').appendTo('body');
			render.call(content[0], {}, f.$('<header>'));
			return content;
		},
		close: function () { f.$('.test-popup').remove(); }
	};
	f.editor.create_undo = function () { undos++; };
	return {model: model, pending: pending, undos: function () { return undos; }};
}

function alignmentFixture(f, definitions, breakpoint) {
	var $ = f.$, grid = f.load('grid-editor.js', [f.DragDrop]), models = {}, columns = [],
		$container = $('<div class="upfront-editable_entities_container"></div>').appendTo('main');
	breakpoint = breakpoint || {id: 'desktop', default: true};
	f.Upfront.Settings.LayoutEditor = {CurrentBreakpoint: breakpoint};
	f.Upfront.Util = {clone: function (value) { return JSON.parse(JSON.stringify(value)); }};
	f.Upfront.Behaviors.GridEditor = grid;
	grid.baseline = 5;
	grid.col_size = 100;
	grid.grid = {class: 'c', top_margin_class: 'mt', left_margin_class: 'ml'};
	grid.get_el_model = function ($el) { return models[$el.attr('id')]; };
	grid.update_position_data = function ($el) { assert.strictEqual($el[0], $container[0]); };
	grid.update_margin_classes = function ($el) { $el.css('margin-top', $el.data('margin').current.top * 5); };
	function model($el, natural) {
		var result = {
			properties: {row: false, breakpoint: {}},
			get: function (key) { return this[key]; },
			get_property_value_by_name: function (key) { return this.properties[key]; },
			get_breakpoint_property_value: function (key) {
				var data = this.properties.breakpoint[breakpoint.id];
				return !breakpoint.default && data && key in data ? data[key] : this.properties[key];
			},
			set_property: function (key, value) { this.properties[key] = value; this.updateHeight(); },
			set_breakpoint_property: function (key, value) {
				if (breakpoint.default) this.properties[key] = value;
				else {
					if (!this.properties.breakpoint[breakpoint.id]) this.properties.breakpoint[breakpoint.id] = {};
					this.properties.breakpoint[breakpoint.id][key] = value;
				}
				this.updateHeight();
			},
			replace_class: function (value) { this.properties.class = value; },
			updateHeight: function () { if ($el) $el.height(Math.max(natural, this.get_breakpoint_property_value('row') * 5)); }
		};
		return result;
	}
	definitions.forEach(function (elements, column) {
		var $wrap = $('<div class="upfront-wrapper alignment-wrapper" style="width:100px;height:1000px"></div>').data('column', column).appendTo($container),
			items = [];
		elements.forEach(function (definition, index) {
			var data = typeof definition === 'number' ? {height: definition} : definition,
				id = 'align-' + column + '-' + index,
				$el = $('<div class="upfront-module"></div>').attr('id', id).css({width: 100, height: data.height, marginTop: data.top || 0}),
				module = model($el, data.height), object = model(false);
			$('<div class="upfront-module-view"></div>').append($el).appendTo($wrap);
			module.objects = {length: 1, each: function (callback) { callback(object); }};
			module.object = object;
			module.$el = $el;
			models[id] = module;
			items.push(module);
		});
		columns.push(items);
	});
	var offset = $.fn.offset;
	$.fn.offset = function () {
		if (this.hasClass('alignment-wrapper')) return {left: this.data('column') * 100, top: 0};
		if (this.attr('id') && this.attr('id').indexOf('align-') === 0) {
			var top = parseFloat(this.css('margin-top'));
			this.parent().prevAll('.upfront-module-view').children('.upfront-module').each(function () {
				top += $(this).outerHeight() + parseFloat($(this).css('margin-top'));
			});
			return {left: this.closest('.alignment-wrapper').data('column') * 100, top: top};
		}
		return offset.call(this);
	};
	return {grid: grid, columns: columns};
}

describe('Native group interaction', function () {
	this.timeout(10000);
	var f;
	beforeEach(function () { f = fixture(); });
	afterEach(function () { f.editor.destroy_mergeable(); f.window.close(); });

	it('measures region and partial widths using the selected target grid', function () {
		var $ = f.$, grid = f.load('grid-editor.js', [f.DragDrop]),
			$layout = $('<div class="upfront-layout"></div>').appendTo('main'),
			$target = $('<div class="upfront-grid-layout upfront-grid-layout-content-width"><div class="upfront-region"><div class="upfront-modules_container"></div></div><div class="partial"></div></div>').appendTo($layout),
			$shadow = $('<div class="upfront-grid-layout" style="width:1080px"><div class="upfront-editable_entities_container"><div class="upfront-editable_entity upfront-module" style="width:270px;height:20px"></div></div></div>').appendTo($layout),
			view = {$el: $shadow.find('.upfront-editable_entity')};
		f.Upfront.Behaviors.GridEditor = grid;
		f.Upfront.Util = {
			isRTL: function () { return false; },
			grid: {get_column_width: function ($el) {
				return $el.hasClass('upfront-grid-layout-content-width') ? $el.innerWidth() / grid.grid.size : 45;
			}}
		};
		grid.main.$el = $('main');
		grid.baseline = 5;
		grid.grid = {size: 24};
		grid.update_position_data = function () {};
		grid.start(view, {});
		assert.strictEqual(grid.grid_layout.$el[0], $shadow[0]);
		assert.strictEqual(grid.col_size, 45);
		[
			{columns: 24, width: 1325, partial: 8},
			{columns: 12, width: 570, partial: 4},
			{columns: 7, width: 315, partial: 3}
		].forEach(function (item) {
			grid.grid.size = item.columns;
			$target.width(item.width);
			$target.find('.upfront-modules_container').width(item.width).height(100);
			$target.find('.partial').width(item.width * item.partial / item.columns).height(20);
			grid.start(view, {}, false, $target);
			assert.strictEqual(grid.grid_layout.$el[0], $target[0]);
			assert.strictEqual(grid.col_size, item.width / item.columns);
			assert.strictEqual(grid.get_region_position($target.find('.upfront-region')).col, item.columns);
			assert.strictEqual(grid.get_position($target.find('.partial')).col, item.partial);
		});
	});

	it('rebuilds shadow drag geometry when the target grid changes, including group targets', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype), prepared = [],
			$source = $('<div class="upfront-grid-layout"><div class="upfront-region upfront-region-shadow"></div></div>').appendTo('main'),
			$target = $('<div class="upfront-grid-layout"><div class="upfront-region"><div class="upfront-module-group"></div></div></div>').appendTo('main'),
			$other = $('<div class="upfront-grid-layout"><div class="upfront-region"></div></div>').appendTo('main'),
			source = {$el: $source.find('.upfront-region')},
			target = {$el: $target.find('.upfront-region')},
			other = {$el: $other.find('.upfront-region')},
			group = {$el: $target.find('.upfront-module-group')},
			destination = target, useGroup = false, selected = 0;
		drag.ed = {
			grid_layout: {$el: $source},
			get_region: function () { return target; }
		};
		drag.region = source;
		drag.current_region = source;
		drag.breakpoint = {default: true};
		drag.update_drop_group = function () { this.target_group_view = useGroup ? group : false; };
		drag.update_compare_area = function () {};
		drag.update_focus_state = function () {};
		drag.set_current_region = function (region) { this.current_region = region || source; };
		drag.update_current_region = function () { this.current_region = destination; };
		drag.update_current_drop_point = function () { selected++; };
		drag.prepare_drag = function ($grid) {
			prepared.push($grid[0]);
			this.ed.grid_layout.$el = $grid;
			this.current_region = source;
		};
		drag.update_drop_timeout();
		assert.strictEqual(prepared.length, 1);
		assert.strictEqual(prepared[0], $target[0]);
		assert.strictEqual(drag.current_region, target);
		drag.update_drop_timeout();
		assert.strictEqual(prepared.length, 1);
		destination = other;
		drag.update_drop_timeout();
		assert.strictEqual(prepared.length, 2);
		assert.strictEqual(prepared[1], $other[0]);
		assert.strictEqual(drag.current_region, other);
		useGroup = true;
		drag.update_drop_timeout();
		assert.strictEqual(prepared.length, 3);
		assert.strictEqual(drag.target_group_view, group);
		assert.strictEqual(drag.current_region, target);
		assert.strictEqual(selected, 4);
	});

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
		assert.strictEqual($('.upfront-module-group-group').length, 0);
		click('#b');
		assert.strictEqual(editor.selection.length, 2);
		assert.strictEqual($('.upfront-module-group-group').text(), 'Gruppe');
		assert.strictEqual(contentClicks, 0);
		click('#a');
		assert.deepStrictEqual(editor.selection.map(function (el) { return el.id; }), ['b']);
		click('#b');
		assert.strictEqual($('.upfront-module-group-group, #upfront-group-selection').length, 0);
		editor._unbind_manual_mergeable(entry);
		click('#a');
		assert.strictEqual(contentClicks, 1);
		assert.strictEqual(editor.selection.length, 0);
	});

	it('leaves actual text editing, fields, grouped children, controls and permissions alone', function () {
		var $ = f.$, editor = f.editor;
		$('#a').append('<input><button>OK</button><img alt=""><div contenteditable="true">Bearbeiten</div><div class="upfront-ui">Kontrolle</div>');
		$('#b').wrap('<div class="upfront-module-group"></div>');
		$('#a input, #a [contenteditable], #a .upfront-ui, #b span').each(function () {
			assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: this}).length, 0);
		});
		assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: $('#a button')[0]})[0], $('#a')[0]);
		assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: $('#a img')[0]})[0], $('#a')[0]);
		f.Upfront.Application.user_can_modify_layout = function () { return false; };
		assert.strictEqual(editor._get_shift_selection_target({shiftKey: true, target: $('#c span')[0]}).length, 0);
	});

	it('selects only the clicked modules and explains why a selection gap cannot be grouped', function () {
		var $ = f.$, editor = f.editor, notices = [];
		f.Upfront.Views = {Editor: {notify: function (message) { notices.push(message); }}};
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#c'));
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['a', 'c']);
		assert.strictEqual($('.upfront-module-group-group').length, 1);
		$('.upfront-module-group-group').trigger('mousedown');
		assert.deepStrictEqual(notices, ['Lücke']);
		assert.strictEqual(editor.selection.length, 2);
		editor.toggle_selection($('#b'));
		assert.strictEqual(editor.selection.length, 3);
		editor.toggle_selection($('#b'));
		editor.remove_selections();
		assert.strictEqual(editor.selection.length, 0);
		assert.strictEqual($('.upfront-module-group-group, #upfront-group-selection').length, 0);
	});

	it('uses a midpoint marquee from button content and ignores an adjacent group', function () {
		var $ = f.$, editor = f.editor,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'},
			nativeDown = 0;
		$('#a').html('<button><span>Button</span></button>');
		$('#c').wrap('<div class="upfront-module-group"></div>');
		$('#a button').on('mousedown', function () { nativeDown++; });
		editor._bind_manual_mergeable(entry);
		function mouse(target, type, x, y, shift) {
			target.dispatchEvent(new f.window.MouseEvent(type, {bubbles: true, cancelable: true, shiftKey: shift, clientX: x, clientY: y, button: 0}));
		}
		mouse($('#a button')[0], 'mousedown', 5, 5, false);
		mouse(f.window, 'mouseup', 5, 5, false);
		assert.strictEqual(nativeDown, 1);
		mouse($('#a button')[0], 'mousedown', 5, 5, true);
		mouse(f.window, 'mousemove', 245, 35, true);
		mouse(f.window, 'mouseup', 245, 35, true);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['a', 'b']);
		assert.strictEqual(nativeDown, 1);
		assert.strictEqual($('.upfront-module-group-group').length, 1);
		editor._unbind_manual_mergeable(entry);
	});

	it('blocks competing pointer drags only for selection gestures', function () {
		var $ = f.$, editor = f.editor, received = 0,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'};
		$('#a').append('<button>Inhalt</button><input>');
		editor._bind_manual_mergeable(entry);
		f.window.document.addEventListener('pointerdown', function () { received++; });
		function pointer(target, shift) {
			target.dispatchEvent(new f.window.MouseEvent('pointerdown', {bubbles: true, shiftKey: shift}));
		}
		pointer($('#a button')[0], false);
		pointer($('#a button')[0], true);
		assert.strictEqual(received, 1);
		pointer($('#a input')[0], true);
		assert.strictEqual(received, 2);
		editor.set_selection_mode(true);
		pointer($('#a button')[0], false);
		assert.strictEqual(received, 2);
		editor._unbind_manual_mergeable(entry);
		pointer($('#a button')[0], true);
		assert.strictEqual(received, 3);
	});

	it('selects and deselects touch taps and drags only while selection mode is active', function () {
		var $ = f.$, editor = f.editor,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'};
		$('#a').html('<button>Button</button>');
		editor._bind_manual_mergeable(entry);
		function touch(target, type, x, y) {
			var point = {pageX: x, pageY: y},
				ev = new f.window.Event(type, {bubbles: true, cancelable: true});
			Object.defineProperties(ev, {
				touches: {value: type === 'touchend' ? [] : [point]},
				changedTouches: {value: [point]}
			});
			target.dispatchEvent(ev);
			return ev;
		}
		assert.strictEqual(touch($('#a button')[0], 'touchstart', 5, 5).defaultPrevented, false);
		editor.set_selection_mode(true);
		assert.strictEqual(touch($('#a button')[0], 'touchstart', 5, 5).defaultPrevented, true);
		touch(f.window, 'touchend', 5, 5);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['a']);
		touch($('#a button')[0], 'touchstart', 5, 5);
		touch(f.window, 'touchend', 5, 5);
		assert.strictEqual(editor.selection.length, 0);
		touch($('#a button')[0], 'touchstart', 5, 5);
		touch(f.window, 'touchmove', 160, 35);
		touch(f.window, 'touchend', 160, 35);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['a', 'b']);
		editor.set_selection_mode(false);
		assert.strictEqual(editor.selection.length, 0);
		editor._unbind_manual_mergeable(entry);
	});

	it('cancels touch gestures without changing the prior selection', function () {
		var $ = f.$, editor = f.editor,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'};
		editor._bind_manual_mergeable(entry);
		editor.mergeable_selectors.push(entry);
		editor.set_selection_mode(true);
		editor.toggle_selection($('#c'));
		function touch(target, type, points) {
			var ev = new f.window.Event(type, {bubbles: true, cancelable: true});
			Object.defineProperties(ev, {touches: {value: points}, changedTouches: {value: points}});
			target.dispatchEvent(ev);
		}
		var start = {pageX: 5, pageY: 5}, move = {pageX: 160, pageY: 35};
		touch($('#a')[0], 'touchstart', [start]);
		touch(f.window, 'touchmove', [move]);
		assert.strictEqual($('.upfront-manual-select-box').length, 1);
		touch(f.window, 'touchcancel', [move]);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['c']);
		assert.strictEqual($('.upfront-manual-select-box, .upfront-disable-selection').length, 0);
		touch($('#a')[0], 'touchstart', [start]);
		touch(f.window, 'touchmove', [move, start]);
		touch(f.window, 'touchend', []);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['c']);
		touch($('#a')[0], 'touchstart', [start]);
		touch(f.window, 'touchmove', [move]);
		editor.set_selection_mode(false);
		assert.strictEqual(entry.manualState.active, false);
		assert.strictEqual($('.upfront-manual-select-box, .upfront-disable-selection').length, 0);
		touch(f.window, 'touchend', []);
		assert.strictEqual(editor.selection.length, 0);
		entry.selector = {stop: function () {}};
	});

	it('scrolls a touch marquee at the viewport edge and stops scrolling on cancellation', function (done) {
		var $ = f.$, editor = f.editor, y = 0, calls = 0,
			entry = {view: {el: $('main')[0], $el: $('main')}, cancel: '.upfront-object-content'};
		Object.defineProperty(f.window, 'pageYOffset', {get: function () { return y; }});
		f.window.scrollBy = function (x, amount) { y += amount; calls++; };
		editor._bind_manual_mergeable(entry);
		editor.set_selection_mode(true);
		function touch(target, type, point) {
			var ev = new f.window.Event(type, {bubbles: true, cancelable: true});
			Object.defineProperties(ev, {touches: {value: [point]}, changedTouches: {value: [point]}});
			target.dispatchEvent(ev);
		}
		touch($('#a')[0], 'touchstart', {pageX: 5, pageY: 700, clientX: 5, clientY: 700});
		touch(f.window, 'touchmove', {pageX: 100, pageY: 760, clientX: 100, clientY: 760});
		setTimeout(function () {
			try {
				assert.ok(calls > 0);
				assert.ok(parseFloat($('.upfront-manual-select-box').css('height')) > 60);
				touch(f.window, 'touchcancel', {pageX: 100, pageY: 760});
				var stopped = calls;
				setTimeout(function () {
					try {
						assert.strictEqual(calls, stopped);
						editor._unbind_manual_mergeable(entry);
						done();
					}
					catch (error) { done(error); }
				}, 80);
			}
			catch (error) { done(error); }
		}, 80);
	});

	it('warns about a group collision but not a neighboring edge', function () {
		var $ = f.$, editor = f.editor, notices = [], left = 199,
			offset = $.fn.offset,
			$group = $('<div class="upfront-module-group" style="width:100px;height:40px"></div>').appendTo('.upfront-region');
		$.fn.offset = function () {
			return this[0] === $group[0] ? {left: left, top: 0} : offset.call(this);
		};
		f.Upfront.Views = {Editor: {notify: function (message) { notices.push(message); }}};
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#b'));
		$('.upfront-module-group-group').trigger('mousedown');
		assert.deepStrictEqual(notices, ['Auswahl erneut versuchen']);
		left = 198;
		$('.upfront-module-group-group').trigger('mousedown');
		assert.deepStrictEqual(notices, ['Auswahl erneut versuchen', 'Gruppenkollision']);
		assert.deepStrictEqual(Array.from(editor.selection, function (el) { return el.id; }), ['a', 'b']);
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

	it('explains why elements from different raster spans cannot be grouped together', function () {
		var $ = f.$, editor = f.editor, notices = [];
		$('#a').parent().wrap('<div class="upfront-layout-group"></div>');
		$('#c').appendTo('.upfront-region');
		f.Upfront.Views = {Editor: {notify: function (message) { notices.push(message); }}};
		f.Upfront.Behaviors.GridEditor = {get_el_model: function () { return false; }};
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#c'));
		$('.upfront-module-group-group').trigger('mousedown');
		assert.deepStrictEqual(notices, ['Rasterbereich']);
		assert.strictEqual(editor.selection.length, 2);
	});

	it('clears selection references even when grouping or rerendering has detached the selected elements', function () {
		var $ = f.$, editor = f.editor;
		editor.toggle_selection($('#a'));
		editor.toggle_selection($('#b'));
		var $detached = $('#a, #b').detach();
		editor.remove_selections();
		assert.strictEqual(editor.selection.length, 0);
		assert.strictEqual($detached.filter('.upfront-ui-selected').length, 0);
		assert.strictEqual($('.upfront-module-group-group, #upfront-group-selection').length, 0);
	});

	[{event: 'mousedown', layout: false}, {event: 'keydown', layout: false}, {event: 'mousedown', layout: true}].forEach(function (testCase) {
	it('groups the selected models with the native selection action using ' + testCase.event + (testCase.layout ? ' inside a raster span' : ''), function () {
		var $ = f.$, serial = 0, events = [], notices = [];
		function Collection(items) { this.models = items || []; }
		Collection.prototype.map = function (callback) { return this.models.map(callback); };
		Collection.prototype.remove = function (model) { this.models.splice(this.models.indexOf(model), 1); };
		Collection.prototype.add = function (model, options) { this.models.splice(options ? options.at : this.models.length, 0, model); };
		function Model(id) { this.cid = id || 'model-' + (++serial); this.properties = {}; }
		Model.prototype.set_property = function (key, value) { this.properties[key] = value; };
		Model.prototype.get_property_value_by_name = function (key) { return this.properties[key]; };
		Model.prototype.get_element_id = function () { return this.cid; };
		Model.prototype.replace_class = function (value) { this.properties.class = value; };
		Model.prototype.get_wrapper_id = function () { return this.cid; };
		Model.prototype.add_to = function (collection, index) { collection.add(this, {at: index}); };
		function Group() { Model.call(this); this.modules = new Collection(); this.wrappers = new Collection(); }
		Group.prototype = Object.create(Model.prototype);
		Group.prototype.get = function (key) { return this[key]; };
		var a = new Model('a'), b = new Model('b'), wrapper = new Model('wrapper'),
			modules = new Collection([a, b]), wrappers = new Collection([wrapper]),
			region = {get: function (key) { return key === 'modules' ? modules : wrappers; }},
			lines = [{wrappers: [{model: wrapper, col: 24, modules: [{model: a}, {model: b}]}]}];
		if (testCase.layout) $('.upfront-wrapper').wrap('<div class="upfront-layout-group"></div>');
		f.Upfront.Application.layout = {
			get: function () { return {get_by_name: function () { return testCase.layout ? {get: function () { return new Collection(); }} : region; }}; },
			store_undo_state: function () { events.push('undo'); }
		};
		f.Upfront.Models = {ModuleGroup: Group, Wrapper: Model};
		f.Upfront.Util = {get_unique_id: function () { return 'id-' + (++serial); }};
		f.Upfront.Views = {
			Editor: {notify: function (message) { notices.push(message); }},
			breakpoints_storage: {get_breakpoints: function () { return {
				get_active: function () { return {toJSON: function () { return {id: 'desktop', columns: 24}; }}; },
				get_enabled: function () { return []; }
			}; }}
		};
		f.Upfront.Behaviors.GridEditor = {
			grid: {class: 'c'},
			get_el_model: function ($el) { assert.strictEqual($el.hasClass('upfront-layout-group'), true); return region; },
			parse_modules_to_lines: function () { return lines; },
			start: function () { events.push('start'); },
			update_position_data: function () { events.push('position'); },
			update_wrappers: function () { events.push('wrappers'); }
		};
		f.Upfront.data.wrapper_views = {wrapper: {$el: $('<div>')}};
		f.Upfront.data.module_views = {
			a: {model: a, $el: $('#a')},
			b: {model: b, $el: $('#b')}
		};
		f.Upfront.Events.trigger = function (name) { events.push(name); };
		f.editor.toggle_selection($('#a'));
		f.editor.toggle_selection($('#b'));
		assert.strictEqual($('#upfront-selection-toolbar').length, 0);
		assert.strictEqual($('.upfront-module-group-group').length, 1);
		if (testCase.event === 'mousedown' && !testCase.layout) {
			lines[0].wrappers[0].modules.pop();
			$('.upfront-module-group-group').trigger('mousedown');
			assert.deepStrictEqual(modules.models.map(function (model) { return model.cid; }), ['a', 'b']);
			assert.deepStrictEqual(notices, ['Auswahl erneut versuchen']);
			assert.deepStrictEqual(events, []);
			lines[0].wrappers[0].modules.push({model: b});
			notices.length = 0;
		}
		$('.upfront-module-group-group').trigger($.Event(testCase.event, {which: 13}));
		assert.strictEqual(modules.models.length, 1);
		assert.ok(modules.models[0] instanceof Group);
		assert.deepStrictEqual(modules.models[0].modules.models.map(function (model) { return model.cid; }), ['a', 'b']);
		assert.deepStrictEqual(events, ['undo', 'start', 'entity:module_group:group', 'position', 'wrappers']);
		assert.deepStrictEqual(notices, []);
		assert.strictEqual(f.editor.selection.length, 0);
		assert.strictEqual($('.upfront-module-group-group').length, 0);
	});
	});

	[false, true].forEach(function (layout) {
	it('preserves original model order when creating a ' + (layout ? 'structural raster span' : 'regular group'), function () {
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
		var result = f.editor._do_group([{col: 24, wrappers: [{model: wrapper, col: 24, modules: [b, a, c].map(function (model) { return {model: model}; })}]}], region, false, false, false, layout);
		assert.deepStrictEqual(modules.models.map(function (model) { return model instanceof Group ? 'group' : model.cid; }), ['before', 'group', 'after']);
		assert.deepStrictEqual(modules.models[1].modules.models.map(function (model) { return model.cid; }), ['a', 'b', 'c']);
		assert.strictEqual(result, modules.models[1]);
		assert.strictEqual(!!result.properties.layout_group, layout);
	});
	});

	it('flushes the last drag target and sibling snap before committing an immediate release', function () {
		var drag = Object.create(f.DragDrop.prototype), calls = [];
		drag.ed = {time_start: function () {}, time_end: function () {},
			align_neighbor_edges: function ($el) { assert.strictEqual($el.attr('id'), 'a'); calls.push('align'); }};
		drag.drop = {is_me: true};
		drag.$me = f.$('<div>');
		drag.view = {$el: f.$('#a').addClass('upfront-editable_entity').wrap('<div></div>').parent(), trigger: function () {}};
		drag.update_drop_timeout = function () { calls.push('target'); this.drop = {is_me: false}; };
		['update_siblings_position', 'render_drop', 'clean_elements', 'update_models', 'update_views', 'reset'].forEach(function (method) {
			drag[method] = function () { calls.push(method); };
		});
		drag._t = setTimeout(function () { calls.push('stale-timer'); }, 10000);
		drag.on_stop({pageX: 250, pageY: 40}, {});
		assert.deepStrictEqual(calls, ['target', 'update_siblings_position', 'render_drop', 'clean_elements', 'update_models', 'update_views', 'reset', 'align']);
	});

	it('aligns consecutive near-height pairs on native rows without changing the image or unmatched content', function () {
		var a = alignmentFixture(f, [[280], [92, 95], [86, 105, 416.75]]), columns = a.columns;
		assert.strictEqual(a.grid.align_neighbor_edges(columns[2][2].$el), true);
		assert.strictEqual(columns[1][0].properties.row, 19);
		assert.strictEqual(columns[2][0].properties.row, 19);
		assert.strictEqual(columns[1][1].properties.row, 21);
		assert.strictEqual(columns[2][1].object.properties.row, 21);
		assert.strictEqual(columns[1][1].$el.offset().top, columns[2][1].$el.offset().top);
		assert.strictEqual(columns[1][1].$el.outerHeight(), columns[2][1].$el.outerHeight());
		assert.strictEqual(columns[0][0].properties.row, false);
		assert.strictEqual(columns[2][2].properties.row, false);
		assert.strictEqual(columns[2][2].$el.height(), 416.75);
		assert.strictEqual(columns[1][0].$el.width(), 100);
		assert.strictEqual(a.grid.align_neighbor_edges(columns[2][2].$el), false);
	});

	it('persists small top offsets as native margins and never reduces the available content height', function () {
		var a = alignmentFixture(f, [[90], [{height: 90, top: 5}]]), left = a.columns[0][0], right = a.columns[1][0];
		a.grid.align_neighbor_edges(left.$el);
		assert.strictEqual(left.$el.offset().top, right.$el.offset().top);
		assert.ok(left.properties.class.indexOf('mt1') !== -1);
		assert.strictEqual(left.$el.outerHeight(), 90);
		assert.strictEqual(right.$el.outerHeight(), 90);
	});

	it('does not align across an intervening column or cascade a larger height difference through a middle neighbor', function () {
		var a = alignmentFixture(f, [[92], [280], [86]]);
		assert.strictEqual(a.grid.align_neighbor_edges(a.columns[0][0].$el), false);
		a = alignmentFixture(f, [[86], [92], [100]]);
		a.grid.align_neighbor_edges(a.columns[0][0].$el);
		assert.strictEqual(a.columns[0][0].properties.row, false);
		assert.strictEqual(a.columns[1][0].properties.row, 20);
		assert.strictEqual(a.columns[2][0].properties.row, 20);
	});

	it('stores alignment only in the active responsive breakpoint', function () {
		var a = alignmentFixture(f, [[92], [86]], {id: 'tablet', default: false});
		a.grid.align_neighbor_edges(a.columns[0][0].$el);
		a.columns.forEach(function (column) {
			assert.strictEqual(column[0].properties.row, false);
			assert.strictEqual(column[0].properties.breakpoint.tablet.row, 19);
			assert.strictEqual(column[0].object.properties.breakpoint.tablet.row, 19);
		});
	});

	it('ignores detached or shadow modules after a cancelled sidebar drag', function () {
		var a = alignmentFixture(f, [[92], [86]]);
		assert.strictEqual(a.grid.align_neighbor_edges(f.$('<div class="upfront-module"></div>')), false);
		a.columns[0][0].$el.closest('.upfront-editable_entities_container').wrap('<div class="upfront-region" data-name="shadow"></div>');
		assert.strictEqual(a.grid.align_neighbor_edges(a.columns[0][0].$el), false);
		assert.strictEqual(a.columns[0][0].properties.row, false);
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
		Model.prototype.replace_class = function (value) { this.columns = value; };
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
		source.get_property_value_by_name = function () { return 'c8 ml2 mr1'; };
		f.Upfront.Behaviors.GridEditor = {get_class_num: function (classes, prefix) {
			assert.strictEqual(classes, 'c8 ml2 mr1');
			return {c: 8, ml: 2, mr: 1}[prefix];
		}};
		f.Upfront.Application.layout.store_undo_state = function () { snapshots++; };
		f.editor._prepare_group_copy = function () { return {modules: [{}], wrappers: [{}]}; };
		var copy = f.editor.duplicate_group(view);
		assert.strictEqual(snapshots, 1);
		assert.strictEqual(refreshed, 1);
		assert.strictEqual(modules.items[2], copy);
		assert.strictEqual(modules.items[3], after);
		assert.strictEqual(wrappers.items[1].clear, 'clr');
		assert.strictEqual(wrappers.items[1].columns, 'c11');
		assert.strictEqual(copy.get_wrapper_id(), wrappers.items[1].get_wrapper_id());
	});

	it('passes the native context-menu view to its action and renders a dynamic group name as text', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8'),
			start = source.indexOf('ContextMenuItem = Backbone.View.extend({'),
			end = source.indexOf('\n\t\tContextMenuList', start),
			definition = vm.runInNewContext('var ' + source.slice(start, end).trim().replace(/,$/, ';') + ' ContextMenuItem;', {
				Backbone: {View: {extend: function (methods) { return methods; }}}, Upfront: f.Upfront
			}),
			view = {name: '<Kontakt "Moin">'}, received,
			item = Object.assign({$el: f.$('<li>'), for_view: view}, definition);
		item.initialize({
			get_label: function () { return 'Globale Gruppe: ' + this.for_view.name; },
			action: function (target) { received = target; }
		});
		item.render();
		assert.strictEqual(item.$el.text(), 'Globale Gruppe: <Kontakt "Moin">');
		assert.strictEqual(item.$el.children().length, 0);
		item.$el.trigger('click');
		assert.strictEqual(received, view);
	});

	it('shows the linked source only for linked groups and keeps unlink separate from ungroup', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8'),
			start = source.indexOf('createMoreOptionsControl: function() {', source.indexOf('ModuleGroup =')),
			end = source.indexOf('\n\t\t\tcreatePaddingControl:', start),
			values = {global_group_name: '<Kontakt "Moin">'},
			l10n = {global_group_linked: 'Linked to %s', global_group_unlinked: 'Not linked'},
			view = {
				model: {get_property_value_by_name: function (name) { return values[name]; }},
				createGroupLinkControl: function () { return {}; },
				createControl: function (icon, tooltip, action) { return {icon: icon, tooltip: tooltip, action: action, $el: f.$('<div>')}; },
				stopListening: function () {}
			};
		f.Upfront.Views = {Editor: {InlinePanels: {SubControl: function () {}}}};
		var methods = vm.runInNewContext('({' + source.slice(start, end).trim().replace(/,$/, '') + '})', {
			Upfront: f.Upfront, _: _, l10n: l10n,
			_Upfront_EditableEntity: {prototype: {updateControls: function () {}}}
		});
		var controls = methods.createMoreOptionsControl.call(view).sub_items;
		assert.strictEqual(controls.global.tooltip(), 'Not linked');
		assert.strictEqual(controls.local, undefined);
		values.global_group_id = 'shared-source';
		methods.updateControls.call(view);
		var tooltip = f.$('<div>').html(controls.global.tooltip());
		assert.strictEqual(tooltip.text(), 'Linked to <Kontakt "Moin">');
		assert.strictEqual(tooltip.children().length, 0);
		assert.strictEqual(controls.global.action, 'on_make_global');
		assert.strictEqual(controls.local.action, 'on_localize');
		assert.strictEqual(controls.ungroup.action, 'on_ungroup');
		assert.notStrictEqual(controls.local.icon, controls.ungroup.icon);
		values.global_group_name = 'Renamed source';
		methods.updateControls.call(view);
		assert.strictEqual(controls.global.tooltip(), 'Linked to Renamed source');
		delete values.global_group_id;
		methods.updateControls.call(view);
		assert.strictEqual(controls.global.tooltip(), 'Not linked');
		assert.strictEqual(controls.local, undefined);
	});

	it('makes native groups global with one name field, sequential defaults and an undoable unlink', function () {
		var g = globalGroupFixture(f), one = g.model('one'), two = g.model('two'), three = g.model('three');
		function open(model, saved) {
			f.editor.make_global_group({model: model, updateControls: function () {}});
			g.pending.shift().deferred.resolve({data: {groups: saved || []}});
			return f.$('#upfront-global-group-name');
		}
		assert.strictEqual(open(one).attr('placeholder'), 'Gruppe1');
		f.$('.upfront-global-group-form').trigger('submit');
		assert.strictEqual(one.values.global_group_name, 'Gruppe1');
		assert.strictEqual(one.values.global_group_id, 'global-group-1');
		assert.strictEqual(one.changes(), 1);
		assert.strictEqual(open(two).attr('placeholder'), 'Gruppe2');
		f.$('.upfront-global-group-form').trigger('submit');
		assert.strictEqual(two.values.global_group_name, 'Gruppe2');
		var input = open(three, [{name: 'Gruppe12'}]);
		assert.strictEqual(input.attr('placeholder'), 'Gruppe13');
		input.val('Kontakt "Moin"');
		f.$('.upfront-global-group-form').trigger('submit');
		assert.strictEqual(three.values.global_group_name, 'Kontakt "Moin"');
		open(one).val('Neuer Name');
		f.$('.upfront-global-group-form').trigger('submit');
		assert.strictEqual(one.values.global_group_id, 'global-group-1');
		assert.strictEqual(one.values.global_group_name, 'Neuer Name');
		f.editor.localize_group({model: one, updateControls: function () {}});
		assert.strictEqual(one.values.global_group_id, undefined);
		assert.strictEqual(two.values.global_group_name, 'Gruppe2');
		assert.strictEqual(g.undos(), 5);
	});

	it('refreshes saved global-group baselines without clearing edits made while the save response arrives', function () {
		var g = globalGroupFixture(f), one = g.model('one'), two = g.model('two');
		one.values.global_group_id = two.values.global_group_id = 'shared';
		f.editor.refresh_global_group_hashes();
		var request = g.pending.shift();
		assert.strictEqual(request.data.action, 'upfront_global_groups');
		assert.strictEqual(JSON.parse(request.data.groups).length, 2);
		two.values.content = 'Changed after save';
		request.deferred.resolve({data: {hashes: {one: 'saved-hash', two: 'old-hash'}}});
		assert.strictEqual(one.values.global_group_hash, 'saved-hash');
		assert.strictEqual(two.values.global_group_hash, undefined);
		assert.strictEqual(two.values.content, 'Changed after save');
		assert.strictEqual(one.changes(), 0);
	});

	it('manages the same shared source across copies without changing content or unlinking on a failed request', function () {
		var g = globalGroupFixture(f), one = g.model('one'), two = g.model('two'), notices = [];
		one.values.global_group_id = two.values.global_group_id = 'shared';
		one.values.global_group_name = two.values.global_group_name = 'Alt';
		one.values.content = 'Eigener Inhalt';
		f.Upfront.data.global_groups = [{id: 'shared', name: 'Alt'}];
		f.Upfront.Views.Editor.notify = function (message) { notices.push(message); };
		f.Upfront.Settings.l10n.global.views.global_group_save_error = 'Änderung fehlgeschlagen';
		f.editor._change_global_group('rename', 'shared', 'Neu');
		var rename = g.pending.shift();
		assert.strictEqual(rename.data.operation, 'rename');
		assert.strictEqual(one.values.global_group_name, 'Alt');
		rename.deferred.resolve();
		assert.strictEqual(one.values.global_group_name, 'Neu');
		assert.strictEqual(two.values.global_group_name, 'Neu');
		g.pending.shift().deferred.resolve({data: {hashes: {}}});
		f.editor._change_global_group('delete', 'shared');
		g.pending.shift().deferred.reject('Cannot write group file');
		assert.strictEqual(one.values.global_group_id, 'shared');
		assert.deepStrictEqual(notices, ['Änderung fehlgeschlagen']);
		f.editor._change_global_group('delete', 'shared');
		g.pending.shift().deferred.resolve();
		assert.strictEqual(one.values.global_group_id, undefined);
		assert.strictEqual(two.values.global_group_id, undefined);
		assert.strictEqual(one.values.content, 'Eigener Inhalt');
		assert.strictEqual(g.undos(), 2);
	});

	it('loads groups into the existing region and lightbox manager with the native jQuery AJAX response shape', function () {
		var g = globalGroupFixture(f), rendered = 0;
		f.Upfront.data.global_regions = [];
		f.editor._render_global_region_manager = function ($el) {
			rendered++;
			assert.strictEqual(f.Upfront.data.global_groups[0].name, 'Gemeinsame Gruppe');
			assert.strictEqual($el.hasClass('test-popup'), true);
		};
		f.editor.open_global_region_manager();
		g.pending.shift().deferred.resolve({data: {groups: [{id: 'shared', name: 'Gemeinsame Gruppe'}]}}, 'success', {status: 200});
		assert.strictEqual(rendered, 1);
	});

	it('includes wrapped group shadows in native grid geometry without treating their children as region-level modules', function () {
		var grid = f.load('grid-editor.js', [f.DragDrop]), $ = f.$,
			$region = $('<div class="upfront-region" data-name="shadow"><div class="upfront-editable_entities_container">' +
				'<div class="upfront-module-view"><div id="text-shadow" class="upfront-module"></div></div>' +
				'<div class="upfront-wrapper"><div id="group-shadow" class="upfront-module-group">' +
				'<div class="upfront-wrapper"><div class="upfront-module-view"><div id="group-child" class="upfront-module"></div></div></div>' +
				'</div></div></div></div>').appendTo('main');
		f.Upfront.Behaviors.GridEditor = grid;
		grid.main.$el = $('main');
		grid.get_position = function (element) { return {$el: $(element)}; };
		grid.init_margin = function () {};
		grid.update_position_data($region.find('> .upfront-editable_entities_container'), false);
		assert.deepStrictEqual(Array.from(grid.els, function (item) { return item.$el.attr('id'); }), ['text-shadow', 'group-shadow']);
		assert.strictEqual(grid.wraps.length, 1);
	});

	it('refreshes native save consumers after a successful Builder export, but not after a failed export', function () {
		var file = path.join(__dirname, '../../../../plugins/upfront-builder/app/exporter.js');
		if (!fs.existsSync(file)) this.skip();
		var exporter, request = f.$.Deferred(), events = [], errors = [], canceled = 0, refreshed = 0;
		vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
			jQuery: f.$, Upfront: f.Upfront, _: _, _upfront_post_data: {layout: {type: 'archive-home'}},
			upfrontrjs: {define: function (factory) { exporter = factory(); }}
		});
		exporter._export_layout = function () { return request.promise(); };
		f.editor.clean_region_css = function () {};
		f.editor.refresh_global_group_hashes = function () { refreshed++; };
		f.Upfront.Events.trigger = function (name) { events.push(name); };
		f.Upfront.Settings.l10n.global.application = {saving_error: 'Save failed'};
		f.Upfront.Views = {Editor: {notify: function (message, type) { errors.push([message, type]); }}};
		var loading = {
			update_loading_text: function () {}, done: function (callback) { callback(); },
			cancel: function () { canceled++; }
		};
		exporter.export_single_layout(loading, 'portal-theme');
		request.resolve();
		assert.deepStrictEqual(events, ['global:groups:changed']);
		assert.strictEqual(refreshed, 1);
		events = []; request = f.$.Deferred();
		exporter.export_single_layout(loading, 'portal-theme');
		request.reject({message: 'Conflict in <Kontakt>'});
		assert.deepStrictEqual(events, []);
		assert.strictEqual(refreshed, 1);
		assert.strictEqual(canceled, 1);
		assert.deepStrictEqual(errors, [['Conflict in &lt;Kontakt&gt;', 'error']]);
		request = f.$.Deferred();
		exporter.export_single_layout(loading, 'portal-theme');
		request.reject();
		assert.strictEqual(canceled, 2);
		assert.deepStrictEqual(errors[1], ['Save failed', 'error']);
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

	it('recognizes a group interior without capturing its outside edge or enabling nested group dragging', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype),
			$group = $('<div class="upfront-module-group" style="width:200px;height:120px"></div>').appendTo('.upfront-region'),
			view = {$el: $group}, model = {cid: 'group'};
		var offset = $.fn.offset;
		$.fn.offset = function () { return this.hasClass('upfront-module-group') ? {left: 100, top: 50} : offset.call(this); };
		drag.ed = {get_el_model: function () { return model; }};
		f.Upfront.data.module_views = {group: view};
		drag.region_drop_areas = [{$el: $('.upfront-region')}];
		drag.event = {pageX: 150, pageY: 100};
		assert.strictEqual(drag.find_drop_group(), view);
		drag.event.pageX = 105;
		assert.strictEqual(drag.find_drop_group(), false);
		drag.event.pageX = 150;
		drag.event.pageY = 169;
		assert.strictEqual(drag.find_drop_group(), view);
		drag.event.pageY = 170;
		assert.strictEqual(drag.find_drop_group(), false);
		drag.event.pageY = 51;
		assert.strictEqual(drag.find_drop_group(), view);
		drag.event.pageY = 50;
		assert.strictEqual(drag.find_drop_group(), false);
		drag.target_group_view = view;
		drag.ed.baseline = 5;
		drag.event.pageY = 180;
		assert.strictEqual(drag.find_drop_group(), view);
		drag.event.pageY = 183;
		assert.strictEqual(drag.find_drop_group(), false);
		drag.event.pageX = 105;
		drag.event.pageY = 180;
		assert.strictEqual(drag.find_drop_group(), false);
		drag.target_group_view = false;
		drag.event.pageX = 150;
		drag.event.pageY = 100;
		['is_group', 'is_object', 'is_parent_group'].forEach(function (flag) {
			drag[flag] = true;
			assert.strictEqual(drag.find_drop_group(), false);
			drag[flag] = false;
		});
		drag.breakpoint = {default: false};
		assert.strictEqual(drag.find_drop_group(), false);
		drag.breakpoint = {default: true};
		drag.region_drop_areas = [];
		assert.strictEqual(drag.find_drop_group(), false);
	});

	it('uses native group drop points and restores region placement when leaving the group', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype),
			$group = $('<div class="upfront-module-group"><div class="upfront-editable_entities_container"></div></div>').appendTo('.upfront-region'),
			group = {$el: $group}, target = group, containers = [], created = [],
			root = {$el: $('.upfront-region')}, nativeDrops = [root];
		drag.region_drop_areas = nativeDrops;
		drag.region = root;
		drag.ed = {
			containment: {$el: $('main')},
			update_position_data: function ($container) { containers.push($container[0]); },
			get_position: function ($el) { return {$el: $el, col: 12}; },
			get_region: function () { return root; }
		};
		drag.find_drop_group = function () { return target; };
		drag.set_current_region = function (region) { assert.strictEqual(region, root); };
		drag.create_drop_point = function () { created.push(this.drop_areas); };
		drag.update_drop_group();
		assert.strictEqual(drag.target_group_view, group);
		assert.strictEqual(created[0][0].view, group);
		assert.strictEqual($group.hasClass('upfront-group-drop-target'), true);
		drag.update_drop_group();
		assert.strictEqual(created.length, 1);
		target = false;
		drag.update_drop_group();
		assert.strictEqual(created[1], nativeDrops);
		assert.strictEqual(containers[0], $group.children()[0]);
		assert.strictEqual(containers[1], $('main')[0]);
		assert.strictEqual($group.hasClass('upfront-group-drop-target'), false);
	});

	it('selects the native bottom insertion point within 12 pixels of the pointer, not the helper overlap', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype), selected, updates = 0,
			region = {_id: 'main'},
			fallback = {region: region, is_me: true, priority_index: 0},
			inside = {region: region, type: 'inside', insert: ['append', $('.upfront-wrapper')], priority_index: 5};
		f.Upfront.Util = {find_sorted: function ($el, selector) { return $el.find(selector); }};
		drag.ed = {baseline: 5, get_el: function ($el) {
			assert.strictEqual($el.attr('id'), 'c');
			return {position: {left: 100, right: 200, top: 60, bottom: 140}};
		}};
		drag.$me = $('#a');
		drag.el_selector = '.upfront-module';
		drag.region = drag.current_region = region;
		drag.drops = [fallback, inside];
		drag.event = {pageX: 150, pageY: 152};
		drag.get_area_compared = function () { return 100; };
		drag.select_drop_point = function (drop) { selected = drop; };
		drag.update_drop_position = function () { updates++; };
		[128, 140, 152].forEach(function (y) {
			drag.event.pageY = y;
			drag.update_current_drop_point();
			assert.strictEqual(selected, inside);
		});
		drag.event.pageY = 153;
		drag.update_current_drop_point();
		assert.strictEqual(selected, fallback);
		drag.event = {pageX: 99, pageY: 140};
		drag.update_current_drop_point();
		assert.strictEqual(selected, fallback);
		assert.strictEqual(updates, 5);
	});

	it('chooses the closest allowed native edge and respects region, source and RTL boundaries', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype), region = {_id: 'main'},
			before = {region: region, type: 'inside', insert: ['before', $('#b')]},
			closer = {region: region, type: 'inside', insert: ['before', $('#c')]};
		drag.ed = {baseline: 5, get_el: function ($el) {
			return {position: {left: 200, right: 100, top: $el.is('#b') ? 100 : 108, bottom: 140}};
		}};
		drag.current_region = region;
		drag.event = {pageX: 150, pageY: 107};
		drag.drops = [before, closer];
		assert.strictEqual(drag.find_edge_drop(), closer);
		closer.region = {_id: 'other'};
		assert.strictEqual(drag.find_edge_drop(), before);
		before.is_me = true;
		assert.strictEqual(drag.find_edge_drop(), false);
		before.is_me = false;
		before.type = 'side-before';
		assert.strictEqual(drag.find_edge_drop(), false);
		before.type = 'inside';
		drag.ed.get_el = function () { return {position: {left: 100, right: 200, top: 100, bottom: 120}}; };
		assert.strictEqual(drag.find_edge_drop(), false);
	});

	it('offers a full-width native row below adjacent columns without capturing their inner bottom edges', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype), region = {_id: 'main', col: 12, $el: $('.upfront-region')},
			positions = {
				a: {left: 100, right: 370, top: 0, bottom: 600},
				b: {left: 100, right: 370, top: 100, bottom: 140},
				c: {left: 370, right: 640, top: 100, bottom: 240}
			};
		f.Upfront.Util = {find_sorted: function ($el, selector) { return $el.find(selector); }};
		drag.ed = {
			baseline: 5, col_size: 45,
			time_start: function () {}, time_end: function () {},
			get_el: function ($el) { return {$el: $el, position: positions[$el.attr('id')]}; },
			get_wrap_els: function (wrap) { return wrap.elements; }
		};
		drag.$me = $('#a');
		drag.$wrap = $('.upfront-wrapper');
		drag.me = {col: 6, width: 270, height: 600};
		drag.el_selector = '.upfront-module';
		drag.current_region = region;
		drag.event = {pageX: 500, pageY: 240};
		drag.update_drop_preview = function () {};
		var wrappers = [{elements: [drag.ed.get_el($('#a')), drag.ed.get_el($('#b'))]}, {elements: [drag.ed.get_el($('#c'))]}],
			full = {region: region, _id: 'full', type: 'full', insert: ['append', $('.upfront-region')],
				left: 1, right: 12, top: 1, bottom: 48, priority: {left: 1, right: 12, top: 48, bottom: 48},
				edge_position: {left: 100, right: 640, bottom: drag.get_row_edge(wrappers, true)}},
			inside = {region: region, _id: 'inside', type: 'inside', insert: ['append', $('.upfront-wrapper')]};
		assert.strictEqual(drag.get_row_edge(wrappers, false), 100);
		assert.strictEqual(full.edge_position.bottom, 240);
		drag.drops = [full, inside];
		assert.strictEqual(drag.find_edge_drop(), full);
		drag.drops.reverse();
		drag.update_current_drop_point();
		assert.strictEqual(drag.drop, full);
		assert.strictEqual(drag.drop_col, 12);
		assert.strictEqual($('.upfront-region > .upfront-drop-use').width(), 540);
		drag.event.pageY = 239;
		assert.strictEqual(drag.find_edge_drop(), inside);
		drag.event.pageY = 252;
		assert.strictEqual(drag.find_edge_drop(), full);
		drag.event.pageY = 253;
		assert.strictEqual(drag.find_edge_drop(), false);
		drag.event = {pageX: 200, pageY: 140};
		assert.strictEqual(drag.find_edge_drop(), false);
		var fullBefore = {region: region, type: 'full', insert: ['before', $('.upfront-wrapper')],
				edge_position: {left: 100, right: 640, top: drag.get_row_edge(wrappers, false)}},
			insideBefore = {region: region, type: 'inside', insert: ['before', $('#c')]};
		drag.drops = [fullBefore, insideBefore];
		drag.event = {pageX: 500, pageY: 99};
		assert.strictEqual(drag.find_edge_drop(), fullBefore);
		drag.event.pageY = 101;
		assert.strictEqual(drag.find_edge_drop(), insideBefore);
	});

	it('previews the redistributed width when moving a whole column into a sibling column', function () {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype),
			$wraps = $('<div class="upfront-wrapper"><div class="upfront-module-view"><div class="upfront-module"></div></div></div>' +
				'<div class="upfront-wrapper"><div class="upfront-module-view"><div class="upfront-module"></div></div></div>' +
				'<div class="upfront-wrapper"><div class="upfront-module-view"><div class="upfront-module"></div></div></div>').appendTo('main');
		drag.ed = {col_size: 45};
		drag.$wrap = $wraps.eq(2);
		drag.$me = drag.$wrap.find('.upfront-module');
		drag.el_selector = drag.module_selector;
		drag.me = {col: 4};
		drag.area_col = 12;
		drag.current_row_wraps = Array.from($wraps, function (el) { return {$el: $(el)}; });
		drag.drop = {type: 'inside', region: {$el: $('.upfront-region')}, left: 5, right: 8, top: 1, bottom: 20,
			insert: ['append', $wraps.eq(1)]};
		drag.update_drop_preview = function () {};
		drag.update_drop_position();
		assert.strictEqual(drag.drop_col, 6);
	});

	function freeSpan(widths, bottoms, rtl) {
		var $ = f.$, drag = Object.create(f.DragDrop.prototype), serial = 0, left = 1,
			total = widths.reduce(function (a, b) { return a+b; }, 0),
			$container = $('<div class="upfront-editable_entities_container"></div>').appendTo('main');
		f.Upfront.data.wrapper_views = {};
		var columns = widths.map(function (width, index) {
			var start = left, cid = 'free-' + index;
			left += width;
			var $el = $('<div class="upfront-wrapper"></div>').appendTo($container),
				module = {id: cid},
				element = {$el: $('<div class="upfront-module"></div>').appendTo($el),
					position: {bottom: bottoms[index]}, grid: {bottom: bottoms[index]/5}},
				wrap = {$el: $el, grid: {left: start, right: left-1}, position: {
					left: (rtl ? total-start+1 : start-1)*45,
					right: (rtl ? total-left+1 : left-1)*45
				}};
			f.Upfront.data.wrapper_views[cid] = {$el: $el};
			return {model: {cid: cid}, col: width, modules: [{model: module}], wrap: wrap, element: element};
		});
		drag.ed = {baseline: 5, col_size: 45, _new_id: function () { return ++serial; },
			time_start: function () {}, time_end: function () {},
			get_wrap: function ($el) { return columns.find(function (c) { return c.wrap.$el[0] === $el[0]; }).wrap; },
			get_wrap_els: function (wrap) { return [columns.find(function (c) { return c.wrap === wrap; }).element]; }};
		drag.$me = $('#a');
		drag.$wrap = $('#a').parent();
		drag.el_selector = drag.module_selector;
		drag.me = {col: 6, row: 6, width: 270, height: 30};
		drag.drops = [];
		drag.current_region = {_id: 'main', col: total, $el: $('.upfront-region')};
		drag.current_region_model = {get: function () { return 'Main'; }};
		drag.breakpoint = {default: true};
		return {drag: drag, columns: columns, generate: function () {
			drag.create_free_span_points([{wrappers: columns}], {}, drag.current_region);
		}};
	}

	it('previews the actual free eight-column width below adjacent columns without touching the taller image', function () {
		var a = freeSpan([4, 2, 6], [280, 190, 190]), drag = a.drag;
		a.generate();
		assert.strictEqual(drag.drops.length, 1);
		var span = drag.drops[0];
		assert.deepStrictEqual(Array.from(span.span_columns, function (c) { return c.model.cid; }), ['free-1', 'free-2']);
		drag.event = {pageX: 400, pageY: 195};
		drag.update_current_drop_point();
		assert.strictEqual(drag.drop_col, 8);
		assert.strictEqual(f.$('.upfront-drop-use').width(), 360);
		assert.strictEqual(f.$('.upfront-drop-use').attr('data-drop-columns'), '8');
		drag.event.pageY = 189;
		assert.strictEqual(drag.find_edge_drop(), false);
		drag.event.pageY = 203;
		assert.strictEqual(drag.find_edge_drop(), false);
	});

	it('finds free spans in the middle, includes shorter columns, and preserves responsive placement', function () {
		var a = freeSpan([2, 3, 4, 2, 1], [280, 190, 190, 280, 280], true);
		a.generate();
		assert.strictEqual(a.drag.drops.length, 1);
		var span = a.drag.drops[0];
		assert.strictEqual(span.right-span.left+1, 7);
		assert.strictEqual(span.edge_position.right-span.edge_position.left, 315);
		assert.deepStrictEqual(Array.from(span.span_columns, function (c) { return c.model.cid; }), ['free-1', 'free-2']);
		a = freeSpan([3, 3, 3, 3], [190, 100, 190, 280]);
		a.generate();
		assert.strictEqual(a.drag.drops.length, 1);
		assert.strictEqual(a.drag.drops[0].right-a.drag.drops[0].left+1, 9);
		a.drag.drops = [];
		a.drag.breakpoint = {default: false};
		a.generate();
		assert.strictEqual(a.drag.drops.length, 0);
	});

	['main', 'shadow'].forEach(function (source) {
		it('transfers a ' + source + ' module into the native group collection and view hierarchy', function () {
			var $ = f.$, drag = Object.create(f.DragDrop.prototype), wrapperUpdates = [], notifications = [];
			function collection(models) {
				return {
					models: models,
					remove: function (model) { this.models.splice(this.models.indexOf(model), 1); },
					reset: function (items) { this.models = items; items.forEach(function (model) { model.collection = this; }, this); },
					get_by_element_id: function (id) { return this.models.find(function (model) { return model.id === id; }); }
				};
			}
			var a = {id: 'a', shadow: source === 'shadow', get: function (key) { return this[key]; },
					unset: function (key) { delete this[key]; }, remove_property: function () {}},
				b = {id: 'b'}, c = {id: 'c'}, modules = collection([b, c]), original = collection([a]),
				wrappers = {get_by_wrapper_id: function () { return false; }},
				groupModel = {get: function (key) { return key === 'modules' ? modules : wrappers; }},
				regionModel = {cid: 'main', get: function (key) { return key === 'modules' ? original : wrappers; }},
				parent = {model: original, preserve_wrappers_breakpoint_order: function () {}, normalize_child_spacing: function () {}},
				groupParent = {model: modules, preserve_wrappers_breakpoint_order: function () {}, normalize_child_spacing: function () {}},
				group = {model: groupModel, _modules_view: groupParent, toggle_modules_interaction: function () {}};
			a.collection = original;
			$('#a, #b, #c').wrap('<div class="upfront-module-view"></div>');
			var $group = $('<div class="upfront-module-group"><div class="upfront-editable_entities_container"><div class="upfront-wrapper" id="inner"></div></div></div>').appendTo('.upfront-region');
			$group.find('#inner').append($('#b, #c').parent());
			$('#a').parent().insertAfter($('#b').parent());
			group.$el = $group;
			drag.ed = {
				wraps: [], grid: {class: 'c'},
				update_model_margin_classes: function () {},
				update_wrappers: function (model) { wrapperUpdates.push(model); },
				update_position_data: function () {}, normalize: function () {}
			};
			drag.view = {
				$el: $('#a').parent(), region_view: {_modules_view: parent}, parent_view: parent, wrapper_view: {},
				trigger: function (name) { notifications.push(name); }
			};
			drag.model = a;
			drag.el_selector = drag.module_selector;
			drag.region_model = regionModel;
			drag.current_region_model = regionModel;
			drag.current_region = drag.region = {$el: $('.upfront-region')};
			drag.target_group_view = group;
			drag.current_wrappers = wrappers;
			drag.$me = $('#a');
			drag.$wrap = $('<div>');
			drag.$container = $('.upfront-region');
			drag.$current_container = $group.children();
			drag.drop = {is_me: false, type: 'inside'};
			drag.breakpoint = {default: true};
			f.Upfront.data.region_views = {main: {_modules_view: parent}};
			f.Upfront.Views = {breakpoints_storage: {get_breakpoints: function () { return {get_enabled: function () { return []; }}; }}};
			drag.update_models();
			drag.update_views();
			assert.deepStrictEqual(Array.from(modules.models, function (model) { return model.id; }), ['b', 'a', 'c']);
			assert.strictEqual(original.models.length, 0);
			assert.strictEqual(a.collection, modules);
			assert.deepStrictEqual(wrapperUpdates, [groupModel, regionModel]);
			assert.strictEqual(drag.view.group_view, group);
			assert.strictEqual($('#a').hasClass('upfront-module-parent-group'), true);
			assert.strictEqual(drag.view.parent_view, groupParent);
			assert.strictEqual(drag.view.wrapper_view.parent_view, groupParent);
			assert.strictEqual($('#a').closest('.upfront-module-group')[0], $group[0]);
			assert.strictEqual(Boolean(a.shadow), false);
			assert.strictEqual(notifications.indexOf('on_layout') !== -1, source === 'shadow');
			if (source === 'main') {
				$('#a').parent().appendTo($('.upfront-region > .upfront-wrapper').first());
				drag.source_layout_group = group;
				drag.is_parent_group = true;
				drag.target_group_view = false;
				drag.$current_container = $('.upfront-region');
				drag.$container = $group;
				drag.$wrap = $group.find('.upfront-wrapper');
				drag.update_models();
				drag.update_views();
				assert.deepStrictEqual(Array.from(original.models, function (model) { return model.id; }), ['a']);
				assert.deepStrictEqual(Array.from(modules.models, function (model) { return model.id; }), ['b', 'c']);
				assert.strictEqual(drag.view.group_view, undefined);
				assert.strictEqual(drag.view.parent_view, parent);
				assert.strictEqual($('#a').hasClass('upfront-module-parent-group'), false);
			}
		});
	});
});
