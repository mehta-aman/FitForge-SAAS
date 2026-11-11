<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Receipt - {{ $receipt['receiptNo'] }}</title>
    <style>
        @page {
            margin: 20mm 15mm 20mm 15mm;
            size: a4 portrait;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            font-size: 12px;
            line-height: 1.4;
            margin: 0;
            padding: 0;
            background-color: #ffffff;
        }
        .header-table {
            width: 100%;
            border-bottom: 2px solid #0284c7;
            padding-bottom: 12px;
            margin-bottom: 16px;
        }
        .logo-text {
            font-size: 24px;
            font-weight: 800;
            color: #0f172a;
            letter-spacing: -0.5px;
        }
        .logo-sub {
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 2px;
            color: #0284c7;
            font-weight: 700;
        }
        .gym-info {
            font-size: 10px;
            color: #64748b;
            line-height: 1.3;
            margin-top: 4px;
        }
        .doc-title {
            text-align: right;
        }
        .doc-type {
            font-size: 18px;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
        }
        .badge-success {
            background-color: #ecfdf5;
            color: #059669;
            border: 1px solid #a7f3d0;
        }
        .badge-warning {
            background-color: #fffbeb;
            color: #d97706;
            border: 1px solid #fde68a;
        }
        .badge-neutral {
            background-color: #f1f5f9;
            color: #475569;
            border: 1px solid #cbd5e1;
        }
        .details-grid {
            width: 100%;
            margin-bottom: 16px;
        }
        .info-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px;
            vertical-align: top;
        }
        .card-header {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 1px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
            margin-bottom: 6px;
        }
        .data-row {
            margin-bottom: 4px;
            font-size: 11px;
        }
        .data-label {
            color: #64748b;
            font-weight: 500;
            width: 80px;
            display: inline-block;
        }
        .data-val {
            color: #0f172a;
            font-weight: 600;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
        }
        .items-table th {
            background-color: #f1f5f9;
            border-top: 1px solid #cbd5e1;
            border-bottom: 1px solid #cbd5e1;
            padding: 8px 10px;
            text-align: left;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #475569;
            letter-spacing: 0.5px;
        }
        .items-table td {
            padding: 8px 10px;
            border-bottom: 1px solid #f1f5f9;
            font-size: 11px;
        }
        .totals-table {
            width: 100%;
            margin-bottom: 20px;
        }
        .totals-box {
            width: 250px;
            background-color: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px;
            float: right;
        }
        .total-line {
            display: flex;
            justify-content: space-between;
            margin-bottom: 4px;
            font-size: 11px;
        }
        .total-grand {
            border-top: 1px solid #cbd5e1;
            margin-top: 6px;
            padding-top: 6px;
            font-size: 13px;
            font-weight: 800;
            color: #0f172a;
        }
        .clear {
            clear: both;
        }
        .footer {
            border-top: 1px solid #e2e8f0;
            padding-top: 12px;
            margin-top: 24px;
            font-size: 9px;
            color: #64748b;
            text-align: center;
            line-height: 1.5;
        }
        .digital-stamp {
            display: inline-block;
            border: 1px dashed #0284c7;
            background-color: #f0f9ff;
            color: #0369a1;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 9px;
            font-family: monospace;
            font-weight: 700;
            margin-top: 8px;
        }
    </style>
