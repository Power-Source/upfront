;(function ($, undefined) {
define([
	'text!elements/upfront-code/css/editor.css',
	'elements/upfront-code/js/views',
	'elements/upfront-code/js/model',
	'elements/upfront-code/js/element'
], function (style, Views, CodeModel, CodeElement) {

$("head").append('<style>' + style + '</style>');

var l10n = Upfront.Settings.l10n.code_element;

var CodeView = Upfront.Views.ObjectView.extend({
	on_render: function () {
		if (!this.model.get_property_value_by_name("code_selection_type")) {
			this.render_initial_view();
		} else {
			this.render_code_view();
		}
		if (!this.parent_module_view.$el.data("dragHandler")) {
			this.parent_module_view.$el.on('dragstart', this.cover_iframes);
			this.parent_module_view.$el.data("dragHandler", true);
		}
	},

	loadAce: function (callback) {
		var me = this,
			upfrontrjs = window.upfrontrjs || {
				define: define,
				require: require,
				requirejs: requirejs
			}
		;
		if (window.ace && window.ace.edit) {
			callback();
			return;
		}
		this.$el.empty().append("Loading...");
		upfrontrjs.require([
			Upfront.Settings.ace_url
		], function () {
			if (!window.ace || !window.ace.edit) {
				me.$el.text(l10n.errors.editor_load);
				return;
			}
			callback();
		}, function () {
			me.$el.text(l10n.errors.editor_load);
		});
	},

	cover_iframes: function (e, ui) {
		ui.helper.append('<div class="upfront-iframe-draggable" style="width:100%;height:100%;position:absolute;top:0;left:0:z-index:1"></div>');
	},

	render_initial_view: function () {
		var view = new Views.Start({
			model: this.model
		});
		view.render();

		view.parent_view = this.parent_view;
		view.parent_module_view = this.parent_module_view;
		view.codeContainer = this;

		view.on("code:selection:selected", this.render_code_view, this);
		this.$el.empty().append( view.$el );

		return view;
	},

	render_code_view: function () {
		var self = this,
			type = this.model.get_property_value_by_name("code_selection_type");
		this.create_size_hint( this.$el.closest(".upfront-editable_entities_container") );
		if (!type) {
			Upfront.Util.log("Missing type");
			return this.render_initial_view();
		}
		if ("Create" === type && (!window.ace || !window.ace.edit)) {
			this.loadAce(function () {
				self.render_code_view();
			});
			return;
		}
		var view = new Views[type]({
			model: this.model
		});

		view.parent_view = this.parent_view;
		view.parent_module_view = this.parent_module_view;
		view.codeContainer = this;
		view.render();

		view.on("code:model:updated", this.propagate_model_update, this);
		// we have double upfront-view-object classes one for the this.$el and another for view.$el so let's remove one!
		this.$el.empty().append( view.$el.removeClass("upfront-view-object") );
		this.updateControls();

		// Dynamically bind settings click to view editing action
		if (view.on_edit) {
			this.on_settings_click = function () {
				if (view.open_code_editor) return view.open_code_editor();
				return view.on_edit();
			};
		}

		setTimeout(function (){
			self.update_size_hint( self.$el.closest(".upfront-editable_entity").width(), self.$el.closest(".upfront-editable_entity").height() );
		}, 510);

		return view;
	},

	/**
	 * Override and intercept settings click.
	 *
	 * See CodeView::render_code_view() for how it's manipulated when a view is instantiated.
	 */
	on_settings_click: function () {
		// noop
	},

	/**
	 * Override and intercept inline control items to apply Embed permission.
	 *
	 */
	getControlItems: function () {

		if ( !Upfront.Settings.Application.PERMS.EMBED ) {
			return _([
					this.createPaddingControl()
				]);
		} else {
			return _([
					this.createPaddingControl(),
					this.createControl('edit', l10n.edit, 'on_settings_click')
				]);
		}
	},

	propagate_model_update: function () {
		Upfront.Events.trigger("upfront:element:edit:stop");
	}
});

Upfront.Application.LayoutEditor.add_object("Code", {
	"Model": CodeModel,
	"View": CodeView,
	"Element": CodeElement
});

Upfront.Models.CodeModel = CodeModel;
Upfront.Views.CodeView = CodeView;

});
})(jQuery);
