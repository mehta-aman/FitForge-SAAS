<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\GymApplication;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class GymActivationService
{
    /**
     * Execute the 13-step atomic transactional onboarding engine for a prospective gym.
     */
    public function activateFromApplication(GymApplication $application, User $adminUser, ?string $overridePlanCode = null): array
    {
        return DB::transaction(function () use ($application, $adminUser, $overridePlanCode) {
            // 1. Eligibility Check
            if ($application->application_status === 'approved' && $application->created_gym_id) {
                $existingGym = Gym::find($application->created_gym_id);
                if ($existingGym && $existingGym->status === 'active') {
                    return [
                        'success' => true,
                        'gym' => $existingGym,
                        'message' => 'Gym organization is already activated.',
                    ];
                }
            }

            // 2. Validate SaaS Plan
            $planCode = $overridePlanCode ?? ($application->saasPlan?->code ?? 'pro');
            $plan = SaasPlan::where('code', $planCode)->first() ?? SaasPlan::firstOrFail();

            // 3. Resolve or Create Owner User
            $ownerEmail = strtolower(trim($application->owner_email));
            $owner = User::where('email', $ownerEmail)->first();

            if (!$owner) {
                $owner = User::create([
                    'name' => $application->owner_name,
                    'email' => $ownerEmail,
                    'phone' => $application->owner_phone,
                    'role' => 'owner',
                    'status' => 'active',
                    'approval_status' => 'approved',
                    'password' => Hash::make(Str::random(16)), // Randomized temporary credentials
                ]);
            } else {
                $owner->update([
                    'status' => 'active',
                    'approval_status' => 'approved',
                ]);
            }

            // 4. Create or Transition Gym Tenant Record
            $slug = Str::slug($application->slug ?: $application->gym_name);
            $qrToken = 'GYM-QR-' . strtoupper($slug) . '-' . strtoupper(Str::random(6));

            $gym = Gym::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $application->gym_name,
                    'business_type' => $application->business_type ?? 'fitness_club',
                    'owner_id' => $owner->id,
                    'address' => $application->address,
                    'city' => $application->city,
                    'state' => $application->state,
                    'phone' => $application->owner_phone,
                    'email' => $application->owner_email,
                    'status' => 'active',
                    'qr_token' => $qrToken,
                    'currency_symbol' => $application->currency === 'INR' ? '₹' : '$',
                    'currency' => $application->currency ?? 'INR',
                    'settings' => [
                        'plan' => $plan->code,
                        'plan_name' => $plan->name,
                        'max_members' => $plan->max_members,
                        'max_staff' => $plan->max_staff,
                        'storage_limit_mb' => $plan->storage_limit_mb,
                        'has_ai_coach' => $plan->has_ai_coach,
                        'has_custom_domain' => $plan->has_custom_domain,
                        'has_webrtc_kiosk' => $plan->has_webrtc_kiosk,
                        'has_api_access' => $plan->has_api_access,
                        'activated_at' => now()->toIso8601String(),
                    ],
                ]
            );

            // 5. Link Owner to Gym
            if ($owner->gym_id === null) {
                $owner->update(['gym_id' => $gym->id]);
            }

            // 6. Pivot Authorization
            DB::table('gym_user')->updateOrInsert(
                ['gym_id' => $gym->id, 'user_id' => $owner->id],
                [
                    'role' => 'owner',
                    'status' => 'approved',
                    'joined_at' => now(),
                    'updated_at' => now(),
                ]
            );

            // 7. Provision SaaS Subscription
            $subCode = 'SUB-' . strtoupper($slug) . '-' . strtoupper(Str::random(6));
            $durationMonths = $application->billing_cycle === 'annual' ? 12 : 1;

            $subscription = SaasSubscription::updateOrCreate(
                ['gym_id' => $gym->id],
                [
                    'saas_plan_id' => $plan->id,
                    'subscription_code' => $subCode,
                    'billing_interval' => $application->billing_cycle ?? 'monthly',
                    'status' => 'active',
                    'starts_at' => now()->toDateString(),
                    'current_period_starts_at' => now()->toDateString(),
                    'current_period_ends_at' => now()->addMonths($durationMonths)->toDateString(),
                    'custom_monthly_price' => $application->quoted_price ?: $plan->price_monthly,
                    'assigned_by_user_id' => $adminUser->id,
                ]
            );

            // 8. Generate SaaS Invoice
            $invoiceNumber = 'INV-FF-' . date('Ymd') . '-' . strtoupper(Str::random(4));
            $invoice = SaasInvoice::create([
                'invoice_number' => $invoiceNumber,
                'gym_id' => $gym->id,
                'saas_subscription_id' => $subscription->id,
                'billing_period_start' => now()->toDateString(),
                'billing_period_end' => now()->addMonths($durationMonths)->toDateString(),
                'subtotal' => $application->quoted_price ?: $plan->price_monthly,
                'discount_amount' => 0.00,
                'tax_amount' => 0.00,
                'total_amount' => $application->quoted_price ?: $plan->price_monthly,
                'paid_amount' => $application->quoted_price ?: $plan->price_monthly,
                'due_date' => now()->toDateString(),
                'status' => 'paid',
                'notes' => "Commercial onboarding activation via application #{$application->id}",
            ]);

            // 9. Associate SaaS Payment
            $paymentRef = 'PAY-ACT-' . date('Ymd') . '-' . strtoupper(Str::random(6));
            SaasPayment::create([
                'payment_reference' => $paymentRef,
                'gym_id' => $gym->id,
                'saas_invoice_id' => $invoice->id,
                'amount' => $invoice->total_amount,
                'payment_method' => $application->payment_method ?: 'Bank Transfer',
                'transaction_id' => $application->transaction_reference ?: ('ACT-' . rand(100000, 999999)),
                'payment_date' => now(),
                'status' => 'verified',
                'recorded_by_user_id' => $adminUser->id,
                'verified_by_user_id' => $adminUser->id,
                'notes' => 'Verified by Super Admin during application approval',
            ]);

            // 10. Provision Spatie RBAC Team Roles
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
            }
            rescue(function () use ($gym) {
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_owner', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_manager', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
            });

            // 11. Update Application Record
            $application->update([
                'application_status' => 'approved',
                'payment_status' => 'paid',
                'verified_by_user_id' => $adminUser->id,
                'created_gym_id' => $gym->id,
                'created_owner_id' => $owner->id,
                'reviewed_at' => now(),
            ]);

            // 12. Immutable Audit Log Entry
            PlatformAuditService::log(
                action: 'tenant.activated_from_application',
                gymId: $gym->id,
                entity: $gym,
                newValues: [
                    'application_id' => $application->id,
                    'plan' => $plan->code,
                    'owner_email' => $owner->email,
                ],
                reason: "Super Admin approved application #{$application->id} and activated tenant {$gym->name}"
            );

            return [
                'success' => true,
                'gym' => $gym,
                'owner' => $owner,
                'subscription' => $subscription,
                'message' => "Gym '{$gym->name}' successfully activated on '{$plan->name}' tier.",
            ];
        });
    }
}
