<?php

class UpfrontGlobalGroupsTest extends WP_UnitTestCase {
	private function properties ($values) {
		$properties = array();
		foreach ($values as $name => $value) $properties[] = array('name' => $name, 'value' => $value);
		return $properties;
	}

	private function set_property (&$group, $name, $value) {
		foreach ($group['properties'] as &$property) {
			if ($property['name'] !== $name) continue;
			$property['value'] = $value;
			return;
		}
		$group['properties'][] = array('name' => $name, 'value' => $value);
	}

	private function group ($id = 'original', $name = '') {
		return array(
			'properties' => $this->properties(array(
				'element_id' => $id, 'wrapper_id' => $id . '-outside', 'class' => 'c16 ml0 mt0 portal-card',
				'preset' => 'portal-card', 'breakpoint' => array('tablet' => array('col' => 8, 'left' => 0), 'current_property' => 'row'),
				'anchor' => $id . '-section',
				'global_group_id' => 'global-group-test', 'global_group_name' => $name,
			)),
			'wrappers' => array(array('properties' => $this->properties(array('wrapper_id' => $id . '-inside', 'class' => 'clr c16')))),
			'modules' => array(array(
				'properties' => $this->properties(array('element_id' => $id . '-module', 'wrapper_id' => $id . '-inside', 'class' => 'c16')),
				'objects' => array(array('properties' => $this->properties(array(
					'element_id' => $id . '-text', 'preset' => 'cta-primary',
					'content' => '<a href="#' . $id . '-text" class="' . $id . '-module">Original</a>',
					'custom_css' => '#' . $id . '-text {color: red;}',
				)))),
			)),
		);
	}

	private function fresh_key ($name) {
		$key = 'global-group-test-' . $name;
		Upfront_Cache_Utils::delete_option($key . '-groups-global');
		return $key;
	}

	public function test_default_names_continue_after_existing_numbered_groups () {
		$this->assertSame('Gruppe1', Upfront_Global_Groups::next_name(array()));
		$this->assertSame('Gruppe13', Upfront_Global_Groups::next_name(array(
			array('name' => 'Gruppe2'), array('name' => 'Kontakt'), array('name' => 'Gruppe12'), array('name' => 'Gruppe3'),
		)));
		$key = $this->fresh_key('names');
		$one = $this->group();
		$two = $this->group('second');
		$this->set_property($two, 'global_group_id', 'global-group-second');
		$regions = array(array('modules' => array($one, $two)));
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame('Gruppe1', upfront_get_property_value('global_group_name', $regions[0]['modules'][0]));
		$this->assertSame('Gruppe2', upfront_get_property_value('global_group_name', $regions[0]['modules'][1]));
	}

	public function test_global_updates_preserve_instance_ids_placement_presets_and_internal_references () {
		$key = $this->fresh_key('updates');
		$regions = array(array('modules' => array($this->group())));
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$original = $regions[0]['modules'][0];
		$this->assertSame('original-text', upfront_get_property_value('element_id', $original['modules'][0]['objects'][0]));
		$copy = json_decode(str_replace('original', 'copy', wp_json_encode($original)), true);
		$this->set_property($copy, 'class', 'c8 ml16 mt3 portal-card');
		$this->set_property($copy, 'breakpoint', array('tablet' => array('col' => 4, 'left' => 4), 'mobile' => array('col' => 4, 'left' => 0)));
		$this->assertSame(Upfront_Global_Groups::definition($original)['hash'], Upfront_Global_Groups::definition($copy)['hash']);
		$this->set_property($copy['modules'][0]['objects'][0], 'content', '<a href="#copy-text" class="copy-module">Aktualisiert</a>');
		$regions[0]['modules'][] = $copy;
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame(1, count(Upfront_Global_Groups::get($key)));
		foreach ($regions[0]['modules'] as $index => $group) {
			$prefix = $index ? 'copy' : 'original';
			$object = $group['modules'][0]['objects'][0];
			$this->assertSame($prefix . '-text', upfront_get_property_value('element_id', $object));
			$this->assertSame('<a href="#' . $prefix . '-text" class="' . $prefix . '-module">Aktualisiert</a>', upfront_get_property_value('content', $object));
			$this->assertSame('#' . $prefix . '-text {color: red;}', upfront_get_property_value('custom_css', $object));
			$this->assertSame('cta-primary', upfront_get_property_value('preset', $object));
			$this->assertSame('portal-card', upfront_get_property_value('preset', $group));
			$this->assertSame($prefix . '-section', upfront_get_property_value('anchor', $group));
			$this->assertSame(upfront_get_property_value('global_group_hash', $group), Upfront_Global_Groups::definition($group)['hash']);
		}
		$this->assertSame('portal-card c8 ml16 mt3', upfront_get_property_value('class', $regions[0]['modules'][1]));
		$this->assertSame(4, upfront_get_property_value('breakpoint', $regions[0]['modules'][1])['tablet']['col']);
		$loaded = Upfront_Global_Groups::resolve(array('regions' => array(array('modules' => array($original)))), Upfront_Global_Groups::get($key));
		$this->assertSame('<a href="#original-text" class="original-module">Aktualisiert</a>', upfront_get_property_value('content', $loaded['regions'][0]['modules'][0]['modules'][0]['objects'][0]));
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame($loaded['regions'][0]['modules'][0], $regions[0]['modules'][0]);
	}

