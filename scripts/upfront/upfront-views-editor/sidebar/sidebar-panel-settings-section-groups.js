(function ($) {
	define([
		'scripts/upfront/upfront-views-editor/sidebar/sidebar-panel-settings-section-layout-elements',
		'scripts/upfront/upfront-views-editor/sidebar/draggable-element'
	], function (LayoutElements, DraggableElement) {
		var activeSection,
			GroupElement = DraggableElement.extend({
				initialize: function (options) {
					DraggableElement.prototype.initialize.call(this, options);
					this.definition = options.definition;
				},
				render: function () {
					this.$el.addClass('upfront-icon-element upfront-icon-element-group')
						.attr({'data-global-group': this.definition.id, title: this.title}).text(this.title);
				},
				add_element: function () {
					var region = this.model.get('regions').get_by_name('shadow');
					if (!region) return false;
					var data = Upfront.Behaviors.LayoutEditor._prepare_group_copy(this.definition.data),
						group = new Upfront.Models.ModuleGroup(data),
						columns = this.definition.columns,
						wrapper = new Upfront.Models.Wrapper({properties: [
							{name: 'wrapper_id', value: group.get_wrapper_id()},
							{name: 'class', value: 'clr c' + columns}
						]});
					group.set_property('class', (group.get_property_value_by_name('class') || '').replace(/\bc\d+\b/g, '') + ' c' + columns, true);
					group.set_property('global_group_id', this.definition.id, true);
					group.set_property('global_group_name', this.definition.name, true);
					group.set_property('global_group_hash', this.definition.hash || '', true);
					region.get('wrappers').add(wrapper);
					this.add_module(group);
				}
			});

		return LayoutElements.extend({
			get_name: function () { return 'groups'; },
			get_title: function () { return Upfront.Settings.l10n.global.views.groups_tab; },
			on_render: function () {
				LayoutElements.prototype.on_render.call(this);
				if (activeSection === this) return;
				if (activeSection) activeSection.stopListening();
				activeSection = this;
				this.listenTo(Upfront.Events, 'upfront:layout:loaded global:groups:changed command:layout:save_success command:undo command:redo', this.refresh_groups);
				this.refresh_groups();
			},
			refresh_groups: function () {
				if (this.loading) { this.refresh_pending = true; return; }
				if (!Upfront.Application.layout || typeof Upfront.Application.layout.get !== 'function') return;
				var section = this, editor = Upfront.Behaviors.LayoutEditor;
				this.loading = true;
				editor._global_group_request().done(function (response) {
					if (activeSection !== section || !Upfront.Application.layout || typeof Upfront.Application.layout.get !== 'function' ||
						section.model.get('regions') !== Upfront.Application.layout.get('regions')) return;
					var definitions = editor._global_group_definitions(response.data.groups);
					var shadow = section.model.get('regions').get_by_name('shadow');
					section.elements.each(function (element) {
						if (shadow) {
							var module = shadow.get('modules').find(function (item) { return item.get('shadow') === element.shadow_id; });
							if (module) {
								var wrapper = shadow.get('wrappers').get_by_wrapper_id(module.get_wrapper_id());
								shadow.get('modules').remove(module);
								if (wrapper) shadow.get('wrappers').remove(wrapper);
							}
						}
						element.remove();
					});
					section.elements = _(definitions.map(function (definition) {
						return new GroupElement({model: section.model, title: definition.name, definition: definition});
					}));
					section.render();
					section.trigger('groups:updated');
				}).always(function () {
					section.loading = false;
					if (section.refresh_pending && activeSection === section) {
						section.refresh_pending = false;
						section.refresh_groups();
					}
				});
			}
		});
	});
}(jQuery));
