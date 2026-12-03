(function ($) {
	var DEFAULT_CENTER = [-37.8180, 144.9760];

	function show_error ($el, error) {
		$el.empty().append(
			$('<p class="upfront-map-error"></p>').text(error.message || String(error))
		);
	}

	function init_map ($el, maplibregl) {
		var data,
			center,
			controls,
			style,
			map
		;
		if ($el.data('map')) return;
		try {
			data = JSON.parse($el.attr('data-bg-map'));
		} catch (error) {
			show_error($el, error);
			return;
		}

		center = data.center || DEFAULT_CENTER;
		controls = $.isArray(data.controls) ? data.controls : [data.controls];
		style = UpfrontMapProvider.styleUrl(data.style);
		if (!style) {
			show_error($el, new Error(UpfrontMapProvider.message(
				'key_missing',
				'The selected map style is unavailable. Check the provider settings.'
			)));
			return;
		}

		map = new maplibregl.Map({
			container: $el.get(0),
			style: style,
			center: [parseFloat(center[1]), parseFloat(center[0])],
			zoom: parseInt(data.zoom, 10) || 10,
			scrollZoom: false
		});
		if (controls.indexOf('zoom') >= 0) {
			map.addControl(new maplibregl.NavigationControl({showCompass: false}));
		}
		if (controls.indexOf('scale') >= 0) {
			map.addControl(new maplibregl.ScaleControl());
		}
		if (data.show_markers) {
			new maplibregl.Marker({draggable: false})
				.setLngLat([parseFloat(center[1]), parseFloat(center[0])])
				.addTo(map);
		}

		$el.data('map', map);
	}

	function init_maps () {
		var $maps = $('[data-bg-map]');
		if (!$maps.length) return;

		UpfrontMapProvider.load(function (error, maplibregl) {
			if (error) {
				$maps.each(function () {
					show_error($(this), error);
				});
				return;
			}
			$maps.each(function () {
				if ($(this).css('display') !== 'none') init_map($(this), maplibregl);
			});
		});
	}

	$(init_maps);
	$(window).on('resize', function () {
		$('[data-bg-map]').each(function () {
			var map = $(this).data('map');
			if (map) map.resize();
		});
	});

})(jQuery);
