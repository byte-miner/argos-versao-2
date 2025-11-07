<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UiCampaignResource;
use App\Models\UiCampaign;
use App\Models\UiContentVersion;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class UiCampaignController extends Controller
{
    public function index(Request $request)
    {
        $query = UiCampaign::query()
            ->withCount([
                'impressions as impressions_count',
                'clicks as clicks_count',
            ])
            ->orderByDesc('updated_at');

        if ($slot = $request->string('slot')->lower()->toString()) {
            $query->where('slot', $slot);
        }

        if (! is_null($request->get('active'))) {
            $query->where('is_active', filter_var($request->get('active'), FILTER_VALIDATE_BOOLEAN));
        }

        return UiCampaignResource::collection($query->paginate($request->integer('per_page', 25)));
    }

    public function store(Request $request)
    {
        $data = $this->validateData($request);

        $campaign = UiCampaign::create(array_merge($data, [
            'created_by' => Auth::id(),
            'updated_by' => Auth::id(),
        ]));

        UiContentVersion::bump();

        return new UiCampaignResource($campaign);
    }

    public function show(UiCampaign $uiCampaign)
    {
        $uiCampaign->loadCount([
            'impressions as impressions_count',
            'clicks as clicks_count',
        ]);

        return new UiCampaignResource($uiCampaign);
    }

    public function update(Request $request, UiCampaign $uiCampaign)
    {
        $data = $this->validateData($request, $uiCampaign->id);

        $uiCampaign->fill($data);
        $uiCampaign->updated_by = Auth::id();
        $uiCampaign->save();

        UiContentVersion::bump();

        return new UiCampaignResource($uiCampaign);
    }

    public function destroy(UiCampaign $uiCampaign): Response
    {
        $uiCampaign->delete();
        UiContentVersion::bump();

        return response()->noContent();
    }

    public function duplicate(UiCampaign $uiCampaign): UiCampaignResource
    {
        $copy = $uiCampaign->replicate([
            'created_at',
            'updated_at',
            'created_by',
            'updated_by',
        ]);

        $copy->id = null;
        $copy->name = $uiCampaign->name.' (cópia)';
        $copy->is_active = false;
        $copy->created_by = Auth::id();
        $copy->updated_by = Auth::id();
        $copy->starts_at = null;
        $copy->ends_at = null;
        $copy->save();

        UiContentVersion::bump();

        return new UiCampaignResource($copy);
    }

    public function toggle(Request $request, UiCampaign $uiCampaign): UiCampaignResource
    {
        $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $uiCampaign->is_active = (bool) $request->boolean('is_active');
        $uiCampaign->updated_by = Auth::id();
        $uiCampaign->save();

        UiContentVersion::bump();

        return new UiCampaignResource($uiCampaign);
    }

    protected function validateData(Request $request, ?string $id = null): array
    {
        $roles = User::ROLES;

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slot' => ['required', Rule::in(UiCampaign::SLOTS)],
            'content_type' => ['required', Rule::in(UiCampaign::CONTENT_TYPES)],
            'content' => ['nullable', 'string'],
            'layout_key' => ['nullable', 'string', 'max:120'],
            'layout_data' => ['nullable', 'array'],
            'capping' => ['required', Rule::in(UiCampaign::CAPPINGS)],
            'is_active' => ['sometimes', 'boolean'],
            'priority' => ['nullable', 'integer', 'between:-100,100'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'target_roles' => ['nullable', 'array'],
            'target_roles.*' => [Rule::in($roles)],
            'target_tenants' => ['nullable', 'array'],
            'target_tenants.*' => ['uuid', 'exists:tenants,id'],
        ]);

        if ($data['content_type'] === UiCampaign::CONTENT_LAYOUT) {
            $request->validate([
                'layout_key' => ['required', 'string', 'max:120'],
            ]);
            $data['layout_data'] = $data['layout_data'] ?? [];
        } else {
            $request->validate([
                'content' => ['required', 'string'],
            ]);
            $data['layout_key'] = null;
            $data['layout_data'] = null;
        }

        if ($data['content_type'] !== UiCampaign::CONTENT_LAYOUT && $data['content']) {
            $data['layout_key'] = null;
        }

        if (! isset($data['priority'])) {
            $data['priority'] = 0;
        }

        if (array_key_exists('target_roles', $data) && empty(array_filter($data['target_roles'] ?? []))) {
            $data['target_roles'] = null;
        }

        if (array_key_exists('target_tenants', $data) && empty(array_filter($data['target_tenants'] ?? []))) {
            $data['target_tenants'] = null;
        }

        return $data;
    }
}
