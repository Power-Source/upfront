// Run with: node test/standalone/widget-area-client.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const _ = require('underscore');

function base() {}
base.extend = function (methods) {
	function Child() {}
	Child.prototype = methods;
	Child.extend = base.extend;
	return Child;
};
let registration;
let request;
let generatedPresets;
const upfront = {
	Settings: {l10n: {widget_area_element: {
		name: 'Widgetbereich', settings: 'Auswahl', empty: 'Leer', loading: 'Laden',
		error: 'Fehler', container: 'Container', widget: 'Widget', appearance: 'Darstellung',
		default_preset: 'Standard', manage: 'Verwalten', widget_title: 'Widget-Titel', links: 'Links'
	}}, ajax_url: '/ajax'},
	data: {uwidgetarea: {
		defaults: {id_slug: 'uwidgetarea', type: 'UwidgetAreaModel', area: 'first'},
		areas: {first: 'Erster', second: 'Zweiter', third: '<img src=x onerror=alert(1)>'},
		nonce: 'nonce'
	}},
	Models: {ObjectModel: base, Module: function (options) { this.options = options; }},
	Views: {
		ObjectView: base,
		Editor: {
			Sidebar: {Element: base},
			Settings: {Item: function (options) { this.options = options; }},
			Field: {Select: function (options) { this.options = options; }}
		}
	},
	Util: {get_unique_id: value => value + '-id', height_to_row: value => value},
	Application: {LayoutEditor: {add_object: (name, value) => { registration = {name, value}; }}}
};
const jquery = {post: (url, data) => {
	request = {url, data};
	return {
		done: function (fn) { request.done = fn; return this; },
		fail: function (fn) { request.fail = fn; return this; }
	};
}};
const source = fs.readFileSync(__dirname + '/../../elements/upfront-widget/js/uwidget-area.js', 'utf8');
vm.runInNewContext(source, {
	_, Upfront: upfront, jQuery: jquery,
	define: (dependencies, factory) => factory(base, base, {
		generatePresetsToPage: (element, template) => { generatedPresets = {element, template}; }
	}, '<preset-template>')
});
assert.strictEqual(registration.name, 'UwidgetArea');
assert.deepStrictEqual(generatedPresets, {element: 'widget_area', template: '<preset-template>'});
assert.strictEqual(registration.value.Settings.prototype.panels.Appearance.mainDataCollection, 'widget_areaPresets');
assert.strictEqual(registration.value.Settings.prototype.panels.Appearance.ajaxActionSlug, 'widget_area');
assert.deepStrictEqual(Object.keys(registration.value.cssSelectors), [
	'.upfront-widget-area',
	'.upfront-widget-area .widget',
	'.upfront-widget-area .widgettitle',
	'.upfront-widget-area a'
]);
const panel = new registration.value.Settings.prototype.panels.Settings();
panel.model = {};
panel.initialize();
assert.strictEqual(panel.options.title, 'Auswahl');
const choices = panel.settings.value()[0].options.fields[0].options.values;
assert.deepStrictEqual(Array.from(choices, choice => choice.value), ['first', 'second', 'third']);
assert(!choices[2].label.includes('<'));
let selected = 'second';
const view = Object.assign(Object.create(registration.value.View.prototype), {
	model: {get_property_value_by_name: () => selected},
	areaCache: {},
	loadingArea: null,
	render: function () { this.renders = (this.renders || 0) + 1; }
});
assert(view.get_content_markup().includes('Laden'));
assert(view.get_content_markup().includes('class="upfront-widget-area"'));
assert(view.get_content_markup().includes('aria-label="Zweiter"'));
view.on_render();
assert.strictEqual(request.data.area, 'second');
assert.strictEqual(request.data.nonce, 'nonce');
request.done({success: true, data: '<section>Widget</section>'});
assert(view.get_content_markup().includes('<section>Widget</section>'));
selected = 'first';
view.on_render();
request.done({success: true, data: ''});
assert(view.get_content_markup().includes('Leer'));
selected = 'third';
assert(view.get_content_markup().includes('aria-label="&lt;img src=x onerror=alert(1)&gt;"'));
console.log('Widget area client checks passed.');
