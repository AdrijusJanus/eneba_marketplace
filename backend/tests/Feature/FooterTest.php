<?php

namespace Tests\Feature;

use Tests\TestCase;

class FooterTest extends TestCase
{
    public function test_footer_returns_configured_links_in_order(): void
    {
        config(['navigation.footer' => [
            ['key' => 'faq', 'label' => 'FAQ', 'url' => '/faq'],
            ['key' => 'about', 'label' => 'About us', 'url' => '/about'],
        ]]);

        $this->getJson('/api/footer')
            ->assertOk()
            ->assertExactJson(['links' => [
                ['key' => 'faq', 'label' => 'FAQ', 'url' => '/faq'],
                ['key' => 'about', 'label' => 'About us', 'url' => '/about'],
            ]]);
    }

    public function test_default_footer_contains_the_five_site_links(): void
    {
        $this->getJson('/api/footer')
            ->assertOk()
            ->assertJsonPath('links.*.label', [
                'About us', 'Contact us', 'FAQ', 'Terms and Conditions', 'Privacy notice',
            ]);
    }
}
