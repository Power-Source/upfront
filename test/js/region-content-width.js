var assert = require('assert'),
	fs = require('fs'),
	path = require('path');

describe('Region content width', function () {
	it('keeps the existing grid width by default and scopes percentage overrides per region', function () {
		var outputSource = fs.readFileSync(path.join(__dirname, '../../library/output/class_upfront_region_container.php'), 'utf8'),
			editorSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8'),
			gridSource = fs.readFileSync(path.join(__dirname, '../../library/class_upfront_grid.php'), 'utf8'),
			gridEditorSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/behaviors/grid-editor.js'), 'utf8'),
			utilSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-util.js'), 'utf8'),
			settingsSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/region/region-bg-setting.js'), 'utf8');

		assert.notEqual(outputSource.indexOf("$this->_get_property('content_width')"), -1);
		assert.notEqual(outputSource.indexOf("'.upfront-grid-layout'"), -1);
		assert.notEqual(outputSource.indexOf('{width: %d%%;}'), -1);
		assert.notEqual(editorSource.indexOf("this.$layout.css('width', Math.min(100, content_width) + '%')"), -1);
		assert.notEqual(editorSource.indexOf("this.$layout.addClass('upfront-grid-layout-content-width')"), -1);
		assert.notEqual(utilSource.indexOf("$layout.hasClass('upfront-grid-layout-content-width')"), -1);
		assert.notEqual(utilSource.indexOf('$layout.innerWidth() / grid.size'), -1);
		assert.notEqual(gridEditorSource.indexOf("$grid_layout.is('.upfront-grid-layout-fullwidth, .upfront-grid-layout-content-width')"), -1);
		assert.notEqual(gridSource.indexOf('.upfront-grid-layout {width: {$width}px;}'), -1);
		assert.notEqual(settingsSource.indexOf("name: 'content_width'"), -1);
		assert.notEqual(settingsSource.indexOf("max: 100"), -1);
	});

	it('does not re-enable the separate full-width grid mode', function () {
		var outputSource = fs.readFileSync(path.join(__dirname, '../../library/output/class_upfront_region_container.php'), 'utf8'),
			editorSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8');

		assert.equal(outputSource.indexOf("$layout_classes[] = 'upfront-grid-layout-fullwidth'"), -1);
		assert.notEqual(editorSource.indexOf("this.$layout.removeClass('upfront-grid-layout-fullwidth')"), -1);
	});

	it('edits the region role globally even when a responsive breakpoint is active', function () {
		var source = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/region/region-bg-setting.js'), 'utf8'),
			start = source.indexOf('aria_role = new Fields.Select({'),
			end = source.indexOf('\n\t\t\t\t\t$region_padding_type,', start),
			definition = source.slice(start + 'aria_role = '.length, end).replace(/,\s*$/, ''),
			model = {
				role: 'banner',
				get_property_value_by_name: function () { return this.role; },
				set_property: function (name, value) { this.role = value; }
			},
			Fields = {Select: function (options) { return options; }},
			l10n = {roles: {}},
			create = new Function('Fields', 'l10n', 'return function () { return ' + definition + '; };')(Fields, l10n),
			field = create.call({model: model});

		assert.strictEqual(field.default_value, 'banner');
		assert.notStrictEqual(field.use_breakpoint_property, true);
		field.change.call({model: model, get_value: function () { return 'contentinfo'; }});
		assert.strictEqual(model.role, 'contentinfo');
	});
});
