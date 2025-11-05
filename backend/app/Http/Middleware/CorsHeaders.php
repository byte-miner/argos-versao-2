<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CorsHeaders
{
    /**
     * Handle an incoming request and append CORS headers when the origin is trusted.
     */
    public function handle(Request $request, Closure $next)
    {
        $allowedOrigins = array_filter([
            config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')),
            env('FRONTEND_URL_ALT', 'http://127.0.0.1:5173'),
            env('PRODUCTION_FRONTEND_URL', 'https://app.fernandokerber.com'),
        ]);

        $origin = $request->headers->get('Origin');
        $matchedOrigin = $origin && in_array($origin, $allowedOrigins, true) ? $origin : null;

        $headers = [
            'Access-Control-Allow-Origin' => $matchedOrigin,
            'Access-Control-Allow-Credentials' => $matchedOrigin ? 'true' : null,
            'Access-Control-Allow-Methods' => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers' => $request->headers->get('Access-Control-Request-Headers', 'Origin, Content-Type, Accept, Authorization, X-Requested-With'),
        ];

        if ($request->getMethod() === 'OPTIONS') {
            return response('', 204)->withHeaders(array_filter($headers));
        }

        $response = $next($request);

        foreach (array_filter($headers) as $key => $value) {
            $response->headers->set($key, $value);
        }

        return $response;
    }
}
