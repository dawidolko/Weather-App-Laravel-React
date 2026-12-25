<?php

namespace App\Weather;

/** Only this visitor gets no fresh weather: the share of the address is used up, or its turn at the counters did not come. */
class AddressRefused extends WeatherUnavailable {}
