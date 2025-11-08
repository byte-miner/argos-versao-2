<?php

namespace App\Services;

use App\Models\Task;
use App\Models\TaskAccessRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Schema;

class TaskAccessService
{
    /**
     * Applies visibility constraints to the provided query so it only returns tasks the user can list.
     */
    public function applyVisibilityConstraints(Builder $query, User $user): Builder
    {
        $query->where('tenant_id', $user->tenant_id);

        if ($user->role === User::ROLE_ADMIN) {
            return $query;
        }

        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        return $query->where(function (Builder $builder) use ($user, $hasPublicColumn) {
            $builder->where('assignee_id', $user->id);

            if ($hasPublicColumn) {
                $builder->orWhere('is_public', true);
            }

            $builder->orWhereHas('accessRequests', function (Builder $accessQuery) use ($user) {
                $accessQuery
                    ->where('requester_id', $user->id)
                    ->where('status', TaskAccessRequest::STATUS_APPROVED);
            });
        });
    }

    /**
     * Verifies if the user can view a specific task.
     */
    public function userCanAccessTask(User $user, Task $task): bool
    {
        if ($task->tenant_id !== $user->tenant_id) {
            return false;
        }

        if ($user->role === User::ROLE_ADMIN) {
            return true;
        }

        if ($task->assignee_id && (int) $task->assignee_id === $user->id) {
            return true;
        }

        if (Schema::hasColumn('tasks', 'is_public') && $task->is_public) {
            return true;
        }

        return $task->accessRequests()
            ->where('requester_id', $user->id)
            ->where('status', TaskAccessRequest::STATUS_APPROVED)
            ->exists();
    }

    /**
     * Determines whether the user can approve or deny access requests for the task.
     */
    public function userCanManageAccess(User $user, Task $task): bool
    {
        if ($task->tenant_id !== $user->tenant_id) {
            return false;
        }

        if ($user->role === User::ROLE_ADMIN) {
            return true;
        }

        return $task->assignee_id && (int) $task->assignee_id === $user->id;
    }
}
