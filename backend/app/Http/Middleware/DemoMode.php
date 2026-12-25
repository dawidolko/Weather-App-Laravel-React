<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps the public demo harmless (config/demo.php). Every write that is not on
 * the list is refused, so registration, signing in with an address and the
 * account settings are closed and no personal data is kept. The list names
 * what is allowed, so a new form is closed until someone opens it. Search
 * engines are kept out until DEMO_INDEX is on. Outside the demo it does
 * nothing.
 */
class DemoMode
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('demo.enabled')) {
            return $next($request);
        }

        $allowed = $request->isMethodSafe() || $request->routeIs(...config('demo.writes'));
        $response = $allowed ? $next($request) : response()->json(['message' => 'This is switched off in the demo.'], 403);

        if (! config('demo.index')) {
            $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        }

        return $response;
    }
}
