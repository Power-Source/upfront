<?php

class UpfrontRegionLandmarksTest extends WP_UnitTestCase {
	private $original_grid;

	public function set_up() {
		parent::set_up();
		$this->original_grid = Upfront_Output::$grid;
		Upfront_Output::$grid = new UpfrontRegionLandmarksTestGrid();
	}

	public function tear_down() {
		Upfront_Output::$grid = $this->original_grid;
		parent::tear_down();
	}

	public function test_explicit_header_and_footer_roles_render_one_landmark() {
		foreach ( array( 'banner' => 'header', 'contentinfo' => 'footer' ) as $role => $tag ) {
			foreach ( array( 'full', 'fixed', 'lightbox' ) as $type ) {
				$data = array(
					'name' => 'test',
					'type' => $type,
					'properties' => array( array( 'name' => 'region_role', 'value' => $role ) ),
				);
				$region = new Upfront_Region( $data );
				$container = new Upfront_Region_Container( $data );
				$html = $container->wrap( $region->wrap( 'region content' ) );

				$this->assertStringContainsString( "<{$tag} class='upfront-region-wrapper' role='{$role}'>region content</{$tag}>", $html );
				$this->assertSame( 1, substr_count( $html, "role='{$role}'" ) );
				$this->assertStringContainsString( "<div class='upfront-output-region upfront-region-test", $html );
			}
		}
	}

	public function test_subregion_landmark_is_not_duplicated_by_its_container() {
		$data = array(
			'name' => 'top',
			'container' => 'test',
			'sub' => 'top',
			'properties' => array( array( 'name' => 'region_role', 'value' => 'banner' ) ),
		);
		$region = new Upfront_Region( $data );
		$container = new Upfront_Region_Sub_Container( $data );
		$html = $container->wrap( $region->wrap( 'subregion content' ) );

		$this->assertSame( 1, substr_count( $html, "role='banner'" ) );
		$this->assertStringContainsString( "<header class='upfront-region-wrapper' role='banner'>subregion content</header>", $html );
	}

	public function test_other_roles_and_unmarked_regions_keep_existing_markup() {
		foreach ( array( '', 'main', 'complementary' ) as $role ) {
			$data = array(
				'name' => 'test',
				'properties' => array( array( 'name' => 'region_role', 'value' => $role ) ),
			);
			$region = new Upfront_Region( $data );
			$container = new Upfront_Region_Container( $data );
			$html = $container->wrap( $region->wrap( 'region content' ) );

			$this->assertStringContainsString( "<div class='upfront-region-wrapper'>region content</div>", $html );
			$this->assertSame( '' === $role ? 0 : 2, substr_count( $html, "role='{$role}'" ) );
		}
	}

	public function test_page_hooks_run_once_in_the_expected_order() {
		$head = static function () { echo '<!-- test-head-hook -->'; };
		$body = static function () { echo '<!-- test-body-open-hook -->'; };
		$footer = static function () { echo '<!-- test-footer-hook -->'; };
		add_action( 'wp_head', $head );
		add_action( 'wp_body_open', $body );
		add_action( 'wp_footer', $footer );
		ob_start();
		try {
			require dirname( __DIR__, 2 ) . '/header.php';
			require dirname( __DIR__, 2 ) . '/footer.php';
			$html = ob_get_contents();
		} finally {
			ob_end_clean();
			remove_action( 'wp_head', $head );
			remove_action( 'wp_body_open', $body );
			remove_action( 'wp_footer', $footer );
		}

		$this->assertSame( 1, substr_count( $html, '<!-- test-head-hook -->' ) );
		$this->assertSame( 1, substr_count( $html, '<!-- test-body-open-hook -->' ) );
		$this->assertSame( 1, substr_count( $html, '<!-- test-footer-hook -->' ) );
		$this->assertLessThan( strpos( $html, '<body ' ), strpos( $html, '<!-- test-head-hook -->' ) );
		$this->assertLessThan( strpos( $html, 'id="page"' ), strpos( $html, '<!-- test-body-open-hook -->' ) );
		$this->assertGreaterThan( strpos( $html, '<body ' ), strpos( $html, '<!-- test-body-open-hook -->' ) );
		$this->assertGreaterThan( strpos( $html, '</div><!-- #page -->' ), strpos( $html, '<!-- test-footer-hook -->' ) );
		$this->assertLessThan( strpos( $html, '</body>' ), strpos( $html, '<!-- test-footer-hook -->' ) );
	}
}

class UpfrontRegionLandmarksTestGrid {
	public function get_breakpoints( $include_default = false ) {
		return array();
	}
}
