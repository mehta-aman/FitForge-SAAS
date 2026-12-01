<?php

namespace App\Modules\Finance\Services;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Contracts\ReceiptServiceInterface;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfInstance;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ReceiptService implements ReceiptServiceInterface
{
    /**
     * Option A Authorization Guard for Financial Receipts & Invoices.
     * Allowed:
     *   1. SuperAdmin (ONLY under active, audited support session for this facility).
     *   2. Gym Owner (ONLY for facilities they own and operate).
     *   3. Owning Member ($user->id === $booking->user_id).
     * Strictly Forbidden:
     *   - Managers (cannot inspect general receipts or download receipt PDFs; refund reviews must use dedicated refund-review endpoints).
     *   - Cross-gym Owners (cannot inspect receipts of unrelated facilities).
     *   - Other Members (cannot inspect another member's receipt).
     *   - Floor Staff / Trainers.
     */
    public function authorizeReceiptAccess(?User $user, Booking $booking): void
    {
        if (!$user) {
            abort(401, 'Unauthenticated');
        }

        $bookingGymId = (int) $booking->gym_id;

        // 1. Super Admin: Permitted ONLY under an active, unexpired support session for THIS gym
        if ($user->isSuperAdmin()) {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;
            $isSupportActive = $sessionGymId && ($bookingGymId === (int) $sessionGymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

            if ($isSupportActive) {
                return;
            }

            abort(403, 'Access Restricted: Super Admin requires an active audited support session for this facility to inspect financial documents.');
        }

        // 2. Owning Member: Allowed ONLY if $user->id === $booking->user_id
        if ($user->id === $booking->user_id) {
            return;
        }

        // 3. Gym Owner: Allowed ONLY for receipts of gyms they own or administrate as owner
        if ($user->isOwner()) {
            $ownsThisGym = ($user->gym_id === $bookingGymId && in_array($user->role, ['owner', 'admin'], true))
                || $user->ownedGyms()->where('gyms.id', $bookingGymId)->exists()
                || $user->gyms()->where('gyms.id', $bookingGymId)->wherePivot('role', 'owner')->exists()
                || \Illuminate\Support\Facades\DB::table('gym_user')->where('gym_id', $bookingGymId)->where('user_id', $user->id)->where('role', 'owner')->exists();

            if ($ownsThisGym) {
                return;
            }

            abort(403, 'Access Restricted: Gym owners may only inspect receipts from facilities they own and operate.');
        }

        // All other roles (managers, trainers, unassigned staff, other members) are strictly forbidden under Option A
        abort(403, 'Access Restricted: You do not possess authorization to inspect or download this financial document under Option A security policies.');
    }

    /**
     * Compile receipt financial metadata for rendering or PDF generation.
     */
    public function compileReceiptData(Booking $booking, ?int $paymentId = null): array
    {
        $booking->loadMissing(['package.category', 'user.memberProfile', 'gym', 'payments.recordedBy', 'refundRequests']);

        $activePayment = $paymentId ? $booking->payments->firstWhere('id', $paymentId) : null;
        $totalPaid = (float) $booking->payments->sum('amount');
        $totalRefunded = (float) $booking->refundRequests->whereIn('status', ['approved', 'processed'])->sum('requested_amount');
        $netPaid = max(0.0, round($totalPaid - $totalRefunded, 2));

        $receiptNo = $activePayment 
            ? $activePayment->receipt_no 
            : ($booking->payments->last()?->receipt_no ?? 'REC-' . str_pad((string) $booking->id, 5, '0', STR_PAD_LEFT));

        $gym = $booking->gym;

        return [
            'receiptNo' => $receiptNo,
            'taxInvoiceNo' => 'INV-' . str_pad((string) $booking->id, 5, '0', STR_PAD_LEFT),
            'receiptDate' => $activePayment 
                ? Carbon::parse($activePayment->payment_date)->format('d M Y, h:i A') 
                : Carbon::parse($booking->created_at)->format('d M Y, h:i A'),
            'paymentMethod' => $activePayment 
                ? $activePayment->payment_method 
                : ($booking->payments->last()?->payment_method ?? 'Cash'),
            'gym' => [
                'name' => $gym?->name ?? 'FitForge Athletic Club',
                'logo_url' => $gym?->logo_url,
                'secondary_logo_url' => $gym?->secondary_logo_url,
                'legalName' => 'FitForge Fitness Technologies Private Limited',
                'address' => $gym?->address ?? 'Mangalwad Square, Chittorgarh Road, Rajasthan, India',
                'phone' => $gym?->phone ?? '+91 9983665673',
                'email' => $gym?->email ?? 'contact@fitforge.local',
                'gstin' => '08AAAAF9983K1Z5',
                'pan' => 'AAAAF9983K',
            ],
            'member' => [
                'id' => $booking->user->id,
                'name' => $booking->user->name,
                'code' => $booking->user->memberProfile?->member_code ?? 'FF-' . $booking->user->id,
                'email' => $booking->user->email,
                'phone' => $booking->user->phone ?? '+91 9800000000',
                'city' => 'Rajasthan',
                'gender' => ucfirst($booking->user->memberProfile?->gender ?? 'Athlete'),
            ],
            'booking' => [
                'id' => $booking->id,
                'bookingNumber' => $booking->booking_number,
                'startDate' => Carbon::parse($booking->start_date)->format('d M Y'),
                'expireDate' => Carbon::parse($booking->expire_date)->format('d M Y'),
                'status' => ucfirst($booking->status),
                'paymentStatus' => ucfirst($booking->payment_status),
            ],
            'package' => [
                'id' => $booking->package->id,
                'name' => $booking->package->package_name,
                'type' => ucfirst($booking->package->package_type),
                'durationDays' => $booking->package->duration_days,
                'category' => $booking->package->category?->category_name ?? 'Gym Floor Membership',
                'description' => $booking->package->description ?? 'Full gym floor access, cardio deck, free weights & locker rooms.',
                'basePrice' => (float) $booking->package->price,
                'discount' => 0.0,
                'netTotal' => (float) $booking->total_amount,
            ],
            'financials' => [
                'totalAmount' => (float) $booking->total_amount,
                'totalPaid' => $totalPaid,
                'totalRefunded' => $totalRefunded,
                'netPaid' => $netPaid,
                'balanceDue' => (float) $booking->balance_due,
                'amountForThisReceipt' => $activePayment ? (float) $activePayment->amount : $netPaid,
            ],
            'payments' => $booking->payments->map(fn ($p) => [
                'id' => $p->id,
                'receiptNo' => $p->receipt_no,
                'amount' => (float) $p->amount,
                'method' => $p->payment_method,
                'date' => Carbon::parse($p->payment_date)->format('d M Y, h:i A'),
                'note' => $p->note,
                'recordedBy' => $p->recordedBy?->name ?? 'Front Desk Staff',
            ]),
            'refunds' => $booking->refundRequests->map(fn ($r) => [
                'id' => $r->id,
                'amount' => (float) $r->requested_amount,
                'reason' => $r->reason,
                'status' => ucfirst($r->status),
                'date' => Carbon::parse($r->created_at)->format('d M Y'),
            ]),
            'securityHash' => strtoupper(substr(hash('sha256', "FITFORGE:{$booking->id}:{$receiptNo}:{$netPaid}"), 0, 16)),
        ];
    }

    /**
     * Generate a server-side DomPDF instance.
     */
    public function generateReceiptPdf(Booking $booking, ?int $paymentId = null): DomPdfInstance
    {
        $data = $this->compileReceiptData($booking, $paymentId);

        $pdf = Pdf::loadView('pdf.receipt', [
            'receipt' => $data,
        ]);

        $pdf->setPaper('a4', 'portrait');

        return $pdf;
    }
}
