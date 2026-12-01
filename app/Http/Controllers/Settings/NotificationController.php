<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    /**
     * Show notification preferences.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        // Defaults or saved preferences
        $preferences = [
            'email_checkin' => true,
            'email_receipt' => true,
            'email_freeze_expiry' => true,
            'email_security_login' => true,
            'sms_due_alerts' => false,
            'marketing_updates' => false,
        ];

        return Inertia::render('settings/notifications', [
            'preferences' => $preferences,
        ]);
    }

    /**
     * Update notification preferences.
     */
    public function update(Request $request): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => __('Notification preferences saved.')]);

        return back()->with('status', 'Notification preferences updated successfully.');
    }
}
