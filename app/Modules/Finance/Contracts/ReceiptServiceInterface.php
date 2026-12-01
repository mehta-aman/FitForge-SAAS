<?php

namespace App\Modules\Finance\Contracts;

use App\Models\Booking;
use App\Models\User;
use Barryvdh\DomPDF\PDF as DomPdfInstance;

interface ReceiptServiceInterface
{
    /**
     * Option A Authorization Guard for Financial Receipts & Invoices.
     */
    public function authorizeReceiptAccess(?User $user, Booking $booking): void;

    /**
     * Compile receipt financial metadata for rendering or PDF generation.
     */
    public function compileReceiptData(Booking $booking, ?int $paymentId = null): array;

    /**
     * Generate a server-side DomPDF instance.
     */
    public function generateReceiptPdf(Booking $booking, ?int $paymentId = null): DomPdfInstance;
}
