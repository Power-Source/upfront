define([], function () {
	function ContextMenu (map, items) {
		this.map = map;
		this.items = items || [];
		this.listeners = {};
		this.el = document.createElement('div');
		this.el.className = 'ufm-context-menu';
		this.el.style.display = 'none';
		map.getContainer().appendChild(this.el);

		var me = this;
		map.on('click', function () {
			me.hide();
		});
	}

	ContextMenu.prototype.on = function (event_name, callback) {
		if (!this.listeners[event_name]) this.listeners[event_name] = [];
		this.listeners[event_name].push(callback);
	};

	ContextMenu.prototype.trigger = function (event_name, position, item_name) {
		(this.listeners[event_name] || []).forEach(function (callback) {
			callback(position, item_name);
		});
	};

	ContextMenu.prototype.show = function (event, position) {
		var me = this;
		this.position = position;
		this.el.innerHTML = '';
		this.el.style.left = event.point.x + 'px';
		this.el.style.top = event.point.y + 'px';
		this.el.style.display = 'block';

		this.items.forEach(function (item) {
			var button = document.createElement('button');
			button.type = 'button';
			button.className = 'ufm-context-menu-item';
			button.textContent = item.label;
			button.addEventListener('click', function (click_event) {
				click_event.preventDefault();
				click_event.stopPropagation();
				me.trigger('menu_item_selected', me.position, item.eventName);
				me.hide();
			});
			me.el.appendChild(button);
		});
	};

	ContextMenu.prototype.hide = function () {
		this.el.style.display = 'none';
	};

	return ContextMenu;
});
