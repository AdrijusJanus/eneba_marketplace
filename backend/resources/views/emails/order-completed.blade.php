<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;font-family:Arial,sans-serif;background:#f6f1ff;color:#1f1636;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
        <h1 style="margin-top:0;color:#4618ab;">Thank you for your purchase!</h1>
        <p>Your order <strong>{{ $order->number }}</strong> is paid. Here are your activation keys:</p>

        @foreach ($order->items as $item)
            <div style="margin:16px 0;padding:16px;border:1px solid #e4d8fd;border-radius:8px;">
                <strong>{{ $item->product_title }}</strong>
                <span style="color:#5f5873;">· sold by {{ $item->seller_name }}</span>
                @foreach ($item->keys as $key)
                    <div style="margin-top:8px;font-family:monospace;font-size:16px;letter-spacing:1px;">{{ $key }}</div>
                @endforeach
            </div>
        @endforeach

        <p style="font-size:18px;"><strong>Total paid: {{ number_format((float) $order->total, 2) }} {{ $order->currency }}</strong></p>
    </div>
</body>
</html>
