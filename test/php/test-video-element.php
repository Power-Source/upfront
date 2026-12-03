<?php
/**
 * @group upfront-video
 */
require_once(dirname(__FILE__) . '/../../elements/upfront-youtube/lib/uyoutube.php');

class UpfrontVideoElementTest extends WP_UnitTestCase {
	public function test_youtube_urls_are_normalized_to_privacy_enhanced_embeds() {
		$video = Upfront_UyoutubeView::parse_external_video_url('youtube', 'https://youtu.be/abc_123-XYZ');

		$this->assertSame('abc_123-XYZ', $video['id']);
		$this->assertSame('https://www.youtube-nocookie.com/embed/abc_123-XYZ', $video['embed_url']);
	}

	public function test_private_vimeo_urls_keep_their_hash_and_disable_tracking() {
		$video = Upfront_UyoutubeView::parse_external_video_url('vimeo', 'https://vimeo.com/123456789/secretHash');

		$this->assertSame('123456789', $video['id']);
		$this->assertSame('https://player.vimeo.com/video/123456789?dnt=1&h=secretHash', $video['embed_url']);
		$this->assertSame('https://vimeo.com/123456789/secretHash', $video['watch_url']);
	}

	public function test_external_video_parser_rejects_non_https_and_untrusted_hosts() {
		$invalid_urls = array(
			array('youtube', 'http://youtu.be/abc_123-XYZ'),
			array('youtube', 'https://youtube.example/embed/abc_123-XYZ'),
			array('vimeo', 'https://example.com/123456789'),
		);

		foreach ($invalid_urls as $invalid_url) {
			$this->assertFalse(Upfront_UyoutubeView::parse_external_video_url($invalid_url[0], $invalid_url[1]));
		}
	}
}
