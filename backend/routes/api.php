<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\BannerController;
use App\Http\Controllers\Api\V1\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\ContactController as AdminContactController;
use App\Http\Controllers\Api\V1\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\V1\Admin\CustomerController as AdminCustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\V1\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\V1\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Api\V1\Admin\SettingController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\ContentController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\WishlistController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', [HealthController::class, 'index'])->name('api.v1.health');

    // Authentication
    Route::prefix('auth')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
        Route::post('/verify-email', [AuthController::class, 'verifyEmail'])->middleware('throttle:10,1');

        Route::middleware('auth:api')->group(function (): void {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/resend-verification', [AuthController::class, 'resendVerification'])->middleware('throttle:3,1');
        });
    });

    // Catalogue
    Route::get('/categories', [CatalogController::class, 'categories']);
    Route::get('/brands', [CatalogController::class, 'brands']);
    Route::get('/products', [CatalogController::class, 'products'])->name('api.v1.products.index');
    Route::get('/products/featured', [CatalogController::class, 'featured']);
    Route::get('/products/new-arrivals', [CatalogController::class, 'newArrivals']);
    Route::get('/products/best-sellers', [CatalogController::class, 'bestSellers']);
    Route::get('/products/suggest', [CatalogController::class, 'suggest']);
    Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('api.v1.products.show');
    Route::get('/products/{slug}/reviews', [ReviewController::class, 'index']);

    // Storefront content
    Route::get('/home', [ContentController::class, 'home']);
    Route::get('/settings', [ContentController::class, 'settings']);
    Route::get('/banners', [ContentController::class, 'banners']);
    Route::get('/delivery-zones', [ContentController::class, 'deliveryZones']);
    Route::post('/contact', [ContentController::class, 'contact'])->middleware('throttle:5,1');

    // Cart (works for guests with the X-Cart-Session header and for members)
    Route::prefix('cart')->middleware('throttle:120,1')->group(function (): void {
        Route::get('/', [CartController::class, 'show']);
        Route::post('/items', [CartController::class, 'addItem']);
        Route::patch('/items/{itemId}', [CartController::class, 'updateItem']);
        Route::delete('/items/{itemId}', [CartController::class, 'removeItem']);
        Route::delete('/', [CartController::class, 'clear']);
        Route::post('/coupon', [CartController::class, 'applyCoupon']);
        Route::delete('/coupon', [CartController::class, 'removeCoupon']);
        Route::post('/merge', [CartController::class, 'merge'])->middleware('auth:api');
    });

    // Checkout
    Route::get('/checkout/options', [CheckoutController::class, 'options']);
    Route::post('/checkout/place', [CheckoutController::class, 'place'])->middleware('throttle:20,1');

    // Public order tracking
    Route::get('/orders/track/{number}', [OrderController::class, 'track']);

    // Payments
    Route::post('/payments/webhook/{provider}', [PaymentController::class, 'webhook']);
    Route::post('/payments/{paymentId}/simulate', [PaymentController::class, 'simulate'])->middleware('throttle:20,1');
    Route::get('/payments/{paymentId}/status', [PaymentController::class, 'status']);

    // Authenticated customer routes
    Route::middleware('auth:api')->group(function (): void {
        Route::get('/wishlist', [WishlistController::class, 'index']);
        Route::post('/wishlist/toggle', [WishlistController::class, 'toggle']);
        Route::delete('/wishlist/{productId}', [WishlistController::class, 'destroy']);

        Route::get('/addresses', [AddressController::class, 'index']);
        Route::post('/addresses', [AddressController::class, 'store']);
        Route::put('/addresses/{addressId}', [AddressController::class, 'update']);
        Route::delete('/addresses/{addressId}', [AddressController::class, 'destroy']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{number}', [OrderController::class, 'show']);
        Route::post('/orders/{number}/cancel', [OrderController::class, 'cancel']);

        Route::get('/reviews/mine', [ReviewController::class, 'mine']);
        Route::post('/reviews', [ReviewController::class, 'store'])->middleware('throttle:10,1');
    });

    // Administration
    Route::prefix('admin')->middleware(['auth:api', 'role:admin,manager,staff'])->group(function (): void {
        Route::get('/dashboard', [DashboardController::class, 'index']);

        Route::get('/products', [AdminProductController::class, 'index']);
        Route::post('/products', [AdminProductController::class, 'store']);
        Route::get('/products/export', [AdminProductController::class, 'exportCsv']);
        Route::post('/products/import', [AdminProductController::class, 'importCsv']);
        Route::get('/products/{productId}', [AdminProductController::class, 'show']);
        Route::put('/products/{productId}', [AdminProductController::class, 'update']);
        Route::delete('/products/{productId}', [AdminProductController::class, 'destroy']);
        Route::post('/products/{productId}/images', [AdminProductController::class, 'uploadImage']);
        Route::delete('/images/{imageId}', [AdminProductController::class, 'deleteImage']);
        Route::post('/variants/{variantId}/stock', [AdminProductController::class, 'adjustStock']);

        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{categoryId}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{categoryId}', [AdminCategoryController::class, 'destroy']);

        Route::get('/brands', [AdminBrandController::class, 'index']);
        Route::post('/brands', [AdminBrandController::class, 'store']);
        Route::put('/brands/{brandId}', [AdminBrandController::class, 'update']);
        Route::delete('/brands/{brandId}', [AdminBrandController::class, 'destroy']);

        Route::get('/coupons', [AdminCouponController::class, 'index']);
        Route::post('/coupons', [AdminCouponController::class, 'store']);
        Route::put('/coupons/{couponId}', [AdminCouponController::class, 'update']);
        Route::delete('/coupons/{couponId}', [AdminCouponController::class, 'destroy']);

        Route::get('/reviews', [AdminReviewController::class, 'index']);
        Route::patch('/reviews/{reviewId}', [AdminReviewController::class, 'updateStatus']);
        Route::delete('/reviews/{reviewId}', [AdminReviewController::class, 'destroy']);

        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/export', [AdminOrderController::class, 'exportCsv']);
        Route::get('/orders/{orderId}', [AdminOrderController::class, 'show']);
        Route::patch('/orders/{orderId}/status', [AdminOrderController::class, 'updateStatus']);
        Route::patch('/orders/{orderId}/delivery', [AdminOrderController::class, 'updateDelivery']);
        Route::get('/orders/{orderId}/invoice', [AdminOrderController::class, 'invoice']);
        Route::get('/orders/{orderId}/packing-slip', [AdminOrderController::class, 'packingSlip']);

        Route::get('/customers', [AdminCustomerController::class, 'index']);
        Route::get('/customers/{userId}', [AdminCustomerController::class, 'show']);
        Route::patch('/customers/{userId}/status', [AdminCustomerController::class, 'updateStatus']);
        Route::post('/customers/{userId}/roles', [AdminCustomerController::class, 'assignRole'])->middleware('role:admin');

        Route::get('/audit-logs', [AuditLogController::class, 'index']);

        Route::get('/messages', [AdminContactController::class, 'index']);
        Route::patch('/messages/{messageId}', [AdminContactController::class, 'updateStatus']);

        Route::middleware('role:admin,manager')->group(function (): void {
            Route::get('/banners', [BannerController::class, 'index']);
            Route::post('/banners', [BannerController::class, 'store']);
            Route::post('/banners/{bannerId}', [BannerController::class, 'update']);
            Route::delete('/banners/{bannerId}', [BannerController::class, 'destroy']);

            Route::get('/settings', [SettingController::class, 'index']);
            Route::put('/settings', [SettingController::class, 'update']);
            Route::post('/settings/zones', [SettingController::class, 'storeZone']);
            Route::put('/settings/zones/{zoneId}', [SettingController::class, 'updateZone']);
            Route::delete('/settings/zones/{zoneId}', [SettingController::class, 'destroyZone']);
        });
    });
});
