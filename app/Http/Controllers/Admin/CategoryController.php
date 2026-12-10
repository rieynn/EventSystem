<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('manage event categories') || $user->can('view events') || $user->can('manage events')),
            403,
            'Unauthorized to manage or view event categories.'
        );

        $categories = Event::distinct()->pluck('category')->filter()->values();

        return response()->json($categories);
    }
}