</head>
<body>

    <!-- Header Section -->
    <table class="header-table" cellpadding="0" cellspacing="0">
        <tr>
            <td style="width: 55%; vertical-align: top;">
                <div class="logo-text">FITFORGE</div>
                <div class="logo-sub">{{ $receipt['gym']['name'] }}</div>
                <div class="gym-info">
                    {{ $receipt['gym']['legalName'] }}<br>
                    {{ $receipt['gym']['address'] }}<br>
                    Phone: {{ $receipt['gym']['phone'] }} | Email: {{ $receipt['gym']['email'] }}<br>
                    <strong>GSTIN:</strong> {{ $receipt['gym']['gstin'] }} &bull; <strong>PAN:</strong> {{ $receipt['gym']['pan'] }}
                </div>
            </td>
            <td style="width: 45%; vertical-align: top; text-align: right;">
                <div class="doc-type">Official Tax Receipt</div>
                <div style="font-size: 12px; font-weight: 700; color: #0284c7; margin-top: 2px;">
                    #{{ $receipt['receiptNo'] }}
                </div>
                <div style="font-size: 10px; color: #64748b; margin-top: 4px;">
                    Date: {{ $receipt['receiptDate'] }}<br>
                    Tax Invoice: {{ $receipt['taxInvoiceNo'] }}<br>
                    Payment Mode: <strong>{{ $receipt['paymentMethod'] }}</strong>
                </div>
                <div style="margin-top: 6px;">
                    @if($receipt['booking']['paymentStatus'] === 'Full')
                        <span class="badge badge-success">&#10003; Payment Settled (Full)</span>
                    @elseif($receipt['booking']['paymentStatus'] === 'Partial')
                        <span class="badge badge-warning">&#9888; Partial Payment</span>
                    @else
                        <span class="badge badge-neutral">Unpaid</span>
                    @endif
                </div>
            </td>
        </tr>
    </table>

    <!-- Member and Booking Details -->
    <table class="details-grid" cellpadding="0" cellspacing="6">
        <tr>
            <td class="info-card" style="width: 50%;">
                <div class="card-header">Athlete / Member Details</div>
                <table style="width: 100%;" cellpadding="0" cellspacing="0">
                    <tr><td class="data-label">Name:</td><td class="data-val">{{ $receipt['member']['name'] }}</td></tr>
                    <tr><td class="data-label">Member ID:</td><td class="data-val">{{ $receipt['member']['code'] }}</td></tr>
                    <tr><td class="data-label">Contact:</td><td class="data-val">{{ $receipt['member']['phone'] }}</td></tr>
                    <tr><td class="data-label">Email:</td><td class="data-val">{{ $receipt['member']['email'] }}</td></tr>
                    <tr><td class="data-label">State/City:</td><td class="data-val">{{ $receipt['member']['city'] }}</td></tr>
                </table>
            </td>
            <td class="info-card" style="width: 50%;">
                <div class="card-header">Membership Pass Credentials</div>
                <table style="width: 100%;" cellpadding="0" cellspacing="0">
                    <tr><td class="data-label">Plan Name:</td><td class="data-val">{{ $receipt['package']['name'] }}</td></tr>
                    <tr><td class="data-label">Pass No:</td><td class="data-val">{{ $receipt['booking']['bookingNumber'] }}</td></tr>
                    <tr><td class="data-label">Category:</td><td class="data-val">{{ $receipt['package']['category'] }}</td></tr>
                    <tr><td class="data-label">Valid Period:</td><td class="data-val">{{ $receipt['booking']['startDate'] }} &ndash; {{ $receipt['booking']['expireDate'] }}</td></tr>
                    <tr><td class="data-label">Status:</td><td class="data-val">{{ $receipt['booking']['status'] }}</td></tr>
                </table>
            </td>
        </tr>
    </table>

    <!-- Itemized Fee Structure -->
    <table class="items-table" cellpadding="0" cellspacing="0">
        <thead>
            <tr>
                <th style="width: 5%;">#</th>
                <th style="width: 50%;">Description / Training Privilege</th>
                <th style="width: 15%; text-align: center;">Duration</th>
                <th style="width: 15%; text-align: right;">Base Price</th>
                <th style="width: 15%; text-align: right;">Net Amount</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>1</td>
                <td>
                    <strong>{{ $receipt['package']['name'] }}</strong><br>
                    <span style="font-size: 9px; color: #64748b;">{{ $receipt['package']['description'] }}</span>
                </td>
                <td style="text-align: center;">{{ $receipt['package']['durationDays'] }} Days</td>
                <td style="text-align: right;">₹{{ number_format($receipt['package']['basePrice'], 2) }}</td>
                <td style="text-align: right; font-weight: 700;">₹{{ number_format($receipt['package']['netTotal'], 2) }}</td>
            </tr>
        </tbody>
    </table>

    <!-- Installments / Payments Ledger -->
    @if(count($receipt['payments']) > 0)
    <div style="font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px;">
        Recorded Installment Transactions
    </div>
    <table class="items-table" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
        <thead>
            <tr>
                <th style="width: 25%;">Receipt #</th>
                <th style="width: 25%;">Date & Time</th>
                <th style="width: 20%;">Method</th>
                <th style="width: 15%;">Staff</th>
                <th style="width: 15%; text-align: right;">Amount Paid</th>
            </tr>
        </thead>
        <tbody>
            @foreach($receipt['payments'] as $p)
            <tr>
                <td style="font-family: monospace; font-weight: 600;">{{ $p['receiptNo'] }}</td>
                <td>{{ $p['date'] }}</td>
                <td>{{ $p['method'] }}</td>
                <td>{{ $p['recordedBy'] }}</td>
                <td style="text-align: right; font-weight: 700; color: #059669;">₹{{ number_format($p['amount'], 2) }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @endif

    <!-- Refunds Deducted (if any) -->
    @if(count($receipt['refunds']) > 0)
    <div style="font-size: 11px; font-weight: 700; color: #b91c1c; text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px;">
        Authorized Option A Refunds & Deductions
    </div>
    <table class="items-table" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
        <thead>
            <tr>
                <th style="width: 15%;">Case ID</th>
                <th style="width: 25%;">Date Processed</th>
                <th style="width: 40%;">Authorized Reason</th>
                <th style="width: 20%; text-align: right;">Refund Amount</th>
            </tr>
        </thead>
        <tbody>
            @foreach($receipt['refunds'] as $r)
            <tr>
                <td style="font-family: monospace; font-weight: 600;">REF-{{ str_pad($r['id'], 5, '0', STR_PAD_LEFT) }}</td>
                <td>{{ $r['date'] }}</td>
                <td>{{ $r['reason'] }}</td>
                <td style="text-align: right; font-weight: 700; color: #dc2626;">-₹{{ number_format($r['amount'], 2) }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @endif

    <!-- Financial Totals Summary -->
    <table class="totals-table" cellpadding="0" cellspacing="0">
        <tr>
            <td style="width: 55%; vertical-align: top; font-size: 10px; color: #64748b; padding-right: 20px;">
                <strong>Terms & Conditions:</strong><br>
                1. Membership passes are non-transferable and activated per facility regulations.<br>
                2. Balance dues must be settled at reception prior to scheduled access renewal.<br>
                3. Option A refunds require executive ownership authorization and ledger reconciliation.
                <br><br>
                <div class="digital-stamp">
                    &#128274; DIGITALLY SIGNED &bull; HASH: {{ $receipt['securityHash'] }}
                </div>
            </td>
            <td style="width: 45%; vertical-align: top;">
                <table style="width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; background-color: #f8fafc; padding: 10px;" cellpadding="4" cellspacing="0">
                    <tr>
                        <td style="color: #64748b; font-size: 11px;">Package Base Price:</td>
                        <td style="text-align: right; font-weight: 600; font-size: 11px;">₹{{ number_format($receipt['financials']['totalAmount'], 2) }}</td>
                    </tr>
                    @if($receipt['financials']['totalRefunded'] > 0)
                    <tr>
                        <td style="color: #dc2626; font-size: 11px;">Refunds Deducted:</td>
                        <td style="text-align: right; font-weight: 600; font-size: 11px; color: #dc2626;">-₹{{ number_format($receipt['financials']['totalRefunded'], 2) }}</td>
                    </tr>
                    @endif
                    <tr>
                        <td style="color: #059669; font-size: 11px; font-weight: 700;">Net Amount Paid:</td>
                        <td style="text-align: right; font-weight: 700; font-size: 12px; color: #059669;">₹{{ number_format($receipt['financials']['netPaid'], 2) }}</td>
                    </tr>
                    <tr style="border-top: 1px solid #cbd5e1;">
                        <td style="color: #d97706; font-size: 12px; font-weight: 800; padding-top: 6px;">Outstanding Balance Due:</td>
                        <td style="text-align: right; font-weight: 800; font-size: 13px; color: #d97706; padding-top: 6px;">₹{{ number_format($receipt['financials']['balanceDue'], 2) }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <div class="clear"></div>

    <!-- Official Footer -->
    <div class="footer">
        This is a computer-generated official tax invoice and receipt issued under the authority of {{ $receipt['gym']['legalName'] }}.<br>
        FitForge Athletic Club &bull; Mangalwad Square, Chittorgarh Road &bull; Support: {{ $receipt['gym']['email'] }}
    </div>

</body>
</html>
