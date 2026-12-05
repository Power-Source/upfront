<?php

class Upfront_Global_Groups {
	public static function get ($storage_key = '') {
		$key = ($storage_key ? $storage_key : Upfront_Layout::get_storage_key()) . '-groups-global';
		$groups = json_decode(Upfront_Cache_Utils::get_option($key, '[]'), true);
		$groups = apply_filters('upfront_get_global_groups', is_array($groups) ? $groups : array());
		$codec = new Upfront_MacroCodec_LayoutData();
		$groups = $codec->expand_all($groups);
		foreach ($groups as &$group) {
			$columns = isset($group['columns']) ? $group['columns'] : 24;
			$trashed = !empty($group['trashed']);
			$data = $group['data'];
			self::set_property($data, 'global_group_id', $group['id']);
			self::set_property($data, 'global_group_name', $group['name']);
			$group = self::definition($data);
			$group['columns'] = $columns;
			if ($trashed) $group['trashed'] = true;
		}
		return $groups;
	}

	public static function next_name ($groups) {
		$number = 0;
		foreach ($groups as $group) {
			if (preg_match('/^Gruppe(\d+)$/', $group['name'], $match)) $number = max($number, (int)$match[1]);
		}
		return 'Gruppe' . ($number + 1);
	}

	private static function property ($data, $name) {
		return upfront_get_property_value($name, $data);
	}

	private static function set_property (&$data, $name, $value) {
		foreach ($data['properties'] as &$property) {
			if ($property['name'] !== $name) continue;
			$property['value'] = $value;
			return;
		}
		$data['properties'][] = array('name' => $name, 'value' => $value);
	}

	private static function canonical ($data, $exclude_cache = false) {
		foreach ($data as $key => $value) {
			if (is_array($value)) $data[$key] = self::canonical($value, $exclude_cache);
		}
		if (isset($data['properties'][0]['name'])) {
			$data['properties'] = array_values(array_filter($data['properties'], static function ($property) use ($exclude_cache) {
				return ($property['name'] !== 'lock_padding' || !empty($property['value'])) &&
					(!$exclude_cache || $property['name'] !== 'cached_html');
			}));
			usort($data['properties'], static function ($a, $b) { return strcmp($a['name'], $b['name']); });
		}
		ksort($data);
		return $data;
	}

	private static function collect_ids ($data, &$ids, $prefix) {
		if (!is_array($data)) return;
		if (isset($data['name'], $data['value']) && in_array($data['name'], array('element_id', 'wrapper_id', 'anchor'), true)) {
			$id = $data['value'];
			if (is_string($id) && $id !== '' && !isset($ids[$id])) $ids[$id] = $prefix . '-part-' . count($ids);
		}
		foreach ($data as $value) {
			if (is_array($value)) self::collect_ids($value, $ids, $prefix);
		}
	}

	private static function remap ($data, $ids, $key = '') {
		if (is_array($data)) {
			if ($key === 'breakpoint') unset($data['current_property']);
			foreach ($data as $name => &$value) {
				$value = self::remap($value, $ids, $name === 'value' && isset($data['name']) ? $data['name'] : $name);
			}
			return $data;
		}
		if (!is_string($data)) return $data;
		if (in_array($key, array('element_id', 'wrapper_id', 'anchor'), true)) return isset($ids[$data]) ? $ids[$data] : $data;
		if (preg_match('/css|style|^class$/i', $key)) {
			return preg_replace_callback('/(?<![\w-])(' . implode('|', array_map(static function ($id) {
				return preg_quote($id, '/');
			}, array_keys($ids))) . ')(?![\w-])/', static function ($match) use ($ids) {
				return $ids[$match[1]];
			}, $data);
		}
		if (in_array($key, array('href', 'link', 'url'), true)) {
			$data = preg_replace_callback('/#([^#]+)$/', static function ($match) use ($ids) {
				return '#' . (isset($ids[$match[1]]) ? $ids[$match[1]] : $match[1]);
			}, $data);
		}
		return preg_replace_callback('/\b(id|for|class|href|aria-labelledby|aria-describedby)=(["\'])(.*?)\2/', static function ($match) use ($ids) {
			$value = preg_replace_callback('/[^\s#]+/', static function ($token) use ($ids) {
				return isset($ids[$token[0]]) ? $ids[$token[0]] : $token[0];
			}, $match[3]);
			return $match[1] . '=' . $match[2] . $value . $match[2];
		}, $data);
	}

