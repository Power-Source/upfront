var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm'),
	JSDOM = require('jsdom').JSDOM,
	underscore = require('underscore');

describe('Navigation menu structure', function () {
	var $, context, MenuItem, MenuStructure, requests, errors;

	function load(file, dependencies) {
		var result;
		context.define = function (names, factory) {
			result = factory.apply(null, dependencies);
		};
		vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../', file), 'utf8'), context);
		return result;
	}

	beforeEach(function () {
		var window = new JSDOM('<!doctype html><html><body></body></html>').window,
			_ = underscore,
			View = function (options) {
				this.options = options || {};
				this.model = this.options.model;
				this.$el = $('<div>').addClass(this.className);
				this.el = this.$el[0];
				if (this.initialize) this.initialize(this.options);
				this.delegateEvents();
			};

		$ = require('jquery')(window);
		View.extend = function (properties) {
			function Child(options) { View.call(this, options); }
			Child.prototype = Object.create(View.prototype);
			_.extend(Child.prototype, properties);
			return Child;
		};
		View.prototype.listenTo = function () {};
		View.prototype.delegateEvents = function () {
			var view = this;
			this.$el.off('.view');
			_.each(this.events, function (method, event) {
				var parts = event.split(' '), type = parts.shift();
				view.$el.on(type + '.view', parts.join(' '), function (e) {
					view[method](e);
				});
			});
		};
		$.fn.sortable = function (options) {
			this.data('sortable-options', options);
			return this;
		};
		requests = [];
		errors = [];
		context = {
			jQuery: $,
			$: $,
			_: _.extend({}, _, {template: function () { return '<div class="menu-item-header"><span>Item</span></div>'; }}),
			Backbone: {View: View, Model: function (data) { this.get = function (key) { return data[key]; }; }},
			Upfront: {
				Settings: {l10n: {preset_manager: {}, global: {application: {saving_error: 'save error'}, content: {no_link: 'No link'}}}},
				Events: {trigger: function () {}},
				Util: {
					guessLinkType: function () { return 'unlink'; },
					log: function (message) { errors.push(message); },
					post: function (data) {
						var deferred = $.Deferred();
						requests.push({data: data, deferred: deferred});
						return deferred.promise();
					}
				},
				Views: {Editor: {notify: function (message) { errors.push(message); }}}
			},
			setTimeout: function (callback) { callback(); }
		};
		MenuItem = load('scripts/upfront/settings/modules/menu-structure/menu-item.js', [
			function () {
				this.render = function () {
					return {el: $('<div class="menu-item-editor" style="display:none">Editor</div>')[0]};
				};
			},
			''
		]);
		MenuStructure = load('scripts/upfront/settings/modules/menu-structure.js', [
			{getMenuById: function () { return {}; }},
			MenuItem,
			'<div class="menu-structure-body"></div>'
		]);
	});

	it('creates a published item with one save and reloads the same menu', function () {
		var module = Object.create(MenuStructure.prototype), reloads = 0;
		module.menuId = 12;
		module.reloadItems = function () { reloads++; };
		module.addItem();
		assert.equal(requests.length, 1);
		assert.equal(requests[0].data.menuItemData['menu-item-status'], 'publish');
		requests[0].deferred.resolve({data: {itemId: 42}});
		assert.equal(requests.length, 1);
		assert.equal(reloads, 1);
	});

	it('reports a failed save and does not reload another selected menu', function () {
		var module = Object.create(MenuStructure.prototype), reloads = 0;
		module.menuId = 12;
		module.reloadItems = function () { reloads++; };
		module.addItem();
		requests[0].deferred.reject();
		assert.deepEqual(errors, ['Failed saving menu items.', 'save error']);
		module.addItem();
		module.menuId = 13;
		requests[1].deferred.resolve({data: {itemId: 42}});
		assert.equal(reloads, 0);
	});

	it('renders a newly saved item that can be opened', function () {
		var model = {
				get: function () { return {}; },
				get_property_value_by_name: function () { return 12; },
				set_property: function () {},
				trigger: function () {}
			},
			module = new MenuStructure({model: model}),
			item = {'menu-item-title': 'New Item', 'menu-item-url': '', 'menu-item-object-id': '42'};

		module.render();
		requests[0].deferred.resolve({data: []});
		module.addItem();
		requests[1].deferred.resolve({data: {itemId: 42}});
		requests[2].deferred.resolve({data: [item]});
		module.$el.find('.menu-item-header').trigger('click');
		assert.ok(module.$el.find('.menu-structure-module-item').hasClass('menu-item-expanded'));
	});

	it('opens a menu item after hovering and configures sorting on its parent', function () {
		var item = new MenuItem({
				model: new context.Backbone.Model({'menu-item-title': 'Item', 'menu-item-url': '', 'menu-item-object-id': '42'}),
				menuId: 12
			}),
			module = Object.create(MenuStructure.prototype);
		module.$el = $('<div><div class="menu-structure-body"></div></div>').appendTo('body');
		module.$el.find('.menu-structure-body').append(item.render().el);
		var header = item.$el.find('.menu-item-header');
		module.enableSorting({target: header.find('span')[0], currentTarget: header[0]});
		assert.ok(item.$el.parent().hasClass('menu-structure-sortable-item'));
		assert.ok(module.$el.find('.menu-structure-body').data('sortable-options'));
		header.trigger('click');
		assert.ok(item.$el.hasClass('menu-item-expanded'));
		assert.notEqual(item.$el.find('.menu-item-editor').css('display'), 'none');
		module.disableSorting();
		header.trigger('click');
		assert.ok(!item.$el.hasClass('menu-item-expanded'));
	});
});
