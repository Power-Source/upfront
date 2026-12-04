(function () {

// These will be filterable!
define([
	'upfront/objects/loading'
	//'upfront/objects/image',
	//'upfront/objects/plain_text',
	//'upfront/objects/setting_example',
	//'upfront/objects/test_resize'
], function () {
  if (!Upfront || !Upfront.Application.LayoutEditor || !Upfront.Application.LayoutEditor.add_object) {
    Upfront.Util.log("Unable to add object");
    return false;
  }
	//Upfront.Util.log('loaded');
	Upfront.Views.MissingPluginView = Upfront.Views.ObjectView.extend({
		skip_dummy_render: function () { return true; },
		get_content_markup: function () {
			return '<div class="upfront-plugin-unavailable" role="status"><strong>' +
				_.escape(this.model.get_property_value_by_name('element_label')) + '</strong><p>' +
				_.escape(Upfront.mainData.l10n.global.views.plugin_element_unavailable) + '</p><p>' +
				_.escape(this.model.get_property_value_by_name('plugin_element')) + '</p></div>';
		},
		getControlItems: function () {
			return _([this.createPaddingControl()]);
		}
	});
});

})();
