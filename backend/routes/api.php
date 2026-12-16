<?php

use App\Http\Controllers\Api\PosController;
use Illuminate\Support\Facades\Route;

Route::get('/pos/catalog', [PosController::class, 'catalog']);
Route::post('/pos/checkout', [PosController::class, 'checkout']);
