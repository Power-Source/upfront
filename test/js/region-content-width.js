var assert = require('assert'),
	fs = require('fs'),
	path = require('path');

describe('Region content width', function () {
	it('keeps the existing grid width by default and scopes percentage overrides per region', function () {
		var outputSource = fs.readFileSync(path.join(__dirname, '../../library/output/class_upfront_region_container.php'), 'utf8'),
			editorSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views.js'), 'utf8'),
			gridSource = fs.readFileSync(path.join(__dirname, '../../library/class_upfront_grid.php'), 'utf8'),
			settingsSource = fs.readFileSync(path.join(__dirname, '../../scripts/upfront/upfront-views-editor/region/region-bg-setting.js'), 'utf8');

		assert.notEqual(outputSource.indexOf("$this->_get_property('content_width')"), -1);
		assert.notEqual(outputSource.indexOf("'.upfront-grid-layout'"), -1);
		assert.notEqual(outputSource.indexOf('{width: %d%%;}'), -1);
		assert.notEqual(editorSource.indexOf("this.$layout.css('width', Math.min(100, content_width) + '%')"), -1);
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
});
