<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Banks offered at checkout
    |--------------------------------------------------------------------------
    |
    | Shown in this order. "key" is what the frontend sends back. Payments are
    | simulated: no bank is contacted.
    |
    */

    'banks' => [
        ['key' => 'swedbank', 'name' => 'Swedbank'],
        ['key' => 'seb', 'name' => 'SEB'],
        ['key' => 'luminor', 'name' => 'Luminor'],
        ['key' => 'siauliu-bankas', 'name' => 'Šiaulių bankas'],
        ['key' => 'citadele', 'name' => 'Citadele'],
        ['key' => 'medicinos-bankas', 'name' => 'Medicinos bankas'],
        ['key' => 'revolut', 'name' => 'Revolut'],
    ],

];
