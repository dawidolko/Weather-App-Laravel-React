<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Accounts: registration, signing in and out with an API token of 30 days, and
 * the name and password of the user. A new password needs the current one and
 * ends every other session.
 */
class AuthController extends Controller
{
    public function register(Request $request)
    {
        $user = User::create($request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users',
            'password' => 'required|string|confirmed|min:6',
        ]));

        return $this->signedIn($user);
    }

    public function login(Request $request)
    {
        $fields = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);
        $user = User::where('email', $fields['email'])->first();

        if (! $user || ! Hash::check($fields['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'The provided credentials are incorrect.']);
        }

        return $this->signedIn($user);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return ['message' => 'You are logged out.'];
    }

    /**
     * Laravel counts a value of spaces as absent and skips every rule of it, so
     * such a password is refused here.
     */
    public function updateUser(Request $request)
    {
        $password = $request->input('password');
        if (is_string($password) && $password !== '' && trim($password) === '') {
            throw ValidationException::withMessages(['password' => 'The password cannot be made of spaces only.']);
        }

        $fields = $request->validate([
            'name' => 'required|string|max:255',
            'password' => 'nullable|string|confirmed|min:6',
            'current_password' => 'nullable|required_with:password|string|current_password:sanctum',
        ]);
        $user = $request->user();
        $user->update(Arr::only($fields, isset($fields['password'], $fields['current_password']) ? ['name', 'password'] : ['name']));
        if ($user->wasChanged('password')) {
            $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        }

        return response()->json(['user' => $user]);
    }

    private function signedIn(User $user): array
    {
        return ['user' => $user, 'token' => $user->createToken('web', ['*'], now()->addDays(30))->plainTextToken];
    }
}
