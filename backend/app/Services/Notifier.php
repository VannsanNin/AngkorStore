<?php

namespace App\Services;

use App\Mail\NotificationMail;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class Notifier
{
    public function orderConfirmation(Order $order): void
    {
        $this->send(
            $order->customer_email,
            "Order {$order->number} confirmed",
            [
                'Thank you for shopping with AngkorStore.',
                "Your order {$order->number} has been received and is being processed.",
                'Total: $'.number_format((float) $order->grand_total, 2).' '.$order->currency,
            ],
            $this->frontendUrl('/account/orders'),
            'View your orders',
        );
    }

    public function orderStatus(Order $order, string $status): void
    {
        $this->send(
            $order->customer_email,
            "Order {$order->number} is now {$status}",
            [
                "The status of order {$order->number} has changed to {$status}.",
                'You can follow the progress from your account.',
            ],
            $this->frontendUrl('/account/orders'),
            'Track order',
        );
    }

    public function passwordReset(User $user, string $token): void
    {
        $url = $this->frontendUrl('/reset-password?token='.$token.'&email='.urlencode((string) $user->email));

        $this->send(
            $user->email,
            'Reset your AngkorStore password',
            [
                'We received a request to reset your password.',
                'This link expires in 60 minutes. If you did not request it, ignore this email.',
            ],
            $url,
            'Reset password',
        );
    }

    public function verifyEmail(User $user, string $token): void
    {
        $url = $this->frontendUrl('/verify-email?token='.$token.'&email='.urlencode((string) $user->email));

        $this->send(
            $user->email,
            'Verify your AngkorStore email',
            ['Please confirm your email address to finish creating your account.'],
            $url,
            'Verify email',
        );
    }

    /**
     * @param  array<int, string>  $lines
     */
    private function send(?string $to, string $subject, array $lines, ?string $actionUrl = null, ?string $actionText = null): void
    {
        if ($to === null || $to === '') {
            return;
        }

        try {
            Mail::to($to)->send(new NotificationMail($subject, $lines, $actionUrl, $actionText));
        } catch (Throwable $exception) {
            Log::warning('Unable to send email', ['to' => $to, 'message' => $exception->getMessage()]);
        }
    }

    private function frontendUrl(string $path): string
    {
        return rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/').$path;
    }
}
