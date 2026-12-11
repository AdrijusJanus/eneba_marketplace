<?php

namespace Tests\Feature;

use Tests\TestCase;

/** Page URLs return the built React app; unknown API URLs stay JSON. */
class SpaRoutesTest extends TestCase
{
    private string $index;

    private ?string $existing = null;

    protected function setUp(): void
    {
        parent::setUp();

        // Use a stand-in index.html, keeping a real build if one is there.
        $this->index = public_path('index.html');
        $this->existing = is_file($this->index) ? file_get_contents($this->index) : null;
        file_put_contents($this->index, '<!doctype html><div id="root"></div>');
    }

    protected function tearDown(): void
    {
        $this->existing === null ? @unlink($this->index) : file_put_contents($this->index, $this->existing);

        parent::tearDown();
    }

    public function test_the_home_page_and_client_side_routes_return_the_app(): void
    {
        foreach (['/', '/store?q=cyber', '/product/12', '/cart', '/orders'] as $url) {
            $this->get($url)
                ->assertOk()
                ->assertHeader('Content-Type', 'text/html; charset=UTF-8')
                ->assertSee('<div id="root"></div>', false);
        }
    }

    public function test_unknown_api_urls_stay_json_404s(): void
    {
        $this->getJson('/api/does-not-exist')->assertNotFound()->assertJsonStructure(['message']);
        $this->get('/api/does-not-exist')->assertNotFound()->assertDontSee('<div id="root">', false);
    }

    public function test_api_routes_still_work(): void
    {
        $this->getJson('/api/health')->assertOk()->assertExactJson(['status' => 'ok']);
    }

    public function test_without_a_frontend_build_pages_are_404(): void
    {
        @unlink($this->index);

        $this->get('/store')->assertNotFound();
    }
}
