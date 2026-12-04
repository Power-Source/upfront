var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm');

function loadDraggable() {
	var dom = new (require('jsdom').JSDOM)('<!doctype html><html><body></body></html>'),
		$ = require('jquery')(dom.window),
		source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/modern-ui-draggable.js'), 'utf8'),
		Draggable;

	vm.runInNewContext(source, {
		define: function (dependencies, factory) {
			Draggable = factory(function () {
				return {
					draggable: function () {}
				};
			});
		},
		jQuery: $,
		window: dom.window
	});

	return {Draggable: Draggable, $: $, document: dom.window.document};
}

describe('Sidebar element drag', function () {
	it('uses the helper belonging to the current drag', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/behaviors/dragdrop.js'), 'utf8'),
			updateStart = source.indexOf('update_vars: function'),
			updateEnd = source.indexOf('\n\treset:', updateStart),
			updateSource = source.slice(updateStart, updateEnd);

		assert.notEqual(updateSource.indexOf('this.ui && this.ui.helper ? this.ui.helper : this.$me'), -1);
		assert.equal(updateSource.indexOf("$('.ui-draggable-dragging')"), -1);
	});

	it('covers iframe content in the drag helper and removes the overlay on stop', function () {
		this.timeout(10000);
		var fixture = loadDraggable(),
			element = fixture.document.createElement('div'),
			draggable;

		element.style.width = '200px';
		element.style.height = '120px';
		element.innerHTML = '<iframe></iframe>';
		fixture.document.body.appendChild(element);
		draggable = new fixture.Draggable(element, {helper: 'clone', iframeFix: true});
		draggable.start({pageX: 10, pageY: 10});

		assert.strictEqual(draggable.drag.$helper.find('.upfront-draggable-iframe-fix').length, 1);
		draggable.stop({pageX: 10, pageY: 10});
		assert.strictEqual(fixture.$(fixture.document.body).find('.upfront-draggable-iframe-fix').length, 0);
	});

	it('notifies sidebar cleanup before the stop callback can replace the shadow element', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/modern-ui-draggable.js'), 'utf8'),
			stopStart = source.indexOf('Draggable.prototype.stop = function'),
			stopEnd = source.indexOf('Draggable.prototype.setOptions', stopStart),
			stopSource = source.slice(stopStart, stopEnd),
			dragstop = stopSource.indexOf("this.triggerDragEvent('dragstop', event, ui)"),
			stopCallback = stopSource.indexOf('this.options.stop.call(this.element, event, ui)');

		assert.ok(dragstop !== -1 && dragstop < stopCallback);
	});

	it('converts element resize handles to selectors before calling InteractJS', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/modern-ui-resizable.js'), 'utf8'),
			selectorStart = source.indexOf('Resizable.prototype.getHandleSelector'),
			selectorEnd = source.indexOf('Resizable.prototype.ensureHandles', selectorStart),
			selectorSource = source.slice(selectorStart, selectorEnd);

		assert.notEqual(selectorSource.indexOf('element.nodeType === 1'), -1);
		assert.notEqual(selectorSource.indexOf("return '[' + HANDLE_ATTRIBUTE"), -1);
		assert.equal(selectorSource.indexOf('return handles[direction]'), -1);
	});

	it('keeps fullwidth grid content disabled while retaining guarded grid sizing', function () {
		var gridSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/behaviors/grid-editor.js'), 'utf8'),
			utilSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-util.js'), 'utf8'),
			layoutSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/behaviors/layout-editor.js'), 'utf8'),
			viewsSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8'),
			outputSource = fs.readFileSync(path.join(__dirname, '../../library/output/class_upfront_region_container.php'), 'utf8'),
			settingsSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/region/region-bg-setting.js'), 'utf8'),
			columnSizeStart = gridSource.indexOf('get_column_size: function'),
			columnSizeEnd = gridSource.indexOf('/**', columnSizeStart),
			columnSizeSource = gridSource.slice(columnSizeStart, columnSizeEnd);

		assert.notEqual(utilSource.indexOf("hasClass('upfront-grid-layout-fullwidth')"), -1);
		assert.notEqual(utilSource.indexOf('$layout.innerWidth() / grid.size'), -1);
		assert.notEqual(columnSizeSource.indexOf('Upfront.Util.grid.get_column_width($layout)'), -1);
		assert.notEqual(gridSource.indexOf('ed.col_size = ed.get_column_size($grid_layout)'), -1);
		assert.notEqual(utilSource.indexOf("$layout.hasClass('upfront-grid-layout-content-width')"), -1);
		assert.notEqual(layoutSource.indexOf('grid_ed.get_column_size($grid_layout)'), -1);
		assert.notEqual(viewsSource.indexOf("width_to_col(this.$el.width(), false, this.$el.closest('.upfront-grid-layout'))"), -1);
		assert.equal(outputSource.indexOf("$layout_classes[] = 'upfront-grid-layout-fullwidth'"), -1);
		assert.equal(settingsSource.indexOf("name: 'fullwidth_content'"), -1);
		assert.notEqual(viewsSource.indexOf("this.$layout.removeClass('upfront-grid-layout-fullwidth')"), -1);
	});
});