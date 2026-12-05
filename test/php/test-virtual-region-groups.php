<?php

class UpfrontVirtualRegionGroupsTest extends WP_UnitTestCase {
	public function test_nested_groups_preserve_order_parent_wrappers_and_breakpoints () {
		$region = new Upfront_Virtual_Region(array('name' => 'nested-grid-test'));
		$region->add_group(array('id' => 'outer', 'columns' => 24));
		$region->add_element('PlainTxt', array('id' => 'heading', 'group' => 'outer', 'columns' => 24));
		$region->add_group(array(
			'id' => 'span', 'group' => 'outer', 'columns' => 16,
			'layout_group' => true, 'wrapper_id' => 'left-column',
			'close_wrapper' => false, 'new_line' => true,
			'breakpoint' => array('tablet' => array('col' => 8)),
		));
		$region->add_group(array(
			'id' => 'inner', 'group' => 'span', 'columns' => 12,
			'wrapper_id' => 'inner-column',
			'breakpoint' => array('tablet' => array('col' => 6)),
		));
		$region->add_element('PlainTxt', array('id' => 'inner-text', 'group' => 'inner', 'columns' => 12));
		$region->add_element('PlainTxt', array(
			'id' => 'icon', 'group' => 'span', 'columns' => 4,
			'breakpoint' => array('tablet' => array('col' => 2)),
		));
		$region->add_element('PlainTxt', array(
			'id' => 'accordion', 'group' => 'outer', 'columns' => 16,
			'breakpoint' => array('tablet' => array('col' => 8)),
		));
		$region->add_element('PlainTxt', array(
			'id' => 'right', 'group' => 'outer', 'columns' => 8,
			'breakpoint' => array('tablet' => array('col' => 4)),
		));
		$region->add_element('PlainTxt', array('id' => 'footer', 'group' => 'outer', 'columns' => 24));
		$region->add_element('PlainTxt', array('id' => 'outside', 'columns' => 24));

		$data = $region->get_data();
		$outer = $data['modules'][0];
		$span = $outer['modules'][1];
		$inner = $span['modules'][0];
		$ids = static function ($modules) {
			return array_map(static function ($module) {
				return upfront_get_property_value('element_id', $module);
			}, $modules);
		};
		$this->assertSame(array('outer', 'outside'), $ids($data['modules']));
		$this->assertSame(array('heading', 'span', 'accordion', 'right', 'footer'), $ids($outer['modules']));
		$this->assertSame(array('inner', 'icon'), $ids($span['modules']));
		$this->assertSame(array('inner-text'), $ids($inner['modules']));
		$this->assertSame('left-column', upfront_get_property_value('wrapper_id', $outer['modules'][2]));
		$this->assertSame('clr c16', upfront_get_property_value('class', $outer['wrappers'][1]));
		$this->assertSame(8, upfront_get_property_value('breakpoint', $outer['wrappers'][1])['tablet']['col']);
		$this->assertSame(6, upfront_get_property_value('breakpoint', $span['wrappers'][0])['tablet']['col']);
		$this->assertSame($data, $region->get_data());

		$view = new Upfront_Module_Group($outer, $data);
		$span_view = $view->instantiate_child($span, 1);
		$inner_view = $span_view->instantiate_child($inner, 0);
		$this->assertInstanceOf('Upfront_Module_Group', $span_view);
		$this->assertInstanceOf('Upfront_Module_Group', $inner_view);
		$this->assertSame('left-column', $span_view->get_wrapper()->get_wrapper_id());
		$this->assertSame('inner-column', $inner_view->get_wrapper()->get_wrapper_id());
	}
}
