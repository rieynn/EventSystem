<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Passkeys\Contracts\PasskeyLoginResponse as PasskeyLoginResponseContract;
use Symfony\Component\HttpFoundation\Response;

class PasskeyLoginResponse implements PasskeyLoginResponseContract
{
    public function toResponse($request): Response
    {
        $user = $request->user();

        if ($user?->status !== 'active') {
            Auth::guard(config('fortify.guard'))->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            $message = $user?->accessStatusMessage() ?? 'This account is not active.';

            return $request->wantsJson()
                ? new JsonResponse(['message' => $message], 403)
                : redirect()->route('login')->with('accountNotice', $message);
        }

        if ($request->wantsJson()) {
            return new JsonResponse([
                'redirect' => redirect()->intended(config('passkeys.redirect', '/'))->getTargetUrl(),
            ]);
        }

        return redirect()->intended(config('passkeys.redirect', '/'));
    }
}
