<?php

namespace App\Weather;

use RuntimeException;

/** The weather service did not answer, refused the key, or the daily limit is used up. The API answers 503 with the message. */
class WeatherUnavailable extends RuntimeException
{
    public function __construct(string $message = 'The weather service does not answer. Try again in a few minutes.')
    {
        parent::__construct($message);
    }
}
