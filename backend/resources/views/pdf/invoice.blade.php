<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $order->number }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #18181b; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #047857; padding-bottom: 12px; margin-bottom: 20px; }
        .brand { font-size: 22px; font-weight: bold; color: #047857; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #e4e4e7; }
        th { background: #f4f4f5; font-size: 11px; text-transform: uppercase; }
        .right { text-align: right; }
        .totals td { border: none; padding: 4px 6px; }
        .totals .label { text-align: right; color: #52525b; }
        .grand { font-size: 14px; font-weight: bold; color: #047857; }
        .muted { color: #71717a; }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <div class="brand">AngkorStore</div>
            <div class="muted">Phnom Penh, Cambodia</div>
            <div class="muted">support@angkorstore.test</div>
        </div>
        <div class="right">
            <h1>Invoice {{ $order->number }}</h1>
            <div class="muted">Placed: {{ optional($order->placed_at)->format('d M Y H:i') }}</div>
            <div class="muted">Status: {{ ucfirst($order->status) }}</div>
        </div>
    </div>

    @php($shipping = $order->addresses->firstWhere('type', 'shipping'))
    <table style="border: none;">
        <tr>
            <td style="border: none; width: 50%; vertical-align: top;">
                <strong>Bill to</strong><br>
                @if ($shipping)
                    {{ $shipping->recipient_name }}<br>
                    {{ $shipping->phone }}<br>
                    {{ $shipping->address_line_1 }}<br>
                    @if ($shipping->address_line_2) {{ $shipping->address_line_2 }}<br> @endif
                    {{ collect([$shipping->commune, $shipping->district, $shipping->province])->filter()->implode(', ') }}<br>
                    {{ $shipping->country_code }}
                @endif
            </td>
            <td style="border: none; width: 50%; vertical-align: top;" class="right">
                <strong>Payment</strong><br>
                {{ optional($order->payments->first())->provider ?? 'N/A' }}<br>
                {{ ucfirst(optional($order->payments->first())->status ?? 'pending') }}
            </td>
        </tr>
    </table>

    <table>
        <thead>
            <tr>
                <th>Item</th>
                <th>SKU</th>
                <th class="right">Qty</th>
                <th class="right">Unit price</th>
                <th class="right">Total</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($order->items as $item)
                <tr>
                    <td>{{ $item->product_name }}@if ($item->variant_name) <span class="muted">({{ $item->variant_name }})</span>@endif</td>
                    <td>{{ $item->sku }}</td>
                    <td class="right">{{ $item->quantity }}</td>
                    <td class="right">${{ number_format((float) $item->unit_price, 2) }}</td>
                    <td class="right">${{ number_format((float) $item->line_total, 2) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals" style="width: 45%; margin-left: 55%; margin-top: 16px;">
        <tr><td class="label">Subtotal</td><td class="right">${{ number_format((float) $order->subtotal, 2) }}</td></tr>
        <tr><td class="label">Discount</td><td class="right">-${{ number_format((float) $order->discount_total, 2) }}</td></tr>
        <tr><td class="label">Shipping</td><td class="right">${{ number_format((float) $order->shipping_total, 2) }}</td></tr>
        <tr><td class="label">Tax</td><td class="right">${{ number_format((float) $order->tax_total, 2) }}</td></tr>
        <tr><td class="label grand">Total</td><td class="right grand">${{ number_format((float) $order->grand_total, 2) }} {{ $order->currency }}</td></tr>
    </table>

    <p class="muted" style="margin-top: 32px;">Thank you for shopping with AngkorStore.</p>
</body>
</html>
