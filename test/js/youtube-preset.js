var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	_ = require('underscore');

describe('YouTube preset styles', function () {
	it('compiles with editor and front-end selectors', function () {
		var templatePath = path.join(__dirname, '../../elements/upfront-youtube/tpl/preset-style.html'),
			template = fs.readFileSync(templatePath, 'utf8'),
			oldTemplateSettings = _.templateSettings,
			oldEmpty = global.empty,
			properties = {
				id: 'default',
				'video-background': '#123456',
				'video-text': '#ffffff',
				useborder: 'yes',
				borderwidth: 1,
				bordertype: 'solid',
				bordercolor: '#abcdef',
				useradius: 'yes',
				borderradius1: 2,
				borderradius2: 3,
				borderradius3: 4,
				borderradius4: 5,
				preset_style: ''
			},
			css;

		try {
			global.empty = function (value) { return !value; };
			_.templateSettings = {
				evaluate: /<\?php (.+?) \?>/g,
				interpolate: /<\?php echo (.+?) \?>/g
			};
			css = _.template(template)({properties: properties, $properties: properties});
		} finally {
			_.templateSettings = oldTemplateSettings;
			if (typeof oldEmpty === 'undefined') delete global.empty;
			else global.empty = oldEmpty;
		}

		assert.ok(css.indexOf('#page .upfront-object.default .upfront-youtube-container') !== -1);
		assert.ok(css.indexOf('#page .upfront-output-object.default .upfront-youtube-container') !== -1);
		assert.ok(css.indexOf('#page .upfront-output-uyoutube.default .upfront-youtube-container') !== -1);
		assert.ok(css.indexOf('background-color: #123456;') !== -1);
		assert.ok(css.indexOf('border: 1px solid #abcdef;') !== -1);
		assert.ok(css.indexOf('border-radius: 2px 3px 5px 4px;') !== -1);
	});
});
