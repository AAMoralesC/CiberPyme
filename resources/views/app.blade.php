<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  

  <link rel="icon" type="image/png" href="/images/logo.png">




  <title>{{ config('app.name','Laravel') }}</title>

  @viteReactRefresh                      {{-- 👈 necesario en dev --}}
  @vite(['resources/js/app.tsx'])
  <link rel="stylesheet" href="{{ asset('css/landing.css') }}">
  @inertiaHead
</head>
<body class="bg-light">
  @inertia
</body>
</html>

