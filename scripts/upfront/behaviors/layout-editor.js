(function ($) {

define(['dragselect'], function (DragSelect) {

var LayoutEditor = {
	selection: [], // store selection
	selecting: false, // true when selecting start, false when stopped
	selection_mode: false,
	mergeable_selectors: [],
	manual_mergeable_ns: 0,
	_import_image_ignore_key: function () {
		var stylesheet = '';
		try {
			stylesheet = String((_upfront_post_data && _upfront_post_data.layout && _upfront_post_data.layout.layout) || '').trim();
		} catch (e) {}
		return 'upfront:ignored_theme_images:' + stylesheet;
	},
	_get_ignored_theme_images: function () {
		var key = this._import_image_ignore_key(),
			ignored = []
		;
		try {
			ignored = JSON.parse(window.localStorage.getItem(key) || '[]');
		} catch (e) {
			ignored = [];
		}
		return _.isArray(ignored) ? ignored : [];
	},
	_set_ignored_theme_images: function (images) {
		try {
			window.localStorage.setItem(this._import_image_ignore_key(), JSON.stringify(_.uniq(images || [])));
		} catch (e) {}
	},
	_filter_ignored_theme_images: function (images) {
		var ignored = this._get_ignored_theme_images();
		return _.filter(images || [], function (image) {
			return ignored.indexOf(image) === -1;
		});
	},
	_ignore_theme_images: function (images) {
		var ignored = this._get_ignored_theme_images();
		this._set_ignored_theme_images(ignored.concat(images || []));
	},
	_unignore_theme_images: function (images) {
		var ignored = this._get_ignored_theme_images(),
			to_remove = images || []
		;
		this._set_ignored_theme_images(_.filter(ignored, function (image) {
			return to_remove.indexOf(image) === -1;
		}));
	},
	_debug_manual_mergeable: function (message, type) {
		$('#upfront-manual-select-debug').remove();
	},

	_clear_debug_manual_mergeable: function () {
		$('#upfront-manual-select-debug').remove();
	},
	create_mergeable: function (view, model) {
		var ed = Upfront.Behaviors.LayoutEditor,
			cancel = ".upfront-region-side-fixed, .upfront-entity_meta, .upfront-region-edit-trigger, .upfront-region-edit-fixed-trigger, .upfront-region-finish-edit, .upfront-icon-control-region-resize, .upfront-inline-modal, .upfront-inline-panels, .upfront-ui, .upfront-inline-panel, .upfront-inline-panel-item, .upfront-module-group-group, .upfront-module-group-toggle, .upfront-control, .upfront-icon-control, .upfront-object-content, .upfront-plain_txt, .upfront-text, .redactor-box, .redactor-editor, .ueditable, .ueditable-inactive, input, textarea, select, option, [contenteditable]",
			selector;

		var existing = _.find(ed.mergeable_selectors, function (entry) {
			return entry && entry.view && entry.view.cid === view.cid;
		});
		if (existing) return;

		if (!view || !view.$el || !view.el) return;
		if (_.find(ed.mergeable_selectors, function (entry) { return entry.view === view; })) return;

		view.$el.addClass('ui-selectable');
		selector = new DragSelect({
			area: view.el,
			selectables: view.$el.find('.upfront-module').get(),
			draggability: false,
			keyboardDrag: false,
			multiSelectMode: true,
			selectableClass: 'upfront-selectable-item',
			selectedClass: 'ui-selecting',
			selectorClass: 'ui-selectable-helper'
		});

		selector.subscribe('DS:start:pre', function (data) {
			var ev = data.event || {},
				target = ev.target && ev.target.nodeType === 3 ? ev.target.parentNode : ev.target,
				$target = $(target),
				button = typeof ev.button === 'number' ? ev.button : 0,
				is_editable = $target.closest('.upfront-object-content, .upfront-plain_txt, .upfront-text, .redactor-box, .redactor-editor, .ueditable, .ueditable-inactive, input, textarea, select, option, [contenteditable]').length > 0
			;

			// Preserve native caret placement and text selection in editable fields.
			if (button !== 0 || is_editable || (target && $target.closest(cancel).length)) {
				selector.break();
				return;
			}

			if (ev.preventDefault) ev.preventDefault();
			if (window.getSelection) window.getSelection().removeAllRanges();
		});
		selector.subscribe('DS:start', function (data) {
			if (data.isDragging) return;
			ed.remove_selections();
			ed.selection = [];
			ed.selecting = true;
			$('body').addClass('upfront-disable-selection');
		});
		selector.subscribe('DS:select', function (data) {
				var $el = $(data.item),
					$region;
				// make sure it's not inside module group
				if ( $el.closest('.upfront-module-group').length > 0 ) {
					selector.removeSelection(data.item, false, false);
					return;
				}
				if ( ed.selection.length > 0 ) {
					$region = $(ed.selection[0]).closest('.upfront-region');
					if ( $el.closest('.upfront-region').get(0) != $region.get(0) ) return;
				}
				ed._add_selection(data.item);
				ed._update_selection_outline();
		});
		selector.subscribe('DS:unselect', function (data) {
				ed._remove_selection(data.item);
				ed._update_selection_outline();
		});
		selector.subscribe('DS:end', function (data) {
				var $el = $(data.items || []);
				$('body').removeClass('upfront-disable-selection');
				if (window.getSelection) window.getSelection().removeAllRanges();
				ed.remove_selections();
				ed.selection = [];
				$el.each(function () {
					var $item = $(this);
					if ($item.closest('.upfront-module-group').length > 0) return;
					ed._add_selection(this);
				});
				ed._update_selection_outline();
				$el.find('.upfront-selected-border').remove();
				$('.upfront-module-group-group').remove();
				ed.parse_selections();
		});
		var entry = {
			view: view,
			selector: selector,
			cancel: cancel,
			manualNs: '.upfront-manual-select-' + (++ed.manual_mergeable_ns),
			manualBound: false
		};
		ed._bind_manual_mergeable(entry);
		ed.mergeable_selectors.push(entry);
	},

	_bind_manual_mergeable: function (entry) {
		var ed = this,
			view = entry.view,
			cancel = entry.cancel
		;

		if (entry.manualBound) return;

		entry.manualState = {
			active: false,
			dragActive: false,
			startX: 0,
			startY: 0,
			regionEl: null,
			boxEl: null,
			hasMoved: false,
			suppressClick: false
		};

		entry._manualStart = function (ev) {
			var touch = ev.type === 'touchstart',
				point = touch && ev.touches.length === 1 ? ev.touches[0] : ev,
				target = ev.target && ev.target.nodeType === 3 ? ev.target.parentNode : ev.target,
				$target = $(target),
				state = entry.manualState,
				button = typeof ev.button === 'number' ? ev.button : 0,
				selection_gesture = ed.selection_mode || ev.shiftKey,
				region = $target.closest('.upfront-region')
			;

			if (state.active) {
				if (touch && ev.touches.length !== 1) entry._manualCancel();
				return;
			}
			if (button !== 0 || !region.length || !Upfront.Application.user_can_modify_layout()) return;
			if (touch && (!ed.selection_mode || ev.touches.length !== 1)) return;
			if ($('#element-settings-sidebar').html() || $('#settings').html()) return;
			if (selection_gesture) {
				if ($target.closest('.upfront-ui, .upfront-entity_meta, .upfront-inline-panel, .upfront-control, input, textarea, select, option, [contenteditable="true"]').length) return;
			}
			else if ($target.closest(cancel).length || $target.closest('.upfront-editable_entity').length) return;

			state.active = true;
			state.dragActive = false;
			state.startX = point.pageX;
			state.startY = point.pageY;
			state.regionEl = region.get(0);
			state.hasMoved = false;
			state.selectionGesture = selection_gesture;
			state.touch = touch;
			state.target = target;
			state.boxEl = null;
			$('.ui-selectable-helper').remove();
			if (selection_gesture || touch) ev.preventDefault();
			ev.stopImmediatePropagation();
		};

		entry._manualMove = function (ev) {
			var state = entry.manualState, point;
			if (!state.active) return;
			if (state.touch !== (ev.type === 'touchmove')) return;
			if (state.touch && ev.touches.length !== 1) {
				entry._manualCancel();
				return;
			}
			point = state.touch ? ev.touches[0] : ev;

			var left = Math.min(state.startX, point.pageX),
				top = Math.min(state.startY, point.pageY),
				width = Math.abs(point.pageX - state.startX),
				height = Math.abs(point.pageY - state.startY)
			;

			state.hasMoved = state.hasMoved || width > 4 || height > 4;
			if (state.hasMoved && !state.dragActive) {
				state.dragActive = true;
				state.boxEl = $('<div class="ui-selectable-helper upfront-manual-select-box" />').css({
					left: state.startX,
					top: state.startY,
					width: 0,
					height: 0,
					display: 'block'
				}).appendTo('body');
				$('.upfront-module-group-group').hide();
				ed.selecting = true;
				$('body').addClass('upfront-disable-selection');
				if (window.getSelection) window.getSelection().removeAllRanges();
			}

			if (state.dragActive) {
				if (state.touch && typeof point.clientY === 'number') {
					state.clientY = point.clientY;
					state.clientX = point.clientX;
					entry._manualAutoScroll();
				}
				ed._debug_manual_mergeable('move ' + width + 'x' + height, 'move');
				if (state.boxEl) state.boxEl.css({ left: left, top: top, width: width, height: height });
				if (ev.preventDefault) ev.preventDefault();
				if (ev.stopPropagation) ev.stopPropagation();
			}
		};

		entry._manualEnd = function (ev) {
			var state = entry.manualState, point;
			if (!state.active) return;
			if (state.touch !== (ev.type === 'touchend')) return;
			if (state.touch && ev.touches.length) {
				entry._manualCancel();
				return;
			}
			if (state.touch && !ev.changedTouches.length) return;
			point = state.touch ? ev.changedTouches[0] : ev;

			var endX = state.touch && typeof point.clientX === 'number' ? point.clientX + window.pageXOffset : point.pageX,
				endY = state.touch && typeof point.clientY === 'number' ? point.clientY + window.pageYOffset : point.pageY,
				left = Math.min(state.startX, endX),
				top = Math.min(state.startY, endY),
				right = Math.max(state.startX, endX),
				bottom = Math.max(state.startY, endY),
				$modules
			;

			clearTimeout(state.scrollTimer);
			if (state.boxEl) state.boxEl.remove();
			state.boxEl = null;
			$('.ui-selectable-helper').remove();
			state.active = false;
			state.dragActive = false;

			$('body').removeClass('upfront-disable-selection');
			if (window.getSelection) window.getSelection().removeAllRanges();

			if (!state.hasMoved) {
				if (state.touch && state.selectionGesture) {
					var $tapped = ed._get_shift_selection_target({target: state.target, shiftKey: true});
					if ($tapped.length) ed.toggle_selection($tapped);
					ev.preventDefault();
					ev.stopImmediatePropagation();
					return;
				}
				ed._debug_manual_mergeable('end without drag (click only)', 'warn');
				if ($('.upfront-ui-selected').length > 1) {
					ed._suppress_next_layout_click_clear = true;
					setTimeout(function () {
						ed._suppress_next_layout_click_clear = false;
					}, 0);
					ed.parse_selections();
				}
				ed.selecting = false;
				return;
			}

			$modules = view.$el.find('.upfront-module').filter(function () {
				var $module = $(this);
				if (state.regionEl && $module.closest('.upfront-region').get(0) !== state.regionEl) return false;
				if ($module.closest('.upfront-module-group').length || $module.is('.upfront-module-spacer, .upfront-object-spacer, .upfront-module-disabled-all')) return false;
				return true;
			});

			ed.remove_selections();
			ed.selection = [];

			$modules.each(function () {
				var $module = $(this),
					off = $module.offset(),
					centerX = off.left + $module.outerWidth() / 2,
					centerY = off.top + $module.outerHeight() / 2
				;
				if (centerX >= left && centerX <= right && centerY >= top && centerY <= bottom) ed._add_selection(this);
			});

			ed._debug_manual_mergeable('end ok, selected ' + ed.selection.length + ' module(s)', ed.selection.length > 1 ? 'ok' : 'warn');

			ed._update_selection_outline();
			ed._suppress_next_layout_click_clear = true;
			setTimeout(function () {
				ed._suppress_next_layout_click_clear = false;
			}, 0);
			$('.upfront-module-group-group').remove();
			ed.parse_selections();
			ed.selecting = false;
			state.suppressClick = true;
			setTimeout(function () { state.suppressClick = false; }, 0);

			if (ev.preventDefault) ev.preventDefault();
			if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
		};

		entry._manualDownType = 'mouse';
		entry._manualPointerDown = function (ev) {
			var $target = $(ev.target);
			if (!(ed.selection_mode || ev.shiftKey) || !view.el.contains(ev.target) ||
				!$target.closest('.upfront-region').length || !Upfront.Application.user_can_modify_layout()) return;
			if (ev.pointerType !== 'touch' && ev.button !== 0) return;
			if ($('#element-settings-sidebar').html() || $('#settings').html()) return;
			if ($target.closest('.upfront-ui, .upfront-entity_meta, .upfront-inline-panel, .upfront-control, input, textarea, select, option, [contenteditable="true"]').length) return;
			ev.stopImmediatePropagation();
		};
		entry._manualClick = function (ev) {
			if (entry.manualState.suppressClick) {
				ev.preventDefault();
				ev.stopImmediatePropagation();
				return;
			}
			var $module = ed._get_shift_selection_target(ev);
			if (!$module.length && ed.selection_mode) $module = ed._get_shift_selection_target({target: ev.target, shiftKey: true});
			if (!$module.length) {
				if ((ev.shiftKey || ed.selection_mode) && Upfront.Application.user_can_modify_layout() &&
					$(ev.target).closest('.upfront-module-group').length &&
					!$(ev.target).closest('.upfront-ui, .upfront-entity_meta, .upfront-inline-panel, .upfront-control, input, textarea, select, option, [contenteditable="true"]').length) {
					ev.preventDefault();
					ev.stopImmediatePropagation();
				}
				return;
			}
			ev.preventDefault();
			ev.stopImmediatePropagation();
			ed.toggle_selection($module);
		};
		window.addEventListener('pointerdown', entry._manualPointerDown, true);
		view.el.addEventListener('mousedown', entry._manualStart, true);
		view.el.addEventListener('click', entry._manualClick, true);
		window.addEventListener('mousemove', entry._manualMove, true);
		window.addEventListener('mouseup', entry._manualEnd, true);
		entry._manualAutoScroll = function () {
			var state = entry.manualState,
				step = state.clientY < 48 ? -16 : (state.clientY > window.innerHeight - 48 ? 16 : 0);
			clearTimeout(state.scrollTimer);
			if (!step) return;
			state.scrollTimer = setTimeout(function () {
				if (!state.active || !state.dragActive) return;
				var before = window.pageYOffset;
				window.scrollBy(0, step);
				if (window.pageYOffset === before) return;
				var x = state.clientX + window.pageXOffset,
					y = state.clientY + window.pageYOffset;
				state.boxEl.css({
					left: Math.min(state.startX, x),
					top: Math.min(state.startY, y),
					width: Math.abs(x - state.startX),
					height: Math.abs(y - state.startY)
				});
				entry._manualAutoScroll();
			}, 40);
		};
		entry._manualCancel = function (ev) {
			if (!entry.manualState.active) return;
			if (ev && ev.type === 'touchcancel' && !entry.manualState.touch) return;
			clearTimeout(entry.manualState.scrollTimer);
			if (entry.manualState.boxEl) entry.manualState.boxEl.remove();
			entry.manualState.boxEl = null;
			entry.manualState.active = false;
			entry.manualState.dragActive = false;
			ed.selecting = false;
			$('body').removeClass('upfront-disable-selection');
			$('.upfront-module-group-group').show();
		};
		view.el.addEventListener('touchstart', entry._manualStart, {capture: true, passive: false});
		window.addEventListener('touchmove', entry._manualMove, {capture: true, passive: false});
		window.addEventListener('touchend', entry._manualEnd, {capture: true, passive: false});
		window.addEventListener('touchcancel', entry._manualCancel, true);

		entry.manualBound = true;
	},

	_unbind_manual_mergeable: function (entry) {
		if (!entry || !entry.view || !entry._manualStart) return;

		if (entry._manualDownType === 'mouse') {
			window.removeEventListener('pointerdown', entry._manualPointerDown, true);
			entry.view.el.removeEventListener('mousedown', entry._manualStart, true);
			entry.view.el.removeEventListener('click', entry._manualClick, true);
			window.removeEventListener('mousemove', entry._manualMove, true);
			window.removeEventListener('mouseup', entry._manualEnd, true);
			entry.view.el.removeEventListener('touchstart', entry._manualStart, true);
			window.removeEventListener('touchmove', entry._manualMove, true);
			window.removeEventListener('touchend', entry._manualEnd, true);
			window.removeEventListener('touchcancel', entry._manualCancel, true);
		}

		if (entry._manualCancel) entry._manualCancel();
		this._clear_debug_manual_mergeable();
		$('body').removeClass('upfront-disable-selection');
		entry._manualStart = null;
		entry._manualPointerDown = null;
		entry._manualClick = null;
		entry._manualCancel = null;
		entry._manualAutoScroll = null;
		entry._manualMove = null;
		entry._manualEnd = null;
		entry._manualDownType = null;
		entry.manualBound = false;
	},

	refresh_mergeable: function () {
		this.remove_selections();
		_.each(this.mergeable_selectors, function (entry) {
			entry.selector.setSettings({selectables: entry.view.$el.find('.upfront-module').get()});
		});
	},

	enable_mergeable: function () {
		this.remove_selections();
		var ed = this;
		_.each(this.mergeable_selectors, function (entry) {
			if (entry.selector.stopped) entry.selector.start();
			ed._bind_manual_mergeable(entry);
		});
	},

	disable_mergeable: function () {
		this.remove_selections();
		var ed = this;
		_.each(this.mergeable_selectors, function (entry) {
			entry.selector.stop(false, false, false);
			ed._unbind_manual_mergeable(entry);
		});
	},

	destroy_mergeable: function () {
		this.remove_selections();
		var ed = this;
		_.each(this.mergeable_selectors, function (entry) {
			entry.selector.stop(true, true, false);
			ed._unbind_manual_mergeable(entry);
			entry.view.$el.removeClass('ui-selectable');
		});
		this.mergeable_selectors = [];
	},

	set_selection_mode: function (enabled) {
		this.selection_mode = !!enabled;
		if (!this.selection_mode) {
			_.each(this.mergeable_selectors, function (entry) {
				if (entry._manualCancel) entry._manualCancel();
			});
			this.remove_selections();
		}
		Upfront.Events.trigger('selection:mode:changed', this.selection_mode);
	},

	_get_shift_selection_target: function (event) {
		var $target = $(event.target),
			$module = $target.closest('.upfront-module');
		if (!event.shiftKey || !Upfront.Application.user_can_modify_layout()) return $();
		if ($('#element-settings-sidebar').html() || $('#settings').html()) return $();
		if ($target.closest('.upfront-ui, .upfront-entity_meta, .upfront-inline-panel, .upfront-control, input, textarea, select, option, [contenteditable="true"]').length) return $();
		if ($module.closest('.upfront-module-group').length || $module.is('.upfront-module-spacer, .upfront-module-disabled-all')) return $();
		return $module;
	},

	toggle_selection: function ($module) {
		var ed = this,
			$region = $module.closest('.upfront-region'),
			current = Upfront.data.currentEntity;
		if (!$module.length || !$region.length) return;
		if (ed.selection.length && $(ed.selection[0]).closest('.upfront-region')[0] !== $region[0]) {
			ed.remove_selections();
		}
		if ($module.hasClass('upfront-ui-selected')) {
			ed._remove_selection($module[0]);
		}
		else {
			ed._add_selection($module[0]);
		}
		if (current) {
			current.trigger('deactivated');
			current.$el.removeClass('upfront-active_entity');
			Upfront.Events.trigger('entity:deactivated');
			Upfront.data.currentEntity = false;
		}
		ed._update_selection_outline();
		ed.parse_selections();
	},

	parse_selections: function () {
		$('.upfront-module-group-group').remove();
		if ( !$(".upfront-ui-selected").length )
			return false;

		// Disable Grouping
		if (!Upfront.Application.user_can_modify_layout()) return false;

		var ed = this,
			regions = Upfront.Application.layout.get('regions'),
			$region = $(".upfront-ui-selected:first").closest('.upfront-region'),
			region = regions.get_by_name($region.data('name')),
			$layout_group = $(".upfront-ui-selected:first").closest('.upfront-layout-group'),
			$container = $layout_group.length ? $layout_group : $region,
			container = $layout_group.length ? Upfront.Behaviors.GridEditor.get_el_model($layout_group) : region,
			region_modules = (container ? container.get("modules") : false),
			region_wrappers = (container ? container.get("wrappers") : false),
			$selected = $('.upfront-ui-selected').not('.upfront-module-spacer, .upfront-object-spacer');

		$('.upfront-ui-selected.upfront-module-spacer, .upfront-ui-selected.upfront-object-spacer').each(function(){
			ed._remove_selection(this);
		});
		if ($selected.length < 2) return false;

		var labels = Upfront.Settings.l10n.global.behaviors,
			$group = $('<div class="upfront-module-group-toggle upfront-module-group-group" role="button" tabindex="0">').text(labels.group),
			$unselected = $container.find('.upfront-module').not('.upfront-ui-selected, .upfront-module-spacer').filter(function () {
				return $(this).closest('.upfront-layout-group')[0] === $layout_group[0] && !$(this).closest('.upfront-module-group').length;
			}),
			$groups = $container.find('.upfront-module-group, .upfront-layout-group').filter(function () {
				return $(this).parent().closest('.upfront-layout-group')[0] === $layout_group[0];
			}),
			position = ed._get_group_position($selected).element;
		$group.attr('title', labels.selection_shortcut_hint);
		$group.appendTo('body').css({
			position: 'absolute',
			zIndex: 999999,
			top: position.top + Math.round((position.bottom - position.top - $group.outerHeight()) / 2),
			left: position.left + Math.round((position.right - position.left - $group.outerWidth()) / 2)
		});
		ed.selecting = false;
		function group_selection(e) {
			if (e.preventDefault) e.preventDefault();
			if (e.stopImmediatePropagation) e.stopImmediatePropagation();
			if (e.stopPropagation) e.stopPropagation();
			if ($selected.filter(function () { return $(this).closest('.upfront-layout-group')[0] !== $layout_group[0]; }).length) {
				Upfront.Views.Editor.notify(labels.selection_container_error);
				return false;
			}
			if (ed._find_affected_el($groups, position, 1) !== false) {
				Upfront.Views.Editor.notify(labels.selection_group_collision);
				return false;
			}
			if (ed._find_affected_el($unselected, position, 1) !== false) {
				Upfront.Views.Editor.notify(labels.selection_gap);
				return false;
			}
			if (!region_modules || !region_wrappers) {
				Upfront.Views.Editor.notify(labels.group_selection_error);
				return false;
			}
			var selected_ids = {};
			$selected.each(function () {
				var $item = $(this),
					item_id = $item.attr('ref_id') || $item.attr('id'),
					$entity = $item.find('> .upfront-editable_entity').eq(0),
					entity_id = $entity.length ? ($entity.attr('ref_id') || $entity.attr('id')) : false
				;
				if (item_id) selected_ids[item_id] = true;
				if (entity_id) selected_ids[entity_id] = true;
			});
			var breakpoint = Upfront.Views.breakpoints_storage.get_breakpoints().get_active().toJSON(),
				grid_ed = Upfront.Behaviors.GridEditor,
				first_module_view = false,
				matched_count = 0,
				missing_view = false,
				lines = grid_ed.parse_modules_to_lines(region_modules, region_wrappers, breakpoint.id, breakpoint.columns),
				group_lines = [],
				prev_group_lines = [],
				next_group_lines = [],
				is_prev_group_combine = false,
				is_next_group_combine = false,
				group_col = 0,
				prev_group_col = 0,
				next_group_col = 0,
				do_split = false
				;
			// Parse the lines into groups
			_.each(lines, function (l) {
				var wrappers = [],
					prev_wrappers = [],
					next_wrappers = [],
					top_wrappers = [],
					bottom_wrappers = [],
					line_col = 0,
					prev_line_col = 0,
					next_line_col = 0
					;
				_.each(l.wrappers, function (w) {
					var modules = [],
						top_modules = [],
						bottom_modules = []
						;
					_.each(w.modules, function (m) {
						var found = false,
							module_view = Upfront.data.module_views[m.model.cid],
							$model_view_el = module_view && module_view.$el ? module_view.$el : false,
							$module_entity = $model_view_el ? $model_view_el.find('> .upfront-editable_entity').eq(0) : false,
							model_element_id = m.model.get_element_id(),
							view_id = $model_view_el ? ($model_view_el.attr('ref_id') || $model_view_el.attr('id')) : false,
							entity_id = ($module_entity && $module_entity.length) ? ($module_entity.attr('ref_id') || $module_entity.attr('id')) : false
						;
						found = !!(
							(model_element_id && selected_ids[model_element_id]) ||
							(view_id && selected_ids[view_id]) ||
							(entity_id && selected_ids[entity_id])
						);
						if ( found ) {
							matched_count++;
							if (!module_view) missing_view = true;
							if ( first_module_view === false ) {
								first_module_view = module_view;
							}
							modules.push(m);
						}
						if ( !found ) {
							if ( modules.length == 0 ) {
								top_modules.push(m);
							}
							else {
								bottom_modules.push(m);
							}
						}
					});
					if ( modules.length > 0 ) {
						wrappers.push({
							modules: modules,
							top_modules: top_modules,
							bottom_modules: bottom_modules,
							model: w.model,
							col: w.col,
							clear: w.clear,
							spacer: w.spacer,
							order: w.order
						});
						line_col += w.col;
						if ( top_modules.length ) {
							top_wrappers.push({
								modules: top_modules,
								model: w.model,
								col: w.col,
								clear: w.clear,
								spacer: w.spacer,
								order: w.order
							});
						}
						if ( bottom_modules.length ) {
							bottom_wrappers.push({
								modules: bottom_modules,
								model: w.model,
								col: w.col,
								clear: w.clear,
								spacer: w.spacer,
								order: w.order
							});
						}
					}
					else {
						( wrappers.length == 0 ? prev_wrappers : next_wrappers ).push({
							modules: w.modules,
							model: w.model,
							col: w.col,
							clear: w.clear,
							spacer: w.spacer,
							order: w.order
						});
						if ( wrappers.length == 0 ) prev_line_col += w.col;
						else next_line_col += w.col;
					}
				});
				if ( wrappers.length > 0 ) {
					group_lines.push({
						wrappers: wrappers,
						top_wrappers: top_wrappers,
						bottom_wrappers: bottom_wrappers,
						col: line_col
					});
					group_col = line_col > group_col ? line_col : group_col;
					if ( prev_wrappers.length > 0 ) {
						prev_group_lines.push({
							wrappers: prev_wrappers,
							col: prev_line_col
						});
						prev_group_col = prev_line_col > prev_group_col ? prev_line_col : prev_group_col;
					}
					if ( next_wrappers.length > 0 ) {
						next_group_lines.push({
							wrappers: next_wrappers,
							col: next_line_col
						});
						next_group_col = next_line_col > next_group_col ? next_line_col : next_group_col;
					}
				}
			});
			if (!group_lines.length || !first_module_view || missing_view || matched_count !== $selected.length) {
				Upfront.Views.Editor.notify(labels.group_selection_error);
				return false;
			}
			ed.create_undo();
			grid_ed.start(first_module_view, first_module_view.model);

			// Group only selected modules; split leftovers only when there are no adjacent wrappers.
			do_split = ( prev_group_lines.length == 0 && next_group_lines.length == 0 );
			if (!ed._do_group(group_lines, container, false, do_split, false)) {
				Upfront.Views.Editor.notify(labels.group_selection_error);
				return false;
			}

			// now normalize the wrappers
			grid_ed.update_position_data($container.find('.upfront-editable_entities_container:first'));
			grid_ed.update_wrappers(container, $layout_group.length ? $layout_group : undefined);

			ed.remove_selections();
			return false;
		}
		$group.on('mousedown', group_selection);
		$group.on('keydown', function (event) {
			if (event.which === 13 || event.which === 32) group_selection(event);
		});
	},

	_do_group: function (lines, region, force_add_wrapper, do_split, allow_nested_groups, layout_group)  {
		var ed = this,
			grid_ed = Upfront.Behaviors.GridEditor,
			has_real_modules = false,
			real_module_count = 0,
			allow_nested_groups = (allow_nested_groups !== false),
			add_wrapper = (force_add_wrapper === true),
			do_split = ( do_split === true ),
			region_modules = region.get("modules"),
			region_wrappers = region.get("wrappers"),
			group_id = Upfront.Util.get_unique_id("module-group"),
			group = new Upfront.Models.ModuleGroup(),
			group_view = false,
			group_modules = group.get('modules'),
			group_wrappers = group.get('wrappers'),
			group_module_items = [],
			module_order = region_modules.map(function (module) { return module.cid; }),
			group_wrapper = false,
			group_wrapper_id = false,
			group_col = 0,
			add_index = false,
			top_add_index = false,
			breakpoints = Upfront.Views.breakpoints_storage.get_breakpoints().get_enabled()
		;
		_.each(lines, function (l) {
			_.each(l.wrappers, function (w) {
				_.each(w.modules, function (m) {
					if (!m.spacer) {
						has_real_modules = true;
						real_module_count++;
					}
				});
			});
		});
		if (!has_real_modules || real_module_count < 2) return false;
		if (layout_group) {
			group.set_property('layout_group', true, true);
			group.set_property('use_padding', false, true);
		}

		_.each(lines, function (l, li) {
			group_col = l.col > group_col ? l.col : group_col;
			_.each(l.wrappers, function (w, wi) {
				var new_wrapper = new Upfront.Models.Wrapper({}),
					new_wrapper_id = Upfront.Util.get_unique_id("wrapper"),
					wrapper_view = Upfront.data.wrapper_views[w.model.cid],
					has_top_modules = ( 'top_modules' in w && w.top_modules.length > 0 ),
					has_bottom_modules = ( 'bottom_modules' in w && w.bottom_modules.length > 0 )
				;
				new_wrapper.set_property('wrapper_id', new_wrapper_id);
				new_wrapper.set_property('class', w.model.get_property_value_by_name('class'));
				new_wrapper.replace_class(grid_ed.grid['class'] + w.col);
				group_wrappers.add(new_wrapper);
				_.each(w.modules, function (m, mi) {
					var index = module_order.indexOf(m.model.cid),
						view = Upfront.data.module_views[m.model.cid]
					;
					if ( add_index === false ) {
						add_index = index;
					}
					m.model.set_property('wrapper_id', new_wrapper_id, true);
					region_modules.remove(m.model, {silent: true});
					view.$el.detach(); // Detach element from DOM, will render later with group render
					if ( !has_top_modules && !has_bottom_modules ) {
						wrapper_view.$el.detach(); // Detach wrapper view from DOM too
					}
					group_module_items.push({ model: m.model, index: index });
				});
				if ( li == 0 && wi == 0 ) {
					// First wrapper is now used for group wrapper
					group_wrapper_id = w.model.get_wrapper_id();
					group_wrapper = w.model;
				}
				else if ( !has_top_modules ) {
					// Unused wrapper, remove
					region_wrappers.remove(w.model);
				}
			});
			if ( 'bottom_wrappers' in l && l.bottom_wrappers.length > 1 ) {
				// Has bottom wrappers, let's group that too
				if ( do_split || !allow_nested_groups ) {
					ed._do_split(l.bottom_wrappers, region);
				}
				else {
					ed._do_group([{
						wrappers: l.bottom_wrappers,
						col: l.col
					}], region, false, false, allow_nested_groups);
				}
			}
			if ( 'top_wrappers' in l && l.top_wrappers.length > 1 ) {
				// Has top wrappers, let's group that too, create new wrapper instead
				if ( do_split || !allow_nested_groups ) {
					// We don't actually split the top wrappers, the group will be render below that
					// But we need to fix the element position
					_.each(l.top_wrappers, function (w, wi) {
						_.each(w.modules, function (m, mi) {
							var index = region_modules.indexOf(m.model);
							if ( top_add_index === false ) {
								top_add_index = index;
								return;
							}
							region_modules.remove(m.model, {silent: true});
							top_add_index++;
							m.model.add_to(region_modules, top_add_index);
						});
					});
					if ( top_add_index !== false ) {
						add_index = top_add_index+1;
					}
					add_wrapper = true;
				}
				else {
					ed._do_group([{
						wrappers: l.top_wrappers,
						col: l.col
					}], region, false, false, allow_nested_groups);
				}
			}
		});
		if ( add_wrapper ) {
			group_wrapper = new Upfront.Models.Wrapper({});
			group_wrapper_id = Upfront.Util.get_unique_id("wrapper");
			region_wrappers.add(group_wrapper);
		}
		group_wrapper.set_property('wrapper_id', group_wrapper_id);
		group_wrapper.replace_class(grid_ed.grid['class'] + group_col);
		group.set_property('wrapper_id', group_wrapper_id);
		group.set_property('element_id', group_id);
		group.replace_class(grid_ed.grid['class'] + group_col);
		group.set_property('original_col', group_col);
		// Let's try to update breakpoint data as needed too
		var wrapper_data = group_wrapper && group_wrapper.get_property_value_by_name('breakpoint') || {},
			data = group.get_property_value_by_name('breakpoint') || {}
		;
		_.each(breakpoints, function(each){
			var breakpoint = each.toJSON();
			if ( breakpoint['default'] ) return;
			if ( wrapper_data && wrapper_data[breakpoint.id] && wrapper_data[breakpoint.id].edited ) {
				if ( ! _.isObject(data[breakpoint.id]) ) {
					data[breakpoint.id] = { edited: false };
				}
				// Wrapper is edited in this breakpoint, let's apply columns from wrapper for this breakpoint
				if ( !data[breakpoint.id].edited && _.isNumber(wrapper_data[breakpoint.id].col) ) {
					data[breakpoint.id].col = wrapper_data[breakpoint.id].col;
					data[breakpoint.id].edited = true;
					group.set_property('breakpoint', Upfront.Util.clone(data));
				}
			}
		});
			var sorted_group_items = _.sortBy(group_module_items, function (item) {
				return item.index;
			});
			if ( sorted_group_items.length > 0 && top_add_index === false ) {
				add_index = sorted_group_items[0].index;
			}
			_.each(sorted_group_items, function (item) {
				group_modules.add(item.model);
			});
		group.add_to(region_modules, add_index);
		Upfront.Events.trigger("entity:module_group:group", group, region);
		return group;
	},

	_prepare_group_copy: function (data) {
		var copy = Upfront.Util.model_to_json(data),
			ids = Object.create(null);
		function collect(node) {
			if (!node || typeof node !== 'object') return;
			_.each(node.properties, function (property) {
				if (!property.value || !/^(element_id|wrapper_id|anchor)$/.test(property.name)) return;
				if (!ids[property.value]) {
					ids[property.value] = Upfront.Util.get_unique_id(property.name === 'wrapper_id' ? 'wrapper' :
						(property.name === 'anchor' ? property.value : (node.modules ? 'module-group' : (node.objects ? 'module' : 'object'))));
				}
			});
			_.each(['modules', 'objects', 'wrappers'], function (key) { _.each(node[key], collect); });
		}
		collect(copy);
		var references = new RegExp('([#.])(' + _.keys(ids).map(Upfront.Util.preg_quote).join('|') + ')(?=$|[^A-Za-z0-9_-])', 'g');
		function remap(value, key) {
			if (typeof value === 'string') {
				if (/^(element_id|wrapper_id|anchor)$/.test(key)) return ids[value] || value;
				if (/^(href|link|url)$/.test(key)) {
					value = value.replace(/#([^#]+)$/, function (fragment, id) { return ids[id] ? '#' + ids[id] : fragment; });
				}
				if (/css|style/i.test(key)) value = value.replace(references, function (match, prefix, id) { return prefix + ids[id]; });
				return value.replace(/\b(id|for|class|href|aria-labelledby|aria-describedby)=(["'])(.*?)\2/g, function (match, attribute, quote, content) {
					var replacement = attribute === 'href'
						? content.replace(/#([^#]+)$/, function (fragment, id) { return ids[id] ? '#' + ids[id] : fragment; })
						: content.split(/\s+/).map(function (id) { return ids[id] || id; }).join(' ');
					return attribute + '=' + quote + replacement + quote;
				});
			}
			if (!value || typeof value !== 'object') return value;
			if (value.name === 'class' && typeof value.value === 'string') {
				value.value = value.value.split(/\s+/).map(function (id) { return ids[id] || id; }).join(' ');
				return value;
			}
			_.each(value, function (child, name) {
				if (name !== 'name') value[name] = remap(child, name === 'value' ? value.name : name);
			});
			return value;
		}
		return remap(copy, '');
	},

	_global_group_models: function () {
		var groups = [];
		function visit(model) {
			if (model.get('name') === 'shadow') return;
			var modules = model.get('modules'), regions = model.get('regions');
			if (modules && model.get('wrappers') && model.get_property_value_by_name('global_group_id')) groups.push(model);
			if (regions) regions.each(visit);
			if (modules) modules.each(visit);
		}
		visit(Upfront.Application.layout);
		return groups;
	},

	_global_group_request: function (groups) {
		return Upfront.Util.post({
			action: 'upfront_global_groups',
			storage_key: _upfront_save_storage_key,
			groups: JSON.stringify(groups || [])
		}).fail(function (error) {
			Upfront.Util.log(error);
			Upfront.Views.Editor.notify(Upfront.Settings.l10n.global.views.global_group_error);
		});
	},

	_global_group_definitions: function (groups) {
		var definitions = _.indexBy(groups, 'id');
		this._global_group_models().forEach(function (model) {
			var id = model.get_property_value_by_name('global_group_id');
			if (definitions[id]) return;
			definitions[id] = {
				id: id, name: model.get_property_value_by_name('global_group_name'),
				data: Upfront.Util.model_to_json(model),
				hash: model.get_property_value_by_name('global_group_hash'), unsaved: true,
				columns: Upfront.Behaviors.GridEditor.get_class_num(model.get_property_value_by_name('class'), 'c')
			};
		});
		return _.sortBy(_.values(definitions), 'name');
	},

	_change_global_group: function (operation, id, name) {
		var ed = this, source = _.findWhere(Upfront.data.global_groups, {id: id}),
			request = source && source.unsaved ? $.Deferred().resolve().promise() : Upfront.Util.post({
				action: 'upfront_global_groups', operation: operation, id: id, name: name,
				storage_key: _upfront_save_storage_key
			});
		return request.done(function () {
			ed.create_undo();
			ed._global_group_models().forEach(function (model) {
				if (model.get_property_value_by_name('global_group_id') !== id) return;
				if (operation === 'delete') {
					ed._localize_group_model(model);
				} else {
					model.set_property('global_group_name', name, true);
					model.get('properties').trigger('change');
				}
				var view = Upfront.data.module_views[model.cid];
				if (view) view.updateControls();
			});
			Upfront.Events.trigger('global:groups:changed');
			ed.refresh_global_group_hashes();
		}).fail(function (error) {
			Upfront.Util.log(error);
			Upfront.Views.Editor.notify(Upfront.Settings.l10n.global.views.global_group_save_error);
		});
	},

	refresh_global_group_hashes: function () {
		var ed = Upfront.Behaviors.LayoutEditor,
			models = ed._global_group_models(),
			data = models.map(function (model) { return Upfront.Util.model_to_json(model); }),
			snapshots = data.map(function (group) { return JSON.stringify(group); });
		if (!models.length) return;
		return ed._global_group_request(data).done(function (response) {
			models.forEach(function (model, index) {
				var hash = response.data.hashes[model.get_element_id()];
				if (hash && JSON.stringify(Upfront.Util.model_to_json(model)) === snapshots[index]) {
					model.set_property('global_group_hash', hash, true);
				}
			});
		});
	},

	make_global_group: function (view) {
		if (!Upfront.Application.user_can_modify_layout()) return false;
		var ed = this, l10n = Upfront.Settings.l10n.global.views;
		return Upfront.Popup.open(function (data, $top) {
			var $content = $(this);
			$top.append($('<h3></h3>').text(view.model.get_property_value_by_name('global_group_id') ? l10n.rename_group : l10n.make_global_group));
			$content.html($('<p class="upfront-popup-placeholder"></p>').text(l10n.global_group_loading));
			ed._global_group_request().done(function (response) {
				Upfront.data.global_groups = ed._global_group_definitions(response.data.groups);
				var number = 0, names = response.data.groups.map(function (group) { return group.name; });
				ed._global_group_models().forEach(function (model) { names.push(model.get_property_value_by_name('global_group_name')); });
				names.forEach(function (name) {
					var match = /^Gruppe(\d+)$/.exec(name);
					if (match) number = Math.max(number, Number(match[1]));
				});
				var defaultName = 'Gruppe' + (number + 1),
					$form = $('<form class="upfront-global-group-form"></form>'),
					$label = $('<label for="upfront-global-group-name"></label>').text(l10n.global_group_name),
					$input = $('<input id="upfront-global-group-name" class="upfront-field-text" type="text">')
						.attr('placeholder', defaultName)
						.val(view.model.get_property_value_by_name('global_group_name') || '');
				$form.append($label, $input, $('<button class="upfront-save-button" type="submit"></button>').text(l10n.save));
				$form.on('submit', function (event) {
					event.preventDefault();
					if (view.model.get_property_value_by_name('global_group_id')) {
						ed._change_global_group('rename', view.model.get_property_value_by_name('global_group_id'), $input.val().trim() || defaultName)
							.done(function () { Upfront.Popup.close(); });
						return;
					}
					ed.create_undo();
					view.model.set_property('global_group_id', view.model.get_property_value_by_name('global_group_id') || Upfront.Util.get_unique_id('global-group'), true);
					view.model.set_property('global_group_name', $input.val().trim() || defaultName, true);
					view.model.get('properties').trigger('change');
					view.updateControls();
					Upfront.Events.trigger('global:groups:changed');
					Upfront.Popup.close();
				});
				$content.empty().append($form);
				$input.trigger('focus');
			});
		}, {width: 420}, 'global-group-name');
	},

	localize_group: function (view) {
		if (!Upfront.Application.user_can_modify_layout()) return false;
		this.create_undo();
		this._localize_group_model(view.model);
		view.updateControls();
		Upfront.Events.trigger('global:groups:changed');
	},

	_localize_group_model: function (model) {
		['global_group_id', 'global_group_name', 'global_group_hash'].forEach(function (name) {
			model.remove_property(name, true);
		});
		model.get('properties').trigger('change');
	},

	duplicate_group: function (view) {
		if (!Upfront.Application.user_can_modify_layout()) return false;
		var parent = view.group_view ? view.group_view.model : view.region,
			modules = parent.get('modules'),
			wrappers = parent.get('wrappers'),
			wrapper = wrappers.get_by_wrapper_id(view.model.get_wrapper_id());
		if (!wrapper) {
			Upfront.Util.log('Cannot duplicate group without its native wrapper.');
			Upfront.Views.Editor.notify(Upfront.Settings.l10n.global.behaviors.group_copy_error);
			return false;
		}
		var data = this._prepare_group_copy({modules: [view.model], wrappers: [wrapper]}),
			group = new Upfront.Models.ModuleGroup(data.modules[0]),
			group_wrapper = new Upfront.Models.Wrapper(data.wrappers[0]),
			index = modules.indexOf(view.model);
		var grid = Upfront.Behaviors.GridEditor, classes = view.model.get_property_value_by_name('class');
		group_wrapper.replace_class('c' + (grid.get_class_num(classes, 'c') + grid.get_class_num(classes, 'ml') + grid.get_class_num(classes, 'mr')));
		modules.each(function (module, position) {
			if (module.get_wrapper_id() === wrapper.get_wrapper_id()) index = Math.max(index, position);
		});
		this.create_undo();
		this.remove_selections();
		group_wrapper.add_class('clr');
		group_wrapper.add_to(wrappers, wrappers.indexOf(wrapper) + 1);
		group.add_to(modules, index + 1);
		view.parent_view.apply_flexbox_clear();
		this.refresh_mergeable();
		return group;
	},

	_do_combine: function (lines, region) {
		var ed = this,
			grid_ed = Upfront.Behaviors.GridEditor,
			region_modules = region.get("modules"),
			region_wrappers = region.get("wrappers"),
			wrappers_col = [],
			wrappers_combine = [],
			can_combine = true
		;
		_.each(lines, function (l, li) {
			if ( !(li in wrappers_col) ) wrappers_col[li] = [];
			_.each(l.wrappers, function (w, wi) {
				if ( !(wi in wrappers_combine) ) wrappers_combine[wi] = [];
				wrappers_col[li][wi] = w.col;
				wrappers_combine[wi].push(w);
			});
		});
		// Check if it's possible to combine modules to the same wrapper
		if ( wrappers_col.length > 1 ) {
			for ( var i = 1; i < wrappers_col.length; i++ ) {
				if ( !_.isEqual(wrappers_col[i-1], wrappers_col[i]) ) {
					can_combine = false;
					break;
				}
			}
		}
		if ( !can_combine ) return false;
		_.each(wrappers_combine, function (combine) {
			var add_index = 0,
				spacers = _.filter(combine, function(w){ return w.spacer; }),
				all_spacers = ( combine.length == spacers.length ),
				wrapper_id
			;
			_.each(combine, function (w, wi) {
				if ( wi == 0 ) {
					// The first wrapper which we'll use for combine
					wrapper_id = w.model.get_wrapper_id();
					add_index = region_modules.indexOf(_.last(w.modules).model);
					if ( w.spacer && !all_spacers ) {
						// It's spacer but we have other element below, so just remove this spacer
						_.each(w.modules, function (m) {
							region_modules.remove(m.model);
						});
						add_index--;
					}
					return;
				}
				region_wrappers.remove(w.model);
				if ( w.spacer ) {
					_.each(w.modules, function (m) {
						region_modules.remove(m.model);
					});
				}
				else {
					_.each(w.modules, function (m, mi) {
						m.model.set_property('wrapper_id', wrapper_id, true);
						region_modules.remove(m.model, {silent: true});
						add_index++;
						m.model.add_to(region_modules, add_index);
					});
				}
			});
		});
		return true;
	},

	_do_split: function (wrappers, region) {
		var ed = this,
			grid_ed = Upfront.Behaviors.GridEditor,
			region_modules = region.get("modules"),
			region_wrappers = region.get("wrappers")
		;
		_.each(wrappers, function (w, wi) {
			var new_wrapper = new Upfront.Models.Wrapper({}),
				new_wrapper_id = Upfront.Util.get_unique_id("wrapper")
			;
			new_wrapper.set_property('wrapper_id', new_wrapper_id);
			new_wrapper.set_property('class', w.model.get_property_value_by_name('class'));
			region_wrappers.add(new_wrapper);
			_.each(w.modules, function (m, mi) {
				var index = region_modules.indexOf(m.model);
				m.model.set_property('wrapper_id', new_wrapper_id, true);
				region_modules.remove(m.model, {silent: true});
				m.model.add_to(region_modules, index);
			});
		});
		return true;
	},

	_get_group_position: function ($selected) {
		var sel_top = sel_left = sel_right = sel_bottom = false,
			wrap_top = wrap_left = wrap_right = wrap_bottom = false
		;
		$selected.each(function(){
			var off = $(this).offset(),
				width = Math.round(parseFloat($(this).css('width'))),
				height = Math.round(parseFloat($(this).css('height'))),
				$wrap = $(this).closest('.upfront-wrapper'),
				wrap_off = $wrap.offset(),
				wrap_width = Math.round(parseFloat($wrap.css('width'))),
				wrap_height = Math.round(parseFloat($wrap.css('height')))
			;
			off.left = Math.round(off.left);
			off.top = Math.round(off.top);
			off.right = off.left + width;
			off.bottom = off.top + height;
			sel_top = ( sel_top === false || off.top < sel_top ) ? off.top : sel_top;
			sel_bottom = ( sel_bottom === false || off.bottom > sel_bottom ) ? off.bottom : sel_bottom;
			sel_left = ( sel_left === false || off.left < sel_left ) ? off.left : sel_left;
			sel_right = ( sel_right === false || off.right > sel_right ) ? off.right : sel_right;
			if (typeof wrap_off === 'undefined') return;
			wrap_off.left = Math.round(wrap_off.left);
			wrap_off.top = Math.round(wrap_off.top);
			wrap_off.right = wrap_off.left + wrap_width;
			wrap_off.bottom = wrap_off.top + wrap_height;
			wrap_top = ( wrap_top === false || wrap_off.top < wrap_top ) ? wrap_off.top : wrap_top;
			wrap_bottom = ( wrap_bottom === false || wrap_off.bottom > wrap_bottom ) ? wrap_off.bottom : wrap_bottom;
			wrap_left = ( wrap_left === false || wrap_off.left < wrap_left ) ? wrap_off.left : wrap_left;
			wrap_right = ( wrap_right === false || wrap_off.right > wrap_right ) ? wrap_off.right : wrap_right;
		});
		return {
			element: {
				top: sel_top,
				bottom: sel_bottom,
				left: sel_left,
				right: sel_right
			},
			wrapper: {
				top: wrap_top,
				bottom: wrap_bottom,
				left: wrap_left,
				right: wrap_right
			}
		};
	},

	_find_affected_el: function ($els, pos, tolerance) {
		if ( this.selection.length == 0 ) return false;
		var $affected = false;
		tolerance = tolerance || 0;
		$els.each(function(){
			var off = $(this).offset(),
				width = Math.round(parseFloat($(this).css('width'))),
				height = Math.round(parseFloat($(this).css('height'))),
				top = Math.round(off.top),
				left = Math.round(off.left),
				bottom = top + height,
				right = left + width
			;
			if ( pos.top + tolerance < bottom && pos.bottom - tolerance > top && pos.left + tolerance < right && pos.right - tolerance > left ) {
				$affected = $affected !== false ? $affected.add($(this)) : $(this);
			}
		});
		return $affected;
	},

	_update_selection_outline: function () {
		var $selection = $('#upfront-group-selection'),
			group = this._get_group_position($(this.selection));

		if (!this.selection.length) {
			$selection.remove();
			return;
		}
		if ( !$selection.length ){
			$selection = $('<div id="upfront-group-selection" />');
			$selection.appendTo('body');
		}
		$selection.css({
			top: group.element.top,
			left: group.element.left,
			height: group.element.bottom - group.element.top,
			width: group.element.right - group.element.left
		});
	},

	_add_selection: function (el) {
		if ($(el).hasClass('upfront-module-spacer') || $(el).hasClass('upfront-object-spacer')) return;
		var find = _.find(this.selection, function(sel){ return (sel == el); });
		if ( find ) return;
		this.selection.push(el);
		$(el).addClass('upfront-ui-selected');
		//$(el).prepend('<div class="upfront-selected-border" />');
	},

	/**
	 * Automatically resolve conflict on adding multiple selections
	 */
	_add_selections: function ($selecting, $affected_els, $restrict_els) {
		var ed = this,
			selected = [],
			group,
			$affected,
			$restricted
		;
		// Add selection one-by-one
		$selecting.each(function () {
			var el = this,
				find = _.find(ed.selection, function(sel){ return (sel == el); }),
				$affected_els_tmp = $($affected_els)
			;
			if ( find ) return;
			selected = [];
			group = ed._get_group_position( $(ed.selection).add(this) );
			$affected = ed._find_affected_el( $affected_els_tmp, group.element);
			// Find all affected elements by this selection
			while ( $affected !== false ) {
				$affected.each(function(){ selected.push(this); });
				$affected_els_tmp = $affected_els_tmp.not($affected);
				group = ed._get_group_position( $(ed.selection).add(selected) );
				$affected = ed._find_affected_el( $affected_els_tmp, group.element );
			}
			// Make sure no restricted element is on the way
			$restricted = ed._find_affected_el( $restrict_els, group.element );
			if ( $restricted !== false ) return;
			// Safe, now properly add selection
			_.each(selected, function (sel) {
				ed._add_selection(sel);
			});
		});

		return;
	},

	_remove_selection: function (el) {
		this.selection = _.reject(this.selection, function(sel){ return (sel == el); });
		$(el).find('.upfront-selected-border').remove();
		$(el).removeClass('upfront-ui-selected ui-selected');
	},

	remove_selections: function () {
		var ed = Upfront.Behaviors.LayoutEditor;
		$(ed.selection).add('.upfront-ui-selected').each(function(){
			ed._remove_selection(this);
		});
		ed.selection = [];
		ed._update_selection_outline();
		$('.upfront-module-group-group').remove();
	},

	create_undo: function () {
		Upfront.Application.layout.store_undo_state();
	},
	apply_history_change: function () {
		var regions = Upfront.Application.layout.get("regions"),
			region = regions ? regions.get_by_name('shadow') : false
		;
		if (regions && region) { regions.remove(region); region = false; }
		//Upfront.Application.layout_view.local_view = false;
		Upfront.Application.layout_view.render();
	},

	save_dialog: function (on_complete, context, layout_changed, is_archive, plugin_layout) {
		$("body").append("<div id='upfront-save-dialog-background' />");
		$("body").append("<div id='upfront-save-dialog' />");
		var $dialog = $("#upfront-save-dialog"),
			$bg = $("#upfront-save-dialog-background"),
			current = Upfront.Application.layout.get("current_layout"),
			html = ''
		;
		is_archive = true === is_archive;

		var bl = Upfront.Settings.l10n.global.behaviors;

		if ( is_archive ) {
			html += '<p>' + bl.this_archive_only + '</p>';
		} else if (typeof plugin_layout !== 'undefined') {
			var lt, ltp, message;
			var pll = plugin_layout.l10n || {};
			lt = pll.layout_type || bl.layout;
			ltp = pll.layout_type_plural || bl.layouts_of_this_type;
			message = bl.this_layout_only
					.replace('LAYOUT_TYPE_PLURAL', ltp)
					.replace(/LAYOUT_TYPE/g, lt);
			html += '<p>' + message + '</p>';
		} else {
			html += '<p>' + bl.this_post_only + '</p>';
		}
		$.each(_upfront_post_data.layout, function (idx, el) {
			//var checked = el == current ? "checked='checked'" : '';
			//html += '<input type="radio" name="upfront_save_as" id="' + el + '" value="' + el + '" ' + checked + ' />';
			//html += '&nbsp;<label for="' + el + '">' + Upfront.Settings.LayoutEditor.Specificity[idx] + '</label><br />';
			if ( idx == 'type' ) return;
			if ( is_archive ) {
				html += '<span class="upfront-save-button" data-save-as="' + el + '">' + Upfront.Settings.LayoutEditor.ArchiveSpecificity[idx] + '</span>';
			}
			else {
				html += '<span class="upfront-save-button" data-save-as="' + el + '">' + Upfront.Settings.LayoutEditor.Specificity[idx] + '</span>';
			}
		});
		//html += '<button type="button" id="upfront-save_as">Save</button>';
		//html += '<button type="button" id="upfront-cancel_save">Cancel</button>';

		//$bg.remove(); $dialog.remove();
		//on_complete.apply(context, [_upfront_post_data.layout.specificity]);
		//return false;

		if(
				true === Upfront.plugins.isForbiddenByPlugin('show save as dialog') ||
				layout_changed !== true
		) {
			$bg.remove(); $dialog.remove();
			on_complete.apply(context, ['single-post']);
		} else {
			$dialog
				.html(html)
			;
			$("#upfront-save-dialog").on("click", ".upfront-save-button", function () {
				/*var $check = $dialog.find(":radio:checked"),
					selected = $check.length ? $check.val() : false
				;*/
				var selected = $(this).attr('data-save-as');
				$bg.remove(); $dialog.remove();
				on_complete.apply(context, [selected]);

				// call the listener on upfront-post-edit.js to continue saving post object
				Upfront.Events.trigger('command:proceed:save:post');

				return false;
			});
			$("#upfront-save-dialog-background").on("click", function () {
				$bg.remove(); $dialog.remove();
				return false;
			});
		}
	},
	/* Cleanup region CSS, running on save/export */
	clean_region_css: function () {
		var me = this,
			cssEditor = Upfront.Application.cssEditor,
            ed = Upfront.Behaviors.LayoutEditor,
			elementTypes = [cssEditor.elementTypes.RegionContainer, cssEditor.elementTypes.Region],
			layout = _upfront_post_data.layout,
			layout_id = layout.specificity || layout.item || layout.type,
			regions = Upfront.Application.layout.get('regions'),
			styleExists = [],
			deleteDatas = [],
			deleteFunc = function (index) {
				if ( ! deleteDatas[index] ) {
					Upfront.Views.Editor.notify(Upfront.Settings.l10n.global.behaviors.region_css_cleaned);
					deferred.resolve();
					return;
				}
				var elementType = deleteDatas[index].elementType,
					styleName = deleteDatas[index].styleName,
					data;

				var pluginsCallResult = Upfront.plugins.call('prepare-delete-element-styles-data', {
					styleName: styleName,
					elementType: elementType
				});
				if (pluginsCallResult.status && pluginsCallResult.status === 'called' && pluginsCallResult.result) {
					data = pluginsCallResult.result;
				} else {
					data = {
						action: 'upfront_delete_styles',
						styleName: styleName,
						elementType: elementType
					};
				}
				Upfront.Util.post(data)
					.done(function(){
						var styleIndex = Upfront.data.styles[elementType].indexOf(styleName);

						//Remove the styles from the available styles
						if(styleIndex != -1)
							Upfront.data.styles[elementType].splice(styleIndex, 1);

						//Remove the styles from the dom
						$('#upfront-style-' + styleName).remove();

						//Continue deleting
						deleteFunc(index+1);
					})
				;
			},
			deferred = new $.Deferred()
		;

		regions.each(function(region){
			var elementType = region.is_main() ? cssEditor.elementTypes.RegionContainer.id : cssEditor.elementTypes.Region.id,
				styleName = layout_id + '-' + region.get('name') + '-style',
				isGlobal = ( region.get('scope') == 'global' );
			if ( _.isArray(Upfront.data.styles[elementType]) && Upfront.data.styles[elementType].indexOf(styleName) != -1 )
				styleExists.push(styleName);
			// global stylename
			styleName = elementType + '-' + region.get('name') + '-style';
			if ( _.isArray(Upfront.data.styles[elementType]) && Upfront.data.styles[elementType].indexOf(styleName) != -1 )
				styleExists.push(styleName);
		});

		Upfront.plugins.call('clean-region-css', {
			elementTypes: elementTypes,
			layout_id: layout_id,
			styleExists: styleExists,
			deleteDatas: deleteDatas,
			deleteFunc: deleteFunc
		});

		return deferred.promise();
	},

	_build_query: function (data) {
		return _.map(data, function(value, key){ return key + '=' + value; }).join('&');
	},

	clean_global_regions: function () {
		Upfront.data.global_regions = false;
	},

	open_global_group_manager: function () {
		Upfront.Behaviors.LayoutEditor.open_global_region_manager('groups');
	},

	open_global_region_manager: function (focus) {
		var ed = Upfront.Behaviors.LayoutEditor;
		Upfront.Popup.open(
			function (data, $top, $bottom) {
				var $me = $(this);
				$me.html('<p class="upfront-popup-placeholder">' + Upfront.Settings.l10n.global.behaviors.loading_content + '</p>');

				var regions = Upfront.data.global_regions ? $.Deferred().resolve().promise() : ed._refresh_global_regions(),
					groups = ed._global_group_request().done(function (response) {
						Upfront.data.global_groups = ed._global_group_definitions(response.data.groups);
					});
				$.when(regions, groups).done(function () {
					ed._render_global_region_manager($me);
					if (focus === 'groups') $me.find('.global-region-manager-groups')[0].scrollIntoView({block: 'nearest'});
				});
			},
			{
				width: Math.min(900, $(window).width() - 40)
			},
			'global-region-manager'
		);
	},

	open_theme_fonts_manager: function() {
		var me = {};
		var textFontsManager = new Upfront.Views.Editor.Fonts.Text_Fonts_Manager({ collection: Upfront.Views.Editor.Fonts.theme_fonts_collection });
		textFontsManager.render();
		// Only enable font icon manager on builder for now
		if (Upfront.Application.mode.current === Upfront.Application.MODE.THEME) {
			var iconFontsManager = new Upfront.Views.Editor.Fonts.Icon_Fonts_Manager({collection: Upfront.Views.Editor.Fonts.icon_fonts_collection});
			iconFontsManager.render();
		}

		var popup = Upfront.Popup.open(
			function (data, $top, $bottom) {
				var $me = $(this);
				$me.empty()
					.append('<p class="upfront-popup-placeholder">' + Upfront.Settings.l10n.global.behaviors.loading_content + '</p>');

				me.$popup = {
					"top": $top,
					"content": $me,
					"bottom": $bottom
				};
			},
			{
				width: 750
			},
			'font-manager-popup'
		);

		me.$popup.top.html(
			'<ul class="upfront-tabs">' +
				'<li id="theme-text-fonts-tab" class="active">' + Upfront.Settings.l10n.global.behaviors.theme_text_fonts + '</li>' +
				(Upfront.Application.mode.current === Upfront.Application.MODE.THEME ? '<li id="theme-icon-fonts-tab">' + Upfront.Settings.l10n.global.behaviors.theme_icon_fonts + '</li>' : '') +
			'</ul>' +
			me.$popup.top.html()
		);

		me.$popup.top.on('click', '#theme-text-fonts-tab', function(event) {
			me.$popup.content.html(textFontsManager.el);
			$('#theme-icon-fonts-tab').removeClass('active');
			$('#theme-text-fonts-tab').addClass('active');
			$('.theme-fonts-ok-button').css('margin-top', '30px');
		});

		me.$popup.top.on('click', '#theme-icon-fonts-tab', function() {
			me.$popup.content.html(iconFontsManager.el);
			$('#theme-text-fonts-tab').removeClass('active');
			$('#theme-icon-fonts-tab').addClass('active');
			$('.theme-fonts-ok-button').css('margin-top', 0);
		});

		me.$popup.bottom.append('<a class="theme-fonts-ok-button">' + Upfront.Settings.l10n.global.behaviors.ok + '</a>');
		me.$popup.content.html(textFontsManager.el);
		textFontsManager.set_ok_button(me.$popup.bottom.find('.theme-fonts-ok-button'));
		me.$popup.bottom.find('.theme-fonts-ok-button').on('click', function() {
			Upfront.Popup.close();
		});
	},

	_refresh_global_regions: function () {
		return Upfront.Util.post({
			action: 'upfront_list_scoped_regions',
			scope: 'global',
			storage_key: _upfront_save_storage_key
		}).done(function(data) {
			Upfront.data.global_regions = data.data;
		});
	},

	_render_global_region_manager: function ($el) {
		var ed = Upfront.Behaviors.LayoutEditor,
			collection = Upfront.Application.layout.get("regions"),
			me = this,
			finishRename = function($input, save) {
				if ($input.data('renameHandled')) return;
				$input.data('renameHandled', true);

				var title = $.trim($input.val()),
					name = $input.attr('data-name'),
					scope = $input.attr('data-scope'),
					model = collection.get_by_name(name),
					updateCurrentModel = function() {
						if (!model) return;
						model.set({title: title}, {silent: true});
						if (model.get('properties')) model.get('properties').trigger('change');
					};

				if (!save || !title) {
					ed._render_global_region_manager($el);
					return;
				}

				if (scope === 'global-group') {
					ed._change_global_group('rename', name, title).done(function () { ed._refresh_global_group_manager($el); });
				} else if (scope === 'global') {
					Upfront.Util.post({
						action: 'upfront_rename_scoped_region',
						scope: 'global',
						name: name,
						title: title,
						storage_key: _upfront_save_storage_key
					}).done(function() {
						updateCurrentModel();
						ed._refresh_global_regions().done(function(){
							ed._render_global_region_manager($el);
						});
					});
				} else {
					updateCurrentModel();
					ed._render_global_region_manager($el);
				}
			},
			region_managers = [
				{
					title: Upfront.Settings.l10n.global.behaviors.global_regions,
					classname: 'global',
					data: _.sortBy(Upfront.data.global_regions, function(region, i, regions){
						if ( !region.container || region.name == region.container )
							return i * 3;
						else
							return _.indexOf(regions, _.findWhere(regions, {name: region.container})) * 3 + 1;
					})
				},
				{
					title: Upfront.Settings.l10n.global.behaviors.lightboxes,
					classname: 'lightbox',
					data: Upfront.Util.model_to_json( collection.filter(function(model){
						return model.get('sub') == 'lightbox';
					}) )
				},
				{
					title: Upfront.Settings.l10n.global.views.edit_global_groups,
					classname: 'groups',
					data: _.map(Upfront.data.global_groups || [], function (group) {
						return {name: group.id, title: group.name, scope: 'global-group'};
					})
				}
			];
		$el.html('');
		_.each(region_managers, function(manager){
			var $wrap = $('<div class="global-region-manager-wrap global-region-manager-' + manager.classname + '"></div>'),
				$title = $('<h3 class="global-region-manager-title">'+ manager.title +'</h3>'),
				$content = $('<div class="global-region-manager-content upfront-scroll-panel"></div>');
			$wrap.append([$title, $content]);
			ed._render_regions(manager.data, $content, manager.classname);
			$el.append($wrap);
			// don't propagate scroll
			Upfront.Views.Mixins.Upfront_Scroll_Mixin.stop_scroll_propagation($content);
		});
		$el.off('click', '.region-list-rename');
		$el.on('click', '.region-list-rename', function(e){
			e.preventDefault();
			e.stopPropagation();
			var $control = $(this),
				$name = $control.closest('.global-region-manager-list').find('.region-list-name'),
				$input = $('<input type="text" class="region-list-rename-input">')
					.val($name.text())
					.attr('data-name', $control.attr('data-name'))
					.attr('data-scope', $control.attr('data-scope'));
			$name.empty().append($input);
			$input.trigger('focus').select();
		});
		$el.off('keydown', '.region-list-rename-input');
		$el.on('keydown', '.region-list-rename-input', function(e){
			if (e.which === 13) {
				e.preventDefault();
				finishRename($(this), true);
			} else if (e.which === 27) {
				e.preventDefault();
				finishRename($(this), false);
			}
		});
		$el.off('blur', '.region-list-rename-input');
		$el.on('blur', '.region-list-rename-input', function(){
			finishRename($(this), true);
		});
		// Remove previous event listener.
		$el.off('click', '.region-list-trash');
		// Add event listener.
		$el.on('click', '.region-list-trash', function(e){
			e.preventDefault();
			e.stopPropagation();
			var name = $(this).attr('data-name');
			var scope = $(this).attr('data-scope');
			var target = e.target;
			if (scope === 'global-group') {
				if (confirm(Upfront.Settings.l10n.global.views.confirm_delete_group)) {
					ed._change_global_group('delete', name).done(function () {
						ed._refresh_global_group_manager($el);
					});
				}
				return;
			}
			//if ( $(this).closest('.global-region-manager-wrap').hasClass('global-region-manager-global') ){
			// Confirm user wishes to delete the region.
			if (scope === 'global') {
				if ( confirm(Upfront.Settings.l10n.global.behaviors.confirm_delete_region) ) {
					// Global Regions and Lightboxes.
					Upfront.Util.post({
						action: 'upfront_delete_scoped_regions',
						scope: 'global',
						name: name,
						storage_key: _upfront_save_storage_key
					}).done(function(data) {
						// If data, remove from current layout
						if ( data.data ) {
							if (data.data.length > 0) {
								_.each(data.data, function(region_name){
									var model = collection.get_by_name(region_name);
									collection.remove(model);
								});
								ed._refresh_global_regions().done(function(){
									ed._render_global_region_manager($el);
								});
							} else {
							// If global but not yet saved, simply remove from layout.
							me.remove_from_global_region_list(name, target, collection, $el, ed);
							}
						}
					});
				}
			} else {
				// Local Lightboxes.
				if (confirm(Upfront.Settings.l10n.global.behaviors.confirm_delete_lightbox)) {
					me.remove_from_global_region_list(name, target, collection, $el, ed);
				}
			}
		});
	},

	_refresh_global_group_manager: function ($el) {
		var ed = this;
		return ed._global_group_request().done(function (response) {
			Upfront.data.global_groups = ed._global_group_definitions(response.data.groups);
			ed._render_global_region_manager($el);
		});
	},

	remove_from_global_region_list: function (name, target, collection, $el, ed) {
		// Remove the region from the layout.
		var model = collection.get_by_name(name);
		collection.remove(model);
		// Remove the region from this UI list (refresh it).
		ed._render_global_region_manager($el);
	},

	_render_regions: function (regions, $el, type) {
		var $lists = $('<ul class="global-region-manager-lists"></ul>');
		_.each(regions, function(region){
			var classes = ['global-region-manager-list'],
				has_main = false,
				regionName = _.escape(region.name),
				regionScope = _.escape(region.scope || (type === 'global' ? 'global' : 'local')),
				regionTitle = _.escape(region.title),
				renameLabel = _.escape(type === 'groups' ? Upfront.Settings.l10n.global.views.rename_group : Upfront.Settings.l10n.global.behaviors.rename_region);
			if ( !region.container || region.name == region.container ){
				classes.push('region-list-main');
			}
			else {
				has_main = _.find(regions, function(reg){ return reg.name == region.container; });
				classes.push('region-list-sub');
				classes.push('region-list-sub-' + region.sub);
				if ( has_main )
					classes.push('region-list-sub-has-main');
			}
			$lists.append(
				'<li class="' + classes.join(' ') + '">' +
					'<span class="region-list-name">' + regionTitle + '</span>' +
					'<span class="region-list-control">' +
						'<a href="#" class="region-list-rename upfront-icon upfront-icon-region-labelEdit" data-name="' + regionName + '" data-scope="' + regionScope + '" title="' + renameLabel + '" aria-label="' + renameLabel + '"></a>' +
						'<a href="#" class="region-list-trash upfront-icon upfront-icon-region-remove" data-name="' + regionName + '" data-scope="' + regionScope + '" title="' + _.escape(Upfront.Settings.l10n.global.behaviors.trash) + '" aria-label="' + _.escape(Upfront.Settings.l10n.global.behaviors.trash) + '"></a>' +
					'</span>' +
				'</li>'
			);
		});
		// If no regions, display message.
		if (regions.length < 1) {
			if (type === 'groups') {
				var message = Upfront.Settings.l10n.global.views.no_global_groups;
			} else if (type === 'lightbox') {
				message = Upfront.Settings.l10n.global.behaviors.no_lightboxes;
			} else {
				message = Upfront.Settings.l10n.global.behaviors.no_global_regions;
			}
			$lists = '<span class="region-list-empty">' + message + '</span>';
		}
		$el.append($lists);
	},

	/**
	 * Show import image dialog.
	 * This will call an event that will try to populate the theme images, then check if image exists.
	 * If there is image to be imported, show. Otherwise, just ignore.
	 *
	 * @author Jeffri
	 */
	import_image_dialog: function () {
		var ed = Upfront.Behaviors.LayoutEditor,
			import_each = 2,
			image_list = [],
			import_image_list = []
		;
		Upfront.Events.trigger('upfront:import_image:populate_theme_images', image_list);
		if ( image_list.length <= 0 ) return;

		Upfront.Util.post({
			action: 'upfront_list_import_image',
			images: image_list
		}).done(function(response){
			if ( parseInt(response.data.error, 10) !== 0 ) return;
			_.each(response.data.images, function (image) {
				if ( image.status === 'not_exists' ) import_image_list.push(image.filepath);
				else if ( image.status === 'exists' ) Upfront.Events.trigger('upfront:import_image:imported', image);
			});
			import_image_list = ed._filter_ignored_theme_images(import_image_list);
			if ( import_image_list.length > 0 ) ed.open_import_image_dialog(import_image_list);
		});
	},

	/**
	 * Handling the import image dialog
	 *
	 * @author Jeffri
	 * @param image_list
	 */
	open_import_image_dialog: function (image_list) {
		var ed = Upfront.Behaviors.LayoutEditor;
		if ( !ed.import_image_modal ){
			ed.import_image_modal = new Upfront.Views.Editor.Modal({to: $('body'), button: false, top: 120, width: 600});
			ed.import_image_modal.render();
			$('body').append(ed.import_image_modal.el);
		}
		ed.import_image_modal.open(function($content, $modal) {
			var importing = false,
				$remember_ignore = $('<label class="upfront-import-image-remember"><input type="checkbox" class="upfront-import-image-remember-checkbox" value="1"> ' + Upfront.Settings.l10n.global.behaviors.import_image_ignore_remember + '</label>'),
				import_button = new Upfront.Views.Editor.Field.Button({
					name: 'import_image',
					label: Upfront.Settings.l10n.global.behaviors.import_image_button,
					compact: true,
					classname: 'upfront-import-image-button',
					on_click: function () {
						if ( importing ) return; // Prevent multiple click
						// Import images
						ed.do_import_image(image_list).done(function () {
							// Finished, let's show success message and close the modal
							$content.html(
								'<p>' + Upfront.Settings.l10n.global.behaviors.import_image_done_description + '</p>'
							);
							setTimeout(function(){
								ed.import_image_modal.close();
							}, 3000);
						});
						importing = true;
					}
				}),
				ignore_button = new Upfront.Views.Editor.Field.Button({
					name: 'import_image_ignore',
					label: Upfront.Settings.l10n.global.behaviors.import_image_ignore_button,
					compact: true,
					classname: 'upfront-import-image-button',
					on_click: function () {
						if ($remember_ignore.find('input').is(':checked')) {
							ed._ignore_theme_images(image_list);
						}
						ed.import_image_modal.close();
					}
				}),
				$image_list = $('<ul class="upfront-import-image-list upfront-scroll-panel"></ul>')
			;
			$modal.addClass('upfront-import-image-modal');
			$content.html(
				'<p>' + Upfront.Settings.l10n.global.behaviors.import_image_description + '</p>'
			);
			_.each(image_list, function (img, index) {
				$image_list.append(
					'<li class="upfront-import-image-each" id="import-image-' + index + '">' +
						'<img src="' + img + '" alt="" />' +
					'</li>'
				);
			});
			$content.append($image_list);
			$content.append($remember_ignore);
			_.each([import_button, ignore_button], function (button) {
				button.render();
				button.delegateEvents();
				$content.append(button.$el);
			});
		}, ed);
	},

	/**
	 * Do importing the images from import_image_dialog, a recursive function
	 *
	 * @author Jeffri
	 * @param image_list
	 */
	do_import_image: function (image_list) {
		var ed = Upfront.Behaviors.LayoutEditor,
			import_each = 4,
			each_image_list,
			_update_image_status = function (status) {
				for ( var i = ed._import_image_index; i < ed._import_image_index + import_each; i++ ) {
					$('#import-image-'+i).removeClass('processing done').addClass(status);
				}
			}
		;
		if ( !ed._import_image_index ) ed._import_image_index = 0;
		if ( !ed._import_image_deferred ) ed._import_image_deferred = new $.Deferred();

		each_image_list = image_list.slice(ed._import_image_index, ed._import_image_index + import_each);

		if ( each_image_list.length === 0 ) {
			ed._import_image_deferred.resolve();
			ed._import_image_index = false;
			return;
		}

		_update_image_status('processing');

		Upfront.Util.post({
			action: 'upfront_import_image',
			images: each_image_list
		}).done(function (response) {
			var imported = [];
			_.each(response.data.images, function (image) {
				if ( image.status === 'import_success' ) {
					imported.push(image.filepath);
					Upfront.Events.trigger('upfront:import_image:imported', image);
				}
			});
			ed._unignore_theme_images(imported);
			_update_image_status('done');
			ed._import_image_index += import_each;
			ed.do_import_image(image_list);
		});
		return ed._import_image_deferred.promise();
	}
};

return LayoutEditor;

});

})(jQuery);
//# sourceURL=layout-editor.js
