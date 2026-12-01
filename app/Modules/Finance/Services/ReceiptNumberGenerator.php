<?php

namespace App\Modules\Finance\Services;

use App\Models\Gym;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use Illuminate\Support\Str;

class ReceiptNumberGenerator implements ReceiptNumberGeneratorInterface
{
    /**
     * Max characters allowed for the gym slug portion to ensure total length <= 50.
     * 28 (slug) + 5 ('-REC-') + 16 (hex) = 49 chars <= 50.
     */
    public const MAX_SLUG_LENGTH = 28;

    /**
     * Generate an anti-collision receipt number: {gym_slug}-REC-{16-hex}.
     */
    public function generate(string|Gym $gymOrSlug): string
    {
        $rawSlug = $gymOrSlug instanceof Gym 
            ? ($gymOrSlug->slug ?? Str::slug($gymOrSlug->name ?? 'gym'))
            : (string) $gymOrSlug;

        $slug = $this->sanitizeSlug($rawSlug);
        $hex = strtoupper(bin2hex(random_bytes(8)));

        $receiptNo = "{$slug}-REC-{$hex}";

        // Defensive assertion: must fit payments.receipt_no VARCHAR(50)
        if (strlen($receiptNo) > 50) {
            $slug = substr($slug, 0, 28);
            $receiptNo = "{$slug}-REC-{$hex}";
        }

        return $receiptNo;
    }

    /**
     * Validate whether a receipt matches current or legacy patterns.
     */
    public function isValid(string $receiptNo): bool
    {
        if (empty($receiptNo) || strlen($receiptNo) > 50) {
            return false;
        }

        // Modern format: {slug}-REC-{16 uppercase hex}
        if (preg_match('/^[a-z0-9]+(-[a-z0-9]+)*-REC-[0-9A-F]{16}$/', $receiptNo)) {
            return true;
        }

        // Legacy format: REC-XXXXXXXX (8 random chars) or REC-00001 (numeric)
        if (preg_match('/^REC-[A-Za-z0-9]{4,16}$/', $receiptNo)) {
            return true;
        }

        return false;
    }

    /**
     * Extract the gym slug from a modern receipt number, or null if legacy/invalid.
     */
    public function extractGymSlug(string $receiptNo): ?string
    {
        if (preg_match('/^([a-z0-9]+(?:-[a-z0-9]+)*)-REC-[0-9A-F]{16}$/', $receiptNo, $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Sanitize and trim gym slug for receipt generation.
     */
    protected function sanitizeSlug(string $rawSlug): string
    {
        $slug = Str::slug($rawSlug);
        $slug = preg_replace('/[^a-z0-9\-]/', '', strtolower($slug));
        $slug = trim($slug, '-');

        if (empty($slug)) {
            return 'fitforge';
        }

        if (strlen($slug) > self::MAX_SLUG_LENGTH) {
            $slug = substr($slug, 0, self::MAX_SLUG_LENGTH);
            $slug = rtrim($slug, '-');
        }

        return empty($slug) ? 'gym' : $slug;
    }
}
