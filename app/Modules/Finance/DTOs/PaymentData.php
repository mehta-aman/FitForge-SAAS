<?php

namespace App\Modules\Finance\DTOs;

use App\Modules\Finance\Exceptions\FinancialException;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

final class PaymentData
{
    public function __construct(
        public readonly float $amount,
        public readonly string $paymentMethod = 'Cash',
        public readonly ?string $note = null,
        public readonly ?Carbon $paymentDate = null,
        public readonly ?int $recordedByUserId = null,
        public readonly array $metadata = []
    ) {
        if ($this->amount <= 0.0) {
            throw new FinancialException('Payment amount must be greater than zero.');
        }
    }

    public static function fromArray(array $data): self
    {
        $amount = round((float) ($data['amount'] ?? $data['paid_amount'] ?? 0.0), 2);
        $method = (string) ($data['payment_method'] ?? 'Cash');
        $note = isset($data['note']) ? (string) $data['note'] : null;

        $paymentDate = null;
        if (!empty($data['payment_date'])) {
            $paymentDate = Carbon::parse($data['payment_date']);
        }

        $recordedBy = isset($data['recorded_by_user_id']) ? (int) $data['recorded_by_user_id'] : null;
        $metadata = (array) ($data['metadata'] ?? []);

        return new self(
            amount: $amount,
            paymentMethod: $method,
            note: $note,
            paymentDate: $paymentDate,
            recordedByUserId: $recordedBy,
            metadata: $metadata
        );
    }

    public static function fromRequest(Request $request): self
    {
        return self::fromArray($request->all());
    }

    public function toArray(): array
    {
        return [
            'amount' => $this->amount,
            'payment_method' => $this->paymentMethod,
            'note' => $this->note,
            'payment_date' => $this->paymentDate?->toDateTimeString(),
            'recorded_by_user_id' => $this->recordedByUserId,
            'metadata' => $this->metadata,
        ];
    }
}
