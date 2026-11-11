<?php

namespace App\Modules\Membership\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use App\Modules\Membership\Exceptions\InitialPaymentThresholdException;
use App\Modules\Membership\Exceptions\MembershipAlreadyFrozenException;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Membership\Exceptions\MembershipNotFrozenException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MembershipLifecycleService
{
    /**
     * Renew a membership pass.
     * Implements Rule B (Chained Early Renewal Start-Date Logic) from legacy member-profile.php lines 77-94.
     */
    public function renew(
        User $user,
        Package $package,
        array $paymentData = [],
        ?User $actor = null,
        ?Gym $gym = null
    ): Booking {
        $gym = $gym ?? $package->gym ?? Gym::first();

        if (!$gym) {
            throw new MembershipLifecycleException('No valid gym tenant context found for membership renewal.');
        }

        return DB::transaction(function () use ($user, $package, $paymentData, $actor, $gym) {
            $today = Carbon::today()->toDateString();

            // Rule B: Check if member already has an active or scheduled pass valid in the future
            $curActive = Booking::where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->whereIn('status', ['active', 'scheduled'])
                ->whereDate('expire_date', '>=', $today)
                ->orderByDesc('expire_date')
                ->lockForUpdate()
                ->first();

            $totalAmount = (float) $package->price;
            $paidAmount = (float) ($paymentData['paid_amount'] ?? $totalAmount);
            $paymentMethod = $paymentData['payment_method'] ?? 'Cash';
            $balanceDue = max(0.0, round($totalAmount - $paidAmount, 2));
            $paymentStatus = $balanceDue <= 0.0 ? 'full' : ($paidAmount > 0.0 ? 'partial' : 'unpaid');

            // Evaluate Rule C (Initial Payment Threshold)
            $threshold = $this->evaluatePaymentThreshold($package, $paidAmount, $gym);

            if ($curActive) {
                // Chain renewal start date after existing pass expires (+1 day)
                $startDate = Carbon::parse($curActive->expire_date)->addDay()->toDateString();
                $expireDate = Carbon::parse($startDate)->addDays($package->duration_days)->toDateString();
                $status = 'scheduled';
                $notes = "Early renewal scheduled to activate on " . Carbon::parse($startDate)->format('d M Y') . " following pass #" . $curActive->booking_number;
            } else {
                $startDate = $today;
                $expireDate = Carbon::parse($startDate)->addDays($package->duration_days)->toDateString();
                $status = $threshold['eligible'] ? 'active' : 'pending';
                $notes = $threshold['eligible'] 
                    ? "Membership activated immediately." 
                    : "Membership pending: " . $threshold['message'];
            }

            $bookingNumber = 'BK-' . strtoupper(Str::random(8));

            $booking = Booking::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'package_id' => $package->id,
                'booking_number' => $bookingNumber,
                'status' => $status,
                'start_date' => $startDate,
                'expire_date' => $expireDate,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'balance_due' => $balanceDue,
                'payment_status' => $paymentStatus,
                'notes' => $notes,
            ]);

            // Record initial payment ledger entry if funds received
            if ($paidAmount > 0.0) {
                $receiptNo = 'REC-' . strtoupper(Str::random(8));
                Payment::create([
                    'gym_id' => $gym->id,
                    'booking_id' => $booking->id,
                    'user_id' => $user->id,
                    'receipt_no' => $receiptNo,
                    'amount' => $paidAmount,
                    'payment_method' => $paymentMethod,
                    'payment_date' => now(),
                    'note' => "Renewal initial payment for {$package->package_name}.",
                    'recorded_by_user_id' => $actor?->id ?? auth()->id(),
                ]);
            }

            // Audit log
            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => $actor?->id ?? $user->id,
                'action' => 'membership.renewed',
                'entity_type' => Booking::class,
                'entity_id' => $booking->id,
                'old_values' => $curActive ? ['active_booking_id' => $curActive->id, 'active_expiry' => $curActive->expire_date] : null,
                'new_values' => [
                    'booking_number' => $bookingNumber,
                    'package_id' => $package->id,
                    'status' => $status,
                    'start_date' => $startDate,
                    'expire_date' => $expireDate,
                    'paid_amount' => $paidAmount,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge CLI/Scheduler',
                'created_at' => now(),
            ]);

            return $booking;
        });
    }

    /**
     * Freeze an active membership pass.
     * Implements Rule A Freeze initiation from legacy member-profile.php lines 160-185.
     */
    public function freeze(
        Booking $booking,
        array $freezeData = [],
        ?User $actor = null
    ): MembershipFreeze {
        if ($booking->status === 'frozen') {
            throw new MembershipAlreadyFrozenException("Booking #{$booking->booking_number} is already frozen.");
        }

        if ($booking->status !== 'active') {
            throw new MembershipLifecycleException("Only active memberships can be frozen. Current status is '{$booking->status}'.");
        }

        // Check if an open freeze already exists
        $hasOpenFreeze = MembershipFreeze::where('booking_id', $booking->id)
            ->where('status', 'active')
            ->whereNull('resumed_at')
            ->exists();

        if ($hasOpenFreeze) {
            throw new MembershipAlreadyFrozenException("An active freeze is already open on this membership.");
        }

        return DB::transaction(function () use ($booking, $freezeData, $actor) {
            $lockedBooking = Booking::where('id', $booking->id)->lockForUpdate()->first();

            $startDate = !empty($freezeData['start_date']) 
                ? Carbon::parse($freezeData['start_date'])->toDateString() 
                : Carbon::today()->toDateString();

            $freezeDays = max(1, (int) ($freezeData['freeze_days'] ?? 14));
            $endDate = !empty($freezeData['end_date'])
                ? Carbon::parse($freezeData['end_date'])->toDateString()
                : Carbon::parse($startDate)->addDays($freezeDays)->toDateString();

            $reason = $freezeData['reason'] ?? 'Medical / Vacation Hold';

            $freeze = MembershipFreeze::create([
                'gym_id' => $lockedBooking->gym_id,
                'booking_id' => $lockedBooking->id,
                'user_id' => $lockedBooking->user_id,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'reason' => $reason,
                'status' => 'active',
                'extended_days' => 0,
                'created_by_user_id' => $actor?->id ?? auth()->id(),
            ]);

            $lockedBooking->update([
                'status' => 'frozen',
                'notes' => trim($lockedBooking->notes . "\n[Frozen on {$startDate} until {$endDate}. Reason: {$reason}]"),
            ]);

            AuditLog::create([
                'gym_id' => $lockedBooking->gym_id,
                'user_id' => $actor?->id ?? auth()->id() ?? $lockedBooking->user_id,
                'action' => 'membership.frozen',
                'entity_type' => MembershipFreeze::class,
                'entity_id' => $freeze->id,
                'old_values' => ['status' => 'active'],
                'new_values' => [
                    'status' => 'frozen',
                    'freeze_id' => $freeze->id,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'reason' => $reason,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge CLI/Scheduler',
                'created_at' => now(),
            ]);

            return $freeze;
        });
    }

    /**
     * Unfreeze / Resume a frozen membership pass.
     * Implements Rule A Freeze Expiry Extension from legacy member-profile.php lines 170-182:
     *   $frozenDays = max(1, ceil((time() - $fStart) / 86400));
     *   $newExpiry = date('Y-m-d', strtotime("+$frozenDays days", strtotime($curMem['expiry_date'])));
     */
    public function unfreeze(
        Booking|MembershipFreeze $target,
        ?User $actor = null,
        ?string $resumptionReason = null
    ): array {
        return DB::transaction(function () use ($target, $actor, $resumptionReason) {
            if ($target instanceof Booking) {
                $booking = Booking::where('id', $target->id)->lockForUpdate()->firstOrFail();
                if ($booking->status !== 'frozen') {
                    throw new MembershipNotFrozenException("Booking #{$booking->booking_number} is not currently frozen.");
                }

                $freeze = MembershipFreeze::where('booking_id', $booking->id)
                    ->where('status', 'active')
                    ->whereNull('resumed_at')
                    ->latest('id')
                    ->lockForUpdate()
                    ->first();

                if (!$freeze) {
                    throw new MembershipNotFrozenException("No open freeze record found for Booking #{$booking->booking_number}.");
                }
            } else {
                $freeze = MembershipFreeze::where('id', $target->id)->lockForUpdate()->firstOrFail();
                if ($freeze->status !== 'active' || $freeze->resumed_at !== null) {
                    throw new MembershipLifecycleException("Freeze record #{$freeze->id} has already been resumed or closed.");
                }

                $booking = Booking::where('id', $freeze->booking_id)->lockForUpdate()->firstOrFail();
            }

            // Legacy Rule A Calculation
            $fStart = Carbon::parse($freeze->start_date)->startOfDay();
            $now = Carbon::now();

            // Calculate elapsed time in seconds from freeze start
            $secondsDiff = max(0, $now->timestamp - $fStart->timestamp);
            
            // Legacy math: max(1, ceil($secondsDiff / 86400))
            $frozenDays = max(1, (int) ceil($secondsDiff / 86400));

            // Legacy expiry extension relative to original expiry date
            $originalExpiry = Carbon::parse($booking->expire_date);
            $newExpiry = $originalExpiry->copy()->addDays($frozenDays)->toDateString();

            // 1. Update audit record in membership_freezes
            $freeze->update([
                'status' => 'completed',
                'extended_days' => $frozenDays,
                'resumed_at' => $now,
                'resumed_by_user_id' => $actor?->id ?? auth()->id(),
            ]);

            // 2. Extend expiry date and reactivate membership
            $today = Carbon::today()->toDateString();
            $newStatus = ($newExpiry >= $today) ? 'active' : 'expired';
            $resumeNote = "[Resumed on " . $now->toDateString() . ". Extended by {$frozenDays} days to {$newExpiry}]" . 
                ($resumptionReason ? " ({$resumptionReason})" : "");

            $booking->update([
                'status' => $newStatus,
                'expire_date' => $newExpiry,
                'notes' => trim($booking->notes . "\n" . $resumeNote),
            ]);

            // 3. Audit log
            AuditLog::create([
                'gym_id' => $booking->gym_id,
                'user_id' => $actor?->id ?? auth()->id() ?? $booking->user_id,
                'action' => 'membership.unfrozen',
                'entity_type' => Booking::class,
                'entity_id' => $booking->id,
                'old_values' => [
                    'status' => 'frozen',
                    'expire_date' => $originalExpiry->toDateString(),
                ],
                'new_values' => [
                    'status' => $newStatus,
                    'expire_date' => $newExpiry,
                    'extended_days' => $frozenDays,
                    'resumed_at' => $now->toDateTimeString(),
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge CLI/Scheduler',
                'created_at' => $now,
            ]);

            return [
                'booking' => $booking->fresh(),
                'freeze' => $freeze->fresh(),
                'extended_days' => $frozenDays,
                'original_expire_date' => $originalExpiry->toDateString(),
                'new_expire_date' => $newExpiry,
            ];
        });
    }

    /**
     * Evaluate initial payment threshold.
     * Implements Rule C from legacy membership_engine.php lines 70-88 & 316-347.
     */
    public function evaluatePaymentThreshold(Package $package, float $paidAmount, ?Gym $gym = null): array
    {
        $gym = $gym ?? $package->gym ?? Gym::first();
        $price = (float) $package->price;

        $settings = $gym?->settings ?? [];
        $policy = $settings['initial_payment_policy'] ?? [
            'type' => 'percentage',
            'value' => (float) ($settings['initial_payment_min_percent'] ?? 50.0),
        ];

        $type = $policy['type'] ?? 'percentage';
        $val = max(0.0, (float) ($policy['value'] ?? 50.0));

        if ($type === 'fixed') {
            $required = min($price, $val);
        } else {
            $pct = min(100.0, $val);
            $required = round($price * ($pct / 100.0), 2);
        }

        $paidAmount = max(0.0, round($paidAmount, 2));
        $eligible = ($paidAmount >= $required);
        $shortfall = max(0.0, round($required - $paidAmount, 2));

        if ($eligible) {
            $code = 'ACCESS_GRANTED';
            $message = 'Initial payment threshold satisfied.';
        } elseif ($paidAmount <= 0.0) {
            $code = 'PAYMENT_REQUIRED';
            $message = "Minimum initial payment of ₹" . number_format($required, 2) . " is required before access is granted. (Paid: 0.00)";
        } else {
            $code = 'INITIAL_THRESHOLD_UNMET';
            $message = "Initial payment threshold unmet. Minimum required: ₹" . number_format($required, 2) . 
                " (Paid: ₹" . number_format($paidAmount, 2) . ", Shortfall: ₹" . number_format($shortfall, 2) . ").";
        }

        return [
            'eligible' => $eligible,
            'required_initial' => $required,
            'paid_amount' => $paidAmount,
            'shortfall' => $shortfall,
            'policy_type' => $type,
            'policy_value' => $val,
            'code' => $code,
            'message' => $message,
        ];
    }

    /**
     * Validate whether a member is eligible for floor check-in access.
     * Evaluates pass validity, freeze status, and Rule C initial payment threshold.
     */
    public function validateAccessForCheckIn(User $user, ?Gym $gym = null): array
    {
        $gym = $gym ?? Gym::first();
        $today = Carbon::today()->toDateString();

        // 1. Check for any active pass
        $activePass = Booking::where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->whereDate('start_date', '<=', $today)
            ->whereDate('expire_date', '>=', $today)
            ->with('package')
            ->latest('id')
            ->first();

        if ($activePass) {
            // Check Rule C threshold
            $threshold = $this->evaluatePaymentThreshold($activePass->package, (float) $activePass->paid_amount, $gym);

            if (!$threshold['eligible']) {
                return [
                    'eligible' => false,
                    'code' => $threshold['code'],
                    'message' => $threshold['message'],
                    'booking' => $activePass,
                ];
            }

            return [
                'eligible' => true,
                'code' => 'ACCESS_GRANTED',
                'message' => 'Access granted. Welcome, ' . $user->name . '!',
                'booking' => $activePass,
            ];
        }

        // 2. Check if member has a frozen pass
        $frozenPass = Booking::where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('status', 'frozen')
            ->first();

        if ($frozenPass) {
            return [
                'eligible' => false,
                'code' => 'MEMBERSHIP_FROZEN',
                'message' => 'Access denied: Membership pass is currently on hold / frozen.',
                'booking' => $frozenPass,
            ];
        }

        // 3. Check if member has a scheduled early renewal pass
        $scheduledPass = Booking::where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('status', 'scheduled')
            ->whereDate('start_date', '>', $today)
            ->orderBy('start_date')
            ->first();

        if ($scheduledPass) {
            return [
                'eligible' => false,
                'code' => 'MEMBERSHIP_SCHEDULED',
                'message' => 'Access denied: Membership is scheduled to activate on ' . Carbon::parse($scheduledPass->start_date)->format('d M Y') . '.',
                'booking' => $scheduledPass,
            ];
        }

        // 4. Check if member has an expired pass
        $expiredPass = Booking::where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where(function ($q) use ($today) {
                $q->where('status', 'expired')
                  ->orWhereDate('expire_date', '<', $today);
            })
            ->latest('expire_date')
            ->first();

        if ($expiredPass) {
            return [
                'eligible' => false,
                'code' => 'MEMBERSHIP_EXPIRED',
                'message' => 'Access denied: Membership pass expired on ' . Carbon::parse($expiredPass->expire_date)->format('d M Y') . '.',
                'booking' => $expiredPass,
            ];
        }

        return [
            'eligible' => false,
            'code' => 'NO_MEMBERSHIP',
            'message' => 'Access denied: No membership pass on record.',
            'booking' => null,
        ];
    }

    /**
     * Process expired membership freezes and automatically resume passes.
     * Backs Artisan command membership:process-freezes.
     */
    public function processExpiredFreezes(?Gym $gym = null): array
    {
        $today = Carbon::today()->toDateString();
        $query = MembershipFreeze::where('status', 'active')
            ->whereNull('resumed_at')
            ->whereDate('end_date', '<=', $today);

        if ($gym) {
            $query->where('gym_id', $gym->id);
        }

        $freezes = $query->get();
        $processed = [];
        $failed = [];

        foreach ($freezes as $freeze) {
            try {
                $result = $this->unfreeze($freeze, null, 'Automated unfreeze upon reaching freeze end date.');
                $processed[] = [
                    'freeze_id' => $freeze->id,
                    'booking_id' => $freeze->booking_id,
                    'extended_days' => $result['extended_days'],
                    'new_expire_date' => $result['new_expire_date'],
                ];
            } catch (\Throwable $e) {
                $failed[] = [
                    'freeze_id' => $freeze->id,
                    'booking_id' => $freeze->booking_id,
                    'error' => $e->getMessage(),
                ];
            }
        }

        return [
            'total_found' => $freezes->count(),
            'processed_count' => count($processed),
            'failed_count' => count($failed),
            'processed' => $processed,
            'failed' => $failed,
        ];
    }

    /**
     * Process scheduled memberships activation and expired pass transitions.
     */
    public function processScheduledTransitions(?Gym $gym = null): array
    {
        $today = Carbon::today()->toDateString();

        // 1. Activate scheduled bookings whose start date has arrived
        $scheduledQuery = Booking::where('status', 'scheduled')
            ->whereDate('start_date', '<=', $today);

        if ($gym) {
            $scheduledQuery->where('gym_id', $gym->id);
        }

        $scheduledBookings = $scheduledQuery->get();
        $activated = 0;

        foreach ($scheduledBookings as $booking) {
            $booking->update([
                'status' => 'active',
                'notes' => trim($booking->notes . "\n[Activated on {$today} by scheduler]"),
            ]);
            $activated++;
        }

        // 2. Expire active bookings whose expire date has passed
        $activeQuery = Booking::where('status', 'active')
            ->whereDate('expire_date', '<', $today);

        if ($gym) {
            $activeQuery->where('gym_id', $gym->id);
        }

        $expiredBookings = $activeQuery->get();
        $expired = 0;

        foreach ($expiredBookings as $booking) {
            $booking->update([
                'status' => 'expired',
                'notes' => trim($booking->notes . "\n[Expired on {$today} by scheduler]"),
            ]);
            $expired++;
        }

        return [
            'activated' => $activated,
            'expired' => $expired,
        ];
    }
}