	private static function position_classes ($classes, $position) {
		return implode(' ', array_values(array_filter(preg_split('/\s+/', trim((string)$classes)), static function ($class) use ($position) {
			return $class !== '' && (bool)preg_match('/^(?:clr|(?:c|ml|mr|mt|mb)\d+)$/', $class) === $position;
		})));
	}

	public static function definition ($group) {
		$group = self::canonical($group);
		$id = self::property($group, 'global_group_id');
		$ids = array(
			self::property($group, 'element_id') => $id,
			self::property($group, 'wrapper_id') => $id . '-outer-wrapper',
		);
		self::collect_ids($group, $ids, $id);
		$data = self::remap($group, $ids);
		unset($data['shadow']);
		$data['properties'] = array_values(array_filter($data['properties'], static function ($property) {
			return !in_array($property['name'], array('global_group_id', 'global_group_name', 'global_group_hash'), true);
		}));
		self::set_property($data, 'class', self::position_classes(self::property($data, 'class'), false));
		$breakpoints = self::property($data, 'breakpoint');
		if (is_array($breakpoints)) {
			foreach ($breakpoints as &$point) {
				if (!is_array($point)) continue;
				foreach (array('col', 'left', 'top', 'order', 'edited') as $key) unset($point[$key]);
			}
		}
		self::set_property($data, 'breakpoint', is_array($breakpoints) ? array_filter($breakpoints) : array());
		$data = self::canonical($data);
		$name = (string)self::property($group, 'global_group_name');
		preg_match('/(?:^|\s)c(\d+)(?:\s|$)/', (string)self::property($group, 'class'), $width);
		return array('id' => $id, 'name' => $name, 'data' => $data, 'hash' => md5(wp_json_encode(array($name, self::canonical($data, true)))), 'columns' => isset($width[1]) ? (int)$width[1] : 24);
	}

	private static function instance ($group, $definition) {
		$group = self::canonical($group);
		$data = $definition['data'];
		$root = self::property($group, 'element_id');
		$ids = array(
			self::property($data, 'element_id') => $root,
			self::property($data, 'wrapper_id') => self::property($group, 'wrapper_id'),
		);
		self::collect_ids($data, $ids, $root);
		$existing = array(
			$root => $definition['id'],
			self::property($group, 'wrapper_id') => $definition['id'] . '-outer-wrapper',
		);
		self::collect_ids($group, $existing, $definition['id']);
		$existing = array_flip($existing);
		foreach ($ids as $source => &$target) {
			$target = isset($existing[$source]) ? $existing[$source] : $root . '-part-' . substr(md5($source), 0, 12);
		}
		$data = self::remap($data, $ids);
		self::set_property($data, 'class', trim(self::position_classes(self::property($data, 'class'), false) . ' ' . self::position_classes(self::property($group, 'class'), true)));
		$local_points = self::property($group, 'breakpoint');
		$points = self::property($data, 'breakpoint');
		if (is_array($local_points)) {
			if (!is_array($points)) $points = array();
			foreach ($local_points as $breakpoint => $point) {
				if (!is_array($point)) continue;
				foreach (array('col', 'left', 'top', 'order', 'edited') as $key) {
					if (isset($point[$key])) $points[$breakpoint][$key] = $point[$key];
				}
			}
			self::set_property($data, 'breakpoint', $points);
		}
		self::set_property($data, 'global_group_id', $definition['id']);
		self::set_property($data, 'global_group_name', $definition['name']);
		self::set_property($data, 'global_group_hash', $definition['hash']);
		return $data;
	}

