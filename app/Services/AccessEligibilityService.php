<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\User;
use Carbon\Carbon;

class AccessEligibilityService
{
    /**
     * Evaluate comprehensive gym access eligibility for a member.
     * Ported from legacy evaluate_gym_access_eligibility() with 100% code and rule parity.
     *
     * @param  int|User  $user
     * @param  int|Gym|null  $gym
     * @return array{
     *     eligible: bool,
     *     reason: string,
     *     code: string,
     *     membership: ?Booking,
     *     dues: float,
     *     required_initial?: float,
     *     net_paid?: float
     * }
     */
    public function evaluate(int|User $user, int|Gym|null $gym = null): array
    {
        $today = Carbon::today()->format('Y-m-d');

        // 1. Resolve User
        $userModel = $user instanceof User ? $user : User::find($user);
        if (!$userModel) {
            return [
                'eligible' => false,
                'reason' => 'Member account not found in system.',
                'code' => 'USER_NOT_FOUND',
                'membership' => null,
                'dues' => 0.0,
            ];
        }

        if ($userModel->status !== 'active' && $userModel->status !== null) {
            return [
                'eligible' => false,
                'reason' => 'Member account is currently deactivated or suspended.',
                'code' => 'ACCOUNT_INACTIVE',
                'membership' => null,
                'dues' => 0.0,
            ];
        }

        // 2. Resolve Gym
        $gymModel = $gym instanceof Gym ? $gym : ($gym ? Gym::find($gym) : null);
        if (!$gymModel && $userModel->gym_id) {
            $gymModel = Gym::find($userModel->gym_id);
        }
        if (!$gymModel && app(TenantContext::class)->hasTenant()) {
            $gymModel = app(TenantContext::class)->getTenant();
        }

        $currency = $gymModel?->currency_symbol ?? '₹';

        // 3. Find current membership pass
        $bookingQuery = Booking::withoutTenant()
            ->where('user_id', $userModel->id);

        if ($gymModel) {
            $bookingQuery->where('gym_id', $gymModel->id);
        }

        // First look for active or frozen pass
        $current = (clone $bookingQuery)
            ->whereIn('status', ['active', 'frozen', 'cancelled', 'expired'])
            ->orderByRaw("CASE status WHEN 'active' THEN 1 WHEN 'frozen' THEN 2 WHEN 'cancelled' THEN 3 WHEN 'expired' THEN 4 ELSE 5 END")
            ->orderBy('expire_date', 'desc')
            ->first();

        // If no active pass, check if only a scheduled future pass exists
        if (!$current) {
            $scheduled = (clone $bookingQuery)
                ->where('status', 'scheduled')
                ->where('start_date', '>', $today)
                ->orderBy('start_date', 'asc')
                ->first();

            if ($scheduled) {
                $startFmt = Carbon::parse($scheduled->start_date)->format('d M Y');
                return [
                    'eligible' => false,
                    'reason' => "Membership is scheduled and activates on {$startFmt}. Access is not yet permitted.",
                    'code' => 'MEMBERSHIP_SCHEDULED',
                    'membership' => $scheduled,
                    'dues' => (float) $scheduled->balance_due,
                ];
            }

            return [
                'eligible' => false,
                'reason' => 'No active membership pass found. Please assign or purchase a membership.',
                'code' => 'NO_MEMBERSHIP',
                'membership' => null,
                'dues' => 0.0,
            ];
        }

        // 4. Status Gates
        if ($current->status === 'frozen') {
            return [
                'eligible' => false,
                'reason' => 'Membership is currently frozen/suspended. Please resume your membership at reception.',
                'code' => 'MEMBERSHIP_FROZEN',
                'membership' => $current,
                'dues' => (float) $current->balance_due,
            ];
        }

        if ($current->status === 'cancelled') {
            return [
                'eligible' => false,
                'reason' => 'Membership has been cancelled.',
                'code' => 'MEMBERSHIP_CANCELLED',
                'membership' => $current,
                'dues' => (float) $current->balance_due,
            ];
        }

        if ($current->status === 'expired' || Carbon::parse($current->expire_date)->isPast()) {
            $expFmt = Carbon::parse($current->expire_date)->format('d M Y');
            return [
                'eligible' => false,
                'reason' => "Membership expired on {$expFmt}. Please renew your pass to regain access.",
                'code' => 'MEMBERSHIP_EXPIRED',
                'membership' => $current,
                'dues' => (float) $current->balance_due,
            ];
        }

        // 5. Rule C Financial Threshold Verification
        $totalAmount = (float) $current->total_amount;
        $netPaid = (float) $current->paid_amount;
        $dues = max(0.0, round($totalAmount - $netPaid, 2));

        $requiredInitial = $this->calculateRequiredInitialPayment($totalAmount, $gymModel);

        if ($netPaid <= 0.0 && $requiredInitial > 0.0) {
            $reqFormatted = $currency . number_format($requiredInitial, 2);
            return [
                'eligible' => false,
                'reason' => "Minimum initial payment of {$reqFormatted} is required before access is granted. (Paid: 0.00)",
                'code' => 'PAYMENT_REQUIRED',
                'membership' => $current,
                'dues' => $dues,
                'required_initial' => $requiredInitial,
                'net_paid' => $netPaid,
            ];
        }

        if ($netPaid < $requiredInitial) {
            $reqFormatted = $currency . number_format($requiredInitial, 2);
            $paidFormatted = $currency . number_format($netPaid, 2);
            $shortfall = $currency . number_format($requiredInitial - $netPaid, 2);
            return [
                'eligible' => false,
                'reason' => "Initial payment threshold unmet. Minimum required: {$reqFormatted} (Paid: {$paidFormatted}, Due for Access: {$shortfall}).",
                'code' => 'INITIAL_THRESHOLD_UNMET',
                'membership' => $current,
                'dues' => $dues,
                'required_initial' => $requiredInitial,
                'net_paid' => $netPaid,
            ];
        }

        // 6. Access Granted!
        return [
            'eligible' => true,
            'reason' => 'Access Granted',
            'code' => 'ACCESS_GRANTED',
            'membership' => $current,
            'dues' => $dues,
            'required_initial' => $requiredInitial,
            'net_paid' => $netPaid,
        ];
    }

    /**
     * Calculate required initial payment based on gym policy.
     */
    public function calculateRequiredInitialPayment(float $totalAmount, ?Gym $gym): float
    {
        if (!$gym) {
            return round($totalAmount * 0.50, 2); // default 50%
        }

        $type = $gym->min_initial_payment_type ?? 'percentage';
        $val = (float) ($gym->min_initial_payment_val ?? 50.0);

        // Check fallback settings JSON if direct columns are at defaults
        if (!empty($gym->settings['initial_payment_policy'])) {
            $policy = $gym->settings['initial_payment_policy'];
            $type = $policy['type'] ?? $type;
            $val = (float) ($policy['value'] ?? $val);
        }

        if ($type === 'fixed') {
            return min($totalAmount, round($val, 2));
        }

        // Percentage threshold
        return round($totalAmount * ($val / 100.0), 2);
    }
}
