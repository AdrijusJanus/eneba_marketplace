<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Storefront locale
    |--------------------------------------------------------------------------
    |
    | The country (ISO 3166-1 alpha-2) and currency (ISO 4217) the storefront
    | shows prices in. The header displays these and every price uses the
    | currency.
    |
    */

    'country' => strtoupper(env('MARKETPLACE_COUNTRY', 'LT')),

    'currency' => strtoupper(env('MARKETPLACE_CURRENCY', 'EUR')),

    /*
    | URL pattern for country flag images; {code} is the lowercase country code.
    */

    'flag_url' => env('MARKETPLACE_FLAG_URL', 'https://flagcdn.com/{code}.svg'),

];
