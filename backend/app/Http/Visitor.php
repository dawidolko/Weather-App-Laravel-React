<?php

namespace App\Http;

/**
 * Who is counted as one visitor: the address of the request or, for IPv6, its
 * first 64 bits, because one connection has all the rest to itself.
 */
class Visitor
{
    public static function address(): string
    {
        $address = (string) request()->ip();
        $packed = $address === '' ? false : inet_pton($address);

        return $packed !== false && strlen($packed) === 16 ? bin2hex(substr($packed, 0, 8)) : $address;
    }
}