	public static function resolve ($data, $groups, $active = array()) {
		if (!is_array($data)) return $data;
		if (isset($data['name']) && $data['name'] === 'shadow') return $data;
		if (isset($data['modules'], $data['wrappers'], $data['properties'])) {
			$id = self::property($data, 'global_group_id');
			if ($id) {
				if (isset($groups[$id]) && !isset($active[$id])) {
					if (empty($groups[$id]['trashed']) || self::definition($data)['hash'] === self::property($data, 'global_group_hash')) {
						$data = self::instance($data, $groups[$id]);
					}
					if (!empty($groups[$id]['trashed'])) {
						$data['properties'] = array_values(array_filter($data['properties'], static function ($property) {
							return !in_array($property['name'], array('global_group_id', 'global_group_name', 'global_group_hash'), true);
						}));
					}
					$active[$id] = true;
				} else {
					error_log('Upfront: missing or circular global group ' . $id);
				}
			}
		}
		foreach (array('regions', 'modules') as $key) {
			if (!isset($data[$key])) continue;
			foreach ($data[$key] as &$child) $child = self::resolve($child, $groups, $active);
		}
		return $data;
	}

	private static function collect_changes ($data, &$groups, &$changes) {
		if (isset($data['name']) && $data['name'] === 'shadow') return true;
		if (isset($data['modules'], $data['wrappers'], $data['properties']) && self::property($data, 'global_group_id')) {
			$id = self::property($data, 'global_group_id');
			if (!self::property($data, 'global_group_name')) self::set_property($data, 'global_group_name', isset($groups[$id]) ? $groups[$id]['name'] : self::next_name($groups));
			$definition = self::definition($data);
			if (empty($groups[$id]['trashed']) && (!isset($groups[$id]) || $definition['hash'] !== self::property($data, 'global_group_hash')) &&
				(!isset($groups[$id]) || $groups[$id]['hash'] !== $definition['hash'])) {
				if (isset($groups[$id])) {
					self::set_property($data, 'global_group_name', $groups[$id]['name']);
					$definition = self::definition($data);
				}
				if (isset($changes[$id]) && $changes[$id]['hash'] !== $definition['hash']) {
					return new WP_Error('global_group_conflict', __('Mehrere Kopien derselben globalen Gruppe wurden unterschiedlich geändert. Bitte nur eine Kopie bearbeiten und erneut speichern.', 'upfront'));
				}
				$changes[$id] = $definition;
				$groups[$id] = $definition;
			}
		}
		foreach (array('regions', 'modules') as $key) {
			if (!isset($data[$key])) continue;
			foreach ($data[$key] as $child) {
				$result = self::collect_changes($child, $groups, $changes);
				if (is_wp_error($result)) return $result;
			}
		}
		return true;
	}

	public static function save_regions (&$regions, $storage_key = '') {
		$groups = self::get($storage_key);
		$changes = array();
		$result = self::collect_changes(array('regions' => $regions), $groups, $changes);
		if (is_wp_error($result)) return $result;
		if ($changes) {
			$result = self::persist($groups, $storage_key);
			if (is_wp_error($result)) return $result;
		}
		$data = self::resolve(array('regions' => $regions), $groups);
		$regions = $data['regions'];
		return true;
	}

	public static function update ($id, $operation, $name, $storage_key = '') {
		$groups = self::get($storage_key);
		if (!isset($groups[$id]) || !empty($groups[$id]['trashed'])) return new WP_Error('global_group_missing', __('Die globale Gruppe wurde nicht gefunden.', 'upfront'));
		if ($operation === 'rename' && $name !== '') {
			$groups[$id]['name'] = $name;
			$groups[$id]['hash'] = md5(wp_json_encode(array($name, self::canonical($groups[$id]['data'], true))));
		}
		elseif ($operation === 'delete') $groups[$id]['trashed'] = true;
		else return new WP_Error('global_group_request', __('Ungültige Änderung der globalen Gruppe.', 'upfront'));
		return self::persist($groups, $storage_key);
	}

	private static function persist ($groups, $storage_key) {
		$result = apply_filters('upfront_save_global_groups', true, $groups);
		if (is_wp_error($result)) return $result;
		$key = ($storage_key ? $storage_key : Upfront_Layout::get_storage_key()) . '-groups-global';
		$json = wp_json_encode($groups);
		if (Upfront_Cache_Utils::get_option($key, '') !== $json && !Upfront_Cache_Utils::update_option($key, $json)) {
			return new WP_Error('global_group_save', __('Die globalen Gruppen konnten nicht gespeichert werden.', 'upfront'));
		}
		return true;
	}
}
