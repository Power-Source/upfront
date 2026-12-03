var assert = require('assert'),
	JSDOM = require('jsdom').JSDOM;

describe('YouTube front end', function () {
	var $, dom;

	before(function () {
		dom = new JSDOM('<!doctype html><html><body>' +
			'<div class="upfront-youtube-container" id="safe">' +
				'<div class="uyoutube-consent-placeholder" data-embed-url="https://www.youtube-nocookie.com/embed/abc_123-XYZ?modestbranding=1">' +
					'<button class="uyoutube-consent-button">Load</button>' +
				'</div>' +
				'<img id="safe-thumbnail" data-youtube-src="https://img.youtube.com/vi/abc_123-XYZ/hqdefault.jpg">' +
				'<img id="unsafe-thumbnail" data-youtube-src="javascript:alert(1)">' +
			'</div>' +
			'<div class="upfront-youtube-container" id="unsafe">' +
				'<div class="uyoutube-consent-placeholder" data-embed-url="https://example.com/embed/abc_123-XYZ">' +
					'<button class="uyoutube-consent-button">Load</button>' +
				'</div>' +
			'</div>' +
			'<div class="upfront-youtube-container" id="bad-query">' +
				'<div class="uyoutube-consent-placeholder" data-embed-url="https://www.youtube-nocookie.com/embed/abc_123-XYZ?redirect=https://example.com">' +
					'<button class="uyoutube-consent-button">Load</button>' +
				'</div>' +
			'</div>' +
			'<div class="upfront-youtube-container" id="vimeo">' +
				'<div class="uyoutube-consent-placeholder" data-provider="vimeo" data-embed-url="https://player.vimeo.com/video/12345?dnt=1&amp;h=abc123">' +
					'<button class="uyoutube-consent-button">Load</button>' +
				'</div>' +
			'</div>' +
			'<div class="upfront-youtube-container" id="gallery">' +
				'<iframe></iframe><h3 class="ufyt_main-video-title"></h3>' +
				'<div class="uyoutube-gallery-item" data-video-id="abc_123-XYZ"><h4><img src=x onerror=alert(1)>Visible title</h4></div>' +
			'</div>' +
			'<div class="upfront-youtube-container" id="blocked-gallery">' +
				'<div class="uyoutube-consent-placeholder" data-provider="youtube" data-embed-url="https://www.youtube-nocookie.com/embed/initialVideo1?modestbranding=1">' +
					'<button class="uyoutube-consent-button">Load</button><a href="https://www.youtube.com/watch?v=initialVideo1">Open</a>' +
				'</div>' +
				'<div class="uyoutube-gallery-item" data-video-id="abc_123-XYZ"><h4>Selected title</h4></div>' +
			'</div>' +
			'<div class="upfront-video-element" id="local" data-close-label="Close video">' +
				'<button class="upfront-video-overlay-trigger" aria-label="Play video"></button>' +
				'<div class="upfront-video-overlay-source" hidden><video preload="none"><source src="https://example.test/uploads/video.mp4" type="video/mp4"></video></div>' +
			'</div>' +
			'<div class="upfront-youtube-container" id="vimeo-overlay">' +
				'<button class="upfront-video-overlay-trigger upfront-external-video-overlay-trigger" data-provider="vimeo" data-embed-url="https://player.vimeo.com/video/12345?dnt=1&amp;h=secret" data-watch-url="https://vimeo.com/12345/secret" data-title="Vimeo video" data-consent-blocked="true" data-consent-title="External video" data-consent-message="Consent needed" data-consent-button="Load video"></button>' +
			'</div>' +
			'</body></html>', {url: 'https://example.test/'});
		global.window = dom.window;
		global.document = dom.window.document;
		global.navigator = dom.window.navigator;
		dom.window.HTMLMediaElement.prototype.pause = function() {};
		delete require.cache[require.resolve('jquery')];
		$ = global.jQuery = require('jquery');
		require('../../elements/upfront-youtube/js/uyoutube-front.js');
	});

	after(function () {
		dom.window.close();
		delete global.window;
		delete global.document;
		delete global.navigator;
		delete global.jQuery;
	});

	it('loads only approved HTTPS embed and thumbnail URLs', function () {
		$('#safe .uyoutube-consent-button').trigger('click');

		assert.strictEqual($('#safe iframe').attr('src'), 'https://www.youtube-nocookie.com/embed/abc_123-XYZ?modestbranding=1&autoplay=1');
		assert.strictEqual($('#safe-thumbnail').attr('src'), 'https://img.youtube.com/vi/abc_123-XYZ/hqdefault.jpg');
		assert.strictEqual($('#unsafe-thumbnail').attr('src'), undefined);
	});

	it('rejects an embed URL on an unapproved host', function () {
		$('#unsafe .uyoutube-consent-button').trigger('click');

		assert.strictEqual($('#unsafe iframe').length, 0);
		assert.strictEqual($('#unsafe .uyoutube-consent-placeholder').length, 1);
	});

	it('rejects unapproved YouTube embed query parameters', function () {
		$('#bad-query .uyoutube-consent-button').trigger('click');

		assert.strictEqual($('#bad-query iframe').length, 0);
		assert.strictEqual($('#bad-query .uyoutube-consent-placeholder').length, 1);
	});

	it('loads approved Vimeo URLs only after consent and keeps provider consent separate', function () {
		document.cookie = 'upfront_youtube_consent=; Max-Age=0; Path=/';
		$('#vimeo .uyoutube-consent-button').trigger('click');

		assert.strictEqual($('#vimeo iframe').attr('src'), 'https://player.vimeo.com/video/12345?dnt=1&h=abc123&autoplay=1');
		assert.ok(document.cookie.indexOf('upfront_vimeo_consent=1') !== -1);
		assert.ok(document.cookie.indexOf('upfront_youtube_consent=1') === -1);
	});

	it('does not let gallery selection bypass external video consent', function () {
		$('#blocked-gallery .uyoutube-gallery-item').trigger('click');

		assert.strictEqual($('#blocked-gallery iframe').length, 0);
		assert.ok($('#blocked-gallery .uyoutube-consent-placeholder').attr('data-embed-url').indexOf('abc_123-XYZ') !== -1);

		$('#blocked-gallery .uyoutube-consent-button').trigger('click');

		assert.ok($('#blocked-gallery iframe').attr('src').indexOf('/abc_123-XYZ?') !== -1);
	});

	it('copies video titles as text instead of HTML', function () {
		$('#gallery .uyoutube-gallery-item').trigger('click');

		assert.strictEqual($('#gallery .ufyt_main-video-title').text(), 'Visible title');
		assert.strictEqual($('#gallery .ufyt_main-video-title img').length, 0);
	});

	it('opens local videos in an accessible overlay and restores focus on Escape', function () {
		var trigger = document.querySelector('#local .upfront-video-overlay-trigger');
		trigger.focus();
		trigger.click();

		var overlay = document.querySelector('.upfront-video-overlay');
		assert.ok(overlay);
		assert.strictEqual(overlay.getAttribute('role'), 'dialog');
		assert.strictEqual(overlay.getAttribute('aria-modal'), 'true');
		assert.strictEqual(overlay.querySelector('video source').getAttribute('src'), 'https://example.test/uploads/video.mp4');

		overlay.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));

		assert.strictEqual(document.querySelector('.upfront-video-overlay'), null);
		assert.strictEqual(document.activeElement, trigger);
	});

	it('opens Vimeo overlays only after consent and restores focus on Escape', function () {
		var trigger = document.querySelector('#vimeo-overlay .upfront-external-video-overlay-trigger');
		trigger.focus();
		trigger.click();

		var overlay = document.querySelector('.upfront-video-overlay');
		assert.ok(overlay);
		assert.strictEqual(overlay.querySelector('iframe'), null);
		overlay.querySelector('.upfront-video-overlay-consent-button').click();
		assert.strictEqual(overlay.querySelector('iframe').src, 'https://player.vimeo.com/video/12345?dnt=1&h=secret&autoplay=1');

		overlay.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));

		assert.strictEqual(document.querySelector('.upfront-video-overlay'), null);
		assert.strictEqual(document.activeElement, trigger);
	});
});