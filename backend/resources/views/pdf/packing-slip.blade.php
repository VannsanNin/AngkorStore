<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Packing slip {{ $order->number }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #18181b; }
        .header { border-bottom: 2px solid #047857; padding-bottom: 12px; margin-bottom: 20px; }
        .brand { font-size: 22px; font-weight: bold; color: #047857; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #e4e4e7; }
        th { background: #f4f4f5; font-size: 11px; text-transform: uppercase; }
        .right { text-align: right; }
        .muted { color: #71717a; }
        .box { border: 1px solid #e4e4e7; padding: 12px; margin-top: 16px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="brand">AngkorStore</div>
        <h1>Packing slip {{ $order->number }}</h1>
        <div class="muted">Placed {{ optional($order->placed_at)->format('d M Y H:i') }}</div>
    </div>

    @php($shipping = $order->addresses->firstWhere('type', 'shipping'))
    <div class="box">
        <strong>Deliver to</strong><br>
        @if ($shipping)
            {{ $shipping->recipient_name }}<br>
            {{ $shipping->phone }}<br>
            {{ $shipping->address_line_1 }}<br>
            @if ($shipping->address_line_2) {{ $shipping->address_line_2 }}<br> @endif
            {{ collect([$shipping->village, $shipping->commune, $shipping->district, $shipping->province])->filter()->implode(', ') }}
        @endif
    </div>

    <table>
        <thead>
            <tr>
                <th>Item</th>
                <th>SKU</th>
                <th class="right">Qty</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($order->items as $item)
                <tr>
                    <td>{{ $item->product_name }}@if ($item->variant_name) <span class="muted">({{ $item->variant_name }})</span>@endif</td>
                    <td>{{ $item->sku }}</td>
                    <td class="right">{{ $item->quantity }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <p class="muted" style="margin-top: 24px;">Customer note: {{ $order->notes ?: 'None' }}</p>
</body>
</html>
