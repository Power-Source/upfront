var assert = require('assert'),
	fs = require('fs'),
	path = require('path'),
	vm = require('vm');

describe('Perfect Scrollbar AMD registration', function () {
	it('registers the module with the ID used by its RequireJS dependency', function () {
		var moduleName,
			source = fs.readFileSync(path.join(__dirname, '../../scripts/perfect-scrollbar/perfect-scrollbar-library.js'), 'utf8')
				.replace("var ps = require('../main');", 'var ps = {};'),
			define = function (name) {
				moduleName = name;
			};

		define.amd = {};
		vm.runInNewContext(source, { define: define });

		assert.equal(moduleName, 'scripts/perfect-scrollbar/perfect-scrollbar-library');
	});
});
