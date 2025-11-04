<?php

use App\Http\Controllers\Api\AgendaEventController;
use App\Http\Controllers\Api\AtendimentoController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CaseController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\ContactNoteController;
use App\Http\Controllers\Api\DocumentTemplateController;
use App\Http\Controllers\Api\FinancialTransactionController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::get('/sanctum/csrf-cookie', [AuthController::class, 'csrf']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:api')->group(function () {
    Route::get('/user', [AuthController::class, 'profile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::apiResource('cases', CaseController::class);
    Route::apiResource('tasks', TaskController::class);
    Route::apiResource('contacts', ContactController::class);
    Route::get('contacts/{contact}/notes', [ContactNoteController::class, 'index']);
    Route::post('contacts/{contact}/notes', [ContactNoteController::class, 'store']);
    Route::delete('contact-notes/{note}', [ContactNoteController::class, 'destroy']);
    Route::apiResource('financial-transactions', FinancialTransactionController::class);
    Route::apiResource('agenda-events', AgendaEventController::class);
    Route::apiResource('attendimentos', AtendimentoController::class);
    Route::apiResource('document-templates', DocumentTemplateController::class);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications', [NotificationController::class, 'store']);
    Route::patch('/notifications/{notification}', [NotificationController::class, 'update']);
    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllRead']);
});
