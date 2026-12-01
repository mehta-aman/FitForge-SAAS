<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePackageRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (!$user) {
            return false;
        }

        // Super Admin requires an active, unexpired audited support session
        if ($user->isSuperAdmin()) {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;
            return !empty($sessionGymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);
        }

        // Gym Owner or authorized staff with manage permissions
        return $user->can('manage_plans') || $user->can('manage packages') || $user->isOwner();
    }

    public function rules(): array
    {
        return [
            'package_name' => 'required|string|max:150',
            'package_type' => 'required|string|max:50',
            'duration_days' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
            'description' => 'nullable|string',
            'category_id' => 'nullable|exists:categories,id',
        ];
    }
}
