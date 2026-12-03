(function ($) {
  define([
		'scripts/upfront/element-settings/settings',
		'scripts/upfront/element-settings/root-settings-panel',
		'scripts/upfront/preset-settings/util',
		'text!elements/upfront-like-box/tpl/preset-style.html'
	], function(ElementSettings, RootSettingsPanel, PresetUtil, presetTpl) {

	var l10n = Upfront.Settings.l10n.like_box_element;

	/**
	 * Define the model - initialize properties to their default values.
	 * @type {Upfront.Models.ObjectModel}
	 */

	var LikeBoxModel = Upfront.Models.ObjectModel.extend({
		/**
		 * A quasi-constructor, called after actual constructor *and* the built-in `initialize()` method.
		 * Used for setting up instance defaults, initialization and the like.
		 */
		init: function () {
			var properties = _.clone(Upfront.data.ulikebox.defaults);
			properties.element_id = Upfront.Util.get_unique_id(properties.id_slug + '-object');
			this.init_properties(properties);
		}
	});

	/**
	 * View instance - what the element looks like.
	 * @type {Upfront.Views.ObjectView}
	 */
	var LikeBoxView = Upfront.Views.ObjectView.extend({
		model: LikeBoxModel,
		initialize: function (options) {
			if (!(this.model instanceof LikeBoxModel)) {
				this.model = new LikeBoxModel({properties: this.model.get('properties')});
			}
			this.constructor.__super__.initialize.call(this, [options]);
		},
		property: function (name, value) {
			if (typeof value !== 'undefined') {
				return this.model.set_property(name, value);
			}
			return this.model.get_property_value_by_name(name);
		},
		safeUrl: function (value) {
			value = $.trim(value || '');
			if (!/^https:\/\//i.test(value) || /\s/.test(value)) return '';
			var parsed = document.createElement('a');
			parsed.href = value;
			if (parsed.protocol.toLowerCase() !== 'https:' || !parsed.hostname || parsed.username || parsed.password) return '';
			return parsed.href;
		},
		get_content_markup: function () {
			var me = this,
				links = [],
				linkFields = (Upfront.data.ulikebox && Upfront.data.ulikebox.links) || [],
				title = this.property('community_title') || l10n.default_title,
				description = this.property('community_description') || l10n.default_description;

			_.each(linkFields, function (field) {
				var url = me.safeUrl(me.property(field.property));
				if (!url) return;
				var label = field.label_property ? me.property(field.label_property) : field.label;
				label = $.trim(label || field.label);
				links.push('<li><a href="' + _.escape(url) + '" target="_blank" rel="noopener noreferrer">' + _.escape(label) + '</a></li>');
			});

			return '<section class="upfront-community-card">' +
				'<h2 class="upfront-community-card__title">' + _.escape(title) + '</h2>' +
				'<p class="upfront-community-card__description">' + _.escape(description).replace(/\n/g, '<br>') + '</p>' +
				(links.length
					? '<ul class="upfront-community-card__links" aria-label="' + _.escape(l10n.links_label) + '">' + links.join('') + '</ul>'
					: '<p class="upfront-community-card__empty">' + _.escape(l10n.empty_links) + '</p>') +
				'</section>';
		}
	});

	/**
	 * Sidebar element class - this let you inject element into
	 * sidebar elements panel and allow drag and drop element adding
	 * @type {Upfront.Views.Editor.Sidebar.Element}
	 */
	var LikeBoxElement = Upfront.Views.Editor.Sidebar.Element.extend({
		priority: 100,
		render: function () {
			this.$el.addClass('upfront-icon-element upfront-icon-element-likebox');
			this.$el.html(l10n.element_name);
		},
		add_element: function () {
			var object = new LikeBoxModel(),
				module = new Upfront.Models.Module({
					"name": "",
					"properties": [
						{"name": "element_id", "value": Upfront.Util.get_unique_id("module")},
						{"name": "class", "value": "c7 upfront-community-card_module"},
						{"name": "has_settings", "value": 0},
						{"name": "row", "value": Upfront.Util.height_to_row(200)}
					],
					"objects": [
						object // The anonymous module will contain our search object model
					]
				});
			// We instantiated the module, add it to the workspace
			this.add_module(module);
		}
	});


	// ----- Settings API -----
	// We'll be working from the bottom up here.
	// We will first define settings panels, and items for each panel.
	// Then we'll slot in the panels in a settings instance.

	var GeneralPanel = RootSettingsPanel.extend({
		className: 'upfront-community-settings',
		tabbed: false,
		title: l10n.general_settings,
		initialize: function (opts) {
			this.options = opts;

			var SettingsItem = Upfront.Views.Editor.Settings.Item,
				Fields = Upfront.Views.Editor.Field,
				linkFields = Upfront.data.ulikebox.links || [],
				linkSettings = [];

			_.each(linkFields, function (field) {
				linkSettings.push(new Fields.Text({
					model: this.model,
					property: field.property,
					label: l10n.opts[field.property],
					compact: true,
					change: function (value) {
						this.model.set_property(field.property, value);
					}
				}));
				if (field.label_property) {
					linkSettings.push(new Fields.Text({
						model: this.model,
						property: field.label_property,
						label: l10n.link_label,
						compact: true,
						change: function (value) {
							this.model.set_property(field.label_property, value);
						}
					}));
				}
			}, this);

			this.settings = _([
				new SettingsItem({
					title: l10n.content,
					fields: [
						new Fields.Text({
							model: this.model,
							property: 'community_title',
							label: l10n.title,
							compact: true
						}),
						new Fields.Textarea({
							model: this.model,
							property: 'community_description',
							label: l10n.description
						})
					]
				}),
				new SettingsItem({
					title: l10n.links,
					fields: linkSettings
				}),
				new Upfront.Views.Editor.Settings.Settings_CSS({model: this.model})
			]);
		},

		get_title: function () {
			return l10n.general_settings;
		}
	});
	var LikeBoxSettings = ElementSettings.extend({
		panels: {
			'General': GeneralPanel,
			Appearance: {
				mainDataCollection: 'like_boxPresets',
				styleElementPrefix: 'like_box-preset',
				ajaxActionSlug: 'like_box',
				panelTitle: l10n.appearance,
				presetDefaults: Upfront.mainData.presetDefaults.like_box,
				styleTpl: presetTpl,
				stateModules: {
					Global: [
						{
							moduleType: 'Colors',
							options: {
								title: l10n.preset_colors,
								multiple: false,
								single: true,
								abccolors: [
									{name: 'card-background', label: l10n.preset_card_background},
									{name: 'card-text', label: l10n.preset_card_text},
									{name: 'link-background', label: l10n.preset_link_background},
									{name: 'link-text', label: l10n.preset_link_text}
								]
							}
						},
						{
							moduleType: 'Border',
							options: {
								state: 'global',
								title: l10n.preset_border,
								fields: {
									use: 'useborder',
									width: 'borderwidth',
									type: 'bordertype',
									color: 'bordercolor'
								}
							}
						},
						{
							moduleType: 'Radius',
							options: {
								state: 'global',
								max_value: 100,
								fields: {
									use: 'useradius',
									lock: 'borderradiuslock',
									radius: 'radius',
									radius_number: 'radius_number',
									radius1: 'borderradius1',
									radius2: 'borderradius2',
									radius3: 'borderradius3',
									radius4: 'borderradius4'
								}
							}
						}
					]
				}
			}
		},
		title: l10n.settings
	});



// ----- Bringing everything together -----
// The definitions part is over.
// Now, to tie it all up and expose to the Subapplication.

	Upfront.Application.LayoutEditor.add_object("LikeBox", {
			"Model": LikeBoxModel,
			"View": LikeBoxView,
			"Element": LikeBoxElement,
			"Settings": LikeBoxSettings,
			cssSelectors: {
				'.upfront-community-card': {label: l10n.container_label, info: l10n.container_info},
				'.upfront-community-card__title': {label: l10n.title, info: l10n.container_info},
				'.upfront-community-card__description': {label: l10n.description, info: l10n.container_info},
				'.upfront-community-card__links': {label: l10n.links_label, info: l10n.container_info},
				'.upfront-community-card__links a': {label: l10n.link_label, info: l10n.container_info},
				'.upfront-community-card__empty': {label: l10n.empty_links_label, info: l10n.container_info}
			},
			cssSelectorsId: Upfront.data.ulikebox.defaults.type
	});

	PresetUtil.generatePresetsToPage('like_box', presetTpl);
	Upfront.Models.LikeBoxModel = LikeBoxModel;
	Upfront.Views.LikeBoxView = LikeBoxView;

  });

})(jQuery);
