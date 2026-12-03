define([
	'scripts/upfront/element-settings/settings',
	'scripts/upfront/element-settings/root-settings-panel',
	'scripts/upfront/preset-settings/util',
	'text!elements/upfront-widget/tpl/preset-style.html'
], function (ElementSettings, RootSettingsPanel, Util, styleTpl) {
	var l10n = Upfront.Settings.l10n.widget_area_element;

	var Model = Upfront.Models.ObjectModel.extend({
		init: function () {
			var properties = _.clone(Upfront.data.uwidgetarea.defaults);
			properties.element_id = Upfront.Util.get_unique_id(properties.id_slug + '-object');
			this.init_properties(properties);
		}
	});

	var View = Upfront.Views.ObjectView.extend({
		initialize: function (options) {
			if (!(this.model instanceof Model)) {
				this.model = new Model({properties: this.model.get('properties')});
			}
			this.areaCache = {};
			this.loadingArea = null;
			this.constructor.__super__.initialize.apply(this, arguments);
		},
		get_content_markup: function () {
			var area = this.model.get_property_value_by_name('area'),
				markup,
				areaName = Upfront.data.uwidgetarea.areas[area] || l10n.name;
			if (Object.prototype.hasOwnProperty.call(this.areaCache, area)) {
				markup = this.areaCache[area] || '<p>' + _.escape(l10n.empty) + '</p>';
			} else {
				markup = '<p>' + _.escape(l10n.loading) + '</p>';
			}
			return '<div class="upfront-widget-area" aria-label="' + _.escape(areaName) + '">' + markup + '</div>';
		},
		on_render: function () {
			var area = this.model.get_property_value_by_name('area'), me = this;
			if (!area || Object.prototype.hasOwnProperty.call(this.areaCache, area) || this.loadingArea === area) return;
			this.loadingArea = area;
			jQuery.post(Upfront.Settings.ajax_url, {
				action: 'upfront_widget_area_preview',
				nonce: Upfront.data.uwidgetarea.nonce,
				area: area
			}, null, 'json').done(function (response) {
				me.areaCache[area] = response.success ? response.data : '<p>' + _.escape(l10n.error) + '</p>';
				me.loadingArea = null;
				me.render();
			}).fail(function () {
				me.areaCache[area] = '<p>' + _.escape(l10n.error) + '</p>';
				me.loadingArea = null;
				me.render();
			});
		}
	});

	var Element = Upfront.Views.Editor.Sidebar.Element.extend({
		priority: 81,
		draggable: true,
		render: function () {
			this.$el.addClass('upfront-icon-element upfront-icon-element-widget');
			this.$el.text(l10n.name);
		},
		add_element: function () {
			var object = new Model(), module = new Upfront.Models.Module({
				name: '',
				properties: [
					{name: 'element_id', value: Upfront.Util.get_unique_id('module')},
					{name: 'class', value: 'c6 upfront-widget_module'},
					{name: 'has_settings', value: 0},
					{name: 'row', value: Upfront.Util.height_to_row(150)}
				],
				objects: [object]
			});
			this.add_module(module);
		}
	});

	var Panel = RootSettingsPanel.extend({
		initialize: function (options) {
			this.options = _.extend({}, options, {title: l10n.settings});
			var values = _.map(Upfront.data.uwidgetarea.areas, function (name, id) {
				return {label: _.escape(name), value: id};
			});
			this.settings = _([new Upfront.Views.Editor.Settings.Item({
				model: this.model,
				title: l10n.settings,
				fields: [new Upfront.Views.Editor.Field.Select({
					model: this.model,
					property: 'area',
					label: l10n.name,
					values: values
				})]
			})]);
		},
		get_title: function () { return l10n.settings; },
		get_label: function () { return l10n.name; }
	});

	var Settings = ElementSettings.extend({
		panels: {
			Appearance: {
				mainDataCollection: 'widget_areaPresets',
				styleElementPrefix: 'widget-area-preset',
				ajaxActionSlug: 'widget_area',
				panelTitle: l10n.appearance,
				presetDefaults: {
					id: 'default',
					name: l10n.default_preset
				},
				styleTpl: styleTpl
			},
			Settings: Panel
		},
		title: l10n.name
	});

	Util.generatePresetsToPage('widget_area', styleTpl);

	Upfront.Application.LayoutEditor.add_object('UwidgetArea', {
		Model: Model,
		View: View,
		Element: Element,
		Settings: Settings,
		cssSelectors: {
			'.upfront-widget-area': {label: l10n.container},
			'.upfront-widget-area .widget': {label: l10n.widget},
			'.upfront-widget-area .widgettitle': {label: l10n.widget_title},
			'.upfront-widget-area a': {label: l10n.links}
		},
		cssSelectorsId: Upfront.data.uwidgetarea.defaults.type
	});
	Upfront.Models.UwidgetAreaModel = Model;
	Upfront.Views.UwidgetAreaView = View;
});
