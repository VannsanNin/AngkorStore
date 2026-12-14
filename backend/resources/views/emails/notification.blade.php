<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $subjectLine }}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:24px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
                    <tr>
                        <td style="background:#047857;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold;">
                            AngkorStore
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <h1 style="margin:0 0 16px;font-size:20px;">{{ $subjectLine }}</h1>
                            @foreach ($lines as $line)
                                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">{{ $line }}</p>
                            @endforeach
                            @if ($actionUrl)
                                <p style="margin:24px 0;">
                                    <a href="{{ $actionUrl }}" style="background:#047857;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold;">
                                        {{ $actionText ?? 'Open AngkorStore' }}
                                    </a>
                                </p>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 28px;background:#fafafa;color:#71717a;font-size:12px;">
                            This message was sent by AngkorStore. If you did not expect it, you can ignore it.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
