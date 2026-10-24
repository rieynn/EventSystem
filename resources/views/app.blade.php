<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Apply the stored theme before the page can paint. --}}
        <script>
            (function() {
                const storedAppearance = localStorage.getItem('appearance');
                const serverAppearance = @js($appearance ?? 'system');
                const appearance = storedAppearance ?? serverAppearance;
                const initialAppearance =
                    storedAppearance === null && appearance === 'system'
                        ? 'dark'
                        : appearance;

                if (storedAppearance === null) {
                    localStorage.setItem('appearance', initialAppearance);
                }

                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                const isDark =
                    initialAppearance === 'dark' ||
                    (initialAppearance === 'system' && prefersDark);

                document.documentElement.classList.toggle('dark', isDark);
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: #0c101c;
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
