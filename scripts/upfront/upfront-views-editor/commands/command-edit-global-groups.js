(function ($) {
	var l10n = Upfront.Settings && Upfront.Settings.l10n
		? Upfront.Settings.l10n.global.views : Upfront.mainData.l10n.global.views;
	define(['scripts/upfront/upfront-views-editor/commands/command'], function (Command) {
		return Command.extend({
			tagName: 'div',
			className: 'command-link command-edit-global-groups sidebar-commands-small-button field-grid-half',
			render: function () {
				var title = l10n.edit_global_groups;
				this.$el.text(title).prop('title', title);
			},
			on_click: function () {
				Upfront.Events.trigger('command:layout:edit_global_groups');
			}
		});
	});
}(jQuery));
