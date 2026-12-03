<?php
/**
 * @group upfront-model
 */
class Upfront_Model_ApiKeys_Test  extends WP_UnitTestCase {

	public function test_get_services () {
		$model = new Upfront_ApiKeys_Model;
		$opt = get_site_option(Upfront_ApiKeys_Model::OPTION_KEY);
		$this->assertTrue(is_array($opt), "Model array");
	}

	public function test_get_all () {
		$model = new Upfront_ApiKeys_Model;
		$opt = $model->get_all();
		$this->assertTrue(is_array($opt), "Model array");
	}

	public function test_get () {
		$model = new Upfront_ApiKeys_Model;

		$opt = $model->get();
		$this->assertFalse($opt, "No param returns false");

		$opt = $model->get('zxcvzxcvzxcv');
		$this->assertFalse($opt, "Garbage param returns false");

		$opt = $model->get(Upfront_ApiKeys_Model::SERVICE_GEOAPIFY);
		//$this->assertNotFalse($opt, "Proper param returns key");
	}

	public function test_get_key () {
		$value1 = Upfront_ApiKeys_Model::get_key(Upfront_ApiKeys_Model::SERVICE_GEOAPIFY);

		$model = new Upfront_ApiKeys_Model;
		$value2 = $model->get(Upfront_ApiKeys_Model::SERVICE_GEOAPIFY);

		$this->assertEquals($value1, $value2, 'Static result comparison');
	}

	public function test_legacy_google_key_is_removed () {
		update_site_option(Upfront_ApiKeys_Model::OPTION_KEY, array(
			'gmaps' => 'legacy-key',
			Upfront_ApiKeys_Model::SERVICE_GEOAPIFY => 'geoapify-key',
		));

		$model = new Upfront_ApiKeys_Model;

		$this->assertSame(
			array(Upfront_ApiKeys_Model::SERVICE_GEOAPIFY => 'geoapify-key'),
			$model->get_all()
		);
		$this->assertFalse($model->get('gmaps'));

		delete_site_option(Upfront_ApiKeys_Model::OPTION_KEY);
	}

	public function test_provider_selection_is_validated_and_saved () {
		delete_site_option(Upfront_ApiKeys_Model::PROVIDER_OPTION_KEY);
		$model = new Upfront_ApiKeys_Model;

		$this->assertSame(Upfront_ApiKeys_Model::DEFAULT_PROVIDER, $model->get_provider());
		$this->assertTrue($model->set_provider(Upfront_ApiKeys_Model::PROVIDER_MAPTILER));
		$this->assertSame(Upfront_ApiKeys_Model::PROVIDER_MAPTILER, $model->get_provider());
		$this->assertFalse($model->set_provider('gmaps'));

		delete_site_option(Upfront_ApiKeys_Model::PROVIDER_OPTION_KEY);
	}
}
