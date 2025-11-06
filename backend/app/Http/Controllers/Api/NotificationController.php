<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notifications = AppNotification::where('tenant_id', $request->user()->tenant_id)
            ->where('user_id', $request->user()->id)
            ->orderByDesc('timestamp')
            ->get()
            ->map(fn (AppNotification $notification) => $this->transform($notification));

        return response()->json($notifications);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'max:50'],
            'message' => ['required', 'string'],
            'related_case' => ['nullable', 'string', 'max:255'],
            'timestamp' => ['nullable', 'date'],
            'action_url' => ['nullable', 'string', 'max:2048'],
        ]);

        $attributes = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'user_id' => $request->user()->id,
            'type' => $data['type'],
            'message' => $data['message'],
            'timestamp' => isset($data['timestamp']) ? Carbon::parse($data['timestamp']) : now(),
            'read' => false,
            'related_case' => $data['related_case'] ?? null,
        ];

        if (Schema::hasColumn('app_notifications', 'action_url')) {
            $attributes['action_url'] = $data['action_url'] ?? null;
        }

        $notification = AppNotification::create($attributes);

        return response()->json($this->transform($notification->refresh()), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $notification = $this->findForTenant($request->user()->tenant_id, $id, $request->user()->id);

        $data = $request->validate([
            'read' => ['sometimes', 'boolean'],
            'message' => ['sometimes', 'string'],
            'action_url' => ['sometimes', 'nullable', 'string', 'max:2048'],
        ]);

        if (! Schema::hasColumn('app_notifications', 'action_url')) {
            unset($data['action_url']);
        }

        $notification->fill($data);
        if (array_key_exists('read', $data)) {
            $notification->timestamp = $notification->timestamp ?? now();
        }
        $notification->save();

        return response()->json($this->transform($notification->refresh()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $notification = $this->findForTenant($request->user()->tenant_id, $id, $request->user()->id);
        $notification->delete();

        return response()->json(['message' => 'Notification removed']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        AppNotification::where('tenant_id', $request->user()->tenant_id)
            ->where('user_id', $request->user()->id)
            ->where('read', false)
            ->update(['read' => true]);

        return response()->json(['message' => 'All notifications marked as read']);
    }

    private function findForTenant(string $tenantId, string $notificationId, int $userId): AppNotification
    {
        return AppNotification::where('tenant_id', $tenantId)
            ->where('user_id', $userId)
            ->where('id', $notificationId)
            ->firstOrFail();
    }

    private function transform(AppNotification $notification): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->type,
            'message' => $notification->message,
            'timestamp' => optional($notification->timestamp)->toIso8601String(),
            'read' => (bool) $notification->read,
            'relatedCase' => $notification->related_case,
            'actionUrl' => $notification->action_url,
        ];
    }
}
