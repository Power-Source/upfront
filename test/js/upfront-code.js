var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm');

function loadSyntax(FunctionConstructor) {
	var exported,
		source = fs.readFileSync(path.join(__dirname, '../../elements/upfront-code/js/syntax.js'), 'utf8'),
		sandbox = {
			define: function (factory) {
				exported = factory();
			},
			jQuery: {
				Deferred: function () {
					return {
						promise: function () { return {}; },
						notify: function () {},
						resolve: function () {},
						reject: function () {}
					};
				}
			},
			Upfront: {
				Settings: {
					l10n: {
						code_element: {}
					}
				}
			},
			_: {
				extend: function (target) {
					Array.prototype.slice.call(arguments, 1).forEach(function (sourceObject) {
						Object.keys(sourceObject).forEach(function (key) {
							target[key] = sourceObject[key];
						});
					});
					return target;
				},
				each: function (values, callback) {
					values.forEach(callback);
				}
			},
			Function: FunctionConstructor || Function
		};

	vm.runInNewContext(source, sandbox);
	return exported;
}

describe('Upfront code editor syntax checks', function () {
	it('checks JavaScript syntax without running the code', function () {
		var executed = false,
			Syntax = loadSyntax(function () {
				return function () {
					executed = true;
				};
			}),
			checker = Syntax.checker('script');

		checker._value = 'window.location = "https://example.test";';
		assert.strictEqual(checker.validate(), true);
		assert.strictEqual(executed, false);
	});

	it('accepts HTML documents with a doctype', function () {
		var checker = loadSyntax().checker('markup');
		assert.strictEqual(checker.get_annotations('<!DOCTYPE html><div></div>').length, 0);
	});

	it('reports unbalanced CSS blocks', function () {
		var checker = loadSyntax().checker('style');
		assert.ok(checker.get_annotations('.card { color: red;').length > 0);
		assert.strictEqual(checker.get_annotations('.card { color: red; }').length, 0);
	});
});
