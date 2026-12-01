<?php

namespace App\Modules\Finance\Contracts;

use App\Models\Gym;

interface ReceiptNumberGeneratorInterface
{
    /**
     * Generate an anti-collision receipt number in the format:
     * {gym_slug}-REC-{16-character-uppercase-hex}
     *
     * Guaranteed to be <= 50 characters to fit payments.receipt_no.
     */
    public function generate(string|Gym $gymOrSlug): string;

    /**
     * Validate whether a receipt string matches either the current format
     * or a recognized legacy receipt format.
     */
    public function isValid(string $receiptNo): bool;

    /**
     * Extract the gym slug from a modern receipt number, or null if legacy/invalid.
     */
    public function extractGymSlug(string $receiptNo): ?string;
}
