<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MembershipRenewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'user_id' => 'required|exists:users,id',
            'package_id' => 'required|exists:packages,id',
            'paid_amount' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|string|in:Cash,Card,UPI,Bank Transfer,Online',
        ];
    }
}
