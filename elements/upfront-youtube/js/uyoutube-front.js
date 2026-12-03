;(function($){
	function get_safe_external_video_url(value, provider) {
		var url;
		try {
			url = new URL(value);
		} catch (error) {
			return null;
		}
		if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
		if (provider === 'youtube') {
			if (url.hostname !== 'www.youtube-nocookie.com' || !/^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname)) return null;
			var allowedYouTubeParams = ['modestbranding', 'loop', 'playlist', 'autoplay'];
			var seenYouTubeParams = {};
			var validYouTubeParams = true;
			url.searchParams.forEach(function(value, key) {
				if (allowedYouTubeParams.indexOf(key) === -1 || seenYouTubeParams[key]) {
					validYouTubeParams = false;
					return;
				}
				seenYouTubeParams[key] = true;
				if ((key === 'modestbranding' || key === 'loop' || key === 'autoplay') && !/^[01]$/.test(value)) validYouTubeParams = false;
				if (key === 'playlist' && !/^[A-Za-z0-9_-]{11}$/.test(value)) validYouTubeParams = false;
			});
			return validYouTubeParams ? url.href : null;
		}
		if (provider === 'vimeo') {
			if (url.hostname !== 'player.vimeo.com' || !/^\/video\/[0-9]+$/.test(url.pathname)) return null;
			var allowedVimeoParams = ['dnt', 'h', 'autoplay'];
			var seenVimeoParams = {};
			var validParams = true;
			url.searchParams.forEach(function(value, key) {
				if (allowedVimeoParams.indexOf(key) === -1 || seenVimeoParams[key]) {
					validParams = false;
					return;
				}
				seenVimeoParams[key] = true;
				if (key === 'h' && !/^[A-Za-z0-9]+$/.test(value)) validParams = false;
				if (key !== 'h' && value !== '1') validParams = false;
			});
			return validParams ? url.href : null;
		}
		return null;
	}

	function get_safe_watch_url(value, provider) {
		var url;
		try {
			url = new URL(value);
		} catch (error) {
			return null;
		}
		if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
		if (provider === 'youtube' && url.hostname === 'www.youtube.com' && url.pathname === '/watch' && !url.hash) {
			var youtube_video_id = url.searchParams.getAll('v');
			var valid_youtube_watch_params = true;
			url.searchParams.forEach(function(value, key) {
				if (key !== 'v') valid_youtube_watch_params = false;
			});
			if (youtube_video_id.length === 1 && valid_youtube_watch_params && /^[A-Za-z0-9_-]{11}$/.test(youtube_video_id[0])) return url.href;
		}
		if (provider === 'vimeo' && url.hostname === 'vimeo.com' && !url.search && !url.hash && /^\/[0-9]+(?:\/[A-Za-z0-9]+)?$/.test(url.pathname)) return url.href;
		return null;
	}

	function get_safe_youtube_thumbnail_url(value) {
		var url;
		try {
			url = new URL(value);
		} catch (error) {
			return null;
		}
		if (
			url.protocol !== 'https:' ||
			url.hostname !== 'img.youtube.com' ||
			url.port ||
			url.username ||
			url.password ||
			!/^\/vi\/[A-Za-z0-9_-]{11}\/(?:default|hqdefault|mqdefault|sddefault|maxresdefault)\.jpg$/.test(url.pathname)
		) {
			return null;
		}
		return url.href;
	}

	function get_dimension(element, attribute) {
		var value = parseFloat(element.getAttribute(attribute));
		return isFinite(value) && value >= 0 ? value : null;
	}

	function apply_dimensions(context) {
		var $context = $(context);

		$context.find('.ufyt_main-video-placeholder, .uyoutube-player').each(function () {
			var width = get_dimension(this, 'data-width');
			var height = get_dimension(this, 'data-height');
			if (width !== null) $(this).css('width', width);
			if (height !== null) $(this).css('height', height);
		});

		$context.find('.uyoutube-gallery-item, .uyoutube-thumb-holder').each(function () {
			var width = get_dimension(this, 'data-thumb-width');
			if (width !== null) $(this).css('width', width);
		});

		$context.find('.uyoutube-thumb-mask').each(function () {
			var width = get_dimension(this, 'data-thumb-width');
			var height = get_dimension(this, 'data-thumb-height');
			if (width !== null) $(this).css('width', width);
			if (height !== null) $(this).css('height', height);
		});

		$context.find('.uyoutube-thumb').each(function () {
			var width = get_dimension(this, 'data-thumb-width');
			var offset = get_dimension(this, 'data-thumb-offset');
			if (width !== null) $(this).css('width', width);
			if (offset !== null) $(this).css('margin-top', -offset);
		});
	}

	function load_deferred_thumbnails(context) {
		$(context).find('img[data-youtube-src]').each(function () {
			var thumbnail_url = get_safe_youtube_thumbnail_url(this.getAttribute('data-youtube-src'));
			if (thumbnail_url) this.src = thumbnail_url;
			this.removeAttribute('data-youtube-src');
		});
	}

	function prepare_iframe(iframe, data) {
		iframe.width = data.width || '100%';
		iframe.height = data.height || 400;
		iframe.title = data.title || (data.provider === 'vimeo' ? 'Vimeo video player' : 'YouTube video player');
		iframe.setAttribute('frameborder', '0');
		iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
		iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture' + (data.fullscreen ? '; fullscreen' : ''));
		if (data.fullscreen) iframe.setAttribute('allowfullscreen', 'allowfullscreen');
		return iframe;
	}

	function get_placeholder_data(ph) {
		return {
			provider: ph.attr('data-provider') || 'youtube',
			width: ph.data('width') || parseInt(ph.width(), 10),
			height: ph.data('height') || parseInt(ph.height(), 10),
			title: ph.data('title') || ph.find('img').attr('title'),
			fullscreen: ph.attr('data-fullscreen') === 'true',
			embedUrl: ph.attr('data-embed-url')
		};
	}

	function set_consent_cookie(provider) {
		document.cookie = 'upfront_' + provider + '_consent=1; Max-Age=31536000; Path=/; SameSite=Lax' + (window.location.protocol === 'https:' ? '; Secure' : '');
	}

	function create_external_iframe(data, autoplay) {
		var safe_url = get_safe_external_video_url(data.embedUrl, data.provider);
		if (!safe_url) return null;
		var url = new URL(safe_url);
		if (autoplay) url.searchParams.set('autoplay', '1');
		var iframe = prepare_iframe(document.createElement('iframe'), data);
		iframe.src = url.href;
		return iframe;
	}

	function open_external_video_overlay(trigger) {
		var data = {
			provider: trigger.getAttribute('data-provider'),
			embedUrl: trigger.getAttribute('data-embed-url'),
			title: trigger.getAttribute('data-title'),
			fullscreen: trigger.getAttribute('data-fullscreen') === 'true',
			width: '100%',
			height: '100%'
		};
		var safe_url = get_safe_external_video_url(data.embedUrl, data.provider);
		if (!safe_url) return;

		var overlay = document.createElement('div');
		var close = document.createElement('button');
		var content = document.createElement('div');
		var previous_focus = trigger;
		var previous_overflow = document.documentElement.style.overflow;

		overlay.className = 'upfront-video-overlay';
		overlay.setAttribute('role', 'dialog');
		overlay.setAttribute('aria-modal', 'true');
		overlay.setAttribute('aria-label', data.title || 'Video');
		overlay.setAttribute('data-provider', data.provider);
		overlay.setAttribute('data-video-title', data.title || '');
		content.className = 'upfront-video-overlay-content';

		close.type = 'button';
		close.className = 'upfront-video-overlay-close';
		close.textContent = trigger.getAttribute('data-close-label') || 'Close video';
		close.setAttribute('aria-label', close.textContent);

		if (trigger.getAttribute('data-psdsgvo-blocked') === 'true') {
			var video_container = trigger.closest('.upfront-youtube-container');
			var source = video_container && video_container.querySelector('.upfront-video-psdsgvo-source');
			if (!source) return;
			var plugin_placeholder = source.cloneNode(true);
			plugin_placeholder.hidden = false;
			plugin_placeholder.classList.remove('upfront-video-psdsgvo-source');
			content.appendChild(plugin_placeholder);
		} else if (trigger.getAttribute('data-consent-blocked') === 'true') {
			var consent = document.createElement('div');
			var heading = document.createElement('h2');
			var message = document.createElement('p');
			var button = document.createElement('button');
			var watch_url = get_safe_watch_url(trigger.getAttribute('data-watch-url'), data.provider);
			consent.className = 'uyoutube-consent-content';
			heading.textContent = trigger.getAttribute('data-consent-title') || 'External video';
			message.textContent = trigger.getAttribute('data-consent-message') || '';
			button.type = 'button';
			button.className = 'upfront-video-overlay-consent-button';
			button.textContent = trigger.getAttribute('data-consent-button') || 'Load video';
			consent.appendChild(heading);
			consent.appendChild(message);
			consent.appendChild(button);
			if (watch_url) {
				var link = document.createElement('a');
				link.href = watch_url;
				link.target = '_blank';
				link.rel = 'noopener noreferrer';
				link.textContent = trigger.getAttribute('data-external-link-label') || 'Open video on provider';
				consent.appendChild(link);
			}
			content.appendChild(consent);
			button.addEventListener('click', function() {
				var iframe = create_external_iframe(data, true);
				if (!iframe) return;
				set_consent_cookie(data.provider);
				while (content.firstChild) content.removeChild(content.firstChild);
				content.appendChild(iframe);
				iframe.focus();
			});
		} else {
			var iframe = create_external_iframe(data, true);
			if (!iframe) return;
			content.appendChild(iframe);
		}

		overlay.appendChild(close);
		overlay.appendChild(content);
		document.documentElement.style.overflow = 'hidden';
		document.body.appendChild(overlay);
		close.focus();

		function close_overlay() {
			overlay.remove();
			document.documentElement.style.overflow = previous_overflow;
			if (previous_focus && document.documentElement.contains(previous_focus)) previous_focus.focus();
		}

		close.addEventListener('click', close_overlay);
		overlay.addEventListener('click', function(event) {
			if (event.target === overlay) close_overlay();
		});
		overlay.addEventListener('keydown', function(event) {
			if (event.key === 'Escape') {
				event.preventDefault();
				close_overlay();
			} else if (event.key === 'Tab') {
				var focusables = Array.prototype.slice.call(overlay.querySelectorAll('button, a[href], iframe'));
				var index = focusables.indexOf(document.activeElement);
				if (event.shiftKey && index <= 0) {
					event.preventDefault();
					focusables[focusables.length - 1].focus();
				} else if (!event.shiftKey && (index === focusables.length - 1 || index < 0)) {
					event.preventDefault();
					close.focus();
				}
			}
		});
	}

	function open_local_video_overlay(trigger) {
		if (trigger.classList.contains('upfront-external-video-overlay-trigger')) {
			open_external_video_overlay(trigger);
			return;
		}
		var container = trigger.closest('.upfront-video-element');
		var source = container && container.querySelector('.upfront-video-overlay-source video');
		if (!source) return;

		var overlay = document.createElement('div');
		var close = document.createElement('button');
		var video = source.cloneNode(true);
		var previous_focus = trigger;
		var previous_overflow = document.documentElement.style.overflow;

		overlay.className = 'upfront-video-overlay';
		overlay.setAttribute('role', 'dialog');
		overlay.setAttribute('aria-modal', 'true');
		overlay.setAttribute('aria-label', trigger.getAttribute('aria-label') || 'Video');

		close.type = 'button';
		close.className = 'upfront-video-overlay-close';
		close.textContent = container.getAttribute('data-close-label') || 'Close video';
		close.setAttribute('aria-label', close.textContent);

		video.removeAttribute('id');
		video.setAttribute('autoplay', 'autoplay');
		video.setAttribute('controls', 'controls');
		video.setAttribute('preload', 'metadata');

		overlay.appendChild(close);
		overlay.appendChild(video);
		document.documentElement.style.overflow = 'hidden';
		document.body.appendChild(overlay);
		close.focus();

		function close_overlay() {
			video.pause();
			overlay.remove();
			document.documentElement.style.overflow = previous_overflow;
			if (previous_focus && document.documentElement.contains(previous_focus)) previous_focus.focus();
		}

		close.addEventListener('click', close_overlay);
		overlay.addEventListener('click', function(event) {
			if (event.target === overlay) close_overlay();
		});
		overlay.addEventListener('keydown', function(event) {
			if (event.key === 'Escape') {
				event.preventDefault();
				close_overlay();
			} else if (event.key === 'Tab') {
				var focusables = [close, video];
				var index = focusables.indexOf(document.activeElement);
				if (event.shiftKey && index <= 0) {
					event.preventDefault();
					video.focus();
				} else if (!event.shiftKey && (index === focusables.length - 1 || index < 0)) {
					event.preventDefault();
					close.focus();
				}
			}
		});
	}

	/*
	 * Replace main video placeholder image+button with actual main video.
	 */
	function replace_ph_with_video(ph) {
		if (ph.length === 0) return;

		var data = get_placeholder_data(ph);
		var iframe = create_external_iframe(data, true);
		if (!iframe) return;
		ph.after(iframe);
		ph.remove();
	}

	/**
	 * Take data from list item and load video in player.
	 * @param {Object} - jQuery object of selected list item
	 */
	function load_video_from_list(list_item) {
		var el = list_item.parents('.upfront-youtube-container');
		var video_id = list_item.data('video-id') || 'none';
		var data = {
			provider: 'youtube',
			embedUrl: 'https://www.youtube-nocookie.com/embed/' + video_id + '?modestbranding=1',
			title: list_item.find('h4').text(),
			fullscreen: true,
			width: '100%',
			height: 400
		};
		var consent = el.find('.uyoutube-consent-placeholder');
		var overlay = el.find('.upfront-external-video-overlay-trigger');
		var placeholder = el.find('.upfront-external-video-placeholder');
		var iframe = el.find('iframe');

		if (!get_safe_external_video_url(data.embedUrl, data.provider)) return;
		if (consent.length) {
			consent.attr('data-embed-url', data.embedUrl).attr('data-title', data.title);
			var watch_link = get_safe_watch_url('https://www.youtube.com/watch?v=' + encodeURIComponent(video_id), 'youtube');
			if (watch_link) consent.find('a').attr('href', watch_link);
		} else if (overlay.length) {
			overlay.attr('data-embed-url', data.embedUrl).attr('data-title', data.title);
			overlay.attr('data-watch-url', 'https://www.youtube.com/watch?v=' + encodeURIComponent(video_id));
		} else if (placeholder.length) {
			placeholder.attr('data-embed-url', data.embedUrl).attr('data-title', data.title);
		} else if (iframe.length) {
			var updatedIframe = create_external_iframe(data, false);
			if (updatedIframe) iframe.replaceWith(updatedIframe);
		}
		el.find('.ufyt_main-video-title').text(data.title);

		// Handle hidding active video thumbnail
		if(el.data('first-hidden')) {
			list_item.siblings().css('display', 'inline-block');
			list_item.hide();
		}
	}

	$('.uyoutube-gallery-item, .uyoutube-list-item').on('click', function(event) {
		load_video_from_list($(this));
	});

	$('.ufyt_main-video-placeholder').on('click', function(event) {
		replace_ph_with_video($(this));
	});

	$(document).on('click', '.upfront-external-video-play', function(event) {
		event.preventDefault();
		replace_ph_with_video($(this).closest('.upfront-external-video-placeholder'));
	});

	$(document).on('click', '.upfront-video-overlay-trigger', function(event) {
		event.preventDefault();
		open_local_video_overlay(this);
	});

	$(document).on('click', '.uyoutube-consent-button', function(event) {
		event.preventDefault();
		var ph = $(this).closest('.uyoutube-consent-placeholder');
		var container = ph.closest('.upfront-youtube-container');
		var data = get_placeholder_data(ph);
		data.embedUrl = ph.attr('data-embed-url');
		var iframe = create_external_iframe(data, true);
		if (!iframe) return;
		set_consent_cookie(data.provider);
		ph.replaceWith(iframe);
		load_deferred_thumbnails(container);
	});

	document.addEventListener('click', function(event) {
		var button = event.target.closest ? event.target.closest('.psdsgvo-embed-consent-btn') : null;
		if (!button) return;
		var container = $(button).closest('.upfront-youtube-container');
		var overlay = button.closest('.upfront-video-overlay');
		if (!container.length && !overlay) return;
		window.setTimeout(function () {
			var iframe = overlay
				? overlay.querySelector('iframe')
				: container.find('.uyoutube-main-video iframe').get(0);
			if (iframe) prepare_iframe(iframe, {
				provider: overlay ? overlay.getAttribute('data-provider') : container.attr('data-video-source'),
				width: overlay ? '100%' : container.find('.uyoutube-main-video').width(),
				height: overlay ? '100%' : container.find('.uyoutube-main-video').height(),
				title: overlay ? overlay.getAttribute('data-video-title') : container.find('.ufyt_main-video-title').text(),
				fullscreen: true
			});
			if (container.length) load_deferred_thumbnails(container);
		}, 0);
	}, true);

	apply_dimensions(document);
})(jQuery);
