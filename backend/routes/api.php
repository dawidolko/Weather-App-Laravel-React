<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DemoController;
use App\Http\Controllers\UserCityController;
use App\Http\Controllers\WeatherController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:sign-in')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/demo/login', [DemoController::class, 'login'])->middleware('throttle:demo-guests')->name('demo.login');
});

Route::get('/places', [WeatherController::class, 'places'])->middleware('throttle:places');

Route::middleware('throttle:weather')->group(function () {
    Route::get('/weather', [WeatherController::class, 'searchCity']);
    Route::get('/weather/city/{id}', [WeatherController::class, 'city'])->whereNumber('id');
    Route::get('/weather/forecast', [WeatherController::class, 'forecast']);
    Route::post('/weather/here', [WeatherController::class, 'here'])->name('weather.here');
});

Route::middleware(['auth:sanctum', 'throttle:weather'])->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::post('/user/update', [AuthController::class, 'updateUser'])->middleware('throttle:sign-in');
    Route::post('/user/add-city', [UserCityController::class, 'addCity'])->name('cities.add');
    Route::post('/user/remove-city', [UserCityController::class, 'removeCity'])->name('cities.remove');
    Route::get('/user/cities', [UserCityController::class, 'getUserCities']);
    Route::get('/user/update-weather', [UserCityController::class, 'updateWeatherData']);
    Route::get('/city-history/{cityId}', [UserCityController::class, 'getCityHistory'])->whereNumber('cityId');
});
