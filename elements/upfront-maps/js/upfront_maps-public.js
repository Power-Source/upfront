(function ($) {

var DEFAULTS = {
	height: 300,
	center: [-37.8180, 144.9760],
	zoom: 10
};

function show_error ($el, error) {
	$el.empty().append(
		$('<p class="upfront-map-error"></p>').text(error.message || String(error))
	);
}

function init_map ($el, maplibregl) {
	var raw,
		center,
		controls,
		style,
		map,
		height
	;
	try {
		raw = JSON.parse($el.attr('data-map'));
	} catch (error) {
		show_error($el, error);
		return;
	}

	center = raw.map_center || DEFAULTS.center;
	controls = $.isArray(raw.controls) ? raw.controls : [raw.controls];
	style = UpfrontMapProvider.styleUrl(raw.style);
	if (!style) {
		show_error($el, UpfrontMapProvider.styleError(raw.style));
		return;
	}

	height = $el.closest('.upfront-output-module').height() || DEFAULTS.height;
	$el.height(height);
	map = new maplibregl.Map({
		container: $el.get(0),
		style: style,
		center: [parseFloat(center[1]), parseFloat(center[0])],
		zoom: parseInt(raw.zoom, 10) || DEFAULTS.zoom,
		dragPan: !!raw.draggable,
		scrollZoom: !!raw.scrollwheel
	});

	if (controls.indexOf('zoom') >= 0) {
		map.addControl(new maplibregl.NavigationControl({showCompass: false}));
	}
	if (controls.indexOf('scale') >= 0) {
		map.addControl(new maplibregl.ScaleControl());
	}

	if (!raw.hide_markers) {
		$.each(raw.markers || [], function (index, marker) {
			var marker_options = {draggable: false},
				marker_element,
				map_marker,
				popup
			;
			if (marker.icon) {
				marker_element = document.createElement('div');
				marker_element.className = 'upfront-map-marker-icon';
				marker_element.style.backgroundImage = 'url("' + String(marker.icon).replace(/"/g, '%22') + '")';
				marker_options.element = marker_element;
			}
			map_marker = new maplibregl.Marker(marker_options)
				.setLngLat([parseFloat(marker.lng), parseFloat(marker.lat)])
				.addTo(map);
			if (marker.content) {
				popup = new maplibregl.Popup({closeButton: true, closeOnClick: false})
					.setHTML('<div>' + marker.content + '</div>');
				map_marker.setPopup(popup);
				if (marker.is_open) popup.addTo(map);
			}
		});
	}

	$(document).on('upfront-lightbox-open', function () {
		$el.height($el.closest('.upfront-output-module').height() || DEFAULTS.height);
		setTimeout(function () {
			map.resize();
		}, 300);
	});
}

function init_maps () {
	var $maps = $('.ufm-gmap-container');
	if (!$maps.length) return;

	UpfrontMapProvider.load(function (error, maplibregl) {
		if (error) {
			$maps.each(function () {
				show_error($(this), error);
			});
			return;
		}
		$maps.each(function () {
			init_map($(this), maplibregl);
		});
	});
}

$(init_maps);

})(jQuery);
