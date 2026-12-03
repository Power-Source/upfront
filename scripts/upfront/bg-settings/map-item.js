(function($) {

var l10n = Upfront.Settings && Upfront.Settings.l10n
	? Upfront.Settings.l10n.global.views
	: Upfront.mainData.l10n.global.views
;

define([
	'scripts/upfront/bg-settings/mixins',
	'upfront_map_provider'
], function(Mixins, MapProvider) {

	var MapItem = Upfront.Views.Editor.Settings.Item.extend(_.extend({}, Mixins, {
		group: false,
		initialize: function (options) {
			var me = this,
				map_center = this.model.get_property_value_by_name('background_map_center'),
				set_value = function () {
					var value = this.get_value();
					this.model.set_breakpoint_property(this.property_name, value);
				};

			if ( ! map_center ){
				this.model.init_property('background_map_center', [-37.8180, 144.9760]);
				this.model.init_property('background_map_zoom', 10);
				this.model.init_property('background_map_style', "street");
				this.model.init_property('background_map_controls', "");
				this.model.init_property('background_show_markers', "");
			} else {
				var saved_style = this.model.get_property_value_by_name('background_map_style');
				if (saved_style) {
					this.model.set_breakpoint_property('background_map_style', MapProvider.normalizeStyle(saved_style));
				}
			}

			var style_labels = {
					street: l10n.roadmap,
					satellite: l10n.satellite,
					hybrid: l10n.hybrid,
					outdoor: l10n.terrain,
					light: l10n.light,
					dark: l10n.dark
				},
				styles = MapProvider.styles().map(function (style) {
					return {label: style_labels[style.value] || style.value, value: style.value};
				}),
				fields = {
					location: new Upfront.Views.Editor.Field.Text({
						model: this.model,
						label: l10n.location,
						property: 'background_map_location',
						use_breakpoint_property: true,
						placeholder: "e.g 123 Nice St",
						change: function () {
							var value = this.get_value();
							this.model.set_breakpoint_property(this.property_name, value, true);
							me._location = value;
							me._location_changed = true;
						},
						rendered: function (){
							this.$el.addClass('uf-bgsettings-map-location');
						}
					}),
					refresh: new Upfront.Views.Editor.Field.Button({
						label: "",
						compact: true,
						classname: 'upfront-field-icon upfront-field-icon-refresh-2 upfront-refresh-map',
						on_click: function(){
							var $loc = me.$el.find('input[name="background_map_location"]');
							if ($loc.length) me._location = $loc.val();
							me._location_changed = true;
							me.geocode_location();
						}
					}),
					zoom: new Upfront.Views.Editor.Field.Slider({
						model: this.model,
						label: l10n.zoom,
						property: 'background_map_zoom',
						use_breakpoint_property: true,
						default_value: 8,
						min: 1,
						max: 19,
						step: 1,
						change: set_value,
						rendered: function (){
							this.$el.addClass('uf-bgsettings-map-zoom');
						}
					}),
					style: new Upfront.Views.Editor.Field.Select({
						model: this.model,
						label: l10n.map_style,
						property: 'background_map_style',
						use_breakpoint_property: true,
						values: styles,
						change: set_value,
						rendered: function (){
							this.$el.addClass('uf-bgsettings-map-style');
						}
					}),
					controls: new Upfront.Views.Editor.Field.Select({
						model: this.model,
						label: l10n.map_controls,
						placeholder: l10n.choose_ctrl,
						property: 'background_map_controls',
						use_breakpoint_property: true,
						multiple: true,
						default_value: ["zoom"],
						values: [
							{ label: l10n.zoom, value: "zoom" },
							{ label: l10n.scale, value: "scale" }
						],
						change: set_value,
						rendered: function (){
							this.$el.addClass('uf-bgsettings-map-controls');
						}
					}),
					show_markers: new Upfront.Views.Editor.Field.Toggle({
						model: this.model,
						label: l10n.show_markers,
						property: "background_show_markers",
						use_breakpoint_property: true,
						hide_label: true,
						values: [{label: l10n.show_markers, value: 1}],
						multiple: false,
						change: set_value,
						rendered: function () {
							this.$el.addClass('uf-bgsettings-map-show-marker');
						}
					})
				};

			this.$el.addClass('uf-bgsettings-item uf-bgsettings-mapitem');

			options.fields = _.map(fields, function(field){ return field; });

			this._location = fields.location.get_value();

			this.$el.on('keypress', 'input[name="background_map_location"]', function (e) {
				if( e.keyCode === 13 ){
					me._location = $(this).val();
					me._location_changed = true;
					me.geocode_location();
				}
			});

			this.bind_toggles();
			this.constructor.__super__.initialize.call(this, options);
		},
		render: function () {
			Upfront.Views.Editor.Settings.Item.prototype.render.call(this);
		},
		geocode_location: function () {
			if ( this._geocoding == true || !this._location_changed ) return;
			var me = this,
				location = this._location
			;
			if (!location) return;
			this._geocoding = true;
			MapProvider.geocode(location, function (pos) {
				me.model.set_breakpoint_property("background_map_center", [pos.lat, pos.lng]);
				me._geocoding = false;
				me._location_changed = false;
				me.$el.find('.upfront-map-geocode-error').remove();
			}, function (error) {
				var $error = me.$el.find('.upfront-map-geocode-error');
				if (!$error.length) {
					$error = $('<p class="upfront-map-geocode-error"></p>').insertAfter(me.$el.find('.uf-bgsettings-map-location'));
				}
				$error.text(error.message);
				if (window.console && window.console.error) window.console.error(error);
				me._geocoding = false;
				me._location_changed = false;
			});
		}
	}));

	return MapItem;
});
})(jQuery);
