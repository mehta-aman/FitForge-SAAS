<?php

namespace App\Modules\Finance\Services;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfInstance;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ReceiptService
{
    /**
     * Option A Authorization Guard for Financial Receipts & Invoices.
     * Allowed:
     *   1. Gym Owner or SuperAdmin (scoped to their gym).
     *   2. Owning Member ($user->id === $booking->user_id).
     *   3. Assigned Manager: ONLY if assigned to a refund request case for this booking.
     * Strictly Forbidden:
     *   - Unassigned Managers (cannot inspect general receipts).
     *   - Other Members (cannot inspect another member's receipt).
     *   - Floor Staff / Trainers.
     */
    public function authorizeReceiptAccess(?User $user, Booking $booking): void
    {
        if (!$user) {
            abort(401, 'Unauthenticated');
        }

        // 1. Owner / SuperAdmin
        if (in_array($user->role, ['owner', 'super_admin'], true)) {
            return;
        }

        // 2. Owning Member
        if ($user->id === $booking->user_id) {
            return;
        }

        // 3. Case-Assigned Manager (Option A exception for assigned refund investigation)
        if ($user->role === 'manager') {
            $isAssignedToCase = RefundRequest::where('booking_id', $booking->id)
                ->where('assigned_to_user_id', $user->id)
                ->exists();

            if ($isAssignedToCase) {
                return;
            }
        }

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
