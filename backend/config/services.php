<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'payments' => [
        'sandbox' => env('PAYMENT_SANDBOX', true),
        'webhook_secret' => env('PAYMENT_WEBHOOK_SECRET', 'sandbox-secret'),
        'aba' => [
            'merchant_id' => env('ABA_PAYWAY_MERCHANT_ID', 'sandbox_merchant'),
            'api_key' => env('ABA_PAYWAY_API_KEY'),
            'base_url' => env('ABA_PAYWAY_URL', 'https://checkout-sandbox.payway.com.kh/checkout'),
            'return_url' => env('ABA_PAYWAY_RETURN_URL', 'http://localhost:3000/en/checkout/complete'),
        ],
        'wing' => [
            'merchant_id' => env('WING_MERCHANT_ID', 'sandbox'),
            'api_key' => env('WING_API_KEY'),
            'base_url' => env('WING_URL', 'https://sandbox.wing.com.kh/pay'),
        ],
        'khqr' => [
            'bakong_account' => env('KHQR_BAKONG_ACCOUNT', 'angkorstore@aclb'),
            'merchant_name' => env('KHQR_MERCHANT_NAME', 'AngkorStore'),
        ],
    ],

];
