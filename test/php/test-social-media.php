<?php
/**
 * @group upfront-social
 */
require_once(dirname(__FILE__) . '/../../elements/upfront-social-media/lib/upfront-social-media.php');

class Upfront_SocialMedia_Test extends WP_UnitTestCase {
	public function test_new_social_elements_start_with_profile_links() {
		$defaults = Upfront_SocialMediaView::default_properties();

		$this->assertSame('buttons', $defaults['social_type']);
		$this->assertSame(false, $defaults['button_services'][0]['active']);
	}

	public function test_mastodon_share_uses_the_configured_https_instance() {
		$html = Upfront_SocialMediaView::render_services(
			array(array('id' => 'mastodon', 'active' => true, 'instance' => 'https://mastodon.social/community')),
			'share',
			'https://example.test/article',
			'A test article'
		);

		$this->assertTrue(false !== strpos($html, 'https://mastodon.social/community/share?text=A%20test%20article%20https%3A%2F%2Fexample.test%2Farticle'));
	}

	public function test_mastodon_share_rejects_non_https_or_ambiguous_instances() {
		$instances = array(
			'http://mastodon.social',
			'https://user@mastodon.social',
			'https://mastodon.social/?next=other',
		);
		foreach ($instances as $instance) {
			$html = Upfront_SocialMediaView::render_services(
				array(array('id' => 'mastodon', 'active' => true, 'instance' => $instance)),
				'share',
				'https://example.test/article',
				'A test article'
			);
			$this->assertTrue(false === strpos($html, '<a '));
			$this->assertTrue(false !== strpos($html, 'usocial-missing-url'));
		}
	}

	public function test_fediverse_profiles_are_rendered_as_profile_links() {
		$html = Upfront_SocialMediaView::render_services(
			array(
				array('id' => 'peertube', 'active' => true, 'url' => 'https://tube.example/@channel'),
				array('id' => 'pixelfed', 'active' => true, 'url' => 'https://pixelfed.example/user'),
			),
			'profile'
		);

		$this->assertTrue(false !== strpos($html, 'usocial-peertube'));
		$this->assertTrue(false !== strpos($html, 'usocial-pixelfed'));
	}

	public function test_profile_email_uses_mailto_without_opening_a_new_tab() {
		$html = Upfront_SocialMediaView::render_services(
			array(array('id' => 'email', 'active' => true, 'url' => 'hello@example.test')),
			'profile'
		);

		$this->assertTrue(false !== strpos($html, 'href="mailto:hello@example.test"'));
		$this->assertTrue(false === strpos($html, 'target="_blank"'));
	}
}