	public function test_native_preview_caches_and_unset_padding_locks_are_not_shared_edits () {
		$key = $this->fresh_key('native-rendering');
		$group = $this->group();
		$this->set_property($group, 'lock_padding', 0);
		$this->set_property($group['modules'][0]['objects'][0], 'lock_padding', false);
		$this->set_property($group['modules'][0]['objects'][0], 'cached_html', '<div id="original-text">Original preview</div>');
		$regions = array(array('modules' => array($group)));
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$original = $regions[0]['modules'][0];
		$copy = json_decode(str_replace('original', 'copy', wp_json_encode($original)), true);
		$this->set_property($copy, 'lock_padding', '');
		$this->set_property($copy['modules'][0]['objects'][0], 'lock_padding', '');
		$this->set_property($copy['modules'][0]['objects'][0], 'cached_html', '<div id="copy-text">Temporary editor markup</div>');
		$this->assertSame(Upfront_Global_Groups::definition($original)['hash'], Upfront_Global_Groups::definition($copy)['hash']);
		$this->set_property($original['modules'][0]['objects'][0], 'content', 'Shared edited content');
		$this->set_property($original['modules'][0]['objects'][0], 'cached_html', '<div id="original-text">Fresh preview</div>');
		$regions[0]['modules'] = array($original, $copy);
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		foreach ($regions[0]['modules'] as $index => $instance) {
			$prefix = $index ? 'copy' : 'original';
			$this->assertSame('Shared edited content', upfront_get_property_value('content', $instance['modules'][0]['objects'][0]));
			$this->assertSame('<div id="' . $prefix . '-text">Fresh preview</div>', upfront_get_property_value('cached_html', $instance['modules'][0]['objects'][0]));
		}
		$copy = $regions[0]['modules'][1];
		$this->set_property($copy, 'lock_padding', 'yes');
		$this->assertSame(false, Upfront_Global_Groups::definition($regions[0]['modules'][1])['hash'] === Upfront_Global_Groups::definition($copy)['hash']);
		$this->assertSame(true, Upfront_Global_Groups::update('global-group-test', 'rename', 'Shared preview', $key));
		$stored = json_decode(Upfront_Cache_Utils::get_option($key . '-groups-global', '[]'), true);
		$this->assertSame(Upfront_Global_Groups::get($key)['global-group-test']['hash'], $stored['global-group-test']['hash']);
	}

	public function test_conflicting_edited_copies_do_not_overwrite_the_shared_group () {
		$key = $this->fresh_key('conflict');
		$regions = array(array('modules' => array($this->group())));
		Upfront_Global_Groups::save_regions($regions, $key);
		$before = Upfront_Global_Groups::get($key);
		$copy = $regions[0]['modules'][0];
		$this->set_property($regions[0]['modules'][0]['modules'][0]['objects'][0], 'content', 'First change');
		$this->set_property($copy['modules'][0]['objects'][0], 'content', 'Different change');
		$regions[0]['modules'][] = $copy;
		$result = Upfront_Global_Groups::save_regions($regions, $key);
		$this->assertSame('global_group_conflict', $result->get_error_code());
		$this->assertSame($before, Upfront_Global_Groups::get($key));
	}

	public function test_export_failure_is_reported_without_persisting_a_new_group () {
		$key = $this->fresh_key('failure');
		$failure = static function () { return new WP_Error('export_failed', 'Cannot write group file'); };
		add_filter('upfront_save_global_groups', $failure);
		$regions = array(array('modules' => array($this->group('failure', 'Kontakt'))));
		$result = Upfront_Global_Groups::save_regions($regions, $key);
		remove_filter('upfront_save_global_groups', $failure);
		$this->assertSame('export_failed', $result->get_error_code());
		$this->assertSame(array(), Upfront_Global_Groups::get($key));
	}

