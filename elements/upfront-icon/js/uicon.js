define([
	'scripts/upfront/element-settings/settings',
	'scripts/upfront/element-settings/root-settings-panel',
	'scripts/upfront/preset-settings/util',
	'text!elements/upfront-icon/tpl/preset-style.html'
], function (ElementSettings, RootSettingsPanel, PresetUtil, styleTpl) {
	var l10n = Upfront.Settings.l10n.icon_element,
		$ = jQuery;

	function parseIcon(value) {
		return typeof value === 'string' && value.match(/^([ba]):([^\s\uD800-\uDFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF])$/);
	}

	var Model = Upfront.Models.ObjectModel.extend({
		init: function () {
			var properties = _.clone(Upfront.data.uicon.defaults);
			properties.element_id = Upfront.Util.get_unique_id(properties.id_slug + '-object');
			this.init_properties(properties);
		}
	});

	var View = Upfront.Views.ObjectView.extend({
		initialize: function () {
			if (!(this.model instanceof Model)) {
				this.model = new Model({properties: this.model.get('properties')});
			}
			this.constructor.__super__.initialize.apply(this, arguments);
			this.listenTo(this.model, 'upfront:icon:preview', this.previewIcon);
			this.listenTo(this.model, 'upfront:icon:preview:clear', this.clearIconPreview);
		},
		get_content_markup: function () {
			var icon = parseIcon(this.previewIconValue || this.model.get_property_value_by_name('icon')),
				size = parseInt(this.model.get_property_value_by_name('icon_size'), 10),
				alignment = this.model.get_property_value_by_name('icon_alignment'),
				label = this.model.get_property_value_by_name('icon_label'),
				accessibility;

			if (!icon) return '<div class="upfront-icon-content">' + _.escape(l10n.invalid) + '</div>';
			size = Math.max(8, Math.min(512, size || 8));
			if (!_.contains(['left', 'center', 'right'], alignment)) alignment = 'center';
			accessibility = label ? ' role="img" aria-label="' + _.escape(label) + '"' : ' aria-hidden="true"';
			return '<div class="upfront-icon-content upfront-icon-align-' + alignment + '" style="--upfront-icon-size:' + size + 'px">' +
				'<span class="uf_font_icon upfront-icon-glyph' + (icon[1] === 'b' ? ' upfront-builtin-font-icon' : '') + '"' +
				accessibility + '>' + _.escape(icon[2]) + '</span></div>';
		},
		previewIcon: function (value) {
			this.previewIconValue = value;
			this.updatePreviewGlyph(value);
		},
		clearIconPreview: function () {
			this.previewIconValue = null;
			this.updatePreviewGlyph(this.model.get_property_value_by_name('icon'));
		},
		updatePreviewGlyph: function (value) {
			var icon = parseIcon(value);
			if (icon) {
				this.$('.upfront-icon-glyph').text(icon[2]).toggleClass('upfront-builtin-font-icon', icon[1] === 'b');
			}
		}
	});

	var Element = Upfront.Views.Editor.Sidebar.Element.extend({
		priority: 82,
		draggable: true,
		render: function () {
			this.$el.addClass('upfront-icon-element upfront-icon-element-symbol');
			this.$el.text(l10n.name);
		},
		add_element: function () {
			var object = new Model(),
				module = new Upfront.Models.Module({
					name: '',
					properties: [
						{name: 'element_id', value: Upfront.Util.get_unique_id('module')},
						{name: 'class', value: 'c6 upfront-icon-module'},
						{name: 'has_settings', value: 0},
						{name: 'row', value: Upfront.Util.height_to_row(100)}
					],
					objects: [object]
				});
			this.add_module(module);
		}
	});

	var IconField = Upfront.Views.Editor.Field.Field.extend({
		className: 'upfront-field-wrap upfront-icon-picker',
		events: {'click .upfront-icon-picker__button': 'selectIcon'},
		render: function () {
			var saved = this.get_saved_value(),
				$input = $('<input type="hidden">').attr('name', this.get_field_name()).val(saved),
				me = this;
			this.$el.empty().append($input);

			function addIcons(title, icons, source) {
				var $grid = $('<div class="upfront-icon-picker__grid ps-child">').attr('aria-label', title);
				me.$el.append($('<div class="upfront-field-label upfront-field-label-block">').text(title), $grid);
				_.each(icons, function (icon) {
					var glyph = typeof icon === 'string' ? icon : icon.glyph,
						value = source + ':' + glyph,
						label = typeof icon === 'string' ? title + ' ' + glyph : icon.label,
						$button, $glyph;
					if (!parseIcon(value)) return;
					$button = $('<button type="button" class="upfront-icon-picker__button">')
						.attr({'title': label, 'aria-label': label, 'aria-pressed': value === saved ? 'true' : 'false'})
						.data('value', value);
					$glyph = $('<span class="uf_font_icon">').attr('aria-hidden', 'true').text(glyph);
					if (source === 'b') $glyph.addClass('upfront-builtin-font-icon');
					$grid.append($button.append($glyph));
				});
				var selected = $grid.find('[aria-pressed="true"]')[0];
				if (selected) {
					setTimeout(function () {
						$grid.scrollTop(selected.offsetTop - ($grid[0].clientHeight - selected.offsetHeight) / 2);
					}, 0);
				}
			}

			if ($('#active-icon-font').length) addIcons(l10n.custom_icons, Upfront.mainData.font_icons, 'a');
			addIcons(l10n.builtin_icons, Upfront.mainData.additional_font_icons, 'b');
			this.trigger('rendered');
		},
		selectIcon: function (event) {
			var $button = $(event.currentTarget),
				value = $button.data('value');
			this.get_field().val(value);
			this.$('.upfront-icon-picker__button').attr('aria-pressed', 'false');
			$button.attr('aria-pressed', 'true');
			this.model.trigger('upfront:icon:preview', value);
			this.trigger('changed', value);
		}
	});

	var LabelField = Upfront.Views.Editor.Field.Text.extend({
		get_field_html: function () {
			return '<input type="text" class="upfront-field upfront-field-text" id="' + _.escape(this.get_field_id()) +
				'" name="' + _.escape(this.get_field_name()) + '" value="' + _.escape(this.get_saved_value() || '') + '">';
		}
	});

	var SizeField = Upfront.Views.Editor.Field.Number.extend({
		get_value: function () {
			var value = parseInt(Upfront.Views.Editor.Field.Number.prototype.get_value.call(this), 10);
			return Math.max(8, Math.min(512, value || 8));
		}
	});

	var Panel = RootSettingsPanel.extend({
		initialize: function (options) {
			this.options = _.extend({}, options, {title: l10n.settings});
			this.settings = _([new Upfront.Views.Editor.Settings.Item({
				model: this.model,
				title: l10n.settings,
				fields: [
					new IconField({model: this.model, property: 'icon'}),
					new SizeField({model: this.model, property: 'icon_size', label: l10n.size, min: 8, max: 512, step: 1, suffix: 'px'}),
					new Upfront.Views.Editor.Field.Select({
						model: this.model,
						property: 'icon_alignment',
						label: l10n.alignment,
						values: [
							{label: l10n.left, value: 'left'},
							{label: l10n.center, value: 'center'},
							{label: l10n.right, value: 'right'}
						]
					}),
					new LabelField({model: this.model, property: 'icon_label', label: l10n.label})
				]
			})]);
		},
		get_title: function () { return l10n.settings; },
		get_label: function () { return l10n.name; },
		cleanUp: function () {
			this.model.trigger('upfront:icon:preview:clear');
			RootSettingsPanel.prototype.cleanUp.call(this);
		}
	});

	var Settings = ElementSettings.extend({
		panels: {
			Settings: Panel,
			Appearance: {
				mainDataCollection: 'iconPresets',
				styleElementPrefix: 'icon-preset',
				ajaxActionSlug: 'icon',
				panelTitle: l10n.appearance,
				presetDefaults: Upfront.mainData.presetDefaults.icon,
				styleTpl: styleTpl,
				stateModules: {
					Global: [{
						moduleType: 'Colors',
						options: {
							title: l10n.colors,
							multiple: false,
							single: true,
							abccolors: [
								{name: 'icon-color', label: l10n.icon_color},
								{name: 'icon-background', label: l10n.background_color}
							]
						}
					}]
				}
			}
		},
		title: l10n.name
	});

	PresetUtil.generatePresetsToPage('icon', styleTpl);
	Upfront.Application.LayoutEditor.add_object('Uicon', {
		Model: Model,
		View: View,
		Element: Element,
		Settings: Settings,
		cssSelectors: {
			'.upfront-icon-content': {label: l10n.container},
			'.upfront-icon-glyph': {label: l10n.glyph}
		},
		cssSelectorsId: Upfront.data.uicon.defaults.type
	});
	Upfront.Models.UiconModel = Model;
	Upfront.Views.UiconView = View;
});
