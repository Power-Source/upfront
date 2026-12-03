<?php
/**
 * @group upfront-community-card
 */
require_once(dirname(__FILE__) . '/../../elements/upfront-like-box/lib/upfront-like-box.php');

class UpfrontCommunityCardTest extends WP_UnitTestCase {
	private function render_card($properties) {
		$serialized_properties = array();
		foreach ($properties as $name => $value) {
			$serialized_properties[] = array('name' => $name, 'value' => $value);
		}

		$card = new Upfront_LikeBoxView(array('properties' => $serialized_properties));
		return $card->get_markup();
	}

	public function test_legacy_facebook_box_renders_as_a_local_community_card() {
		$html = $this->render_card(array(
			'facebook_url' => 'https://facebook.com/example',
			'community_title' => 'Join our community',
			'mastodon_url' => 'https://mastodon.social/@example',
		));

		$this->assertTrue(false !== strpos($html, 'upfront-community-card'));
		$this->assertTrue(false !== strpos($html, 'Join our community'));
		$this->assertTrue(false !== strpos($html, 'https://mastodon.social/@example'));
		$this->assertTrue(false === strpos($html, 'facebook.com'));
		$this->assertTrue(false === strpos($html, '<iframe'));
	}

	public function test_community_links_only_allow_https_and_escape_labels() {
		$html = $this->render_card(array(
			'mastodon_url' => 'http://mastodon.social/@example',
			'community_url' => 'https://community.example',
			'community_link_label' => '<Community>',
		));

		$this->assertTrue(false === strpos($html, 'http://mastodon.social'));
		$this->assertTrue(false !== strpos($html, 'https://community.example'));
		$this->assertTrue(false !== strpos($html, '&lt;Community&gt;'));
	}
}
