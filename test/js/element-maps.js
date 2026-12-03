var assert = require('assert'),
	extend = require('./lib/extend'),
	underscore = require('underscore'),
	JSDOM = require('jsdom').JSDOM,
	values = {},
	MapLibre,
	previous_globals
;

function Base () {}
Base.extend = extend;

MapLibre = {
	Map: function (options) {
		values.map = options;
		this.addControl = function () {};
		this.on = function () {};
		this.resize = function () {};
		this.remove = function () {};
	},
	NavigationControl: function () {},
	ScaleControl: function () {}
};

describe('Elements', function () {
	describe('Maps', function () {
		before(function () {
			previous_globals = {};
			['_', 'jQuery', 'window', 'navigator', 'document', 'Backbone', 'ContextMenu', 'Upfront', 'Testable', 'define', 'google'].forEach(function (name) {
				previous_globals[name] = {
					exists: Object.prototype.hasOwnProperty.call(global, name),
					value: global[name]
				};
			});
			global._ = underscore;
			global.jQuery = function () {
				return {
					append: function () {},
					data: function () {},
					text: function () { return this; },
					empty: function () { return this; },
					css: function () { return this; },
					on: function () { return this; },
					get: function () { return {}; },
					height: function () { return 300; }
				};
			};
			global.window = {console: console};
			global.navigator = false;
			global.Backbone = {View: Base};
			global.ContextMenu = function () {
				this.on = function () {};
			};
			global.Upfront = {
				Settings: {
					LayoutEditor: {Grid: {baseline: 10}},
					l10n: {
						maps_element: {
							css: {label: '', info: ''},
							menu: {center_map: '', add_marker: '', remove_marker: '', change_icon: ''},
							style: {roadmap: 'Road', satellite: 'Satellite', hybrid: 'Hybrid', terrain: 'Outdoor', light: 'Light', dark: 'Dark'},
							ctrl: {zoom: 'Zoom', scale: 'Scale'},
							element_name: 'Map',
							label: 'Map',
							general_settings: 'General',
							settings: 'Settings',
							location_label: 'Location',
							instructions: 'Enter location',
							placeholder: 'Location',
							or: 'or',
							use_current_location: 'Use current location',
							unable_to_geolocate: 'Unavailable',
							hold_on: 'Loading',
							edit_this: 'Edit',
							image_url: 'Image URL',
							api_key_empty: 'API key missing',
							map_load_error: 'Map failed',
							connectivity_warning: 'Connection failed',
							map_style: 'Style',
							map_controls: 'Controls',
							zoom_level: 'Zoom',
							draggable_map: 'Draggable',
							hide_markers: 'Hide markers',
							choose_ctrl: 'Choose controls'
						}
					}
				},
				Models: {ObjectModel: Base, Module: function () {}},
				Views: {
					Editor: {
						Field: {
							Checkboxes: Base,
							Text: Base,
							Slider: function () {},
							Select: function () {},
							Multiple_Chosen_Select: function () {},
							Toggle: function () {},
							Button: function () {}
						},
						Sidebar: {Element: Base},
						Settings: {Item: Base}
					},
					ObjectView: Base
				},
				Application: {
					LayoutEditor: {add_object: function (type, hash) { global.Testable = hash; }},
					user_can_modify_layout: function () { return false; }
				},
				Util: {
					get_unique_id: function (value) { return value; },
					height_to_row: function () { return 1; }
				},
				Events: {},
				data: {
					upfront_maps: {root_url: '', markers: ''},
					umaps: {
						defaults: {
							type: 'MapModel',
							id_slug: 'test',
							map_center: [10, 20]
						}
					}
				}
			};
			Upfront.Models.ObjectModel.extend =
				Upfront.Views.ObjectView.extend =
				Upfront.Views.Editor.Sidebar.Element.extend =
				Upfront.Views.Editor.Settings.Item.extend =
				Upfront.Views.Editor.Field.Checkboxes.extend =
				Upfront.Views.Editor.Field.Text.extend = extend;
			Upfront.Views.Editor.Settings.Settings_CSS = function () {};
			Upfront.Views.Editor.Settings.Settings_CSS.extend = extend;
			Upfront.Models.Module = function () {};

			global.define = function () {
				var callback = arguments[arguments.length - 1],
					provider = {
						styles: function () { return [{value: 'street'}]; },
						styleUrl: function () { return 'test-style'; },
						styleError: function () { return new Error('style unavailable'); },
						message: function () { return 'message'; },
						load: function (done) { done(false, MapLibre); }
					}
				;
				callback(provider, ContextMenu, '', Base, Base);
			};

			require('../../elements/upfront-maps/js/upfront_maps.js');
		});

		after(function () {
			Object.keys(previous_globals).forEach(function (name) {
				if (previous_globals[name].exists) global[name] = previous_globals[name].value;
				else delete global[name];
			});
		});

		it('defines the map element and model', function () {
			assert(Testable.Element);
			assert(Testable.Model);
			assert(Testable.View);
			assert.strictEqual(Testable.Element.prototype.priority, 50);
		});

		it('lets map clicks reach editor selection without bubbling pointer drags', function () {
			var dom = new JSDOM('<div class="editor"><div class="map"></div></div>'),
				editor = dom.window.document.querySelector('.editor'),
				container = dom.window.document.querySelector('.map'),
				view = new Testable.View(),
				editor_clicks = 0,
				editor_mousedowns = 0,
				map_el = {
					css: function () { return this; },
					empty: function () { return this; },
					on: function (events, handler) {
						events.split(' ').forEach(function (name) {
							container.addEventListener(name, handler);
						});
						return this;
					},
					get: function () { return container; },
					height: function () { return 300; }
				}
			;
			view.update_properties = function () {};
			view.create_map = function () {};
			view.model = {get_breakpoint_property_value: function () { return false; }};
			view.parent_module_view = {model: {get_breakpoint_property_value: function () { return false; }}};
			view.$el = {find: function () { return map_el; }};
			editor.addEventListener('click', function () { editor_clicks++; });
			editor.addEventListener('mousedown', function () { editor_mousedowns++; });

			view.on_render();
			container.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true}));
			var mousedown = new dom.window.MouseEvent('mousedown', {bubbles: true});
			container.dispatchEvent(mousedown);

			assert.strictEqual(editor_clicks, 1);
			assert.strictEqual(editor_mousedowns, 0);
			dom.window.close();
		});

		it('initializes the model and renders a MapLibre map without Google', function () {
			var model = new Testable.Model(),
				view = new Testable.View(),
				map_el = {
					css: function () { return this; },
					empty: function () { return this; },
					on: function () { return this; },
					get: function () { return {}; },
					height: function () { return 300; }
				}
			;
			model.init_properties = function (properties) {
				values.properties = properties;
			};
			model.init();
			assert.strictEqual(values.properties.type, 'MapModel');
			assert.strictEqual(values.properties.element_id, 'test-object');

			view.update_properties = function () {};
			view.model = {
				get_property_value_by_name: function (key) {
					var properties = {map_center: [10, 20], zoom: 10, style: 'street', controls: [], markers: []};
					return properties[key] || false;
				},
				get_breakpoint_property_value: function () { return false; },
				set_property: function () {}
			};
			view.parent_module_view = {model: {get_breakpoint_property_value: function () { return false; }}};
			view.$el = {find: function () { return map_el; }};
			delete global.google;
			delete window.google;

			view.on_render();

			assert.strictEqual(values.map.style, 'test-style');
			assert.deepStrictEqual(values.map.center, [20, 10]);
			assert.strictEqual(values.map.zoom, 10);
		});

		it('lets editors choose a built-in marker icon or enter a custom PNG URL', function () {
			var dom = new JSDOM('<!doctype html><div class="map"></div>'),
				container = dom.window.document.querySelector('.map'),
				view = new Testable.View(),
				marker = {
					_raw: {lat: 10, lng: 20},
					getLngLat: function () { return {lng: 20, lat: 10}; }
				},
				selected_icon
			;
			global.document = dom.window.document;
			global.Upfront.data.upfront_maps.markers = 'https://example.test/markers/';
			view.map = {
				getContainer: function () { return container; },
				project: function () { return {x: 100, y: 100}; },
				on: function () {},
				off: function () {}
			};
			view.set_marker_icon = function (selected_marker, icon) {
				selected_icon = {marker: selected_marker, icon: icon};
			};

			view.show_icon_select(marker);
			container.querySelector('[aria-label="POI"]').click();

			assert.strictEqual(selected_icon.marker, marker);
			assert.strictEqual(selected_icon.icon, 'https://example.test/markers/POI.png');
			assert.strictEqual(container.querySelector('[name="marker-url"]').value, selected_icon.icon);
			view.close_icon_select();
			assert.strictEqual(container.querySelector('.ufm-map-marker-select'), null);
			dom.window.close();
		});
	});
});
