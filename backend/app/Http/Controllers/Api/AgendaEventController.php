<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AgendaEvent;
use App\Models\LegalCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AgendaEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $events = AgendaEvent::with('legalCase')
            ->where('tenant_id', $request->user()->tenant_id)
            ->orderBy('start')
            ->get()
            ->map(fn (AgendaEvent $event) => $this->transform($event));

        return response()->json($events);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $event = AgendaEvent::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'title' => $data['title'],
            'start' => $data['start'],
            'end' => $data['end'],
            'type' => $data['type'],
            'case_id' => $data['case_id'],
            'description' => $data['description'],
            'assignee' => $data['assignee'],
        ]);

        return response()->json($this->transform($event->fresh('legalCase')), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $event = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($event));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $event = $this->findForTenant($request->user()->tenant_id, $id);
        $data = $this->validatePayload($request);

        $event->update($data);

        return response()->json($this->transform($event->fresh('legalCase')));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $event = $this->findForTenant($request->user()->tenant_id, $id);
        $event->delete();

        return response()->json(['message' => 'Event removed']);
    }

    private function validatePayload(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'start' => ['required', 'date'],
            'end' => ['required', 'date', 'after_or_equal:start'],
            'type' => ['required', 'in:Reunião,Audiência,Prazo,Pessoal'],
            'case_id' => ['nullable', 'uuid'],
            'description' => ['nullable', 'string'],
            'assignee' => ['required', 'string', 'max:255'],
        ]);

        if (! empty($data['case_id'])) {
            LegalCase::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $data['case_id'])
                ->firstOrFail();
        }

        return $data;
    }

    private function transform(AgendaEvent $event): array
    {
        return [
            'id' => $event->id,
            'title' => $event->title,
            'start' => $event->start->toIso8601String(),
            'end' => $event->end->toIso8601String(),
            'type' => $event->type,
            'relatedCase' => $event->legalCase?->title,
            'description' => $event->description,
            'assignee' => $event->assignee,
        ];
    }

    private function findForTenant(string $tenantId, string $id): AgendaEvent
    {
        return AgendaEvent::with('legalCase')
            ->where('tenant_id', $tenantId)
            ->where('id', $id)
            ->firstOrFail();
    }
}
