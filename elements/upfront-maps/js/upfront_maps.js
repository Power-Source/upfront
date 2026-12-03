(function ($) {

define([
	'upfront_map_provider',
	'maps_context_menu',
	'text!elements/upfront-maps/css/edit.css',
	'scripts/upfront/element-settings/settings',
	'scripts/upfront/element-settings/root-settings-panel'
], function (MapProvider, ContextMenu, maps_style, ElementSettings, RootSettingsPanel) {
	var DEFAULTS = {
		OPTIMUM_MAP_HEIGHT: 300,
		center: [-37.8180, 144.9760],
		zoom: 10,
		style: 'street'
	};
	var l10n = Upfront.Settings.l10n.maps_element;
	$('head').append('<style>' + maps_style + '</style>');

	var MapModel = Upfront.Models.ObjectModel.extend({
		init: function () {
			var properties = _.clone(Upfront.data.umaps.defaults);
			DEFAULTS.center = properties.map_center;
			if (typeof navigator !== 'undefined' && navigator.geolocation) delete properties.map_center;
			properties.element_id = Upfront.Util.get_unique_id(properties.id_slug + '-object');
			this.init_properties(properties);
		}
	});

	var Maps_Fields_Simple_Checkbox = Upfront.Views.Editor.Field.Checkboxes.extend({
		multiple: false
	});

	var Map_Fields_Simple_Refresh = Upfront.Views.Editor.Field.Text.extend({
		className: 'upfront-field-wrap upfront-field-wrap-refresh',
		events: function () {
			return _.extend(
				{},
				Upfront.Views.Editor.Field.Text.prototype.events,
				{click: 'propagate_activation_request'}
			);
		},
		get_field_html: function () {
			return '<button type="button" class="upfront_map-refresh"><img src="' + Upfront.data.upfront_maps.root_url + 'img/refresh.png" /></button>';
		},
		propagate_activation_request: function (event) {
			event.preventDefault();
			event.stopPropagation();
			this.trigger('refresh');
		}
	});

	var Map_Fields_Simple_Location = Backbone.View.extend({
		className: 'upfront_map-fields-simple_location map_location clearfix',
		events: {
			keypress: 'wait_for_enter'
		},
		initialize: function (options) {
			this.options = options;
			if (!(this.model instanceof MapModel)) {
				this.model = new MapModel({properties: this.model.get('properties')});
			}
			this.options.field = new Upfront.Views.Editor.Field.Text(options);
			this.options.locate = new Map_Fields_Simple_Refresh(options);
			this.property = this.options.field.property;
			this.options.locate.on('refresh', this.geocode, this);
			this.model.on('options:location:geocode', this.geocode, this);
		},
		wait_for_enter: function (event) {
			if (13 !== event.which) return;
			event.stopPropagation();
			event.preventDefault();
			this.geocode();
		},
		render: function () {
			this.$el.empty();
			this.options.locate.render();
			this.options.field.render();
			this.options.field.set_value(this.model.get_property_value_by_name('address') || '');
			this.$el.append(this.options.field.$el, this.options.locate.$el);
		},
		get_value: function () {
			return this.options.field.get_value();
		},
		get_saved_value: function () {
			return this.options.field.get_saved_value();
		},
		geocode: function () {
			var location = this.options.field.get_value(),
				element_id = this.model.get_property_value_by_name('element_id'),
				old_location = $(document).data(element_id + '-location'),
				old_address = this.model.get_property_value_by_name('address'),
				me = this
			;
			if (!location || location === old_location || location === old_address || this._geocoding_in_progress) return;
			this._geocoding_in_progress = true;
			MapProvider.geocode(location, function (position) {
				var markers = me.model.get_property_value_by_name('markers') || [];
				markers.push({lat: position.lat, lng: position.lng});
				me.model.set_property('markers', markers, true);
				me.model.set_property('address', location, true);
				me.model.set_property('map_center', [position.lat, position.lng], false);
				$(document).data(element_id + '-location', location);
				me.$el.find('.upfront-map-geocode-error').remove();
				me._geocoding_in_progress = false;
			}, function (error) {
				var $error = me.$el.find('.upfront-map-geocode-error');
				if (!$error.length) $error = $('<p class="upfront-map-geocode-error"></p>').appendTo(me.$el);
				$error.text(error.message);
				if (window.console && window.console.error) window.console.error(error);
				me._geocoding_in_progress = false;
			});
		}
	});

	var UmapView = Upfront.Views.ObjectView.extend({
		map: false,

		init: function () {
			this.listenTo(Upfront.Events, 'upfront:layout_size:change_breakpoint', this.refresh_map);
		},

		on_element_resize: function () {
			this.refresh_map();
			this.add_multiple_module_class(this.$el.find('.upfront-editable_entity:first'));
		},

		on_render: function () {
			var me = this,
				$el = this.$el.find('.ufm-gmap-container:first'),
				height = this.model.get_breakpoint_property_value('row', true) || this.parent_module_view.model.get_breakpoint_property_value('row', true)
			;
			this.close_icon_select();
			this.update_properties();
			height = height ? parseInt(height, 10) * Upfront.Settings.LayoutEditor.Grid.baseline : DEFAULTS.OPTIMUM_MAP_HEIGHT;
			$el.css({width: '100%', height: height + 'px'}).empty();
			$el.on('mousedown mouseup', function (event) {
				event.cancelBubble = true;
				if (event.stopPropagation) event.stopPropagation();
			});

			MapProvider.load(function (error, maplibregl) {
				if (error) {
					me.show_map_error($el, error);
					return;
				}
				me.create_map($el, maplibregl);
			});
		},

		create_map: function ($el, maplibregl) {
			var me = this,
				center = this.model.get_property_value_by_name('map_center') || DEFAULTS.center,
				style = MapProvider.styleUrl(this.model.get_property_value_by_name('style') || DEFAULTS.style),
				controls = this.model.get_property_value_by_name('controls') || [],
				height = parseInt($el.height(), 10) || DEFAULTS.OPTIMUM_MAP_HEIGHT
			;
			this.close_icon_select();
			if (this.map) this.map.remove();
			if (!style) {
				this.show_map_error($el, MapProvider.styleError(this.model.get_property_value_by_name('style') || DEFAULTS.style));
				return;
			}

			this.maplibregl = maplibregl;
			this.map = new maplibregl.Map({
				container: $el.get(0),
				style: style,
				center: [parseFloat(center[1]), parseFloat(center[0])],
				zoom: parseInt(this.model.get_property_value_by_name('zoom'), 10) || DEFAULTS.zoom,
				dragPan: !!this.model.get_property_value_by_name('draggable'),
				scrollZoom: !!this.model.get_property_value_by_name('scrollwheel')
			});
			if (controls.indexOf('zoom') >= 0) this.map.addControl(new maplibregl.NavigationControl({showCompass: false}));
			if (controls.indexOf('scale') >= 0) this.map.addControl(new maplibregl.ScaleControl());
			if (!this.model.get_property_value_by_name('map_center')) this.add_location_overlay();
			this.add_stored_markers();
			this.init_context_menu();
			setTimeout(function () {
				if (me.map) me.map.resize();
			}, 300);
			$el.css('height', height + 'px');
		},

		show_map_error: function ($el, error) {
			var message = error && error.message
				? error.message
				: l10n.map_load_error
			;
			$el.empty().append($('<p class="upfront-map-error"></p>').text(message));
			if (window.console && window.console.error) window.console.error(error);
		},

		refresh_map: function () {
			var $el = this.$el.find('.ufm-gmap-container:first'),
				height = this.model.get_breakpoint_property_value('row', true) || this.parent_module_view.model.get_breakpoint_property_value('row', true)
			;
			height = height ? parseInt(height, 10) * Upfront.Settings.LayoutEditor.Grid.baseline : DEFAULTS.OPTIMUM_MAP_HEIGHT;
			$el.css('height', height + 'px');
			if (this.map) this.map.resize();
		},

		add_location_overlay: function () {
			var me = this,
				$location = this.$el.find('#upfront_map-location_overlay-wrapper')
			;
			if (!$location.length && Upfront.Application.user_can_modify_layout()) {
				this.$el.append(
					'<div id="upfront_map-location_overlay-wrapper" class="upfront-initial-overlay-wrapper">' +
						'<div id="upfront_map-location_overlay" class="uf_el_map_initial-overlay upfront-initial-overlay-wrapper">' +
							'<p id="upfront_map-location_overlay-instruction">' + l10n.instructions + '</p>' +
							'<div id="upfront_map-location_overlay-address" class="upfront-ui uf-address">' +
								'<input type="text" id="upfront_map-location_overlay-location" placeholder="' + l10n.placeholder + '"/>' +
								'<button type="button" id="upfront_map-location_overlay-use_location" class="upfront-field-icon upfront-icon-map-refresh"></button></div>' +
								'<span class="uf-current-location">' + l10n.or + ' <a id="upfront_map-location_overlay-use_current">' + l10n.use_current_location + '</a></span>' +
						'</div>' +
					'</div>'
				);
				$location = this.$el.find('#upfront_map-location_overlay-wrapper');
			}

			$location.find('#upfront_map-location_overlay-use_location').off('click').on('click', function () {
				var address = $location.find('#upfront_map-location_overlay-location').val();
				if (!address) return;
				MapProvider.geocode(address, function (position) {
					var markers = me.model.get_property_value_by_name('markers') || [];
					markers.push({lat: position.lat, lng: position.lng});
					me.model.set_property('markers', markers, true);
					me.model.set_property('address', address, true);
					me.model.set_property('map_center', [position.lat, position.lng], false);
					me.center_map(position.lat, position.lng);
					$location.remove();
				}, function (error) {
					var $error = $location.find('.upfront-map-geocode-error');
					if (!$error.length) $error = $('<p class="upfront-map-geocode-error"></p>').appendTo($location);
					$error.text(error.message);
					if (window.console && window.console.error) window.console.error(error);
				});
			});
			$location.find('#upfront_map-location_overlay-location').off('keydown').on('keydown', function (event) {
				if (13 === event.which) {
					$location.find('#upfront_map-location_overlay-use_location').click();
					Upfront.Events.trigger('upfront:element:edit:stop');
				}
			});

			var $current = $location.find('#upfront_map-location_overlay-use_current');
			if (navigator && navigator.geolocation) {
				$current.off('click').on('click', function () {
					navigator.geolocation.getCurrentPosition(function (position) {
						var lat = position.coords.latitude,
							lng = position.coords.longitude,
							markers = me.model.get_property_value_by_name('markers') || []
						;
						markers.push({lat: lat, lng: lng});
						me.model.set_property('markers', markers, true);
						me.model.set_property('map_center', [lat, lng], false);
						me.center_map(lat, lng);
						$location.remove();
					}, function () {
						$current.closest('.uf-current-location').text(l10n.unable_to_geolocate);
					});
				});
			} else if ($current.remove) {
				$current.remove();
			}
			this.$el.find('.upfront-entity_meta').hide();
		},

		get_content_markup: function () {
			return '<div class="ufm-gmap-container"><p>' + l10n.hold_on + '</p></div>';
		},

		update_properties: function () {
			this.model.trigger('options:location:geocode');
		},

		center_map: function (lat, lng) {
			this.map.setCenter([lng, lat]);
			this.model.set_property('map_center', [lat, lng]);
		},

		init_context_menu: function () {
			var me = this,
				context_menu = new ContextMenu(this.map, [
					{eventName: 'center_map', label: l10n.menu.center_map},
					{eventName: 'add_marker', label: l10n.menu.add_marker}
				])
			;
			this.map.on('contextmenu', function (event) {
				if (event.originalEvent) event.originalEvent.preventDefault();
				context_menu.show(event, event.lngLat);
			});
			context_menu.on('menu_item_selected', function (position, event_name) {
				if (event_name === 'add_marker') me.add_marker(position.lat, position.lng);
				if (event_name === 'center_map') me.center_map(position.lat, position.lng);
			});
		},

		init_marker_context_menu: function (marker) {
			var me = this,
				context_menu = new ContextMenu(this.map, [
					{eventName: 'remove_marker', label: l10n.menu.remove_marker},
					{eventName: 'change_icon', label: l10n.menu.change_icon}
				])
			;
			marker.getElement().addEventListener('contextmenu', function (event) {
				event.preventDefault();
				event.stopPropagation();
				var position = marker.getLngLat();
				context_menu.show({point: me.map.project(position)}, position);
			});
			context_menu.on('menu_item_selected', function (position, event_name) {
				if (event_name === 'remove_marker') me.remove_map_marker(marker);
				if (event_name === 'change_icon') me.show_icon_select(marker);
			});
		},

		add_marker: function (lat, lng) {
			var markers = this.model.get_property_value_by_name('markers') || [],
				marker = {lat: lat, lng: lng}
			;
			markers.push(marker);
			this.model.set_property('markers', markers);
			this.add_map_marker(marker);
		},

		update_marker: function (marker) {
			var markers = this.model.get_property_value_by_name('markers') || [];
			_(markers).each(function (saved, index) {
				if (saved.lat === marker.lat && saved.lng === marker.lng) markers[index] = marker;
			});
			this.model.set_property('markers', markers);
		},

		add_map_marker: function (marker) {
			if (this.model.get_property_value_by_name('hide_markers')) return false;
			var me = this,
				options = {draggable: false},
				element,
				map_marker,
				content,
				popup
			;
			if (marker.icon) {
				element = document.createElement('div');
				element.className = 'upfront-map-marker-icon';
				element.style.backgroundImage = 'url("' + String(marker.icon).replace(/"/g, '%22') + '")';
				options.element = element;
			}
			map_marker = new this.maplibregl.Marker(options)
				.setLngLat([parseFloat(marker.lng), parseFloat(marker.lat)])
				.addTo(this.map);
			map_marker._raw = marker;
			content = document.createElement('div');
			content.contentEditable = 'true';
			content.textContent = marker.content || l10n.edit_this;
			$(content).on('input', function () {
				marker.content = $(content).text();
				me.update_marker(marker);
			});
			popup = new this.maplibregl.Popup({closeButton: true, closeOnClick: false}).setDOMContent(content);
			popup.on('open', function () {
				marker.is_open = true;
				me.update_marker(marker);
			});
			popup.on('close', function () {
				marker.is_open = false;
				me.update_marker(marker);
			});
			map_marker.setPopup(popup);
			if (marker.is_open) popup.addTo(this.map);
			this.init_marker_context_menu(map_marker);
			return map_marker;
		},

		remove_map_marker: function (marker) {
			var saved_marker = marker._raw,
				markers = this.model.get_property_value_by_name('markers') || [],
				remaining = markers.filter(function (item) {
					return item.lat !== saved_marker.lat || item.lng !== saved_marker.lng;
				})
			;
			this.model.set_property('markers', remaining);
			marker.remove();
		},

		add_stored_markers: function () {
			var me = this,
				markers = this.model.get_property_value_by_name('markers') || []
			;
			if (this.model.get_property_value_by_name('hide_markers')) return;
			_(markers).each(function (marker) {
				me.add_map_marker(marker);
			});
		},

		show_icon_select: function (marker) {
			var me = this,
				map = this.map,
				container = map.getContainer(),
				point = map.project(marker.getLngLat()),
				panel = document.createElement('div'),
				image_list = document.createElement('div'),
				url_label = document.createElement('label'),
				url_input = document.createElement('textarea'),
				image_names = ['POI.png', 'arts.png', 'bar.png', 'blue-dot.png', 'blue-pushpin.png', 'blue.png', 'bus.png', 'cabs.png', 'camera.png', 'campfire.png', 'campground.png', 'casetta_base.png', 'casetta_brown.png', 'casetta_green.png', 'casetta_red.png', 'casetta_yellow.png', 'caution.png', 'coffeehouse.png', 'convienancestore.png', 'cycling.png', 'dollar.png', 'drinking_water.png', 'earthquake.png', 'electronics.png', 'euro.png', 'fallingrocks.png', 'ferry.png', 'firedept.png', 'fishing.png', 'flag.png', 'gas.png', 'golfer.png', 'grocerystore.png', 'hiker.png', 'homegardenbusiness.png', 'hospitals.png', 'info_circle.png', 'man.png', 'marina.png', 'marker.png', 'plane.png', 'snack_bar.png', 'sportvenue.png', 'toilets.png', 'trail.png', 'tree.png', 'wheel_chair_accessible.png', 'woman.png'],
				icon_url = marker._raw.icon || '',
				width = 340
			;
			this.close_icon_select();
			panel.className = 'ufm-map-marker-select ufm-rounded';
			panel.style.left = Math.max(10, Math.min(point.x - 170, container.clientWidth - width - 10)) + 'px';
			panel.style.top = (point.y + 15) + 'px';
			panel.style.width = '320px';
			image_list.className = 'marker-imgs';
			image_names.forEach(function (name) {
				var button = document.createElement('button'),
					image = document.createElement('img'),
					url = Upfront.data.upfront_maps.markers + name
				;
				button.type = 'button';
				button.className = 'ufm-marker-demo ufm-rounded';
				button.setAttribute('aria-label', name.replace(/\.png$/, ''));
				if (url === icon_url) button.classList.add('ufm-current');
				image.src = url;
				image.alt = '';
				button.appendChild(image);
				button.addEventListener('click', function (event) {
					event.preventDefault();
					event.stopPropagation();
					icon_url = button.classList.contains('ufm-current') ? '' : url;
					url_input.value = icon_url;
					image_list.querySelectorAll('.ufm-current').forEach(function (selected) {
						selected.classList.remove('ufm-current');
					});
					if (icon_url) button.classList.add('ufm-current');
					me.set_marker_icon(marker, icon_url);
				});
				image_list.appendChild(button);
			});
			url_label.htmlFor = 'upfront-map-marker-url';
			url_label.textContent = l10n.image_url;
			url_input.id = 'upfront-map-marker-url';
			url_input.name = 'marker-url';
			url_input.rows = 2;
			url_input.value = icon_url;
			url_input.addEventListener('input', function (event) {
				event.stopPropagation();
				if (!url_input.value || /\.png$/i.test(url_input.value)) {
					icon_url = url_input.value;
					image_list.querySelectorAll('.ufm-current').forEach(function (selected) {
						selected.classList.remove('ufm-current');
					});
					me.set_marker_icon(marker, icon_url);
				}
			});
			panel.appendChild(image_list);
			panel.appendChild(url_label);
			panel.appendChild(url_input);
			panel.addEventListener('click', function (event) {
				event.stopPropagation();
			});
			panel.addEventListener('mousedown', function (event) {
				event.stopPropagation();
			});
			container.appendChild(panel);

			var close = function () {
				if (panel.parentNode) panel.parentNode.removeChild(panel);
				map.off('click', close);
				map.off('contextmenu', close);
				document.removeEventListener('keydown', on_keydown);
				if (me.icon_select_overlay && me.icon_select_overlay.close === close) me.icon_select_overlay = null;
			};
			var on_keydown = function (event) {
				if (event.key === 'Escape') close();
			};
			this.icon_select_overlay = {close: close};
			map.on('click', close);
			map.on('contextmenu', close);
			document.addEventListener('keydown', on_keydown);
			url_input.focus();
		},

		set_marker_icon: function (marker, icon) {
			marker._raw.icon = icon || null;
			this.update_marker(marker._raw);
			marker.remove();
			this.add_map_marker(marker._raw);
		},

		close_icon_select: function () {
			if (this.icon_select_overlay) this.icon_select_overlay.close();
		}
	});

	var MapElement = Upfront.Views.Editor.Sidebar.Element.extend({
		priority: 50,
		render: function () {
			this.$el.addClass('upfront-icon-element upfront-icon-element-maps');
			this.$el.html(l10n.element_name);
		},
		add_element: function () {
			var object = new MapModel(),
				module = new Upfront.Models.Module({
					name: '',
					properties: [
						{name: 'element_id', value: Upfront.Util.get_unique_id('module')},
						{name: 'class', value: 'c12 upfront-map_element-module'},
						{name: 'has_settings', value: 0},
						{name: 'row', value: Upfront.Util.height_to_row(330)}
					],
					objects: [object]
				})
			;
			this.add_module(module);
		}
	});

	var MapSettings_Panel = RootSettingsPanel.extend({
		title: l10n.general_settings,
		initialize: function (options) {
			this.options = options;
			this.settings = _([
				new MapSettings_Field_Location({model: this.model}),
				new MapSettings_Settings({model: this.model}),
				new Upfront.Views.Editor.Settings.Settings_CSS({model: this.model})
			]);
		},
		get_label: function () {
			return l10n.label;
		},
		get_title: function () {
			return l10n.label;
		}
	});

	var MapSettings = ElementSettings.extend({
		panels: {'Settings': MapSettings_Panel},
		title: l10n.settings
	});

	var MapSettings_Field_Location = Upfront.Views.Editor.Settings.Item.extend({
		className: 'upfront-settings-item-maps_element-location general_settings_item',
		initialize: function () {
			this.fields = _([
				new Map_Fields_Simple_Location({
					model: this.model,
					hide_label: true,
					property: 'location'
				})
			]);
		},
		get_title: function () {
			return l10n.location_label;
		}
	});

	var MapSettings_Settings = Upfront.Views.Editor.Settings.Item.extend({
		className: 'general_settings_item',
		initialize: function () {
			var me = this,
				zooms = [],
				saved_zoom = this.model.get_property_value_by_name('zoom'),
				style_labels = {
					street: l10n.style.roadmap,
					satellite: l10n.style.satellite,
					hybrid: l10n.style.hybrid,
					outdoor: l10n.style.terrain,
					light: l10n.style.light,
					dark: l10n.style.dark
				},
				styles = MapProvider.styles().map(function (style) {
					return {label: style_labels[style.value] || style.value, value: style.value};
				})
			;
			if (!saved_zoom) this.model.set_property('zoom', DEFAULTS.zoom, true);
			_(_.range(1, 20)).each(function (zoom) {
				zooms.push({label: zoom, value: zoom});
			});
			if (!this.model.get_property_value_by_name('style')) this.model.set_property('style', DEFAULTS.style, true);
			this.fields = _([
				new Upfront.Views.Editor.Field.Slider({
					className: 'upfront-field-wrap upfront-field-wrap-slider map-zoom-level',
					model: this.model,
					label: l10n.zoom_level,
					property: 'zoom',
					min: 1,
					max: 19,
					change: function () {
						this.property.set({value: this.get_value()});
					}
				}),
				new Upfront.Views.Editor.Field.Select({
					model: this.model,
					label: l10n.map_style,
					className: 'map-style',
					property: 'style',
					values: styles,
					change: function () {
						this.property.set({value: this.get_value()});
					}
				}),
				new Upfront.Views.Editor.Field.Multiple_Chosen_Select({
					model: this.model,
					label: l10n.map_controls,
					placeholder: l10n.choose_ctrl,
					property: 'controls',
					select_width: '225px',
					multiple: true,
					values: [
						{label: l10n.ctrl.zoom, value: 'zoom'},
						{label: l10n.ctrl.scale, value: 'scale'}
					],
					change: function () {
						this.property.set({value: this.get_value()});
					}
				}),
				new Upfront.Views.Editor.Field.Toggle({
					model: this.model,
					label: l10n.draggable_map,
					property: 'draggable',
					className: 'draggable-checkbox',
					hide_label: true,
					values: [{label: l10n.draggable_map, value: 1}],
					multiple: false,
					change: function () {
						this.property.set({value: this.get_value()});
					}
				}),
				new Upfront.Views.Editor.Field.Toggle({
					model: this.model,
					label: l10n.hide_markers,
					className: 'markers-checkbox',
					property: 'hide_markers',
					hide_label: true,
					values: [{label: l10n.hide_markers, value: 1}],
					multiple: false,
					change: function () {
						this.property.set({value: this.get_value()});
					}
				})
			]);
		},
		get_title: function () {
			return l10n.settings;
		}
	});

	Upfront.Application.LayoutEditor.add_object('Map', {
		Model: MapModel,
		View: UmapView,
		Element: MapElement,
		Settings: MapSettings,
		cssSelectors: {
			'.ufm-gmap-container': {label: l10n.css.label, info: l10n.css.info}
		},
		cssSelectorsId: Upfront.data.umaps.defaults.type
	});
	Upfront.Models.MapModel = MapModel;
	Upfront.Views.UmapView = UmapView;
});

})(jQuery);
