var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	_ = require('underscore'),
	vm = require('vm');

function loadSocialMediaView() {
	var socialView,
		servicesField,
		identity = {
			extend: function (definition) {
				return definition;
			}
		},
		fieldExtension = {
			extend: function (definition) {
				servicesField = definition;
				return definition;
			}
		},
		upfront = {
			Settings: {
				l10n: {
					social_element: {
						url_missing: 'URL missing',
						mastodon_instance_missing: 'Mastodon instance missing',
						select_some: 'Select a service',
						css: {
							container_label: 'Social container',
							container_info: 'Social links',
							box_label: 'Social link',
							box_info: 'One social link',
							icon_label: 'Social icon',
							icon_info: 'Icon',
							empty_label: 'Empty area',
							empty_info: 'Empty area notice'
						}
					}
				}
			},
			data: {
				usocial: {
					services: {
						email: {id: 'email', name: 'E-Mail', modes: ['share', 'profile']}
					},
					defaults: {type: 'SocialMediaModel'},
					icon_url: '/social-icons.svg'
				}
			},
			mainData: {presetDefaults: {social: {}}},
			Models: {ObjectModel: identity},
			Views: {
				ObjectView: identity,
				Editor: {
					Sidebar: {Element: identity},
					Field: {Field: fieldExtension}
				}
			},
			Application: {
				LayoutEditor: {
					add_object: function (name, definition) {
						socialView = definition.View;
					}
				}
			}
		},
		underscore = {
			each: function (items, callback) {
				items.forEach(callback);
			},
			escape: function (value) {
				return String(value).replace(/[&<>"']/g, function (character) {
					return {
						'&': '&amp;',
						'<': '&lt;',
						'>': '&gt;',
						'"': '&quot;',
						"'": '&#x27;'
					}[character];
				});
			}
		},
		source = fs.readFileSync(path.join(__dirname, '../../elements/upfront-social-media/js/upfront-social-media.js'), 'utf8');

	vm.runInNewContext(source, {
		Upfront: upfront,
		_: underscore,
		jQuery: function () {},
		define: function (dependencies, factory) {
			factory(
				{toUrl: function () { return '/social-icons.svg'; }},
				identity,
				identity,
				{generatePresetsToPage: function () {}},
				''
			);
		},
		window: {location: {href: 'https://example.test/article?x=1'}},
		document: {title: 'A test article'}
	});

	return {view: socialView, servicesField: servicesField};
}

describe('Social media element', function () {
	it('renders profile email addresses as mailto links without opening a new tab', function () {
		var view = Object.create(loadSocialMediaView().view),
			markup = view.renderServices([
				{id: 'email', name: 'E-Mail', active: true, url: 'hello@example.test'}
			], 'profile');

		assert.ok(markup.indexOf('href="mailto:hello@example.test"') !== -1);
		assert.ok(markup.indexOf('target="_blank"') === -1);
	});

	it('asks for an email address for email profiles and URLs for other profiles', function () {
		var social = loadSocialMediaView(),
			field = Object.create(social.servicesField),
			markup = '';

		field.mode = function () { return 'profile'; };
		field.services = function () {
			return [
				{id: 'email', name: 'E-Mail', active: true, url: ''},
				{id: 'facebook', name: 'Facebook', active: true, url: ''},
				{id: 'whatsapp', name: 'WhatsApp', active: true, url: ''}
			];
		};
		field.$el = {html: function (value) { markup = value; }};
		field.trigger = function () {};
		field.render();

		assert.ok(markup.indexOf('type="email" data-service="email"') !== -1);
		assert.ok(markup.indexOf('placeholder="name@example.com"') !== -1);
		assert.ok(markup.indexOf('type="url" data-service="facebook"') !== -1);
		assert.ok(markup.indexOf('placeholder="https://"') !== -1);
		assert.ok(markup.indexOf('placeholder="https://wa.me/491701234567"') !== -1);
	});

	it('creates a WhatsApp share link from the current page and uses its local icon', function () {
		var view = Object.create(loadSocialMediaView().view),
			markup = view.renderServices([
				{id: 'whatsapp', name: 'WhatsApp', active: true}
			], 'share');

		assert.ok(markup.indexOf('href="https://wa.me/?text=A%20test%20article%20https%3A%2F%2Fexample.test%2Farticle%3Fx%3D1"') !== -1);
		assert.ok(markup.indexOf('/social-icons.svg#social-whatsapp') !== -1);
	});

	it('compiles preset styles for both editor and front-end object markup', function () {
		var stylePath = path.join(__dirname, '../../elements/upfront-social-media/tpl/preset-style.html'),
			styleTemplate = fs.readFileSync(stylePath, 'utf8'),
			oldTemplateSettings = _.templateSettings,
			oldEmpty = global.empty,
			properties = {
				id: 'default',
				'icon-background': '#123456',
				'icon-text': '#ffffff',
				useborder: '',
				useradius: '',
				preset_style: ''
			},
			css;

		try {
			global.empty = function (value) { return !value; };
			_.templateSettings = {
				evaluate: /<\?php (.+?) \?>/g,
				interpolate: /<\?php echo (.+?) \?>/g
			};
			css = _.template(styleTemplate)({properties: properties, $properties: properties});
		} finally {
			_.templateSettings = oldTemplateSettings;
			if (typeof oldEmpty === 'undefined') delete global.empty;
			else global.empty = oldEmpty;
		}

		assert.ok(css.indexOf('#page .upfront-object.default .upfront-social-icon') !== -1);
		assert.ok(css.indexOf('#page .upfront-output-object.default .upfront-social-icon') !== -1);
		assert.ok(css.indexOf('background: #123456;') !== -1);
		assert.ok(css.indexOf('color: #ffffff;') !== -1);
	});
});
