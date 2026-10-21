<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        $user = $request->user();

        $targetRoute = ($user && $user->isAdmin()) ? 'admin.dashboard' : 'participant.dashboard';
        $redirect = redirect()->route($targetRoute);

        if ($request->has('verified') || $request->session()->has('status') || $request->session()->has('success')) {
            $statusMessage = $request->session()->get('status')
                ?? $request->session()->get('success')
                ?? 'Email verified successfully. Welcome to EventSphere!';

            $redirect->with('status', $statusMessage)
                ->with('success', $statusMessage);
        }

        return $redirect;
    }
}
