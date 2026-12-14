<?php

namespace App\Providers;

use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Auth::viaRequest('api-token', function (Request $request): ?User {
            $bearer = $request->bearerToken();

            if ($bearer === null || $bearer === '') {
                return null;
            }

            $token = ApiToken::findValid($bearer);

            if ($token === null) {
                return null;
            }

            $token->forceFill(['last_used_at' => now()])->save();

            return $token->user;
        });
    }
}
