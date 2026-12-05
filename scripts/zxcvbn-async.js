(function () {
	'use strict';

	function loadPasswordMeter() {
		var script;
		if (window.zxcvbn) return;

		// The core loader injects an anonymous AMD module outside RequireJS.
		if (window.requirejs && window.define && window.define.amd) {
			window.requirejs([window._zxcvbnSettings.src], function (zxcvbn) {
				window.zxcvbn = zxcvbn;
			});
			return;
		}

		script = document.createElement('script');
		script.src = window._zxcvbnSettings.src;
		script.async = true;
		script.onerror = function () {
			window.console.error('Upfront: password strength library could not be loaded:', script.src);
		};
		document.head.appendChild(script);
	}

	if (document.readyState === 'complete') {
		loadPasswordMeter();
	} else {
		window.addEventListener('load', loadPasswordMeter, false);
	}
})();
