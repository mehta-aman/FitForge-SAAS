<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Services\LoginGreetingService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $gym = $user->gym ?? ($user->ownedGyms()->first() ?? null);

        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'profileUser' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'phone' => $user->phone,
                'gender' => $user->gender,
                'birthdate' => $user->birthdate,
                'avatar_url' => $user->avatar_url,
                'email_verified_at' => $user->email_verified_at,
                'gym' => $gym ? [
                    'id' => $gym->id,
                    'name' => $gym->name,
                    'slug' => $gym->slug,
                    'currency_symbol' => $gym->currency_symbol,
                ] : null,
            ],
            'memberProfile' => $user->memberProfile ? [
                'member_code' => $user->memberProfile->member_code,
                'first_name' => $user->memberProfile->first_name,
                'last_name' => $user->memberProfile->last_name,
                'emergency_contact_name' => $user->memberProfile->emergency_contact_name,
                'emergency_contact_phone' => $user->memberProfile->emergency_contact_phone,
                'fitness_goals' => $user->memberProfile->fitness_goals,
                'activity_level' => $user->memberProfile->activity_level,
                'unit_preference' => $user->memberProfile->unit_preference,
                'medical_conditions' => $user->memberProfile->medical_conditions,
                'height' => $user->memberProfile->height,
                'weight' => $user->memberProfile->weight,
                'target_weight' => $user->memberProfile->target_weight,
                'target_date' => $user->memberProfile->target_date ? Carbon::parse($user->memberProfile->target_date)->format('Y-m-d') : null,
                'city' => $user->memberProfile->city,
                'state' => $user->memberProfile->state,
                'address' => $user->memberProfile->address,
                'date_of_birth' => $user->memberProfile->date_of_birth ? Carbon::parse($user->memberProfile->date_of_birth)->format('Y-m-d') : null,
                'gender' => $user->memberProfile->gender,
                'qr_checkin_token' => $user->memberProfile->qr_checkin_token,
            ] : null,
            'employeeProfile' => $user->employeeProfile ? [
                'job_title' => $user->employeeProfile->job_title,
                'specialization' => $user->employeeProfile->specialization,
                'bio' => $user->employeeProfile->bio,
                'hourly_rate' => (float) $user->employeeProfile->hourly_rate,
            ] : null,
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $birthdate = $validated['birthdate'] ?? ($validated['date_of_birth'] ?? null);
        $gender = isset($validated['gender']) ? strtolower($validated['gender']) : null;

        // Resolve first and last names
        $firstName = $validated['first_name'] ?? null;
        $lastName = $validated['last_name'] ?? null;
        $name = $validated['name'] ?? null;

        if (! $name && $firstName) {
            $name = trim($firstName.' '.($lastName ?? ''));
        } elseif ($name && ! $firstName) {
            $parts = explode(' ', trim($name), 2);
            $firstName = $parts[0] ?? null;
            $lastName = $parts[1] ?? null;
        }

        // Handle Avatar upload if image file provided
        if ($request->hasFile('avatar')) {
            $file = $request->file('avatar');
            $path = $file->store('avatars', 'public');
            $user->avatar_url = Storage::url($path);
        } elseif (! empty($validated['avatar_url'])) {
            $user->avatar_url = $validated['avatar_url'];
        }

        $user->fill([
            'name' => $name ?? $user->name,
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'gender' => $gender,
            'birthdate' => $birthdate,
        ]);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        // Normalize unit preference
        $unitPref = 'metric';
        if (! empty($validated['unit_preference'])) {
            $unitPref = str_contains(strtolower($validated['unit_preference']), 'imperial') ? 'imperial' : 'metric';
        }

        // Sync athlete profile telemetry if member or valid gym context exists
        $targetGymId = $user->memberProfile?->gym_id ?? ($user->gym_id ?? Gym::first()?->id);
        if ($targetGymId && ($user->memberProfile || in_array($user->role, ['member', 'athlete'], true))) {
            $user->memberProfile()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'gym_id' => $targetGymId,
                    'member_code' => $user->memberProfile?->member_code ?: MemberProfile::generateUniqueMemberCode($targetGymId),
                    'qr_checkin_token' => $user->memberProfile?->qr_checkin_token ?? ('QR-'.strtoupper(Str::random(12))),
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'emergency_contact_name' => $validated['emergency_contact_name'] ?? null,
                    'emergency_contact_phone' => $validated['emergency_contact_phone'] ?? null,
                    'fitness_goals' => $validated['fitness_goals'] ?? null,
                    'activity_level' => $validated['activity_level'] ?? null,
                    'unit_preference' => $unitPref,
                    'medical_conditions' => $validated['medical_conditions'] ?? null,
                    'height' => $validated['height'] ?? null,
                    'weight' => $validated['weight'] ?? null,
                    'target_weight' => $validated['target_weight'] ?? null,
                    'target_date' => $validated['target_date'] ?? null,
                    'city' => $validated['city'] ?? null,
                    'state' => $validated['state'] ?? null,
                    'address' => $validated['address'] ?? null,
                    'date_of_birth' => $birthdate,
                    'gender' => $gender,
                ]
            );
        }

        // Sync coach profile telemetry if trainer or staff
        if ($user->employeeProfile || in_array($user->role, ['trainer', 'coach', 'staff', 'manager'], true)) {
            $user->employeeProfile()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'gym_id' => $user->gym_id ?? 1,
                    'job_title' => $validated['job_title'] ?? null,
                    'specialization' => $validated['specialization'] ?? null,
                    'bio' => $validated['bio'] ?? null,
                ]
            );
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated successfully.')]);

        if ($redirectTo = $request->input('redirect_to')) {
            return redirect($redirectTo)->with('status', 'profile-updated');
        }

        $referer = $request->header('referer');
        if ($referer && str_contains($referer, 'workspace/member')) {
            return redirect($referer)->with('status', 'profile-updated');
        }

        return to_route('profile.edit');
    }

    /**
     * Quick-save the authenticated user's birthday on users.birthdate (and sync MemberProfile).
     */
    public function updateBirthdate(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'birthdate' => ['required', 'date', 'before:today'],
        ]);

        $user->update([
            'birthdate' => $validated['birthdate'],
        ]);

        MemberProfile::withoutTenant()
            ->where('user_id', $user->id)
            ->update(['date_of_birth' => $validated['birthdate']]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Birthdate saved successfully.')]);

        return redirect()->back()->with('status', 'birthdate-updated');
    }

    /**
     * Dismiss the pending sign-in welcome/daily briefing window for the current session.
     */
    public function dismissGreeting(Request $request): RedirectResponse|JsonResponse
    {
        app(LoginGreetingService::class)->dismissPendingGreeting();

        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return redirect()->back();
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
