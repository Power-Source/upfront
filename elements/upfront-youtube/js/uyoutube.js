(function ($) {
define([
	'scripts/upfront/element-settings/settings',
	'scripts/upfront/element-settings/root-settings-panel',
	'scripts/upfront/preset-settings/util',
	'scripts/upfront/video-selector',
	'text!elements/upfront-youtube/tpl/youtube.html',
	'text!elements/upfront-youtube/tpl/clonevideo.html',
	'text!elements/upfront-youtube/tpl/preset-style.html'
], function(ElementSettings, RootSettingsPanel, PresetUtil, VideoSelector, youtubeTpl, cloneTpl, presetTpl) {

var l10n = Upfront.Settings.l10n.youtube_element;

function parseExternalVideoUrl(provider, value) {
	var url, id, secret = '';
	try {
		url = new URL($.trim(value || ''));
	} catch (error) {
		return null;
	}
	if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;

	if (provider === 'youtube') {
		if (url.hostname === 'youtu.be' || url.hostname === 'www.youtu.be') {
			id = url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/);
			id = id && id[1];
		} else if (_.contains(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'], url.hostname)) {
			if (url.pathname === '/watch') id = url.searchParams.get('v');
			else {
				var pathMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/);
				id = pathMatch && pathMatch[1];
			}
		}
		if (!/^[A-Za-z0-9_-]{11}$/.test(id || '')) return null;
		return {
			id: id,
			embedUrl: 'https://www.youtube-nocookie.com/embed/' + id,
			watchUrl: 'https://www.youtube.com/watch?v=' + id
		};
	}

	if (provider !== 'vimeo') return null;
	if (url.hostname === 'player.vimeo.com') {
		var playerMatch = url.pathname.match(/^\/video\/([0-9]+)\/?$/);
		id = playerMatch && playerMatch[1];
	} else if (url.hostname === 'vimeo.com' || url.hostname === 'www.vimeo.com') {
		var vimeoMatch = url.pathname.match(/^\/(?:video\/)?([0-9]+)(?:\/([A-Za-z0-9]+))?\/?$/);
		id = vimeoMatch && vimeoMatch[1];
		secret = vimeoMatch && vimeoMatch[2] || '';
	} else {
		return null;
	}
	if (!/^[0-9]+$/.test(id || '')) return null;
	secret = secret || url.searchParams.get('h') || '';
	if (secret && !/^[A-Za-z0-9]+$/.test(secret)) return null;
	return {
		id: id,
		embedUrl: 'https://player.vimeo.com/video/' + id + '?dnt=1' + (secret ? '&h=' + encodeURIComponent(secret) : ''),
		watchUrl: 'https://vimeo.com/' + id + (secret ? '/' + encodeURIComponent(secret) : '')
	};
}

var UyoutubeModel = Upfront.Models.ObjectModel.extend({
	init: function () {
		var properties = _.clone(Upfront.data.uyoutube.defaults);
		properties.element_id = Upfront.Util.get_unique_id("youtube-object");
		this.init_properties(properties);
		var source = this.get_property_value_by_name('video_source');
		if (!source) {
			var videos = this.get_property_value_by_name('multiple_videos');
			this.set_property('video_source', videos && videos.length ? 'youtube' : 'local', true);
		}
	}
});

var UyoutubeView = Upfront.Views.ObjectView.extend({
	model: UyoutubeModel,
	youtubeTpl: Upfront.Util.template(youtubeTpl),
	elementSize: {width: 0, height: 0},

	initialize: function(){
		var me = this,
			videos;
		if(! (this.model instanceof UyoutubeModel)){
			this.model = new UyoutubeModel({properties: this.model.get('properties')});
		}
		if (!this.model.get_property_value_by_name('video_source')) {
			videos = this.model.get_property_value_by_name('multiple_videos');
			this.model.set_property('video_source', videos && videos.length ? 'youtube' : 'local', true);
		}

		var parent = this.parent_module_view;

		this.delegateEvents();

		this.listenTo(this.model.get("properties"), 'change', this.render);
		this.listenTo(this.model.get('properties'), 'change', this.handle_visual_padding_hint);
		this.listenTo(this.model.get("properties"), 'add', this.render);
		this.listenTo(this.model.get("properties"), 'remove', this.render);

		this.listenTo(Upfront.Events, "upfront:layout_size:change_breakpoint", this.onResizeStop);

	},

	on_element_resize_start: function (attr) {
		//Append overlay div to prevent Iframe hijack drag event
		this.$el.find('.upfront-object-content').append('<div class="object-view-overlay" />');
	},

	on_element_resize: function (attr) {
		//Remove overlay div
		this.$el.find('.object-view-overlay').remove();

		//Update player size on resize
		this.onResizeStop(this);

		// Add/remove multiple module class.
		$object = this.$el.find('.upfront-editable_entity:first');
		this.add_multiple_module_class($object);
	},

	get_content_markup: function () {
		var rendered,
		props = this.extract_properties();

		this.trimListTitle();

		var multiple_videos = this.model.get_property_value_by_name('multiple_videos');
		if (!$.isArray(multiple_videos)) multiple_videos = [];
		props.multiple_videos = multiple_videos;
		var source = props.video_source || (multiple_videos && multiple_videos.length ? 'youtube' : 'local');
		var local_video = props.local_video || {};
		var local_video_aspect = parseFloat(local_video.aspect);
		var external_video = null;
		if (source === 'youtube') {
			var youtube_url = props.multiple_source_1 || (multiple_videos[0] && multiple_videos[0].video_url) || '';
			if (!youtube_url && multiple_videos[0] && multiple_videos[0].id) youtube_url = 'https://youtu.be/' + multiple_videos[0].id;
			external_video = parseExternalVideoUrl('youtube', youtube_url);
		} else if (source === 'vimeo') {
			external_video = parseExternalVideoUrl('vimeo', props.vimeo_url);
		}
		props.video_source = source;
		props.local_video_embed = local_video.embed || '';
		props.local_video_cover = local_video.cover || '';
		props.local_video_title = local_video.title || '';
		props.local_video_aspect = isFinite(local_video_aspect) && local_video_aspect > 0 ? local_video_aspect : 1.7778;
		props.editor_mode = Upfront.Application.user_can_modify_layout();
		props.close_overlay = l10n.close_overlay;
		props.playback_mode = props.playback_mode === 'overlay' ? 'overlay' : 'inline';
		props.external_video_valid = !!external_video;
		props.external_video_id = external_video ? external_video.id : '';
		props.external_video_provider = source;
		props.external_embed_url = external_video ? external_video.embedUrl : '';
		props.external_watch_url = external_video ? external_video.watchUrl : '';
		props.external_video_title = source === 'youtube' && multiple_videos[0] && multiple_videos[0].title
			? multiple_videos[0].title
			: source === 'vimeo' ? l10n.vimeo_video_title : l10n.youtube_video_title;
		props.video_provider_label = source === 'vimeo' ? 'Vimeo' : 'YouTube';
		var video_id = external_video && source === 'youtube' ? external_video.id : '';
		var loop = (this.model.get_property_value_by_name('loop') && this.model.get_property_value_by_name('loop').length > 0) ? true : false;
		props.loop_string = loop ? '&loop=1&playlist=' + video_id : '';
		props.autoplay_string = '';
		props.embed_url = external_video
			? external_video.embedUrl + (source === 'youtube' ? '?modestbranding=1' + props.loop_string : '')
			: '';
		if (external_video && source === 'vimeo' && props.autoplay) props.embed_url += '&autoplay=1';
		props.external_embed_url = props.embed_url;
		props.privacy_blocked = !!(external_video && props.privacy_consent);
		props.privacy_placeholder = '';
		props.play_video_label = l10n.play_video;
		props.privacy_title = l10n.privacy_title;
		props.privacy_message = l10n.privacy_message;
		props.privacy_button = l10n.privacy_button;
		props.privacy_external_link = l10n.privacy_external_link;
		props.noscript_message = l10n.noscript_message;
		props.local_video_empty = l10n.local_video_empty;
		props.external_video_empty = l10n.external_video_empty;
		props.upload_video_label = l10n.upload_video;
		props.escape_attr = _.escape;
		props.escape_html = _.escape;

		rendered = this.youtubeTpl(props);

		if (source !== 'local' && !external_video && Upfront.Application.user_can_modify_layout()) {
			rendered += '<div class="upfront-video-starting-select upfront-initial-overlay-wrapper">' +
				'<div class="upfront-video-starting-text">' + l10n.external_video_empty + '</div>' +
				'<button type="button" class="upfront-video-open-settings">' + l10n.open_video_settings + '</button>' +
				'</div>';
		}

		return rendered;
	},

	trimListTitle: function() {
		var me = this;
		var props = this.extract_properties();

		if(props.multiple_videos !== null && typeof props.multiple_videos === 'object') {
			$.each(props.multiple_videos, function(index, video) {
				if (video.title && !video.original_title) video.original_title = video.title;
				if (video.title && video.original_title) {
					video.title = video.original_title.substring(0, me.property('multiple_title_length'));
				}
			});
		}
	},

	extract_properties: function() {
		var props = {};
		this.model.get('properties').each(function(prop){
			props[prop.get('name')] = prop.get('value');
		});
		return props;
	},

	onResizeStop: function(view, model, ui) {
		var width;
		if(this.property('youtube_status') !== 'starting'){
			width = this.$el.find('.upfront-object-content').width();
			this.property('player_height', parseInt(width/1.641, 10));
			this.property('player_width', width, false);
		}
	},

	on_render: function() {
		var me = this;
		this.apply_dimensions();
		this.$el.find('.upfront-video-open-settings').on('click', function(event) {
			event.preventDefault();
			me.on_settings_click();
		});
		this.$el.find('.upfront-video-upload-trigger').on('click', function(event) {
			event.preventDefault();
			var videoSelector = new VideoSelector();
			videoSelector.open({multiple: false}).done(function(videoData) {
				videoSelector.close();
				me.model.set_property('local_video', videoData);
				me.model.set_property('video_source', 'local');
			});
		});

		Upfront.Events.trigger('entity:object:refresh', this);
	},

	get_dimension: function(element, attribute) {
		var value = parseFloat(element.getAttribute(attribute));
		return isFinite(value) && value >= 0 ? value : null;
	},

	apply_dimensions: function() {
		var me = this;

		this.$el.find('.ufyt_main-video-placeholder, .uyoutube-player').each(function () {
			var width = me.get_dimension(this, 'data-width');
			var height = me.get_dimension(this, 'data-height');
			if (width !== null) $(this).css('width', width);
			if (height !== null) $(this).css('height', height);
		});

		this.$el.find('.uyoutube-gallery-item, .uyoutube-thumb-holder').each(function () {
			var width = me.get_dimension(this, 'data-thumb-width');
			if (width !== null) $(this).css('width', width);
		});

		this.$el.find('.uyoutube-thumb-mask').each(function () {
			var width = me.get_dimension(this, 'data-thumb-width');
			var height = me.get_dimension(this, 'data-thumb-height');
			if (width !== null) $(this).css('width', width);
			if (height !== null) $(this).css('height', height);
		});

		this.$el.find('.uyoutube-thumb').each(function () {
			var width = me.get_dimension(this, 'data-thumb-width');
			var offset = me.get_dimension(this, 'data-thumb-offset');
			if (width !== null) $(this).css('width', width);
			if (offset !== null) $(this).css('margin-top', -offset);
		});
	},

	property: function(name, value, silent) {
		if(typeof value != "undefined") {
			if(typeof silent == "undefined")
				silent = true;
			return this.model.set_property(name, value, silent);
		}
		return this.model.get_property_value_by_name(name);
	}
});

var YoutubeElement = Upfront.Views.Editor.Sidebar.Element.extend({
	priority: 90,
	render: function () {
		this.$el.addClass('upfront-icon-element upfront-icon-element-video');
		this.$el.html(l10n.element_name);
	},
	add_element: function () {
		var object = new UyoutubeModel(),
		module = new Upfront.Models.Module({
			"name": "",
			"properties": [
				{"name": "element_id", "value": Upfront.Util.get_unique_id("module")},
				{"name": "class", "value": "c11 upfront-youtube_module"},
				{"name": "has_settings", "value": 0},
				{"name": "row", "value": Upfront.Util.height_to_row(225)}
			],
			"objects": [
				object
			]
		});
		this.add_module(module);
	}
});

var Disablable_Field_Number = Upfront.Views.Editor.Field.Text.extend({
	on_render: function(){
		var className = 'upfront-field-wrap upfront-field-wrap-number';
		if (!this.options.disabled)
			className += ' upfront-field-wrap-disabled';
			this.el.className = className;
	},

	get_field_html: function () {
		var attr = {
		'type': 'number',
		'class': 'upfront-field upfront-field-number',
		'id': this.get_field_id(),
		'name': this.get_field_name(),
		'value': this.get_saved_value(),
		'min': this.options.min,
		'max': this.options.max,
		'step': this.options.step
		};

		if (this.options.disabled) attr.disabled = 'disabled';
		return ' <input ' + this.get_field_attr_html(attr) + ' /> ' + (this.options.suffix ? this.options.suffix : '');
	}
});

var BehaviorPanel = RootSettingsPanel.extend({
	className: 'uyoutube-settings',
	tabbed: false,
	title: l10n.general_settings,
	initialize: function (opts) {
		this.options = opts;
		var render_all = function(){
			this.settings.invoke('render');
		},
		me = this,
		SettingsItem =  Upfront.Views.Editor.Settings.Item,
		Fields = Upfront.Views.Editor.Field,
		videoSelector = new VideoSelector()
		;

		this.model.on('doit', render_all, this);

		this.settings = _([
			new SettingsItem({
				className: 'video-source-settings general_settings_item',
				title: l10n.video_source,
				fields: [
					new Fields.Select({
						model: this.model,
						property: 'video_source',
						label: l10n.video_source,
						values: [
							{ label: l10n.local_library, value: 'local' },
							{ label: l10n.youtube_source, value: 'youtube' },
							{ label: l10n.vimeo_source, value: 'vimeo' }
						]
					})
				]
			}),
			new SettingsItem({
				className: 'local-video-settings general_settings_item',
				title: l10n.local_library,
				fields: [
					new Fields.Button({
						model: this.model,
						label: l10n.choose_local_video,
						compact: true,
						on_click: function() {
							videoSelector.open({multiple: false}).done(function(videoData) {
								videoSelector.close();
								me.model.set_property('local_video', videoData);
								me.model.set_property('video_source', 'local');
								me.toggleSourceSettings();
							});
						}
					})
				]
			}),
			new SettingsItem({
				className: 'vimeo-settings general_settings_item',
				title: l10n.vimeo_source,
				fields: [
					new Fields.Text({
						model: this.model,
						property: 'vimeo_url',
						label: l10n.vimeo_url,
						placeholder: l10n.vimeo_placeholder,
						compact: true
					})
				]
			}),
			new SettingsItem({
				className: 'video-playback-settings general_settings_item',
				title: l10n.playback,
				fields: [
					new Fields.Radios_Inline({
						model: this.model,
						property: 'playback_mode',
						label: l10n.playback_mode,
						values: [
							{ label: l10n.inline_mode, value: 'inline' },
							{ label: l10n.overlay_mode, value: 'overlay' }
						]
					})
				]
			}),
			new SettingsItem({
				className: 'youtube-settings optional-field align-center general_settings_item',
				title: l10n.apperance_title,
				fields: [
					new Fields.Radios_Inline({
						model: this.model,
						property: 'display_style',
						layout: "horizontal",
						label: l10n.display_style,
						className: 'field-display_style upfront-field-wrap upfront-field-wrap-multiple upfront-field-padding-top upfront-field-wrap-radios-inline',
						values: [
							{
								label: l10n.gallery_label,
								value: 'gallery'
							},
							{
								label: l10n.list_label,
								value: 'list'
							}
						]
					}),

					new Fields.Toggle({
						model: this.model,
						property: 'first_to_thumbnails',
						className: 'first-video-to-thumbnails upfront-field-padding-top',
						default_value: '1',
						values: [
							{ label: l10n.first_to_thumbnails, value: '1' }
						],
						change: function(value) {
							this.model.set_property('first_to_thumbnails', value);
						}
					}),

					new Fields.Toggle({
						model: this.model,
						property: 'multiple_show_title',
						label: "",
						values: [
							{ label: "", value: 'multiple_show_title' }
						],
						change: function(value) {
							this.model.set_property('multiple_show_title', value);
						}
					}),
					new Fields.Number({
						model: this.model,
						property: 'multiple_title_length',
						label: l10n.title_limit,
						label_style: 'inline',
						suffix: l10n.characters_label,
						min: 50,
						max: 100,
						step: 1,
						default_value: 100,
						change: function(value) {
							this.model.set_property('multiple_title_length', value);
						}
					}),

					new Fields.Slider({
						model: this.model,
						property: 'thumbWidth',
						className: 'thumbnails-width',
						min: 100,
						max: 250,
						step: 5,
						label: l10n.thumbnail_size,
						valueTextFilter: function(value){
							return '(' + value + 'px x ' + me.model.get_property_value_by_name('thumbHeight') + 'px)';
						}
					}),
					new Fields.Hidden({
						model: this.model,
						property: 'thumbHeight'
					})
				]
			}),
			new SettingsItem({
				model: this.model,
				title: l10n.playback,
				className: 'external-playback-settings general_settings_item',
				fields: [
					new Fields.Toggle({
						model: this.model,
							property: 'autoplay',
							className: 'autoplay upfront-field-padding-top',
							values: [
								{ label: l10n.autoplay, value: 'autoplay' }
							],
							change: function(value) {
								this.model.set_property('autoplay', value);
							}
					}),
					new Fields.Toggle({
						model: this.model,
							property: 'loop',
							className: 'loop',
							values: [
								{ label: l10n.loop, value: 'loop' }
							],
							change: function(value) {
								this.model.set_property('loop', value);
							}
					}),
					new Fields.Toggle({
						model: this.model,
							property: 'fullscreen',
							className: 'fullscreen',
							values: [
								{ label: l10n.fullscreen, value: 'fullscreen' }
							],
							change: function(value) {
								this.model.set_property('fullscreen', value);
							}
						}),
						new Fields.Toggle({
							model: this.model,
							property: 'privacy_consent',
							className: 'privacy-consent',
							values: [
								{ label: l10n.privacy_consent, value: 'privacy_consent' }
							],
							change: function(value) {
								this.model.set_property('privacy_consent', value);
							}
					}),
				]
			}),
			new SettingsItem({
				model: this.model,
				title: l10n.videos_title,
				className: 'youtube-settings multiple_video_section general_settings_item',
				fields: [
					new Fields.Text({
						model: this.model,
						label: l10n.default_video,
						className: 'multiple_sources yt_first_video upfront-field-padding-top',
						property: 'multiple_source_1',
						placeholder: l10n.video_placeholder
					})
				]
			}),
			new SettingsItem({
				model: this.model,
				className: 'youtube-settings upfront-add-another-wrapper general_settings_item',
				fields: [
				new Fields.Button({
					className: 'upfront-small-button',
					label: l10n.add_video,
					compact: true,
					on_click: function(event) {
						if (false === $(event.target).is('input')) return;

						me.cloneMultipleVideo();
					}
				})
				]
			}),
			new Upfront.Views.Editor.Settings.Settings_CSS({model: this.model })
		]);

		this.$el
		.on('change', 'input[name=display_style]', function(e){
			me.changeDisplayStyle(e);
		})
		.on('change', 'input[name=thumbWidth]', function(e) {
			me.onThumbChangeSize(e);
		})
		.on('change', 'select[name=video_source]', function() {
			me.toggleSourceSettings();
		})
		.on('change', 'input[name=vimeo_url]', function(event) {
			me.validateVimeoUrl(event);
		})
		;
		this.on('concealed', this.setFieldEvents, this);
	},

	get_label: function () {
		return l10n.settings;
	},

	get_title: function () {
		return l10n.settings;
	},

	render: function() {
		var me = this;
		RootSettingsPanel.prototype.render.call(this);

		this.listMultipleVideos();
		setTimeout(function(){
			me.toggleMultipleSettings();
			me.toggleSourceSettings();
		}, 50);

		// Inline checkboxes
		this.$el.find('[name^=multiple_show_title], [name^=show_title], [name^=show_description]').parent().css({
		'float': 'left',
		});
	},

	toggleSourceSettings: function() {
		var source = this.model.get_property_value_by_name('video_source');
		this.$el.find('.local-video-settings').toggle(source === 'local');
		this.$el.find('.youtube-settings').toggle(source === 'youtube');
		this.$el.find('.vimeo-settings').toggle(source === 'vimeo');
		this.$el.find('.external-playback-settings').toggle(source !== 'local');
	},

	validateVimeoUrl: function(event) {
		var input = $(event.currentTarget),
			value = $.trim(input.val());
		if (!value) {
			this.property('vimeo_url', '', false);
			return;
		}
		if (!parseExternalVideoUrl('vimeo', value)) {
			Upfront.Views.Editor.notify(l10n.valid_vimeo_url, 'error');
			this.property('vimeo_url', '', false);
			input.val('');
			return;
		}
		this.property('vimeo_url', value, false);
	},

	toggleMultipleSettings: function() {
		//If multiple videos added show multiple videos settings
		var videosCount = this.$el.find('[name^="multiple_source_"]').length;
		if(videosCount > 1) {
			this.$el.find('.field-display_style, .first-video-to-thumbnails, .thumbnails-width').show();
		} else {
			this.$el.find('.field-display_style, .first-video-to-thumbnails, .thumbnails-width').hide();
		}
	},

	onThumbChangeSize: function(e){
		var me = this,
		factor = 1.8, // Got to this value by trail and error
		offsetFactor = 10.4,
		width = $(e.target).val(),
		height = Math.round($(e.target).val() / factor),
		thumbOffset = Math.round($(e.target).val() / offsetFactor)
		;
		this.$('input[name=thumbHeight]').val(height);

		this.property('thumbWidth', width);
		this.property('thumbOffset', thumbOffset);
		this.property('thumbHeight', height, false);

		return height;
	},

	changeDisplayStyle: function(e) {
		this.property('display_style', $(e.currentTarget).val(), false);
		this.toggleDescriptionEnabled();
	},

	toggleDescriptionEnabled: function() {
		if (this.property('display_style') === 'gallery') {
		this.$el.find('[name=multiple_description_length]')
			.attr('disabled', 'disabled')
			.parent()
			.addClass('upfront-field-wrap-disabled')
		;

		return;
		}

		this.$el.find('[name=multiple_description_length]')
			.removeAttr('disabled')
			.parent()
			.removeClass('upfront-field-wrap-disabled')
		;

		this.$el.find('[name=multiple_show_description]')
			.removeAttr('disabled')
			.parent()
			.removeClass('upfront-field-multiple-disabled')
		;
	},

	property: function(name, value, silent) {
		if(typeof value != "undefined"){
			if(typeof silent == "undefined")
				silent = true;
				return this.model.set_property(name, value, silent);
		}

		return this.model.get_property_value_by_name(name);
	},

	//Listing all videos fields when settings panel is opened
	listMultipleVideos: function() {
		var videos = this.model.get_property_value_by_name('multiple_videos');
		var me = this;
		if(videos.length > 0) {
			//Empty the container to prevent field duplicate
			me.$el.find('.multiple_video_section').html('<div class="upfront-settings-item-title"><span>'+ l10n.videos_title +'</span></div>');
			$(videos).each(function( index, element ) {
				me.$el.find('.multiple_video_section').append(_.template(cloneTpl, {
					cloneId: index + 1,
					videoUrl: element.video_url,
					l10n: l10n.template
				}));
			});
		}

	},

	//Adding new set of fields from template
	cloneMultipleVideo: function() {
		var panel_count = this.$el.find('.multiple_video_section .upfront-settings-item').length;
		this.$el.find('.multiple_video_section').append(_.template(cloneTpl, {
			cloneId: panel_count + 1,
			videoUrl: '',
			l10n: l10n.template
		}));
		this.toggleMultipleSettings();
	}
});

var YoutubeSettings = ElementSettings.extend({
	panels: {
		'Behavior': BehaviorPanel,
		Appearance: {
			mainDataCollection: 'youtubePresets',
			styleElementPrefix: 'youtube-preset',
			ajaxActionSlug: 'youtube',
			panelTitle: l10n.appearance,
			presetDefaults: Upfront.mainData.presetDefaults.youtube,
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
								{name: 'video-background', label: l10n.preset_background},
								{name: 'video-text', label: l10n.preset_text}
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
	events: {
		'click .upfront-save_settings' : 'saveSettings',
		'click .upfront-cancel_settings' : 'cancelSettings',
		'change .multiple_sources': 'multipleVideos'
	},

	initialize: function (options) {
		this.constructor.__super__.initialize.call(this, options);

		this.listenTo(Upfront.Events, "upfront:youtube:added", this.multipleVideos);
	},

	actions: {
		'single': 'upfront_youtube_single'
	},

	video_data: [],

	multipleVideos: function(event) {
		var me = this;
		var videoFields = this.$el.find('[name^="multiple_source_"]');

		var changed_index = false;
		var changed_url = '';

		// Find the one that changed
		var found = false;
		videoFields.each(function( index, element ) {
			if (found) return;
			var videoUrl = $(element).val();

			// Check if this field is changed
			if (me.video_data[index] && me.video_data[index].video_url === videoUrl) {
				return;
			}
			changed_index = index;
			changed_url = videoUrl;
			found = true;
		});

		// Get video settings
		if(!changed_url) return;
		var external_video = parseExternalVideoUrl('youtube', changed_url);
		if (!external_video) {
			Upfront.Views.Editor.notify(l10n.valid_youtube_url, 'error');
			return;
		}
		var videoId = external_video.id;
		var data = {'video_id': changed_url};

		Upfront.Util.post({"action": me.actions.single, "data": data})
			.done(function (response) {
				if (!response || !response.data || !response.data.video) {
					Upfront.Views.Editor.notify(l10n.valid_youtube_url, 'error');
					return;
				}
				me.video_data[changed_index] = {
					order: changed_index + 1,
					title: response.data.video.title,
					id: videoId,
					video_url: changed_url,
					thumbnail: response.data.video.thumbnail_url
				};
				me.for_view.model.set_property('multiple_videos', me.video_data);
				me.for_view.model.get('properties').trigger('change');
				Upfront.Events.trigger("upfront:youtube:added:done");
			})
			.fail(function () {
				Upfront.Views.Editor.notify(l10n.valid_youtube_url, 'error');
			});
	},

	title: l10n.element_settings,
	get_title: function () {
		return l10n.element_settings;
	}
});

Upfront.Application.LayoutEditor.add_object("Uyoutube", {
	"Model": UyoutubeModel,
	"View": UyoutubeView,
	"Element": YoutubeElement,
	"Settings": YoutubeSettings,
	'anchor': {
		is_target: false
	},
	cssSelectors: {
		'.upfront-youtube-container': { label: l10n.css.global_wrapper_label, info: l10n.css.global_wrapper_info },
		'.uyoutube-main-video': { label: l10n.css.main_video_label, info: l10n.css.main_video_info },
		'.upfront-video-local': { label: l10n.css.local_video_label, info: l10n.css.local_video_info },
		'.upfront-video-overlay-trigger': { label: l10n.css.overlay_label, info: l10n.css.overlay_info },
		'.upfront-video-poster': { label: l10n.css.poster_label, info: l10n.css.poster_info },
		'.upfront-video-overlay-play': { label: l10n.css.play_button_label, info: l10n.css.play_button_info },
		'.uyoutube-consent-placeholder': { label: l10n.css.consent_label, info: l10n.css.consent_info },
		'.uyoutube-consent-content': { label: l10n.css.consent_content_label, info: l10n.css.consent_content_info },
		'.uyoutube-consent-button': { label: l10n.css.consent_button_label, info: l10n.css.consent_button_info },
		'.upfront-external-video-placeholder': { label: l10n.css.external_placeholder_label, info: l10n.css.external_placeholder_info },
		'.upfront-external-video-play': { label: l10n.css.external_play_label, info: l10n.css.external_play_info },
		'.uyoutube-thumbnails': { label: l10n.css.thumbnails_wrapper_label, info: l10n.css.thumbnails_wrapper_info },
		'.uyoutube-thumbnail': { label: l10n.css.thumbnail_label, info: l10n.css.thumbnail_info },
		'.uyoutube-thumb-mask': { label: l10n.css.thumbnail_mask_label, info: l10n.css.thumbnail_mask_info },
		'.uyoutube-thumb': { label: l10n.css.thumbnail_image_label, info: l10n.css.thumbnail_image_info },
		'.uyoutube-title': { label: l10n.css.title_label, info: l10n.css.title_info },
		'.ufyt_main-video-title': { label: l10n.css.main_title_label, info: l10n.css.main_title_info },
		'.upfront-video-empty': { label: l10n.css.empty_label, info: l10n.css.empty_info }
	},
	cssSelectorsId: 'UyoutubeModel'
});

PresetUtil.generatePresetsToPage('youtube', presetTpl);
Upfront.Models.UyoutubeModel = UyoutubeModel;
Upfront.Views.UyoutubeView = UyoutubeView;

}); //End require

})(jQuery);
