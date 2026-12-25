<?php

return [

    /*
     * Where the weather comes from: "openweather" needs a free key of OpenWeather, "open-meteo" needs nothing. Without
     * WEATHER_PROVIDER a key decides. The daily limits keep Open-Meteo inside its free, non-commercial use of 10 000 requests: their sum has to
     * stay below it. The suggestions of the search field have a limit of their own, and one address gets a tenth.
     * "lock_wait" is how many seconds a request waits for its turn at the counters.
     */
    'weather' => [
        'provider' => env('WEATHER_PROVIDER') ?: (env('OPENWEATHER_API_KEY') ? 'openweather' : 'open-meteo'),
        'key' => env('OPENWEATHER_API_KEY'),
        'daily_limits' => [
            'weather' => (int) env('WEATHER_DAILY_LIMIT', 8000),
            'places' => (int) env('PLACES_DAILY_LIMIT', 1500),
        ],
        'address_limits' => [
            'weather' => (int) env('WEATHER_ADDRESS_LIMIT', 800),
            'places' => (int) env('PLACES_ADDRESS_LIMIT', 150),
        ],
        'lock_wait' => 2,
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
