<?php

namespace Tests\Feature;

use Tests\TestCase;

class LocaleTest extends TestCase
{
    public function test_locale_returns_configured_country_and_currency(): void
    {
        config([
            'marketplace.country' => 'DE',
            'marketplace.currency' => 'EUR',
            'marketplace.flag_url' => 'https://flags.test/{code}.svg',
        ]);

        $this->getJson('/api/locale')
            ->assertOk()
            ->assertExactJson([
                'country' => ['code' => 'DE', 'flag_url' => 'https://flags.test/de.svg'],
                'currency' => ['code' => 'EUR'],
            ]);
    }
}