	public function test_management_preserves_identity_and_deleted_groups_become_local_without_resurrection () {
		$key = $this->fresh_key('management');
		$regions = array(array('modules' => array($this->group())));
		Upfront_Global_Groups::save_regions($regions, $key);
		$stale = $regions;
		$this->assertSame(true, Upfront_Global_Groups::update('global-group-test', 'rename', 'Neue Gruppe', $key));
		$stored = json_decode(Upfront_Cache_Utils::get_option($key . '-groups-global', '[]'), true);
		$this->assertSame(Upfront_Global_Groups::get($key)['global-group-test']['hash'], $stored['global-group-test']['hash']);
		$this->set_property($regions[0]['modules'][0]['modules'][0]['objects'][0], 'content', 'Nach dem Umbenennen bearbeitet');
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame('Neue Gruppe', upfront_get_property_value('global_group_name', $regions[0]['modules'][0]));
		$this->assertSame('global-group-test', upfront_get_property_value('global_group_id', $regions[0]['modules'][0]));
		$this->assertSame(true, Upfront_Global_Groups::update('global-group-test', 'delete', '', $key));
		$this->assertSame(true, Upfront_Global_Groups::save_regions($stale, $key));
		$local = $stale[0]['modules'][0];
		$this->assertSame(false, (bool)upfront_get_property_value('global_group_id', $local));
		$this->assertSame('Nach dem Umbenennen bearbeitet', upfront_get_property_value('content', $local['modules'][0]['objects'][0]));
		$this->assertSame(true, Upfront_Global_Groups::get($key)['global-group-test']['trashed']);
		$this->set_property($regions[0]['modules'][0]['modules'][0]['objects'][0], 'content', 'Noch nicht gespeicherte lokale Änderung');
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame('Noch nicht gespeicherte lokale Änderung', upfront_get_property_value('content', $regions[0]['modules'][0]['modules'][0]['objects'][0]));
		$this->assertSame(false, (bool)upfront_get_property_value('global_group_id', $regions[0]['modules'][0]));
	}

	public function test_management_reports_export_failure_without_renaming_or_deleting_the_source () {
		$key = $this->fresh_key('management-failure');
		$regions = array(array('modules' => array($this->group())));
		Upfront_Global_Groups::save_regions($regions, $key);
		$before = Upfront_Global_Groups::get($key);
		$failure = static function () { return new WP_Error('export_failed', 'Cannot write group file'); };
		add_filter('upfront_save_global_groups', $failure);
		foreach (array('rename', 'delete') as $operation) {
			$this->assertSame('export_failed', Upfront_Global_Groups::update('global-group-test', $operation, 'Neu', $key)->get_error_code());
		}
		remove_filter('upfront_save_global_groups', $failure);
		$this->assertSame($before, Upfront_Global_Groups::get($key));
	}

	public function test_builder_library_shadows_neither_conflict_with_real_edits_nor_create_shared_sources () {
		$key = $this->fresh_key('shadows');
		$regions = array(array('name' => 'main', 'modules' => array($this->group())));
		Upfront_Global_Groups::save_regions($regions, $key);
		$preview = $regions[0]['modules'][0];
		$preview['shadow'] = 'library-shadow';
		$this->set_property($preview['modules'][0]['objects'][0], 'content', 'Library preview');
		$other = $this->group('library-only', 'Library only');
		$this->set_property($other, 'global_group_id', 'global-group-library-only');
		$shadow = array('name' => 'shadow', 'modules' => array($preview, $other));
		$regions[] = $shadow;
		$this->set_property($regions[0]['modules'][0]['modules'][0]['objects'][0], 'content', 'Real content change');
		$this->assertSame(true, Upfront_Global_Groups::save_regions($regions, $key));
		$this->assertSame(1, count(Upfront_Global_Groups::get($key)));
		$this->assertSame('Real content change', upfront_get_property_value('content', $regions[0]['modules'][0]['modules'][0]['objects'][0]));
		$this->assertSame($shadow, $regions[1]);
		$copy = $preview;
		unset($copy['shadow']);
		$this->assertSame(Upfront_Global_Groups::definition($copy), Upfront_Global_Groups::definition($preview));
	}

	public function test_native_serialization_key_and_property_order_does_not_change_hashes_or_swap_instance_ids () {
		$key = $this->fresh_key('serialization');
		$regions = array(array('modules' => array($this->group())));
		Upfront_Global_Groups::save_regions($regions, $key);
		$group = $regions[0]['modules'][0];
		$reordered = array('modules' => $group['modules'], 'wrappers' => $group['wrappers'], 'properties' => array_reverse($group['properties']));
		$module = $reordered['modules'][0];
		$reordered['modules'][0] = array('objects' => $module['objects'], 'properties' => array_reverse($module['properties']));
		$this->assertSame(Upfront_Global_Groups::definition($group)['hash'], Upfront_Global_Groups::definition($reordered)['hash']);
		$resolved = Upfront_Global_Groups::resolve($reordered, Upfront_Global_Groups::get($key));
		$this->assertSame('original-text', upfront_get_property_value('element_id', $resolved['modules'][0]['objects'][0]));
		$this->assertSame('original-inside', upfront_get_property_value('wrapper_id', $resolved['wrappers'][0]));
		$this->assertSame('original-inside', upfront_get_property_value('wrapper_id', $resolved['modules'][0]));
	}
}
