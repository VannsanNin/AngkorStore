<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ApiToken;
use App\Models\Role;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private readonly Notifier $notifier) {}

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:32', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8', 'max:190'],
            'locale' => ['nullable', 'in:en,km'],
        ]);

        $user = DB::transaction(function () use ($data): User {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'],
                'status' => 'active',
            ]);

            $role = Role::firstOrCreate(['slug' => 'customer'], ['name' => 'Customer']);
            $user->roles()->syncWithoutDetaching([$role->id]);

            return $user;
        });

        $this->sendVerification($user);

        $token = ApiToken::issue($user, 'register');

        return $this->tokenResponse($user, $token, 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])
            ->orWhere('phone', $data['email'])
            ->with('roles')
            ->first();

        if ($user === null || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['These credentials do not match our records.']]);
        }

        if ($user->status !== 'active') {
            throw ValidationException::withMessages(['email' => ['This account is not active.']]);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        $token = ApiToken::issue($user, 'login');

        return $this->tokenResponse($user, $token);
    }

    public function logout(Request $request): JsonResponse
    {
        $bearer = $request->bearerToken();

        if ($bearer !== null) {
            ApiToken::where('token', hash('sha256', $bearer))->delete();
        }

        return response()->json(['success' => true, 'data' => ['message' => 'Logged out.']]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('roles', 'addresses');

        return response()->json(['success' => true, 'data' => new UserResource($user)]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $user = User::where('email', $data['email'])->first();

        if ($user !== null) {
            $token = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($token), 'created_at' => now()],
            );
            $this->notifier->passwordReset($user, $token);
        }

        return response()->json([
            'success' => true,
            'data' => ['message' => 'If the email exists, a reset link has been sent.'],
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:190'],
        ]);

        $record = DB::table('password_reset_tokens')->where('email', $data['email'])->first();

        if ($record === null || ! Hash::check($data['token'], $record->token)) {
            throw ValidationException::withMessages(['token' => ['This password reset token is invalid.']]);
        }

        if (now()->diffInMinutes($record->created_at) > 60) {
            throw ValidationException::withMessages(['token' => ['This password reset token has expired.']]);
        }

        $user = User::where('email', $data['email'])->firstOrFail();
        $user->update(['password' => $data['password']]);
        $user->tokens()->delete();
        DB::table('password_reset_tokens')->where('email', $data['email'])->delete();

        return response()->json(['success' => true, 'data' => ['message' => 'Password reset. Please sign in.']]);
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string']]);

        $userId = Cache::pull('email-verify:'.$data['token']);

        if ($userId === null) {
            throw ValidationException::withMessages(['token' => ['This verification link is invalid or has expired.']]);
        }

        $user = User::findOrFail($userId);
        $user->forceFill(['email_verified_at' => now()])->save();

        return response()->json(['success' => true, 'data' => ['message' => 'Email verified.']]);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->email_verified_at !== null) {
            return response()->json(['success' => true, 'data' => ['message' => 'Email already verified.']]);
        }

        $this->sendVerification($user);

        return response()->json(['success' => true, 'data' => ['message' => 'Verification email sent.']]);
    }

    private function sendVerification(User $user): void
    {
        $token = Str::random(64);
        Cache::put('email-verify:'.$token, $user->id, now()->addDay());
        $this->notifier->verifyEmail($user, $token);
    }

    private function tokenResponse(User $user, string $token, int $status = 200): JsonResponse
    {
        $user->load('roles');

        return response()->json([
            'success' => true,
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user' => new UserResource($user),
            ],
        ], $status);
    }
}
