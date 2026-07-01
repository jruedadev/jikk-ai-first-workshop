<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookmarkController;
use App\Http\Controllers\Api\ConvocatoriaController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::middleware('jwt.auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

// ponytail: convocatorias are public — no auth required for browsing
Route::get('convocatorias', [ConvocatoriaController::class, 'index']);
Route::get('convocatorias/{id}', [ConvocatoriaController::class, 'show']);

Route::middleware('jwt.auth')->prefix('bookmarks')->group(function () {
    Route::get('/', [BookmarkController::class, 'index']);
    Route::post('/', [BookmarkController::class, 'store']);
    Route::get('check/{convocatoriaId}', [BookmarkController::class, 'check']);
    Route::delete('{convocatoriaId}', [BookmarkController::class, 'destroy']);
});
