var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	_ = require('underscore');

describe('Community card preset styles', function () {
	it('compiles with editor and front-end selectors', function () {
		var templatePath = path.join(__dirname, '../../elements/upfront-like-box/tpl/preset-style.html'),
			template = fs.readFileSync(templatePath, 'utf8'),
			oldTemplateSettings = _.templateSettings,
			oldEmpty = global.empty,
			properties = {
				id: 'default',
				'card-background': '#123456',
				'card-text': '#ffffff',
				'link-background': '#abcdef',
				'link-text': '#112233',
				useborder: 'yes',
				borderwidth: 2,
				bordertype: 'solid',
				bordercolor: '#445566',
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

		assert.ok(css.indexOf('#page .upfront-object.default .upfront-community-card') !== -1);
		assert.ok(css.indexOf('#page .upfront-output-object.default .upfront-community-card') !== -1);
		assert.ok(css.indexOf('#page .upfront-object.default .upfront-community-card__links a') !== -1);
		assert.ok(css.indexOf('#page .upfront-output-object.default .upfront-community-card__links a') !== -1);
		assert.ok(css.indexOf('background-color: #123456;') !== -1);
		assert.ok(css.indexOf('border: 2px solid #445566;') !== -1);
		assert.ok(css.indexOf('border-radius: 2px 3px 5px 4px;') !== -1);
		assert.ok(css.indexOf('background-color: #abcdef;') !== -1);
		assert.ok(css.indexOf('color: #112233;') !== -1);
	});
});
