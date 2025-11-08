<?php

use App\Http\Controllers\Api\AgendaEventController;
use App\Http\Controllers\Api\AtendimentoController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CaseController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\ContactNoteController;
use App\Http\Controllers\Api\DocumentTemplateController;
use App\Http\Controllers\Api\FinancialTransactionController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\UiCampaignController;
use App\Http\Controllers\Api\UiCampaignEventController;
use App\Http\Controllers\Api\UiContentController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TaskAccessRequestController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\TenantController;
use App\Http\Controllers\Api\AuditLogController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/remember', [AuthController::class, 'remember']);

Route::middleware('auth:api')->group(function () {
    Route::get('/user', [AuthController::class, 'profile']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/users/options', [UserController::class, 'options']);

    Route::apiResource('cases', CaseController::class);
    Route::apiResource('tasks', TaskController::class);
    Route::get('tasks/{taskId}/access-requests/status', [TaskAccessRequestController::class, 'status']);
    Route::get('tasks/{taskId}/access-requests', [TaskAccessRequestController::class, 'index']);
    Route::post('tasks/{taskId}/access-requests', [TaskAccessRequestController::class, 'store']);
    Route::post('tasks/{taskId}/access-requests/{accessRequestId}/{decision}', [TaskAccessRequestController::class, 'decide'])
        ->whereIn('decision', ['approve', 'deny']);
    Route::apiResource('contacts', ContactController::class);
    Route::get('contacts/{contact}/notes', [ContactNoteController::class, 'index']);
    Route::post('contacts/{contact}/notes', [ContactNoteController::class, 'store']);
    Route::delete('contact-notes/{note}', [ContactNoteController::class, 'destroy']);
    Route::apiResource('financial-transactions', FinancialTransactionController::class);
    Route::apiResource('agenda-events', AgendaEventController::class);
    Route::apiResource('attendimentos', AtendimentoController::class);
    Route::apiResource('document-templates', DocumentTemplateController::class);
    Route::pattern('commentable', 'tasks|cases|contacts|attendimentos');
    Route::get('/{commentable}/{id}/comments', [CommentController::class, 'index']);
    Route::post('/{commentable}/{id}/comments', [CommentController::class, 'store']);
    Route::put('/comments/{comment}', [CommentController::class, 'update']);
    Route::post('/comments/{comment}/react', [CommentController::class, 'react']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications', [NotificationController::class, 'store']);
    Route::patch('/notifications/{notification}', [NotificationController::class, 'update']);
    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllRead']);

    Route::get('/ui/content', [UiContentController::class, 'index']);
    Route::get('/ui/version', [UiContentController::class, 'version']);
    Route::post('/ui/events', [UiCampaignEventController::class, 'store']);

    Route::middleware('role:administrador')->group(function () {
        Route::get('/audit-logs', [AuditLogController::class, 'index']);
        Route::apiResource('users', UserController::class)->except(['show']);
        Route::apiResource('tenants', TenantController::class)->except(['show']);
        Route::apiResource('ui-campaigns', UiCampaignController::class);
        Route::post('ui-campaigns/{ui_campaign}/duplicate', [UiCampaignController::class, 'duplicate']);
        Route::post('ui-campaigns/{ui_campaign}/toggle', [UiCampaignController::class, 'toggle']);
    });
});
