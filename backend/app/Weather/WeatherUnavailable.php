<?php

namespace App\Weather;

use RuntimeException;

/** The weather service did not answer, refused the key, or the daily limit is used up. The API answers 503. */
class WeatherUnavailable extends RuntimeException {}
