<?php

/*
 * The public demo (deploy/README.md). With DEMO_MODE on, App\Http\Middleware\DemoMode lets through only the writes
 * listed in "writes", so nobody can leave a name, an address or a password; app:reset-demo empties the database every
 * night. "cities" are the GeoNames ids of the cities a guest starts with: Rzeszów, London and Reykjavik. DEMO_INDEX
 * lets search engines in.
 */
return [
    'enabled' => (bool) env('DEMO_MODE', false),
    'index' => (bool) env('DEMO_INDEX', false),
    'cities' => [759734, 2643743, 3413829],
    'writes' => ['demo.login', 'logout', 'weather.here', 'cities.add', 'cities.remove'],
];
